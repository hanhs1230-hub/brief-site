import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(email, password, businessName)
      }
      navigate('/')
    } catch (err) {
      setError(err.message || '처리 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="hero-copy">
        <p className="eyebrow">Collect Brief</p>
        <h1>미수금, 잊기 전에 자동으로.</h1>
        <p className="lede">
          거래처와 청구서를 등록해두면 기한이 지났을 때 단계별 톤으로 독촉 메일을
          자동으로 보내드립니다.
        </p>
      </section>

      <form className="analyze-form auth-form" onSubmit={onSubmit}>
        <div className="tab-switch">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}
          >
            로그인
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'active' : ''}
            onClick={() => setMode('register')}
          >
            회원가입
          </button>
        </div>

        {mode === 'register' ? (
          <label>
            사업체명 (선택)
            <input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="예: 그린상사"
            />
          </label>
        ) : null}

        <label>
          이메일
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>

        <label>
          비밀번호
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="6자 이상"
          />
        </label>

        <div className="form-actions">
          <button type="submit" disabled={loading}>
            {loading ? '처리 중…' : mode === 'login' ? '로그인' : '가입하고 시작하기'}
          </button>
        </div>

        {error ? <p className="error">{error}</p> : null}
      </form>
    </div>
  )
}
