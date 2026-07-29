import logging
from datetime import date

from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session

from ..database import SessionLocal
from ..models import DunningEvent, Invoice, User
from .llm import generate_dunning_email
from .mailer import send_email

logger = logging.getLogger("dunning")

# (threshold_days, stage) — checked from highest to lowest
STAGE_THRESHOLDS: list[tuple[int, str]] = [
    (30, "final"),
    (14, "firm"),
    (7, "gentle"),
]


def determine_stage(days_overdue: int) -> str | None:
    for threshold, stage in STAGE_THRESHOLDS:
        if days_overdue >= threshold:
            return stage
    return None


def run_dunning_for_invoice(db: Session, invoice: Invoice, owner: User) -> DunningEvent | None:
    days_overdue = (date.today() - invoice.due_date).days
    if days_overdue < 7 or invoice.status != "unpaid":
        return None

    stage = determine_stage(days_overdue)
    if stage is None:
        return None

    # Only a successful send blocks retries; failed attempts can be retried.
    already_sent = (
        db.query(DunningEvent)
        .filter(
            DunningEvent.invoice_id == invoice.id,
            DunningEvent.stage == stage,
            DunningEvent.success.is_(True),
        )
        .first()
    )
    if already_sent:
        return None

    # Clear prior failures so the (invoice_id, stage) unique constraint allows retry.
    db.query(DunningEvent).filter(
        DunningEvent.invoice_id == invoice.id,
        DunningEvent.stage == stage,
        DunningEvent.success.is_(False),
    ).delete(synchronize_session=False)

    client = invoice.client
    try:
        content = generate_dunning_email(
            business_name=owner.business_name or owner.email,
            client_name=client.name,
            invoice_title=invoice.title,
            amount=invoice.amount,
            due_date=invoice.due_date.isoformat(),
            days_overdue=days_overdue,
            stage=stage,
        )
    except Exception as exc:  # noqa: BLE001
        logger.exception("dunning email generation failed for invoice %s", invoice.id)
        event = DunningEvent(
            invoice_id=invoice.id,
            stage=stage,
            days_overdue=days_overdue,
            subject="(생성 실패)",
            body="",
            sent_to=client.contact_email,
            success=False,
            error=f"메일 생성 실패: {exc}",
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event

    result = send_email(client.contact_email, content["subject"], content["body"])

    event = DunningEvent(
        invoice_id=invoice.id,
        stage=stage,
        days_overdue=days_overdue,
        subject=content["subject"],
        body=content["body"],
        sent_to=client.contact_email,
        success=result.ok,
        error=result.error,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def run_dunning_check(db: Session, user: User | None = None) -> list[DunningEvent]:
    query = db.query(Invoice).filter(Invoice.status == "unpaid")
    if user is not None:
        query = query.filter(Invoice.user_id == user.id)
    invoices = query.all()

    events: list[DunningEvent] = []
    for invoice in invoices:
        owner = user or invoice.owner
        event = run_dunning_for_invoice(db, invoice, owner)
        if event is not None:
            events.append(event)
    return events


def _scheduled_job() -> None:
    db = SessionLocal()
    try:
        events = run_dunning_check(db)
        logger.info("daily dunning check sent %d emails", len(events))
    finally:
        db.close()


_scheduler: BackgroundScheduler | None = None


def start_scheduler() -> BackgroundScheduler:
    global _scheduler
    if _scheduler is not None:
        return _scheduler
    scheduler = BackgroundScheduler(timezone="Asia/Seoul")
    scheduler.add_job(_scheduled_job, "cron", hour=9, minute=0, id="daily_dunning_check")
    scheduler.start()
    _scheduler = scheduler
    return scheduler
