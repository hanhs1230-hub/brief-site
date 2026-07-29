import os
import smtplib
from dataclasses import dataclass
from email.mime.text import MIMEText

from dotenv import load_dotenv

load_dotenv()


@dataclass
class SendResult:
    ok: bool
    dry_run: bool
    error: str = ""


def _smtp_config() -> dict[str, str] | None:
    host = os.getenv("SMTP_HOST")
    user = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_PASSWORD")
    if not host or not user or not password:
        return None
    return {
        "host": host,
        "port": int(os.getenv("SMTP_PORT", "587")),
        "user": user,
        "password": password,
        "from": os.getenv("SMTP_FROM", user),
    }


def send_email(to_email: str, subject: str, body: str) -> SendResult:
    config = _smtp_config()
    if config is None:
        return SendResult(
            ok=True,
            dry_run=True,
            error="SMTP 미설정: 실제 발송 대신 기록만 저장했습니다 (backend/.env에 SMTP_* 설정 필요).",
        )

    message = MIMEText(body, _charset="utf-8")
    message["Subject"] = subject
    message["From"] = config["from"]
    message["To"] = to_email

    try:
        with smtplib.SMTP(config["host"], config["port"], timeout=15) as server:
            server.starttls()
            server.login(config["user"], config["password"])
            server.sendmail(config["from"], [to_email], message.as_string())
        return SendResult(ok=True, dry_run=False)
    except Exception as exc:  # noqa: BLE001
        return SendResult(ok=False, dry_run=False, error=str(exc))
