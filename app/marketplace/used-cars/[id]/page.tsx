'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import {
  UsedCar, UsedCarContact, SAFETY_TIPS, MOT_CHECK_URL, formatPrice, formatMiles, carTitle, timeAgo,
  card, yellowButton, greyButton, inputStyle,
} from '@/lib/usedCars'
import SellCarPrompt from '@/components/SellCarPrompt'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export default function UsedCarPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: '#666' }}>Loading...</div>}>
      <UsedCarDetail />
    </Suspense>
  )
}

function UsedCarDetail() {
  const params = useParams()
  const id = String(params?.id || '')
  const justPosted = useSearchParams().get('posted') === '1'

  const [car, setCar] = useState<UsedCar | null>(null)
  const [seller, setSeller] = useState<{ name: string; created_at: string } | null>(null)
  const [contact, setContact] = useState<UsedCarContact | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [photo, setPhoto] = useState(0)
  const [busy, setBusy] = useState(false)

  const [reportOpen, setReportOpen] = useState(false)
  const [promptOpen, setPromptOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportDone, setReportDone] = useState('')

  useEffect(() => { load() }, [id])

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    setUserId(user?.id || null)
    if (user) {
      const { data: me } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single()
      setIsAdmin(!!me?.is_admin)
    }
    const { data } = await supabase.from('used_car_listings').select('*').eq('id', id).maybeSingle()
    if (data) {
      setCar(data as UsedCar)
      const { data: prof } = await supabase.from('profiles').select('name, created_at').eq('id', data.seller_id).maybeSingle()
      setSeller(prof || null)
      if (user) {
        const { data: c } = await supabase.from('used_car_contacts').select('*').eq('listing_id', id).maybeSingle()
        setContact(c || null)
      }
    }
    setLoading(false)
  }

  const setStatus = async (status: 'active' | 'sold' | 'removed') => {
    if (!car) return
    setBusy(true)
    const { error } = await supabase.from('used_car_listings').update({ status }).eq('id', car.id)
    setBusy(false)
    if (error) { alert('Sorry, that did not work. ' + error.message); return }
    setCar({ ...car, status })
  }

  const deleteListing = async () => {
    if (!car || !confirm('Delete this listing for good? This cannot be undone.')) return
    setBusy(true)
    // Tidy up the photos in storage (only works for the seller's own folder)
    const paths = (car.images || [])
      .map((u) => u.split('/used-cars/')[1])
      .filter(Boolean)
    if (paths.length && car.seller_id === userId) await supabase.storage.from('used-cars').remove(paths)
    const { error } = await supabase.from('used_car_listings').delete().eq('id', car.id)
    if (error) { setBusy(false); alert('Sorry, the listing could not be deleted. ' + error.message); return }
    window.location.href = '/marketplace/used-cars'
  }

  const sendReport = async () => {
    if (!reportReason.trim()) return
    const { error } = await supabase.from('used_car_reports').insert([{ listing_id: id, reporter_id: userId, reason: reportReason.trim() }])
    if (error && !String(error.message).includes('duplicate')) { alert('Sorry, the report could not be sent. ' + error.message); return }
    setReportDone('Thank you. Our team will look at this listing.')
    setReportOpen(false)
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#666' }}>Loading...</div>
  if (!car) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#666' }}>
        <p>This car isn't available any more.</p>
        <Link href="/marketplace/used-cars" style={yellowButton}>See other cars</Link>
      </div>
    )
  }

  const mine = car.seller_id === userId
  const images = car.images?.length ? car.images : []
  const specs: [string, string | null][] = [
    ['Year', String(car.year)],
    ['Mileage', formatMiles(car.mileage) || null],
    ['Fuel', car.fuel],
    ['Gearbox', car.transmission],
    ['Body type', car.body_type],
    ['Passenger seats', car.seats != null ? String(car.seats) : null],
    ['Colour', car.colour],
    ['Wheelchair accessible', car.wheelchair_accessible ? 'Yes' : 'No'],
    ['Licence / plate', car.licence_status],
    ['ULEZ / CAZ compliant', car.ulez_compliant],
    ['MOT expiry', car.mot_expiry ? new Date(car.mot_expiry).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null],
    ['Registration', car.registration],
  ]

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '16px' }}>
        <Link href="/marketplace/used-cars" style={{ fontSize: '14px', color: '#666', textDecoration: 'none' }}>← Used Cars</Link>

        {justPosted && mine && (
          <div style={{ backgroundColor: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '12px 16px', borderRadius: '8px', margin: '10px 0', fontSize: '15px' }}>
            ✅ Your car is now live on the marketplace. When it's sold, come back here and press “Mark as sold”.
          </div>
        )}
        {car.status !== 'active' && (
          <div style={{ backgroundColor: car.status === 'sold' ? '#f3f4f6' : '#fef2f2', border: '1px solid #e5e7eb', padding: '12px 16px', borderRadius: '8px', margin: '10px 0', fontWeight: 600 }}>
            {car.status === 'sold' ? '🔒 This car has been sold.' : '⛔ This listing has been removed by UK Driver Hub.'}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px', marginTop: '10px', alignItems: 'start' }}>
          {/* Photos */}
          <div style={{ ...card, overflow: 'hidden' }}>
            <div style={{ position: 'relative', aspectRatio: '4 / 3', backgroundColor: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {images.length
                ? <img src={images[photo]} alt={`${carTitle(car)} photo ${photo + 1}`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                : <span style={{ fontSize: '64px' }}>🚗</span>}
              {images.length > 1 && (
                <>
                  <button onClick={() => setPhoto((photo - 1 + images.length) % images.length)} aria-label="Previous photo" style={arrow('left')}>‹</button>
                  <button onClick={() => setPhoto((photo + 1) % images.length)} aria-label="Next photo" style={arrow('right')}>›</button>
                  <span style={{ position: 'absolute', bottom: 8, right: 10, color: 'white', fontSize: '12px', backgroundColor: 'rgba(0,0,0,0.5)', padding: '2px 8px', borderRadius: '10px' }}>{photo + 1} / {images.length}</span>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: '6px', padding: '8px', overflowX: 'auto' }}>
                {images.map((src, i) => (
                  <img key={src} src={src} alt="" onClick={() => setPhoto(i)}
                    style={{ width: 70, height: 52, objectFit: 'cover', borderRadius: '6px', cursor: 'pointer', border: i === photo ? '3px solid #eab308' : '1px solid #e5e7eb', flexShrink: 0 }} />
                ))}
              </div>
            )}
          </div>

          {/* Price, seller, contact */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ ...card, padding: '18px' }}>
              <h1 style={{ fontSize: '22px', margin: '0 0 4px' }}>{carTitle(car)}</h1>
              <div style={{ fontSize: '28px', fontWeight: 800, margin: '4px 0' }}>{formatPrice(car.price)}</div>
              <div style={{ color: '#666', fontSize: '14px' }}>📍 {car.location}{car.region ? `, ${car.region}` : ''} · Listed {timeAgo(car.created_at)}</div>
              {seller && (
                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e5e7eb', fontSize: '14px' }}>
                  Seller: <strong>{seller.name}</strong>
                  <span style={{ color: '#888' }}> · UK Driver Hub member since {new Date(seller.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>
                </div>
              )}
            </div>

            {/* Contact */}
            {car.status === 'active' && !mine && (
              <div style={{ ...card, padding: '18px' }}>
                <h2 style={{ fontSize: '17px', margin: '0 0 10px' }}>Contact the seller</h2>
                {!userId ? (
                  <>
                    <p style={{ margin: '0 0 12px', color: '#555', fontSize: '14px' }}>Join free (or sign in) to see the seller's phone number and email.</p>
                    <button onClick={() => setPromptOpen(true)} style={yellowButton}>📞 Contact the seller</button>
                    <SellCarPrompt open={promptOpen} onClose={() => setPromptOpen(false)} next={`/marketplace/used-cars/${car.id}`} mode="contact" />
                  </>
                ) : contact ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {contact.phone && <a href={`tel:${contact.phone.replace(/\s/g, '')}`} style={yellowButton}>📞 Call {contact.phone}</a>}
                    {contact.phone && <a href={`sms:${contact.phone.replace(/\s/g, '')}`} style={greyButton}>💬 Text the seller</a>}
                    {contact.email && (
                      <a href={`mailto:${contact.email}?subject=${encodeURIComponent('UK Driver Hub: your ' + carTitle(car))}`} style={greyButton}>✉️ Email {contact.email}</a>
                    )}
                    {contact.preferred && <div style={{ fontSize: '13px', color: '#666' }}>Seller prefers: {contact.preferred}</div>}
                  </div>
                ) : <p style={{ margin: 0, color: '#666' }}>The seller hasn't left contact details.</p>}
              </div>
            )}

            {/* Seller / admin controls */}
            {(mine || isAdmin) && (
              <div style={{ ...card, padding: '18px' }}>
                <h2 style={{ fontSize: '17px', margin: '0 0 10px' }}>{mine ? 'Manage your listing' : 'Admin'}</h2>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {mine && car.status !== 'removed' && <Link href={`/marketplace/used-cars/sell?id=${car.id}`} style={greyButton}>✏️ Edit</Link>}
                  {mine && car.status === 'active' && <button disabled={busy} onClick={() => setStatus('sold')} style={yellowButton}>✅ Mark as sold</button>}
                  {mine && car.status === 'sold' && <button disabled={busy} onClick={() => setStatus('active')} style={greyButton}>↩️ Put back on sale</button>}
                  {isAdmin && car.status !== 'removed' && <button disabled={busy} onClick={() => setStatus('removed')} style={{ ...greyButton, color: '#b91c1c' }}>⛔ Remove (admin)</button>}
                  {isAdmin && car.status === 'removed' && <button disabled={busy} onClick={() => setStatus('active')} style={greyButton}>Restore (admin)</button>}
                  <button disabled={busy} onClick={deleteListing} style={{ ...greyButton, color: '#b91c1c' }}>🗑️ Delete</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px', marginTop: '16px', alignItems: 'start' }}>
          <div style={{ ...card, padding: '18px' }}>
            <h2 style={{ fontSize: '17px', margin: '0 0 10px' }}>Vehicle details</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <tbody>
                {specs.filter(([, v]) => v).map(([k, v]) => (
                  <tr key={k} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '7px 0', color: '#666', width: '45%' }}>{k}</td>
                    <td style={{ padding: '7px 0', fontWeight: 500 }}>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <a href={MOT_CHECK_URL} target="_blank" rel="noopener noreferrer" style={{ ...greyButton, marginTop: '12px', fontSize: '13px' }}>
              🔎 Check MOT history on GOV.UK{car.registration ? ` (${car.registration})` : ''}
            </a>
            {car.description && (
              <>
                <h2 style={{ fontSize: '17px', margin: '18px 0 8px' }}>Description</h2>
                <p style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: '15px', lineHeight: 1.55, color: '#333' }}>{car.description}</p>
              </>
            )}
          </div>

          <div style={{ ...card, padding: '18px', backgroundColor: '#fffbeb', borderColor: '#fde68a' }}>
            <h2 style={{ fontSize: '17px', margin: '0 0 10px' }}>🛡️ Buying safely</h2>
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '14px', lineHeight: 1.6 }}>
              {SAFETY_TIPS.map((t) => <li key={t}>{t}</li>)}
            </ul>
            <p style={{ fontSize: '12px', color: '#888', margin: '12px 0 0' }}>
              UK Driver Hub doesn't check cars or sellers and isn't part of the sale.
            </p>
            {userId && !mine && (
              <div style={{ marginTop: '12px' }}>
                {reportDone ? <p style={{ color: '#166534', fontSize: '14px', margin: 0 }}>{reportDone}</p>
                  : !reportOpen ? (
                    <button onClick={() => setReportOpen(true)} style={{ background: 'none', border: 'none', color: '#b91c1c', cursor: 'pointer', padding: 0, fontSize: '14px', textDecoration: 'underline' }}>
                      🚩 Report this listing
                    </button>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <textarea style={{ ...inputStyle, minHeight: '70px', fontSize: '14px' }} maxLength={500} value={reportReason} onChange={(e) => setReportReason(e.target.value)}
                        placeholder="What's wrong? e.g. looks like a scam, wrong details, already sold" />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={sendReport} style={{ ...yellowButton, fontSize: '13px' }}>Send report</button>
                        <button onClick={() => setReportOpen(false)} style={{ ...greyButton, fontSize: '13px' }}>Cancel</button>
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

const arrow = (side: 'left' | 'right'): React.CSSProperties => ({
  position: 'absolute', top: '50%', [side]: 8, transform: 'translateY(-50%)', width: 38, height: 38, borderRadius: '50%',
  border: 'none', backgroundColor: 'rgba(255,255,255,0.85)', fontSize: '24px', lineHeight: '34px', cursor: 'pointer',
})
