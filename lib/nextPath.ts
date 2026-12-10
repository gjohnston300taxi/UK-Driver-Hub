// Remembers where a driver was heading (e.g. "Sell your car") while they sign up or sign in,
// so they land back there afterwards instead of on the feed.
// Only paths on this site are allowed (stops links sending people to other websites).

const KEY = 'udh_next_path'

export const isSafePath = (p: string | null | undefined): p is string =>
  !!p && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/\\')

// Read ?next= from the address bar and remember it. Returns the path (or null).
export function rememberNextFromUrl(): string | null {
  if (typeof window === 'undefined') return null
  const next = new URLSearchParams(window.location.search).get('next')
  if (!isSafePath(next)) return null
  try { localStorage.setItem(KEY, JSON.stringify({ path: next, at: Date.now() })) } catch {}
  return next
}

// Get the remembered path once (then forget it). Ignores anything older than 2 hours.
export function takeNextPath(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(KEY)
    localStorage.removeItem(KEY)
    if (!raw) return null
    const { path, at } = JSON.parse(raw)
    if (!isSafePath(path) || Date.now() - at > 2 * 60 * 60 * 1000) return null
    return path
  } catch {
    return null
  }
}

export const SELL_PATH = '/marketplace/used-cars/sell'
