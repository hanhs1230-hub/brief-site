import json
import os
from typing import Any

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

STAGE_TONE = {
    "gentle": "정중하고 부드러운 안내. 관계를 해치지 않는 톤. 혹시 놓치신 건 아닌지 확인하는 느낌.",
    "firm": "정중하지만 분명하게. 기한이 지났음을 명확히 알리고 빠른 조치를 요청.",
    "final": "formal하고 단호하게. 최종 통보 성격. 추가 조치(내용증명 등) 가능성을 언급하되 과격한 표현은 피함.",
}

SYSTEM_PROMPT = """당신은 소상공인 사장을 대신해 미수금 독촉 이메일 초안을 작성하는 보좌관입니다.
법적 위협이나 감정적 표현 없이, 사업 관계를 유지하면서 대금 지급을 요청하는 이메일을 작성합니다.

반드시 아래 JSON만 출력하세요. 다른 문장 금지.
{
  "subject": "이메일 제목",
  "body": "이메일 본문 (인사/본론/마무리 포함, 줄바꿈은 \\n 사용)"
}

규칙:
- 한국어로 작성.
- 보내는 사람(사업체명), 받는 사람(거래처명), 청구 항목, 금액, 기한, 연체일수를 자연스럽게 본문에 포함.
- 과도한 존댓말 남발 없이 담백하고 프로페셔널하게.
- 협박, 욕설, 과장된 표현 금지.
- 마지막에 보내는 사람 이름(사업체명)으로 서명.
"""


def get_client() -> OpenAI:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key or api_key.startswith("sk-your-key"):
        raise RuntimeError("OPENAI_API_KEY가 없습니다. backend/.env 파일에 키를 넣어주세요.")
    return OpenAI(api_key=api_key)


def generate_dunning_email(
    *,
    business_name: str,
    client_name: str,
    invoice_title: str,
    amount: float,
    due_date: str,
    days_overdue: int,
    stage: str,
) -> dict[str, Any]:
    client = get_client()
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    tone = STAGE_TONE.get(stage, STAGE_TONE["gentle"])
    user_content = (
        f"보내는 사업체: {business_name or '(사업체명 미입력)'}\n"
        f"받는 거래처: {client_name}\n"
        f"청구 항목: {invoice_title}\n"
        f"금액: {amount:,.0f}원\n"
        f"지급 기한: {due_date}\n"
        f"연체 일수: {days_overdue}일\n"
        f"이번 단계 톤: {stage} - {tone}\n"
    )

    response = client.chat.completions.create(
        model=model,
        temperature=0.4,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_content},
        ],
    )

    content = response.choices[0].message.content or "{}"
    data = json.loads(content)

    return {
        "subject": (data.get("subject") or f"[{business_name}] 미수금 안내").strip()[:255],
        "body": data.get("body") or "",
    }
