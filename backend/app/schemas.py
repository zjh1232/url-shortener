from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class ShortenRequest(BaseModel):
    url: str
    custom_code: Optional[str] = None
    expires_in_days: Optional[int] = None


class ShortenResponse(BaseModel):
    short_url: str
    short_code: str
    original_url: str
    created_at: datetime
    expires_at: Optional[datetime] = None


class StatsResponse(BaseModel):
    short_code: str
    original_url: str
    total_clicks: int
    created_at: datetime
    daily_clicks: list[dict]
