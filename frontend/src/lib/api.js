// frontend/src/lib/api.js

// 1) Essaie .env ; sinon, déduit automatiquement l'IP courante + port 3001
const autoBase = `${window.location.protocol}//${window.location.hostname}:3001`
export const API_BASE = (import.meta.env.VITE_API_BASE && import.meta.env.VITE_API_BASE.trim()) || autoBase

if (import.meta.env.DEV) {
  console.info('API_BASE =', API_BASE)
}

/**
 * Appel API : concatène BASE + path, lève une erreur sur !ok,
 * et affiche l’URL complète en cas d’erreur (diagnostic).
 */
export async function api(path, options = {}) {
  const url = buildUrl(path)
  const res = await fetch(url, options)

  if (!res.ok) {
    const txt = await safeText(res)
    // AIDE DIAGNOSTIC : on voit l’URL et le statut exact
    console.error('API call failed:', { url, status: res.status, statusText: res.statusText, body: txt })
    throw new Error(`API ${res.status} ${res.statusText} — ${url}${txt ? ` — ${txt}` : ''}`)
  }
  return isJson(res) ? res.json() : res.text()
}

export function apiRaw(path, options = {}) {
  return fetch(buildUrl(path), options)
}

/* helpers */
function buildUrl(path = '') {
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}
function isJson(res) {
  const ct = res.headers.get('content-type') || ''
  return ct.includes('application/json')
}
async function safeText(res) {
  try { return await res.text() } catch { return '' }
}
