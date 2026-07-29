import { useEffect, useState } from 'react'
import { createClient, deleteClient, listClients } from '../api'

const EMPTY_FORM = { name: '', contact_email: '', contact_phone: '', memo: '' }

export default function ClientsPage() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setClients(await listClients())
    } catch (err) {
      setError(err.message || '거래처 목록을 불러오지 못했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function onSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await createClient(form)
      setForm(EMPTY_FORM)
      await load()
    } catch (err) {
      setError(err.message || '거래처 등록에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  async function onDelete(id) {
    if (!window.confirm('이 거래처를 삭제할까요? 관련 청구서도 함께 삭제됩니다.')) return
    try {
      await deleteClient(id)
      setClients((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setError(err.message || '삭제에 실패했습니다.')
    }
  }

  return (
    <div className="clients-page">
      <section className="hero-copy compact">
        <p className="eyebrow">Clients</p>
        <h1>거래처 관리</h1>
        <p className="lede">독촉 메일을 받을 거래처의 담당자 이메일을 등록하세요.</p>
      </section>

      <form className="analyze-form" onSubmit={onSubmit}>
        <div className="form-row">
          <label>
            거래처명
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="예: 그린상사"
            />
          </label>
          <label>
            담당자 이메일
            <input
              type="email"
              required
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              placeholder="contact@client.com"
            />
          </label>
        </div>
        <div className="form-row">
          <label>
            연락처 (선택)
            <input
              value={form.contact_phone}
              onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
              placeholder="010-0000-0000"
            />
          </label>
          <label>
            메모 (선택)
            <input
              value={form.memo}
              onChange={(e) => setForm({ ...form, memo: e.target.value })}
              placeholder="특이사항"
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" disabled={saving}>
            {saving ? '등록 중…' : '거래처 등록'}
          </button>
        </div>
        {error ? <p className="error">{error}</p> : null}
      </form>

      {loading ? <p className="muted">불러오는 중…</p> : null}

      {!loading && !clients.length ? (
        <div className="empty-state">
          <p>등록된 거래처가 없습니다.</p>
        </div>
      ) : null}

      <ul className="history-list">
        {clients.map((client) => (
          <li key={client.id} className="history-item">
            <div>
              <strong className="history-title">{client.name}</strong>
              <p className="muted">
                {client.contact_email}
                {client.contact_phone ? ` · ${client.contact_phone}` : ''}
              </p>
              {client.memo ? <p className="muted">{client.memo}</p> : null}
            </div>
            <div className="history-actions">
              <button type="button" className="ghost danger" onClick={() => onDelete(client.id)}>
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
