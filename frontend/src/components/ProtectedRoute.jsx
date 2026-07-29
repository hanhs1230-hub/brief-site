import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, ready } = useAuth()

  if (!ready) return <p className="muted">불러오는 중…</p>
  if (!user) return <Navigate to="/login" replace />
  return children
}
