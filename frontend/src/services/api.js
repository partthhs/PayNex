import axios from 'axios'

const RAW_API_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  ''
).trim().replace(/\/+$/, '')

// Normalize API base URL and backend origin so both:
//   VITE_API_URL=https://paynex-backend-lr8s.onrender.com
//   VITE_API_URL=https://paynex-backend-lr8s.onrender.com/api/v1
// work identically, while empty defaults to relative '/api/v1' for local dev proxy.
let API_BASE_URL = '/api/v1'
let BACKEND_ORIGIN = ''

if (RAW_API_URL) {
  if (/\/api\/v1$/i.test(RAW_API_URL)) {
    API_BASE_URL = RAW_API_URL
    BACKEND_ORIGIN = RAW_API_URL.replace(/\/api\/v1$/i, '')
  } else {
    API_BASE_URL = `${RAW_API_URL}/api/v1`
    BACKEND_ORIGIN = RAW_API_URL
  }
}

export { API_BASE_URL, BACKEND_ORIGIN }

/**
 * Resolve relative backend asset URLs (e.g. /static/images/...) against the
 * configured production backend origin while preserving absolute external URLs.
 */
export function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return url
  if (BACKEND_ORIGIN && url.startsWith('http://localhost:8000/static/')) {
    return `${BACKEND_ORIGIN}${url.slice('http://localhost:8000'.length)}`
  }
  if (/^(https?:\/\/|data:|blob:)/i.test(url)) return url
  if (url.startsWith('/')) return `${BACKEND_ORIGIN}${url}`
  return url
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor: attach JWT token if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('paynex_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor: standard error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token if invalid or expired
      if (localStorage.getItem('paynex_token')) {
        localStorage.removeItem('paynex_token')
        localStorage.removeItem('paynex_user')
      }
    }
    return Promise.reject(error)
  }
)

export default api
