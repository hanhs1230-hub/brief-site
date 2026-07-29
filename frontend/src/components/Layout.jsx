import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function onLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">COLLECT</span>
          <span className="brand-sub">미수금 자동 관리</span>
        </NavLink>
        <nav className="nav">
          <NavLink to="/" end>
            대시보드
          </NavLink>
          <NavLink to="/clients">거래처</NavLink>
          <NavLink to="/invoices">청구서</NavLink>
        </nav>
        <div className="user-box">
          <span className="muted">{user?.businessName || user?.email}</span>
          <button type="button" className="ghost" onClick={onLogout}>
            로그아웃
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  )
}
