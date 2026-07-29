from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Client, User
from ..schemas import ClientCreate, ClientOut, ClientUpdate

router = APIRouter(prefix="/api/clients", tags=["clients"])


@router.get("", response_model=list[ClientOut])
def list_clients(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Client)
        .filter(Client.user_id == user.id)
        .order_by(Client.created_at.desc())
        .all()
    )


@router.post("", response_model=ClientOut)
def create_client(
    payload: ClientCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    client = Client(user_id=user.id, **payload.model_dump())
    db.add(client)
    db.commit()
    db.refresh(client)
    return client


def _get_owned_client(db: Session, user: User, client_id: int) -> Client:
    client = (
        db.query(Client)
        .filter(Client.id == client_id, Client.user_id == user.id)
        .first()
    )
    if not client:
        raise HTTPException(status_code=404, detail="거래처를 찾을 수 없습니다.")
    return client


@router.get("/{client_id}", response_model=ClientOut)
def get_client(
    client_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    return _get_owned_client(db, user, client_id)


@router.patch("/{client_id}", response_model=ClientOut)
def update_client(
    client_id: int,
    payload: ClientUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    client = _get_owned_client(db, user, client_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(client, key, value)
    db.commit()
    db.refresh(client)
    return client


@router.delete("/{client_id}")
def delete_client(
    client_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    client = _get_owned_client(db, user, client_id)
    db.delete(client)
    db.commit()
    return {"ok": True}
