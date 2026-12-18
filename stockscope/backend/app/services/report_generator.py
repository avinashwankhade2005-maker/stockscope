import json
from datetime import datetime, timezone
from typing import Optional
from .market_data import get_quote_and_fundamentals, get_stock_history_and_technicals


def _fmt_num(val, prefix="", suffix=""):
    if val is None:
        return "N/A"
    return f"{prefix}{val}{suffix}"


def _fmt_cap(val):
    if not val:
        return "N/A"
    if val >= 1e12:
        return f"${val / 1e12:.2f}T"
    if val >= 1e9:
        return f"${val / 1e9:.2f}B"
    return f"${val / 1e6:.2f}M"


def generate_research_report(symbol: str, analyst_notes: Optional[str] = None) -> dict:
    quote = get_quote_and_fundamentals(symbol)
    tech = get_stock_history_and_technicals(symbol, period="1y")
    f = quote["fundamentals"]
    latest = tech.get("latest", {})
    signals = tech.get("signals", [])

    # Quantitative scoring model combining fundamentals & technicals
    score = 0
    rationale = []

    pe = f.get("pe_ratio")
    if pe is not None:
        if 0 < pe <= 22:
            score += 1
            rationale.append(f"Attractive valuation at {pe}x trailing P/E.")
        elif pe > 45:
            score -= 1
            rationale.append(f"Elevated valuation multiple at {pe}x trailing P/E.")

    roe = f.get("roe")
    if roe is not None:
        if roe >= 15:
            score += 1
            rationale.append(f"Strong capital efficiency with ROE of {roe}%.")
        elif roe < 5:
            score -= 1
            rationale.append(f"Subdued return on equity ({roe}%).")

    eps = f.get("eps")
    if eps is not None and eps > 0:
        score += 1
        rationale.append(f"Positive trailing earnings power (EPS: ${eps}).")
    elif eps is not None and eps < 0:
        score -= 1
        rationale.append(f"Negative trailing EPS (${eps}).")

    rsi = latest.get("rsi14")
    if rsi is not None:
        if rsi < 35:
            score += 1
            rationale.append(f"RSI(14) at {rsi:.1f} indicates oversold/favorable entry territory.")
        elif rsi > 72:
            score -= 1
            rationale.append(f"RSI(14) at {rsi:.1f} signals near-term overbought conditions.")

    macd = latest.get("macd")
    macd_sig = latest.get("macd_signal")
    if macd is not None and macd_sig is not None:
        if macd > macd_sig:
            score += 1
            rationale.append("MACD line is above signal line, confirming positive momentum.")
        else:
            score -= 1
            rationale.append("MACD line trails signal line, indicating waning momentum.")

    if score >= 2:
        rating = "BUY"
    elif score <= -1:
        rating = "SELL"
    else:
        rating = "HOLD"

    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    title = f"{quote['symbol']} ({quote['name']}) — Equity Research Report"
    summary = (
        f"Quantitative Rating: {rating} | Price: ${quote['price']} "
        f"({quote['change_percent']:+.2f}%) | P/E: {_fmt_num(pe, suffix='x')} | "
        f"ROE: {_fmt_num(roe, suffix='%')} | EPS: {_fmt_num(eps, prefix='$')}"
    )

    signal_lines = "\n".join(
        f"- **{s['indicator']}**: {s['status']} (`{s['value']}`)" for s in signals
    ) or "- No technical signals computed."
    rationale_lines = "\n".join(f"- {r}" for r in rationale) or "- Balanced risk/reward profile."

    notes_section = (
        f"\n## Analyst Commentary\n{analyst_notes.strip()}\n"
        if analyst_notes and analyst_notes.strip()
        else ""
    )

    markdown = f"""# {title}

**Generated:** {generated_at}  
**Sector / Industry:** {quote['sector']} / {quote['industry']}  
**Exchange:** {quote['exchange']} ({quote['currency']})  
**Rating:** **{rating}**

---

## 1. Executive Summary
{summary}

{quote['summary'][:650] + ('...' if len(quote['summary']) > 650 else '')}

## 2. Market & Valuation Snapshot
| Metric | Value |
|---|---|
| Current Price | ${quote['price']} ({quote['change_percent']:+.2f}%) |
| Market Cap | {_fmt_cap(quote['market_cap'])} |
| 52-Week Range | {_fmt_num(quote['fifty_two_week_low'], '$')} – {_fmt_num(quote['fifty_two_week_high'], '$')} |
| Trailing P/E | {_fmt_num(f.get('pe_ratio'), suffix='x')} |
| Forward P/E | {_fmt_num(f.get('forward_pe'), suffix='x')} |
| Trailing EPS | {_fmt_num(f.get('eps'), '$')} |
| Return on Equity (ROE) | {_fmt_num(f.get('roe'), suffix='%')} |
| Profit Margin | {_fmt_num(f.get('profit_margin'), suffix='%')} |
| Revenue Growth (YoY) | {_fmt_num(f.get('revenue_growth'), suffix='%')} |
| Debt / Equity | {_fmt_num(f.get('debt_to_equity'))} |
| Beta | {_fmt_num(f.get('beta'))} |

## 3. Technical Analysis (1Y Daily)
- **SMA 20:** {_fmt_num(latest.get('sma20'), '$')}
- **SMA 50:** {_fmt_num(latest.get('sma50'), '$')}
- **SMA 200:** {_fmt_num(latest.get('sma200'), '$')}
- **RSI (14):** {_fmt_num(latest.get('rsi14'))}
- **MACD / Signal:** {_fmt_num(latest.get('macd'))} / {_fmt_num(latest.get('macd_signal'))}

### Active Technical Signals
{signal_lines}

## 4. Quantitative Thesis & Key Drivers
{rationale_lines}
{notes_section}
---
*Disclaimer: Generated by StockScope from live market data for informational and research purposes only. Not investment advice.*
"""

    snapshot = {
        "price": quote["price"],
        "change_percent": quote["change_percent"],
        "pe_ratio": f.get("pe_ratio"),
        "roe": f.get("roe"),
        "eps": f.get("eps"),
        "rsi14": latest.get("rsi14"),
        "rating": rating,
    }

    return {
        "symbol": quote["symbol"],
        "title": title,
        "rating": rating,
        "summary": summary,
        "content_markdown": markdown,
        "snapshot_json": json.dumps(snapshot),
    }
