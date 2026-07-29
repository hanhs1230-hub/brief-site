from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)
    business_name: str = Field(default="", max_length=200)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    email: EmailStr
    business_name: str


# --- Client ---
class ClientCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    contact_email: EmailStr
    contact_phone: str = Field(default="", max_length=50)
    memo: str = Field(default="", max_length=2000)


class ClientUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=50)
    memo: str | None = Field(default=None, max_length=2000)


class ClientOut(BaseModel):
    id: int
    name: str
    contact_email: str
    contact_phone: str
    memo: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Invoice ---
class InvoiceCreate(BaseModel):
    client_id: int
    title: str = Field(..., min_length=1, max_length=200)
    amount: float = Field(..., gt=0)
    issue_date: date | None = None
    due_date: date
    memo: str = Field(default="", max_length=2000)


class InvoiceUpdate(BaseModel):
    status: Literal["unpaid", "paid"] | None = None
    title: str | None = Field(default=None, min_length=1, max_length=200)
    amount: float | None = Field(default=None, gt=0)
    due_date: date | None = None
    memo: str | None = Field(default=None, max_length=2000)


class DunningEventOut(BaseModel):
    id: int
    stage: str
    days_overdue: int
    subject: str
    body: str
    sent_to: str
    success: bool
    error: str
    sent_at: datetime

    class Config:
        from_attributes = True


class InvoiceOut(BaseModel):
    id: int
    client_id: int
    client_name: str
    title: str
    amount: float
    issue_date: date
    due_date: date
    status: str
    memo: str
    days_overdue: int
    created_at: datetime

    class Config:
        from_attributes = True


class InvoiceDetail(InvoiceOut):
    dunning_events: list[DunningEventOut] = []


# --- Dashboard ---
class DashboardSummary(BaseModel):
    total_unpaid_amount: float
    overdue_count: int
    overdue_amount: float
    upcoming_count: int
    top_overdue: list[InvoiceOut]
