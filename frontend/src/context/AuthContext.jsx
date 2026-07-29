import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { fetchMe, getToken, login as apiLogin, register as apiRegister, setToken } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setReady(true)
      return
    }
    fetchMe()
      .then((data) => setUser({ email: data.email, businessName: data.business_name }))
      .catch(() => setToken(''))
      .finally(() => setReady(true))
  }, [])

  async function login(email, password) {
    const data = await apiLogin({ email, password })
    setToken(data.access_token)
    setUser({ email: data.email, businessName: data.business_name })
  }

  async function register(email, password, businessName) {
    const data = await apiRegister({ email, password, businessName })
    setToken(data.access_token)
    setUser({ email: data.email, businessName: data.business_name })
  }

  function logout() {
    setToken('')
    setUser(null)
  }

  const value = useMemo(
    () => ({ user, ready, login, register, logout }),
    [user, ready],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
