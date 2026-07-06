import secrets
import string
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models import ShortLink

CODE_LENGTH = 7
ALPHABET = string.ascii_letters + string.digits


def generate_short_code(length: int = CODE_LENGTH) -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(length))


async def create_unique_code(db: AsyncSession, length: int = CODE_LENGTH) -> str:
    for _ in range(10):
        code = generate_short_code(length)
        result = await db.execute(
            select(ShortLink).where(ShortLink.short_code == code)
        )
        if not result.scalar_one_or_none():
            return code
    return await create_unique_code(db, length + 1)
