from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class UserCreate(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=50)
    full_name: Optional[str] = Field(None, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)


class UserLogin(BaseModel):
    identifier: str  # email or username
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    username: str
    full_name: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Watchlist ---
class WatchlistCreate(BaseModel):
    symbol: str = Field(..., min_length=1, max_length=20)
    notes: Optional[str] = Field(None, max_length=500)


class WatchlistItemOut(BaseModel):
    id: int
    symbol: str
    notes: Optional[str] = None
    added_at: datetime

    model_config = {"from_attributes": True}


# --- Price Alerts ---
class AlertCreate(BaseModel):
    symbol: str = Field(..., min_length=1, max_length=20)
    condition: Literal["ABOVE", "BELOW"]
    target_price: float = Field(..., gt=0)


class AlertOut(BaseModel):
    id: int
    symbol: str
    condition: str
    target_price: float
    is_active: bool
    is_triggered: bool
    triggered_price: Optional[float] = None
    triggered_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Research Reports ---
class ReportGenerateRequest(BaseModel):
    symbol: str = Field(..., min_length=1, max_length=20)
    analyst_notes: Optional[str] = Field(None, max_length=1000)


class ReportOut(BaseModel):
    id: int
    symbol: str
    title: str
    rating: str
    summary: str
    content_markdown: str
    snapshot_json: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}
