'use client'

// Pop-up shown to visitors who aren't signed in when they click "Sell your car" (or "Contact seller").
// Invites them to join free, and brings them back to where they were afterwards.

import Link from 'next/link'

export default function SellCarPrompt({
  open, onClose, next, mode = 'sell',
}: {
  open: boolean
  onClose: () => void
  next: string
  mode?: 'sell' | 'contact'
}) {
  if (!open) return null
  const q = '?next=' + encodeURIComponent(next)
  const sell = mode === 'sell'

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="sell-prompt-title"
      style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 100000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: 'white', borderRadius: '16px', maxWidth: '420px', width: '100%', padding: '24px', position: 'relative', boxShadow: '0 10px 30px rgba(0,0,0,0.25)' }}
      >
        <button onClick={onClose} aria-label="Close" style={{ position: 'absolute', top: 10, right: 12, border: 'none', background: 'none', fontSize: '22px', cursor: 'pointer', color: '#666' }}>✕</button>
        <div style={{ fontSize: '40px', marginBottom: '6px' }}>🚙</div>
        <h2 id="sell-prompt-title" style={{ fontSize: '21px', margin: '0 0 8px' }}>
          {sell ? 'Sell your car free on UK Driver Hub' : 'Join free to contact the seller'}
        </h2>
        <p style={{ color: '#555', fontSize: '15px', lineHeight: 1.5, margin: '0 0 14px' }}>
          {sell
            ? 'Join free in about a minute to list your car in front of UK taxi and private hire drivers.'
            : "Sellers' phone numbers and emails are only shown to UK Driver Hub members. Joining is free and takes about a minute."}
        </p>
        <ul style={{ margin: '0 0 18px', paddingLeft: '20px', color: '#333', fontSize: '14px', lineHeight: 1.7 }}>
          {sell ? (
            <>
              <li>Free to list. No fees, no commission</li>
              <li>Up to 8 photos, plus taxi details like plate and wheelchair access</li>
              <li>Your phone number is only shown to members, never the public</li>
            </>
          ) : (
            <>
              <li>Call, text or email sellers directly</li>
              <li>List your own car free</li>
              <li>Driver news, tips and the earnings tracker</li>
            </>
          )}
        </ul>
        <Link href={'/signup' + q} style={{ display: 'block', textAlign: 'center', padding: '13px', backgroundColor: '#eab308', color: 'black', borderRadius: '10px', fontWeight: 700, fontSize: '16px', textDecoration: 'none' }}>
          {sell ? 'Join free and sell my car' : 'Join free'}
        </Link>
        <Link href={'/signin' + q} style={{ display: 'block', textAlign: 'center', padding: '12px', marginTop: '8px', backgroundColor: '#f3f4f6', color: '#333', borderRadius: '10px', fontWeight: 600, fontSize: '15px', textDecoration: 'none', border: '1px solid #e5e7eb' }}>
          I already have an account, sign in
        </Link>
      </div>
    </div>
  )
}
