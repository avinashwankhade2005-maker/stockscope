from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from ..services.market_data import (
    compare_companies,
    get_market_overview,
    get_quote_and_fundamentals,
    get_stock_history_and_technicals,
    screen_stocks,
    search_stocks,
)

router = APIRouter(prefix="/api/stocks", tags=["Stocks"])


@router.get("/market-overview")
def market_overview():
    try:
        return get_market_overview()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to fetch market overview: {exc}")


@router.get("/search")
def search(q: str = Query(..., min_length=1), limit: int = Query(10, ge=1, le=25)):
    try:
        return {"results": search_stocks(q, limit=limit)}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Stock search failed: {exc}")


@router.get("/screener")
def screener(
    sector: Optional[str] = None,
    min_pe: Optional[float] = None,
    max_pe: Optional[float] = None,
    min_roe: Optional[float] = None,
    min_eps: Optional[float] = None,
    min_market_cap_b: Optional[float] = None,
):
    try:
        items = screen_stocks(
            sector=sector,
            min_pe=min_pe,
            max_pe=max_pe,
            min_roe=min_roe,
            min_eps=min_eps,
            min_market_cap_b=min_market_cap_b,
        )
        return {"count": len(items), "results": items}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Screener failed: {exc}")


@router.get("/compare")
def compare(
    symbols: str = Query(..., description="Comma-separated ticker symbols, e.g. AAPL,MSFT,NVDA"),
    period: str = Query("6mo"),
):
    sym_list = [s.strip() for s in symbols.split(",") if s.strip()]
    if len(sym_list) < 2:
        raise HTTPException(status_code=400, detail="Provide at least 2 symbols to compare")
    try:
        return compare_companies(sym_list, period=period)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Comparison failed: {exc}")


@router.get("/{symbol}")
def stock_detail(symbol: str):
    try:
        return get_quote_and_fundamentals(symbol)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to fetch stock data: {exc}")


@router.get("/{symbol}/history")
def stock_history(
    symbol: str,
    period: str = Query("6mo"),
    interval: str = Query("1d"),
):
    try:
        return get_stock_history_and_technicals(symbol, period=period, interval=interval)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to fetch historical data: {exc}")
