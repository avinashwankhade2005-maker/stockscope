import time
from typing import Any, Optional
import httpx
import yfinance as yf
from ..config import get_settings
from .technicals import compute_technical_indicators

settings = get_settings()

# Short-lived in-memory cache to avoid hammering external APIs
_CACHE: dict[str, tuple[float, Any]] = {}

# Curated liquid universe for Screener & Market Overview (fetched live via yfinance)
SCREENER_UNIVERSE = [
    "AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "META", "TSLA",
    "BRK-B", "JPM", "V", "UNH", "JNJ", "WMT", "PG", "XOM",
    "AVGO", "AMD", "NFLX", "CRM", "COST", "ORCL", "LLY",
]

MARKET_INDICES = [
    {"symbol": "^GSPC", "name": "S&P 500"},
    {"symbol": "^IXIC", "name": "NASDAQ Composite"},
    {"symbol": "^DJI", "name": "Dow Jones"},
    {"symbol": "^VIX", "name": "CBOE Volatility"},
]


def _get_cached(key: str, ttl_seconds: int) -> Optional[Any]:
    entry = _CACHE.get(key)
    if entry and (time.time() - entry[0]) < ttl_seconds:
        return entry[1]
    return None


def _set_cached(key: str, value: Any) -> Any:
    _CACHE[key] = (time.time(), value)
    return value


def _safe_num(val: Any, digits: int = 2) -> Optional[float]:
    if val is None:
        return None
    try:
        num = float(val)
        if num != num:  # NaN check
            return None
        return round(num, digits)
    except (TypeError, ValueError):
        return None


def search_stocks(query: str, limit: int = 10) -> list[dict]:
    q = query.strip()
    if not q:
        return []
    cache_key = f"search:{q.lower()}:{limit}"
    cached = _get_cached(cache_key, 120)
    if cached is not None:
        return cached

    # If FINNHUB_API_KEY is configured, try Finnhub symbol lookup first
    if settings.FINNHUB_API_KEY:
        try:
            resp = httpx.get(
                "https://finnhub.io/api/v1/search",
                params={"q": q, "token": settings.FINNHUB_API_KEY},
                timeout=8.0,
            )
            if resp.status_code == 200:
                items = resp.json().get("result", [])[:limit]
                results = [
                    {
                        "symbol": item.get("symbol"),
                        "name": item.get("description") or item.get("symbol"),
                        "exchange": item.get("type", "Equity"),
                        "type": item.get("type", "EQUITY"),
                    }
                    for item in items
                    if item.get("symbol")
                ]
                if results:
                    return _set_cached(cache_key, results)
        except Exception:
            pass

    # Live Yahoo Finance search API
    headers = {"User-Agent": "Mozilla/5.0"}
    resp = httpx.get(
        "https://query2.finance.yahoo.com/v1/finance/search",
        params={"q": q, "quotesCount": limit, "newsCount": 0},
        headers=headers,
        timeout=8.0,
    )
    resp.raise_for_status()
    quotes = resp.json().get("quotes", [])
    results = []
    for item in quotes:
        sym = item.get("symbol")
        if not sym:
            continue
        results.append(
            {
                "symbol": sym,
                "name": item.get("shortname") or item.get("longname") or sym,
                "exchange": item.get("exchDisp") or item.get("exchange") or "",
                "type": item.get("quoteType") or "EQUITY",
            }
        )
    return _set_cached(cache_key, results[:limit])


def get_quote_and_fundamentals(symbol: str) -> dict:
    sym = symbol.upper().strip()
    cache_key = f"info:{sym}"
    cached = _get_cached(cache_key, 60)
    if cached is not None:
        return cached

    ticker = yf.Ticker(sym)
    info = ticker.info or {}
    fast = getattr(ticker, "fast_info", None)

    price = (
        info.get("currentPrice")
        or info.get("regularMarketPrice")
        or (fast.get("lastPrice") if fast else None)
    )
    prev_close = (
        info.get("previousClose")
        or info.get("regularMarketPreviousClose")
        or (fast.get("previousClose") if fast else None)
    )

    if price is None:
        # Fallback to 5d history close if info is sparse
        hist = ticker.history(period="5d")
        if hist.empty:
            raise ValueError(f"No market data found for symbol '{sym}'")
        price = float(hist["Close"].iloc[-1])
        prev_close = float(hist["Close"].iloc[-2]) if len(hist) > 1 else price

    price_f = float(price)
    prev_f = float(prev_close) if prev_close else price_f
    change = price_f - prev_f
    change_pct = (change / prev_f * 100.0) if prev_f else 0.0

    roe_raw = info.get("returnOnEquity")
    roe_pct = round(float(roe_raw) * 100.0, 2) if roe_raw is not None else None

    profit_margin_raw = info.get("profitMargins")
    profit_margin_pct = round(float(profit_margin_raw) * 100.0, 2) if profit_margin_raw is not None else None

    rev_growth_raw = info.get("revenueGrowth")
    rev_growth_pct = round(float(rev_growth_raw) * 100.0, 2) if rev_growth_raw is not None else None

    div_yield_raw = info.get("dividendYield")
    div_yield_pct = round(float(div_yield_raw) * 100.0, 2) if div_yield_raw is not None else None

    payload = {
        "symbol": sym,
        "name": info.get("longName") or info.get("shortName") or sym,
        "exchange": info.get("exchange") or info.get("fullExchangeName") or "",
        "currency": info.get("currency") or "USD",
        "sector": info.get("sector") or "N/A",
        "industry": info.get("industry") or "N/A",
        "website": info.get("website") or "",
        "summary": info.get("longBusinessSummary") or "",
        "price": round(price_f, 2),
        "previous_close": round(prev_f, 2),
        "change": round(change, 2),
        "change_percent": round(change_pct, 2),
        "day_high": _safe_num(info.get("dayHigh")),
        "day_low": _safe_num(info.get("dayLow")),
        "fifty_two_week_high": _safe_num(info.get("fiftyTwoWeekHigh")),
        "fifty_two_week_low": _safe_num(info.get("fiftyTwoWeekLow")),
        "volume": info.get("volume") or info.get("regularMarketVolume"),
        "avg_volume": info.get("averageVolume"),
        "market_cap": info.get("marketCap"),
        "fundamentals": {
            "pe_ratio": _safe_num(info.get("trailingPE")),
            "forward_pe": _safe_num(info.get("forwardPE")),
            "eps": _safe_num(info.get("trailingEps")),
            "forward_eps": _safe_num(info.get("forwardEps")),
            "roe": roe_pct,
            "roa": round(float(info["returnOnAssets"]) * 100.0, 2) if info.get("returnOnAssets") is not None else None,
            "profit_margin": profit_margin_pct,
            "revenue_growth": rev_growth_pct,
            "debt_to_equity": _safe_num(info.get("debtToEquity")),
            "price_to_book": _safe_num(info.get("priceToBook")),
            "dividend_yield": div_yield_pct,
            "beta": _safe_num(info.get("beta")),
            "total_revenue": info.get("totalRevenue"),
            "free_cashflow": info.get("freeCashflow"),
        },
    }
    return _set_cached(cache_key, payload)


def get_stock_history_and_technicals(symbol: str, period: str = "6mo", interval: str = "1d") -> dict:
    sym = symbol.upper().strip()
    valid_periods = {"1mo", "3mo", "6mo", "1y", "2y", "5y", "max"}
    if period not in valid_periods:
        period = "6mo"

    cache_key = f"hist:{sym}:{period}:{interval}"
    cached = _get_cached(cache_key, 120)
    if cached is not None:
        return cached

    ticker = yf.Ticker(sym)
    # Fetch at least 1y when calculating SMA200 so indicators are warm, then slice to requested period if needed
    df = ticker.history(period=period, interval=interval)
    if df.empty:
        raise ValueError(f"No historical price data available for '{sym}'")

    technicals = compute_technical_indicators(df)
    result = {
        "symbol": sym,
        "period": period,
        "interval": interval,
        **technicals,
    }
    return _set_cached(cache_key, result)


def get_market_overview() -> dict:
    cache_key = "market_overview"
    cached = _get_cached(cache_key, 90)
    if cached is not None:
        return cached

    indices = []
    for idx in MARKET_INDICES:
        try:
            q = get_quote_and_fundamentals(idx["symbol"])
            indices.append(
                {
                    "symbol": idx["symbol"],
                    "name": idx["name"],
                    "price": q["price"],
                    "change": q["change"],
                    "change_percent": q["change_percent"],
                }
            )
        except Exception:
            continue

    movers = []
    for sym in ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "META", "TSLA", "JPM"]:
        try:
            q = get_quote_and_fundamentals(sym)
            movers.append(
                {
                    "symbol": q["symbol"],
                    "name": q["name"],
                    "sector": q["sector"],
                    "price": q["price"],
                    "change": q["change"],
                    "change_percent": q["change_percent"],
                    "market_cap": q["market_cap"],
                    "pe_ratio": q["fundamentals"]["pe_ratio"],
                }
            )
        except Exception:
            continue

    return _set_cached(cache_key, {"indices": indices, "featured": movers})


def screen_stocks(
    sector: Optional[str] = None,
    min_pe: Optional[float] = None,
    max_pe: Optional[float] = None,
    min_roe: Optional[float] = None,
    min_eps: Optional[float] = None,
    min_market_cap_b: Optional[float] = None,
) -> list[dict]:
    results = []
    for sym in SCREENER_UNIVERSE:
        try:
            data = get_quote_and_fundamentals(sym)
            f = data["fundamentals"]
            if sector and sector.lower() != "all" and (data["sector"] or "").lower() != sector.lower():
                continue
            if min_pe is not None and (f["pe_ratio"] is None or f["pe_ratio"] < min_pe):
                continue
            if max_pe is not None and (f["pe_ratio"] is None or f["pe_ratio"] > max_pe):
                continue
            if min_roe is not None and (f["roe"] is None or f["roe"] < min_roe):
                continue
            if min_eps is not None and (f["eps"] is None or f["eps"] < min_eps):
                continue
            if min_market_cap_b is not None:
                mc = data.get("market_cap")
                if mc is None or (mc / 1e9) < min_market_cap_b:
                    continue

            results.append(
                {
                    "symbol": data["symbol"],
                    "name": data["name"],
                    "sector": data["sector"],
                    "price": data["price"],
                    "change_percent": data["change_percent"],
                    "market_cap": data["market_cap"],
                    "pe_ratio": f["pe_ratio"],
                    "forward_pe": f["forward_pe"],
                    "roe": f["roe"],
                    "eps": f["eps"],
                    "profit_margin": f["profit_margin"],
                    "dividend_yield": f["dividend_yield"],
                }
            )
        except Exception:
            continue
    return results


def compare_companies(symbols: list[str], period: str = "6mo") -> dict:
    clean = []
    for s in symbols:
        su = s.upper().strip()
        if su and su not in clean:
            clean.append(su)
    clean = clean[:5]

    companies = []
    normalized_series = {}
    for sym in clean:
        quote = get_quote_and_fundamentals(sym)
        hist = get_stock_history_and_technicals(sym, period=period)
        companies.append(
            {
                "symbol": quote["symbol"],
                "name": quote["name"],
                "sector": quote["sector"],
                "price": quote["price"],
                "change_percent": quote["change_percent"],
                "market_cap": quote["market_cap"],
                "fundamentals": quote["fundamentals"],
                "latest_technicals": hist.get("latest", {}),
            }
        )
        pts = hist.get("series", [])
        if pts and pts[0].get("close"):
            base = pts[0]["close"]
            normalized_series[sym] = [
                {
                    "date": p["date"],
                    "return_pct": round(((p["close"] - base) / base) * 100.0, 2) if p["close"] else None,
                    "close": p["close"],
                }
                for p in pts
            ]

    return {"companies": companies, "performance": normalized_series}
