from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import PriceAlert, User
from ..schemas import AlertCreate, AlertOut
from ..services.market_data import get_quote_and_fundamentals

router = APIRouter(prefix="/api/alerts", tags=["Price Alerts"])


@router.get("", response_model=list[AlertOut])
def list_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(PriceAlert)
        .filter(PriceAlert.user_id == current_user.id)
        .order_by(PriceAlert.created_at.desc())
        .all()
    )


@router.post("", response_model=AlertOut, status_code=status.HTTP_201_CREATED)
def create_alert(
    payload: AlertCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sym = payload.symbol.upper().strip()
    try:
        get_quote_and_fundamentals(sym)
    except ValueError:
        raise HTTPException(status_code=404, detail=f"Symbol '{sym}' not found")
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Market data check failed: {exc}")

    alert = PriceAlert(
        user_id=current_user.id,
        symbol=sym,
        condition=payload.condition,
        target_price=payload.target_price,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return alert


@router.post("/check")
def check_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    active_alerts = (
        db.query(PriceAlert)
        .filter(PriceAlert.user_id == current_user.id, PriceAlert.is_active.is_(True))
        .all()
    )
    triggered_now = []
    prices_checked = {}

    for alert in active_alerts:
        try:
            if alert.symbol not in prices_checked:
                q = get_quote_and_fundamentals(alert.symbol)
                prices_checked[alert.symbol] = q["price"]
            live_price = prices_checked[alert.symbol]
        except Exception:
            continue

        hit = (alert.condition == "ABOVE" and live_price >= alert.target_price) or (
            alert.condition == "BELOW" and live_price <= alert.target_price
        )
        if hit:
            alert.is_active = False
            alert.is_triggered = True
            alert.triggered_price = live_price
            alert.triggered_at = datetime.now(timezone.utc)
            triggered_now.append(AlertOut.model_validate(alert))

    if triggered_now:
        db.commit()

    return {
        "checked_count": len(active_alerts),
        "triggered_count": len(triggered_now),
        "triggered": triggered_now,
        "live_prices": prices_checked,
    }


@router.delete("/{alert_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_alert(
    alert_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert = (
        db.query(PriceAlert)
        .filter(PriceAlert.id == alert_id, PriceAlert.user_id == current_user.id)
        .first()
    )
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    db.delete(alert)
    db.commit()
