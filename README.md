# Collect Brief

소상공인용 미수금 자동 관리 서비스

- 거래처 / 청구서 등록
- 대시보드에서 전체 미수금·연체 현황 확인
- 기한이 지나면 7일 / 14일 / 30일 단계별로 톤을 조절한 독촉 이메일을 AI가 작성해 자동 발송
- 로그인한 사장님 본인의 데이터만 조회 가능

## 구조

- `frontend` — React (Vite)
- `backend` — FastAPI + SQLite + OpenAI + APScheduler

## 1) 백엔드 실행

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

`.env`에 다음을 채웁니다.

- `OPENAI_API_KEY` — 독촉 메일 생성용
- `JWT_SECRET` — 로그인 토큰 서명용 임의 문자열
- `SMTP_*` — 실제 이메일 발송용 (미설정 시 dry-run 모드로 동작, 발송 없이 기록만 저장)

```bash
uvicorn app.main:app --reload --port 8000
```

## 2) 프론트 실행

```bash
cd frontend
npm install
npm run dev
```

브라우저: http://localhost:5173

## 동작 방식

1. 회원가입 후 거래처 → 청구서(금액/기한) 등록
2. 매일 오전 9시, 서버가 자동으로 연체 청구서를 확인
3. 연체 7일 이상이면 1단계(정중한 안내), 14일 이상 2단계(명확한 요청), 30일 이상 3단계(최종 통보) 메일을 AI가 작성해 발송
4. 대시보드의 "지금 실행" 버튼으로 스케줄을 기다리지 않고 즉시 확인 가능
5. 청구서 상세에서 발송된 메일 이력 확인

## API

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET/POST /api/clients`, `PATCH/DELETE /api/clients/{id}`
- `GET/POST /api/invoices`, `GET/PATCH/DELETE /api/invoices/{id}`
- `GET /api/dashboard` — 요약 통계
- `POST /api/dunning/run-now` — 연체 확인 즉시 실행
