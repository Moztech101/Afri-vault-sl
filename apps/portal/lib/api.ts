export const API_URL = 'http://localhost:3001'

export async function fetchAPI(endpoint) {
  const res = await fetch(`${API_URL}${endpoint}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  return res.json()
}
