import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createInvoice, listClients, listInvoices } from '../api'

const EMPTY_FORM = { client_id: '', title: '', amount: '', due_date: '', memo: '' }

const STATUS_LABEL = { unpaid: '미수금', paid: '완료' }

function formatCurrency(value) {
  return `${Math.round(value).toLocaleString('ko-KR')}원`
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [filter, setFilter] = useState('unpaid')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [invoiceData, clientData] = await Promise.all([
        listInvoices(filter || undefined),
        listClients(),
      ])
      setInvoices(invoiceData)
      setClients(clientData)
    } catch (err) {
      setError(err.message || '청구서 목록을 불러오지 못했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  async function onSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await createInvoice({
        ...form,
        client_id: Number(form.client_id),
        amount: Number(form.amount),
      })
      setForm(EMPTY_FORM)
      await load()
    } catch (err) {
      setError(err.message || '청구서 등록에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="invoices-page">
      <section className="hero-copy compact">
        <p className="eyebrow">Invoices</p>
        <h1>청구서 관리</h1>
        <p className="lede">청구 내역을 등록하면 기한 경과 시 자동으로 독촉 메일이 나갑니다.</p>
      </section>

      <form className="analyze-form" onSubmit={onSubmit}>
        {!clients.length ? (
          <p className="muted">
            먼저 <Link to="/clients">거래처를 등록</Link>해야 청구서를 만들 수 있습니다.
          </p>
        ) : (
          <>
            <div className="form-row">
              <label>
                거래처
                <select
                  required
                  value={form.client_id}
                  onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                >
                  <option value="">선택하세요</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                청구 항목
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="예: 1월 납품대금"
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                금액 (원)
                <input
                  type="number"
                  required
                  min="1"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="3000000"
                />
              </label>
              <label>
                지급 기한
                <input
                  type="date"
                  required
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                />
              </label>
            </div>
            <label>
              메모 (선택)
              <input
                value={form.memo}
                onChange={(e) => setForm({ ...form, memo: e.target.value })}
              />
            </label>
            <div className="form-actions">
              <button type="submit" disabled={saving}>
                {saving ? '등록 중…' : '청구서 등록'}
              </button>
            </div>
          </>
        )}
        {error ? <p className="error">{error}</p> : null}
      </form>

      <div className="filter-tabs">
        {[
          ['unpaid', '미수금'],
          ['paid', '완료'],
          ['', '전체'],
        ].map(([value, label]) => (
          <button
            key={value || 'all'}
            type="button"
            className={filter === value ? 'active' : ''}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? <p className="muted">불러오는 중…</p> : null}

      {!loading && !invoices.length ? (
        <div className="empty-state">
          <p>해당 조건의 청구서가 없습니다.</p>
        </div>
      ) : null}

      <ul className="history-list">
        {invoices.map((inv) => (
          <li key={inv.id} className="history-item">
            <div>
              <Link to={`/invoices/${inv.id}`} className="history-title">
                {inv.client_name} · {inv.title}
              </Link>
              <p className="muted">
                {formatCurrency(inv.amount)} · 기한 {inv.due_date} ·{' '}
                {STATUS_LABEL[inv.status] || inv.status}
                {inv.status === 'unpaid' && inv.days_overdue > 0
                  ? ` · 연체 ${inv.days_overdue}일`
                  : ''}
              </p>
            </div>
            <Link to={`/invoices/${inv.id}`}>보기</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
