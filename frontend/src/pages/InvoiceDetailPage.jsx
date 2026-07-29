import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteInvoice, getInvoice, updateInvoice } from '../api'

const STAGE_LABEL = { gentle: '1단계 (정중한 안내)', firm: '2단계 (명확한 요청)', final: '3단계 (최종 통보)' }

function formatCurrency(value) {
  return `${Math.round(value).toLocaleString('ko-KR')}원`
}

export default function InvoiceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setInvoice(await getInvoice(id))
    } catch (err) {
      setError(err.message || '불러오기 실패')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function markPaid() {
    setBusy(true)
    try {
      await updateInvoice(id, { status: 'paid' })
      await load()
    } catch (err) {
      setError(err.message || '처리 실패')
    } finally {
      setBusy(false)
    }
  }

  async function onDelete() {
    if (!window.confirm('이 청구서를 삭제할까요?')) return
    try {
      await deleteInvoice(id)
      navigate('/invoices')
    } catch (err) {
      setError(err.message || '삭제 실패')
    }
  }

  if (loading) return <p className="muted">불러오는 중…</p>
  if (error) {
    return (
      <div>
        <p className="error">{error}</p>
        <Link to="/invoices">목록으로</Link>
      </div>
    )
  }
  if (!invoice) return null

  return (
    <div className="detail-page">
      <div className="detail-head">
        <div>
          <p className="eyebrow">Invoice #{invoice.id}</p>
          <h1>
            {invoice.client_name} · {invoice.title}
          </h1>
        </div>
        <Link to="/invoices">목록으로</Link>
      </div>

      <section className="result-block">
        <h3>청구 정보</h3>
        <p className="summary-text">
          금액: {formatCurrency(invoice.amount)}
          <br />
          기한: {invoice.due_date}
          <br />
          상태: {invoice.status === 'paid' ? '완료' : `미수금 (연체 ${invoice.days_overdue}일)`}
          {invoice.memo ? (
            <>
              <br />
              메모: {invoice.memo}
            </>
          ) : null}
        </p>
        <div className="form-actions">
          {invoice.status === 'unpaid' ? (
            <button type="button" onClick={markPaid} disabled={busy}>
              입금 완료로 표시
            </button>
          ) : null}
          <button type="button" className="ghost danger" onClick={onDelete}>
            삭제
          </button>
        </div>
      </section>

      <section className="result-block">
        <h3>독촉 메일 발송 이력</h3>
        {invoice.dunning_events.length ? (
          <ul className="warning-list">
            {invoice.dunning_events.map((ev) => (
              <li
                key={ev.id}
                className={`warning-item ${ev.success ? 'sev-low' : 'sev-high'}`}
              >
                <div className="warning-head">
                  <strong>{STAGE_LABEL[ev.stage] || ev.stage}</strong>
                  <span>{ev.success ? '발송됨' : '실패'}</span>
                </div>
                <p className="muted">
                  {new Date(ev.sent_at).toLocaleString('ko-KR')} · 연체 {ev.days_overdue}일 ·{' '}
                  받는 사람: {ev.sent_to}
                </p>
                <blockquote>
                  <strong>{ev.subject}</strong>
                  <br />
                  {ev.body}
                </blockquote>
                {ev.error ? <p className="muted">{ev.error}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            아직 발송된 독촉 메일이 없습니다. 7일 이상 연체되면 자동으로 발송됩니다.
          </p>
        )}
      </section>
    </div>
  )
}
