import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboard, runDunningNow } from '../api'

function formatCurrency(value) {
  return `${Math.round(value).toLocaleString('ko-KR')}원`
}

export default function DashboardPage() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const [runResult, setRunResult] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await getDashboard()
      setSummary(data)
    } catch (err) {
      setError(err.message || '대시보드를 불러오지 못했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function onRunNow() {
    setRunning(true)
    setRunResult('')
    try {
      const events = await runDunningNow()
      const sent = events.filter((e) => e.success).length
      setRunResult(
        events.length
          ? `${events.length}건 처리 (성공 ${sent}건). 아래 목록을 갱신합니다.`
          : '지금 발송할 대상이 없습니다 (7일 이상 연체된 미수금이 없어요).',
      )
      await load()
    } catch (err) {
      setRunResult(err.message || '실행에 실패했습니다.')
    } finally {
      setRunning(false)
    }
  }

  if (loading) return <p className="muted">불러오는 중…</p>
  if (error) return <p className="error">{error}</p>
  if (!summary) return null

  return (
    <div className="dashboard-page">
      <section className="hero-copy compact">
        <p className="eyebrow">Dashboard</p>
        <h1>미수금 현황</h1>
        <p className="lede">매일 오전 9시에 자동으로 연체를 확인해 독촉 메일을 보냅니다.</p>
      </section>

      <div className="stat-grid">
        <div className="stat-card">
          <p className="eyebrow">전체 미수금</p>
          <strong>{formatCurrency(summary.total_unpaid_amount)}</strong>
        </div>
        <div className="stat-card danger">
          <p className="eyebrow">연체 건수</p>
          <strong>{summary.overdue_count}건</strong>
          <p className="muted">{formatCurrency(summary.overdue_amount)}</p>
        </div>
        <div className="stat-card">
          <p className="eyebrow">7일 내 기한 도래</p>
          <strong>{summary.upcoming_count}건</strong>
        </div>
      </div>

      <div className="run-now-panel">
        <div>
          <strong>지금 연체 확인 + 독촉 메일 실행</strong>
          <p className="muted">
            7일 / 14일 / 30일 이상 연체된 건에 대해 아직 안 보낸 단계 메일을 즉시 보냅니다.
          </p>
        </div>
        <button type="button" onClick={onRunNow} disabled={running}>
          {running ? '실행 중…' : '지금 실행'}
        </button>
      </div>
      {runResult ? <p className="muted">{runResult}</p> : null}

      <article className="result-block">
        <h3>연체 중인 청구서 (상위 10건)</h3>
        {summary.top_overdue.length ? (
          <ul className="history-list">
            {summary.top_overdue.map((inv) => (
              <li key={inv.id} className="history-item">
                <div>
                  <Link to={`/invoices/${inv.id}`} className="history-title">
                    {inv.client_name} · {inv.title}
                  </Link>
                  <p className="muted">
                    {formatCurrency(inv.amount)} · 기한 {inv.due_date} · 연체{' '}
                    {inv.days_overdue}일
                  </p>
                </div>
                <Link to={`/invoices/${inv.id}`}>보기</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">현재 연체 중인 청구서가 없습니다.</p>
        )}
      </article>
    </div>
  )
}
