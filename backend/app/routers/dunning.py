from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import User
from ..schemas import DunningEventOut
from ..services.scheduler import run_dunning_check

router = APIRouter(prefix="/api/dunning", tags=["dunning"])


@router.post("/run-now", response_model=list[DunningEventOut])
def run_now(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    events = run_dunning_check(db, user=user)
    return events
