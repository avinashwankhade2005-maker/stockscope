from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import User, WatchlistItem
from ..schemas import WatchlistCreate, WatchlistItemOut
from ..services.market_data import get_quote_and_fundamentals

router = APIRouter(prefix="/api/watchlist", tags=["Watchlist"])


@router.get("")
def get_watchlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = (
        db.query(WatchlistItem)
        .filter(WatchlistItem.user_id == current_user.id)
        .order_by(WatchlistItem.added_at.desc())
        .all()
    )
    enriched = []
    for item in items:
        quote_data = None
        try:
            q = get_quote_and_fundamentals(item.symbol)
            quote_data = {
                "name": q["name"],
                "price": q["price"],
                "change": q["change"],
                "change_percent": q["change_percent"],
                "sector": q["sector"],
                "pe_ratio": q["fundamentals"]["pe_ratio"],
                "market_cap": q["market_cap"],
            }
        except Exception:
            quote_data = None

        enriched.append(
            {
                "id": item.id,
                "symbol": item.symbol,
                "notes": item.notes,
                "added_at": item.added_at,
                "quote": quote_data,
            }
        )
    return {"items": enriched}


@router.post("", response_model=WatchlistItemOut, status_code=status.HTTP_201_CREATED)
def add_to_watchlist(
    payload: WatchlistCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sym = payload.symbol.upper().strip()
    # Verify symbol exists in live market data
    try:
        get_quote_and_fundamentals(sym)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Symbol '{sym}' not found")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Market data check failed: {exc}")

    existing = (
        db.query(WatchlistItem)
        .filter(WatchlistItem.user_id == current_user.id, WatchlistItem.symbol == sym)
        .first()
    )
    if existing:
        existing.notes = payload.notes if payload.notes is not None else existing.notes
        db.commit()
        db.refresh(existing)
        return existing

    item = WatchlistItem(user_id=current_user.id, symbol=sym, notes=payload.notes)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{symbol}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_watchlist(
    symbol: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sym = symbol.upper().strip()
    item = (
        db.query(WatchlistItem)
        .filter(WatchlistItem.user_id == current_user.id, WatchlistItem.symbol == sym)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Watchlist item not found")
    db.delete(item)
    db.commit()
