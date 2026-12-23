export type User = {
  id: string
  email: string
  displayName: string
  countryCode?: string
}

export type Stroke = {
  color: string
  size: number
  tool: 'brush' | 'eraser' | 'fill'
  points: { x: number; y: number }[]
}

export type Artwork = {
  id: string
  title: string
  canvasWidth: number
  canvasHeight: number
  document: { version: number; templateId?: string | null; strokes: Stroke[] }
  updatedAt: string
}

const TOKEN_KEY = 'createverse.accessToken'
const API_BASE = '/api/v1'

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body = await response.json() as { detail?: string; message?: string }
      message = body.detail ?? body.message ?? message
    } catch {
      // The response may not contain JSON, so retain the useful HTTP status.
    }
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export async function authenticate(
  mode: 'login' | 'register',
  values: { email: string; password: string; displayName?: string; countryCode?: string; independentAccountConfirmed?: boolean },
): Promise<{ accessToken: string; userId: string; email: string; displayName: string }> {
  const result = await request<{ accessToken: string; userId: string; email: string; displayName: string }>(`/auth/${mode}`, {
    method: 'POST',
    body: JSON.stringify(values),
  })
  sessionStorage.setItem(TOKEN_KEY, result.accessToken)
  return result
}

export const getMe = () => request<User>('/users/me')
export const getArtwork = () => request<Artwork[]>('/artwork')
export const saveArtwork = (artwork: Omit<Artwork, 'id' | 'updatedAt'>, id?: string) =>
  request<Artwork>(id ? `/artwork/${id}` : '/artwork', {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(artwork),
  })
export const deleteArtwork = (id: string) =>
  request<void>(`/artwork/${id}`, { method: 'DELETE' })
