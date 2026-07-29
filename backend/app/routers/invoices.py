from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Client, Invoice, User
from ..schemas import InvoiceCreate, InvoiceDetail, InvoiceOut, InvoiceUpdate

router = APIRouter(prefix="/api/invoices", tags=["invoices"])


def _days_overdue(invoice: Invoice) -> int:
    if invoice.status == "paid":
        return 0
    delta = (date.today() - invoice.due_date).days
    return max(delta, 0)


def _to_out(invoice: Invoice) -> InvoiceOut:
    return InvoiceOut(
        id=invoice.id,
        client_id=invoice.client_id,
        client_name=invoice.client.name,
        title=invoice.title,
        amount=invoice.amount,
        issue_date=invoice.issue_date,
        due_date=invoice.due_date,
        status=invoice.status,
        memo=invoice.memo,
        days_overdue=_days_overdue(invoice),
        created_at=invoice.created_at,
    )


@router.get("", response_model=list[InvoiceOut])
def list_invoices(
    status: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(Invoice).filter(Invoice.user_id == user.id)
    if status:
        query = query.filter(Invoice.status == status)
    invoices = query.order_by(Invoice.due_date.asc()).all()
    return [_to_out(inv) for inv in invoices]


@router.post("", response_model=InvoiceOut)
def create_invoice(
    payload: InvoiceCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    client = (
        db.query(Client)
        .filter(Client.id == payload.client_id, Client.user_id == user.id)
        .first()
    )
    if not client:
        raise HTTPException(status_code=404, detail="거래처를 찾을 수 없습니다.")

    invoice = Invoice(
        user_id=user.id,
        client_id=payload.client_id,
        title=payload.title,
        amount=payload.amount,
        issue_date=payload.issue_date or date.today(),
        due_date=payload.due_date,
        memo=payload.memo,
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)
    return _to_out(invoice)


def _get_owned_invoice(db: Session, user: User, invoice_id: int) -> Invoice:
    invoice = (
        db.query(Invoice)
        .filter(Invoice.id == invoice_id, Invoice.user_id == user.id)
        .first()
    )
    if not invoice:
        raise HTTPException(status_code=404, detail="청구서를 찾을 수 없습니다.")
    return invoice


@router.get("/{invoice_id}", response_model=InvoiceDetail)
def get_invoice(
    invoice_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    invoice = _get_owned_invoice(db, user, invoice_id)
    base = _to_out(invoice)
    events = sorted(invoice.dunning_events, key=lambda e: e.sent_at, reverse=True)
    return InvoiceDetail(**base.model_dump(), dunning_events=events)


@router.patch("/{invoice_id}", response_model=InvoiceOut)
def update_invoice(
    invoice_id: int,
    payload: InvoiceUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    invoice = _get_owned_invoice(db, user, invoice_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(invoice, key, value)
    db.commit()
    db.refresh(invoice)
    return _to_out(invoice)


@router.delete("/{invoice_id}")
def delete_invoice(
    invoice_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    invoice = _get_owned_invoice(db, user, invoice_id)
    db.delete(invoice)
    db.commit()
    return {"ok": True}
