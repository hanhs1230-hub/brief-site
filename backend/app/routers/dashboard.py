from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Invoice, User
from ..schemas import DashboardSummary
from .invoices import _to_out

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardSummary)
def get_dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    unpaid = (
        db.query(Invoice)
        .filter(Invoice.user_id == user.id, Invoice.status == "unpaid")
        .all()
    )

    today = date.today()
    soon = today + timedelta(days=7)

    total_unpaid_amount = sum(inv.amount for inv in unpaid)
    overdue = [inv for inv in unpaid if inv.due_date < today]
    upcoming = [inv for inv in unpaid if today <= inv.due_date <= soon]

    overdue_sorted = sorted(overdue, key=lambda inv: inv.due_date)
    top_overdue = [_to_out(inv) for inv in overdue_sorted[:10]]

    return DashboardSummary(
        total_unpaid_amount=total_unpaid_amount,
        overdue_count=len(overdue),
        overdue_amount=sum(inv.amount for inv in overdue),
        upcoming_count=len(upcoming),
        top_overdue=top_overdue,
    )
