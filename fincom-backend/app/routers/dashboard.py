from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_optional_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardSummaryOut
from app.services.dashboard_summary import build_dashboard_summary

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummaryOut)
async def get_dashboard_summary(
    user: User | None = Depends(get_optional_user), db: AsyncSession = Depends(get_db)
):
    """
    Powers the Dashboard screen. Public: anyone can see rates, popular
    products and counts without an account. When a valid token is sent,
    the response also carries that user's credit score and activity.
    """
    return await build_dashboard_summary(db, user)