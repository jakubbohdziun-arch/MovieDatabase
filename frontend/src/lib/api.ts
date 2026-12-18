export type User = { id: number; email: string; username: string; displayName: string | null }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = data?.error?.message || 'Wystąpił błąd.'
    throw new Error(msg)
  }
  return data as T
}

export const api = {
  me: () => request<{ user: User | null }>('/api/auth/me'),
  login: (body: { email: string; password: string }) => request<{ user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body: { username: string; email: string; password: string; displayName?: string }) => request<{ user: User }>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  genres: () => request<{ items: { id: number; name: string }[] }>('/api/genres'),
  movies: (params: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') sp.set(k, String(v)) })
    return request<{ items: any[]; pageInfo: any }>(`/api/movies?${sp.toString()}`)
  },
  movie: (id: string) => request<{ movie: any; myState: any }>(`/api/movies/${id}`),
  rate: (movieId: number, score: number) => request(`/api/me/ratings/${movieId}`, { method: 'PUT', body: JSON.stringify({ score }) }),
  unrate: (movieId: number) => request(`/api/me/ratings/${movieId}`, { method: 'DELETE' }),
  saveList: (movieId: number, body: { status?: string; isFavorite?: boolean }) => request(`/api/me/lists/${movieId}`, { method: 'PUT', body: JSON.stringify(body) }),
  removeList: (movieId: number) => request(`/api/me/lists/${movieId}`, { method: 'DELETE' }),
  myLists: (type: string) => request<{ items: any[] }>(`/api/me/lists?type=${encodeURIComponent(type)}`)
}
