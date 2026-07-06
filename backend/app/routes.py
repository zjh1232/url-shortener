from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime, timedelta
import qrcode
from io import BytesIO
from fastapi.responses import RedirectResponse, Response
import os

from app.database import get_db
from app.models import ShortLink, ClickLog
from app.schemas import ShortenRequest, ShortenResponse, StatsResponse
from app.shortener import create_unique_code

router = APIRouter()


def get_base_url():
    return os.getenv("BASE_URL", "http://localhost:8000")


@router.post("/shorten", response_model=ShortenResponse)
async def create_short_link(req: ShortenRequest, db: AsyncSession = Depends(get_db)):
    if not req.url.startswith(("http://", "https://")):
        req.url = "https://" + req.url

    if req.custom_code:
        existing = await db.execute(
            select(ShortLink).where(ShortLink.short_code == req.custom_code)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(400, "Custom code already in use")
        short_code = req.custom_code
    else:
        short_code = await create_unique_code(db)

    expires_at = None
    if req.expires_in_days:
        expires_at = datetime.utcnow() + timedelta(days=req.expires_in_days)

    link = ShortLink(
        short_code=short_code,
        original_url=req.url,
        expires_at=expires_at,
    )
    db.add(link)
    await db.commit()
    await db.refresh(link)

    base = get_base_url()
    return ShortenResponse(
        short_url=f"{base}/{short_code}",
        short_code=short_code,
        original_url=req.url,
        created_at=link.created_at,
        expires_at=link.expires_at,
    )


@router.get("/{short_code}")
async def redirect_to_url(short_code: str, request: Request, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ShortLink).where(
            ShortLink.short_code == short_code,
            ShortLink.is_active == True,
        )
    )
    link = result.scalar_one_or_none()

    if not link:
        raise HTTPException(404, "Link not found or has been disabled")

    if link.expires_at and link.expires_at < datetime.utcnow():
        raise HTTPException(410, "Link has expired")

    log = ClickLog(
        short_code=short_code,
        referer=request.headers.get("referer"),
        user_agent=request.headers.get("user-agent"),
        ip_address=request.client.host if request.client else None,
    )
    db.add(log)
    link.click_count = (link.click_count or 0) + 1
    await db.commit()

    return RedirectResponse(url=link.original_url, status_code=301)


@router.get("/stats/{short_code}", response_model=StatsResponse)
async def get_stats(short_code: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ShortLink).where(ShortLink.short_code == short_code)
    )
    link = result.scalar_one_or_none()
    if not link:
        raise HTTPException(404, "Link not found")

    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    daily_result = await db.execute(
        select(
            func.date(ClickLog.clicked_at).label("date"),
            func.count().label("count"),
        ).where(
            ClickLog.short_code == short_code,
            ClickLog.clicked_at >= seven_days_ago,
        ).group_by(func.date(ClickLog.clicked_at))
    )
    daily_clicks = [
        {"date": str(row.date), "count": row.count}
        for row in daily_result
    ]

    return StatsResponse(
        short_code=short_code,
        original_url=link.original_url,
        total_clicks=link.click_count or 0,
        created_at=link.created_at,
        daily_clicks=daily_clicks,
    )


@router.get("/qrcode/{short_code}")
async def get_qrcode(short_code: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ShortLink).where(ShortLink.short_code == short_code)
    )
    link = result.scalar_one_or_none()
    if not link:
        raise HTTPException(404, "Link not found")

    base = get_base_url()
    short_url = f"{base}/{short_code}"
    img = qrcode.make(short_url)
    buf = BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return Response(content=buf.getvalue(), media_type="image/png")
