const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000'
const TOKEN_KEY = 'collect_brief_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request(path, options = {}) {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  let data = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { detail: text }
    }
  }

  if (!res.ok) {
    const message =
      (data && (data.detail || data.message)) || `요청 실패 (${res.status})`
    throw new Error(typeof message === 'string' ? message : JSON.stringify(message))
  }

  return data
}

// --- Auth ---
export function register({ email, password, businessName }) {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, business_name: businessName || '' }),
  })
}

export function login({ email, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function fetchMe() {
  return request('/api/auth/me')
}

// --- Clients ---
export function listClients() {
  return request('/api/clients')
}

export function createClient(payload) {
  return request('/api/clients', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateClient(id, payload) {
  return request(`/api/clients/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function deleteClient(id) {
  return request(`/api/clients/${id}`, { method: 'DELETE' })
}

// --- Invoices ---
export function listInvoices(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  return request(`/api/invoices${query}`)
}

export function createInvoice(payload) {
  return request('/api/invoices', { method: 'POST', body: JSON.stringify(payload) })
}

export function getInvoice(id) {
  return request(`/api/invoices/${id}`)
}

export function updateInvoice(id, payload) {
  return request(`/api/invoices/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function deleteInvoice(id) {
  return request(`/api/invoices/${id}`, { method: 'DELETE' })
}

// --- Dashboard / Dunning ---
export function getDashboard() {
  return request('/api/dashboard')
}

export function runDunningNow() {
  return request('/api/dunning/run-now', { method: 'POST' })
}
