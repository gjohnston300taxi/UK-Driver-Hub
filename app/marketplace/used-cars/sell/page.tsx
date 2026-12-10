'use client'

// "Sell your car" form. Also used to edit a listing: /marketplace/used-cars/sell?id=<listing id>

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import {
  UsedCar, MAX_PHOTOS, FUELS, TRANSMISSIONS, BODY_TYPES, ULEZ_OPTIONS, UK_REGIONS,
  resizePhoto, card, yellowButton, greyButton, inputStyle,
} from '@/lib/usedCars'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const thisYear = new Date().getFullYear()

export default function SellPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: '#666' }}>Loading...</div>}>
      <SellForm />
    </Suspense>
  )
}

function SellForm() {
  const editId = useSearchParams().get('id')
  const [userId, setUserId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [notAllowed, setNotAllowed] = useState('')

  // Vehicle details
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [year, setYear] = useState('')
  const [price, setPrice] = useState('')
  const [mileage, setMileage] = useState('')
  const [fuel, setFuel] = useState('Diesel')
  const [transmission, setTransmission] = useState('Automatic')
  const [bodyType, setBodyType] = useState('Saloon')
  const [seats, setSeats] = useState('')
  const [colour, setColour] = useState('')
  const [wav, setWav] = useState(false)
  const [licenceStatus, setLicenceStatus] = useState('')
  const [ulez, setUlez] = useState('Not sure')
  const [motExpiry, setMotExpiry] = useState('')
  const [registration, setRegistration] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [region, setRegion] = useState('')
  const [images, setImages] = useState<string[]>([])

  // Contact (only shown to signed-in members)
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [preferred, setPreferred] = useState('')

  const [agree, setAgree] = useState(!!editId)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { start() }, [])

  const start = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { window.location.href = '/signin?next=' + encodeURIComponent(window.location.pathname + window.location.search); return }
    setUserId(user.id)
    const { data: prof } = await supabase.from('profiles').select('name, region').eq('id', user.id).single()
    if (!prof?.name || !prof?.region) { window.location.href = '/onboarding?next=' + encodeURIComponent(window.location.pathname + window.location.search); return }
    setRegion(prof.region)
    setEmail(user.email || '')

    if (editId) {
      const { data: car } = await supabase.from('used_car_listings').select('*').eq('id', editId).single()
      if (!car || car.seller_id !== user.id) { setNotAllowed('You can only edit your own listings.'); setReady(true); return }
      const c = car as UsedCar
      setMake(c.make); setModel(c.model); setYear(String(c.year)); setPrice(String(c.price))
      setMileage(c.mileage != null ? String(c.mileage) : ''); setFuel(c.fuel); setTransmission(c.transmission)
      setBodyType(c.body_type || 'Other'); setSeats(c.seats != null ? String(c.seats) : ''); setColour(c.colour || '')
      setWav(c.wheelchair_accessible); setLicenceStatus(c.licence_status || ''); setUlez(c.ulez_compliant || 'Not sure')
      setMotExpiry(c.mot_expiry || ''); setRegistration(c.registration || ''); setDescription(c.description || '')
      setLocation(c.location); setRegion(c.region || prof.region); setImages(c.images || [])
      const { data: contact } = await supabase.from('used_car_contacts').select('*').eq('listing_id', editId).maybeSingle()
      if (contact) { setPhone(contact.phone || ''); setEmail(contact.email || ''); setPreferred(contact.preferred || '') }
    }
    setReady(true)
  }

  const addPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length || !userId) return
    const room = MAX_PHOTOS - images.length
    if (room <= 0) { setError(`You can add up to ${MAX_PHOTOS} photos.`); return }
    setUploading(true); setError('')
    const added: string[] = []
    for (const file of files.slice(0, room)) {
      if (!file.type.startsWith('image/')) continue
      try {
        const blob = await resizePhoto(file)
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
        const { error: upErr } = await supabase.storage.from('used-cars').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
        if (upErr) throw upErr
        added.push(supabase.storage.from('used-cars').getPublicUrl(path).data.publicUrl)
      } catch {
        setError('One of the photos could not be uploaded. Please try again, or choose a different photo.')
      }
    }
    setImages((prev) => [...prev, ...added])
    if (files.length > room) setError(`Only the first ${room} photo(s) were added (${MAX_PHOTOS} max).`)
    setUploading(false)
  }

  const removePhoto = (i: number) => setImages(images.filter((_, j) => j !== i))
  const makeCover = (i: number) => setImages([images[i], ...images.filter((_, j) => j !== i)])

  const toInt = (s: string) => { const n = parseInt(s.replace(/[^0-9]/g, ''), 10); return isNaN(n) ? null : n }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const y = toInt(year), p = toInt(price), m = toInt(mileage), s = toInt(seats)
    if (!make.trim() || !model.trim()) return setError('Please enter the make and model.')
    if (!y || y < 1980 || y > thisYear + 1) return setError('Please enter the year the car was registered, e.g. 2019.')
    if (p == null) return setError('Please enter the price in pounds.')
    if (!location.trim()) return setError('Please enter the town or city where the car is.')
    if (!phone.trim() && !email.trim()) return setError('Please give a phone number or email so buyers can contact you.')
    if (images.length === 0) return setError('Please add at least one photo of the car.')
    if (!agree) return setError('Please tick the box to confirm the car is yours to sell.')

    const listing = {
      make: make.trim(), model: model.trim(), year: y, price: p, mileage: m,
      fuel, transmission, body_type: bodyType, seats: s, colour: colour.trim() || null,
      wheelchair_accessible: wav, licence_status: licenceStatus.trim() || null, ulez_compliant: ulez,
      mot_expiry: motExpiry || null, registration: registration.trim().toUpperCase() || null,
      description: description.trim() || null, location: location.trim(), region: region || null, images,
    }

    setSaving(true)
    try {
      let id = editId
      if (editId) {
        const { error: updErr } = await supabase.from('used_car_listings').update(listing).eq('id', editId)
        if (updErr) throw updErr
      } else {
        const { data, error: insErr } = await supabase.from('used_car_listings').insert([{ ...listing, seller_id: userId }]).select('id').single()
        if (insErr) throw insErr
        id = data.id
      }
      const { error: cErr } = await supabase.from('used_car_contacts').upsert({
        listing_id: id, seller_id: userId, phone: phone.trim() || null, email: email.trim() || null, preferred: preferred.trim() || null,
      })
      if (cErr) throw cErr
      window.location.href = `/marketplace/used-cars/${id}?posted=1`
    } catch (err: any) {
      setError('Sorry, your listing could not be saved. ' + (err?.message || 'Please try again.'))
      setSaving(false)
    }
  }

  if (!ready) return <div style={{ padding: 40, textAlign: 'center', color: '#666' }}>Loading...</div>
  if (notAllowed) return <div style={{ padding: 40, textAlign: 'center', color: '#b91c1c' }}>{notAllowed}</div>

  const label: React.CSSProperties = { display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '4px' }
  const hint: React.CSSProperties = { fontSize: '12px', color: '#888', marginTop: '3px' }
  const grid: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }
  const section: React.CSSProperties = { ...card, padding: '18px', marginBottom: '16px' }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      <main style={{ maxWidth: '760px', margin: '0 auto', padding: '16px' }}>
        <Link href="/marketplace/used-cars" style={{ fontSize: '14px', color: '#666', textDecoration: 'none' }}>← Used Cars</Link>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: '8px 0 4px' }}>{editId ? 'Edit your listing' : 'Sell your car'}</h1>
        <p style={{ color: '#666', margin: '0 0 16px' }}>Free for registered drivers. Your car goes live as soon as you post it.</p>

        <form onSubmit={submit}>
          {/* Photos */}
          <div style={section}>
            <h2 style={{ fontSize: '17px', margin: '0 0 4px' }}>📷 Photos</h2>
            <p style={{ ...hint, marginTop: 0, marginBottom: '10px' }}>Up to {MAX_PHOTOS}. The first photo is the cover. Include the front, back, both sides, inside and the dashboard (mileage).</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '8px' }}>
              {images.map((src, i) => (
                <div key={src} style={{ position: 'relative', aspectRatio: '4 / 3', borderRadius: '8px', overflow: 'hidden', border: i === 0 ? '3px solid #eab308' : '1px solid #e5e7eb' }}>
                  <img src={src} alt={`Photo ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <button type="button" onClick={() => removePhoto(i)} aria-label="Remove photo"
                    style={{ position: 'absolute', top: 4, right: 4, width: 26, height: 26, borderRadius: '50%', border: 'none', backgroundColor: 'rgba(0,0,0,0.65)', color: 'white', cursor: 'pointer' }}>✕</button>
                  {i === 0
                    ? <span style={{ position: 'absolute', bottom: 4, left: 4, backgroundColor: '#eab308', fontSize: '11px', fontWeight: 700, padding: '2px 6px', borderRadius: '6px' }}>Cover</span>
                    : <button type="button" onClick={() => makeCover(i)} style={{ position: 'absolute', bottom: 4, left: 4, fontSize: '11px', padding: '2px 6px', borderRadius: '6px', border: 'none', cursor: 'pointer' }}>Make cover</button>}
                </div>
              ))}
              {images.length < MAX_PHOTOS && (
                <label style={{ aspectRatio: '4 / 3', borderRadius: '8px', border: '2px dashed #d1d5db', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#666', fontSize: '13px', backgroundColor: '#f9fafb' }}>
                  <span style={{ fontSize: '26px' }}>{uploading ? '⏳' : '＋'}</span>
                  {uploading ? 'Uploading...' : 'Add photos'}
                  <input type="file" accept="image/*" multiple onChange={addPhotos} disabled={uploading} style={{ display: 'none' }} />
                </label>
              )}
            </div>
          </div>

          {/* Vehicle */}
          <div style={section}>
            <h2 style={{ fontSize: '17px', margin: '0 0 12px' }}>🚗 About the car</h2>
            <div style={grid}>
              <div><label style={label}>Make *</label><input style={inputStyle} value={make} onChange={(e) => setMake(e.target.value)} placeholder="e.g. Toyota" maxLength={40} /></div>
              <div><label style={label}>Model *</label><input style={inputStyle} value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Prius Plus 1.8 Hybrid" maxLength={60} /></div>
              <div><label style={label}>Year *</label><input style={inputStyle} inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} placeholder="e.g. 2019" maxLength={4} /></div>
              <div><label style={label}>Price (£) *</label><input style={inputStyle} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 8500" /></div>
              <div><label style={label}>Mileage</label><input style={inputStyle} inputMode="numeric" value={mileage} onChange={(e) => setMileage(e.target.value)} placeholder="e.g. 145000" /></div>
              <div><label style={label}>Fuel</label><select style={inputStyle} value={fuel} onChange={(e) => setFuel(e.target.value)}>{FUELS.map((f) => <option key={f}>{f}</option>)}</select></div>
              <div><label style={label}>Gearbox</label><select style={inputStyle} value={transmission} onChange={(e) => setTransmission(e.target.value)}>{TRANSMISSIONS.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label style={label}>Body type</label><select style={inputStyle} value={bodyType} onChange={(e) => setBodyType(e.target.value)}>{BODY_TYPES.map((b) => <option key={b}>{b}</option>)}</select></div>
              <div><label style={label}>Passenger seats</label><input style={inputStyle} inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value)} placeholder="e.g. 4" maxLength={2} /></div>
              <div><label style={label}>Colour</label><input style={inputStyle} value={colour} onChange={(e) => setColour(e.target.value)} placeholder="e.g. Silver" maxLength={30} /></div>
              <div><label style={label}>MOT expiry</label><input style={inputStyle} type="date" value={motExpiry} onChange={(e) => setMotExpiry(e.target.value)} /></div>
              <div>
                <label style={label}>Registration</label>
                <input style={inputStyle} value={registration} onChange={(e) => setRegistration(e.target.value)} placeholder="Optional" maxLength={10} />
                <div style={hint}>Lets buyers check the MOT history on GOV.UK.</div>
              </div>
            </div>

            <h3 style={{ fontSize: '15px', margin: '18px 0 10px' }}>Taxi and private hire details</h3>
            <div style={grid}>
              <div>
                <label style={label}>Licence / plate</label>
                <input style={inputStyle} value={licenceStatus} onChange={(e) => setLicenceStatus(e.target.value)} placeholder="e.g. Private hire plate, Leeds, until June 2027" maxLength={120} />
                <div style={hint}>Leave blank if it isn't licensed. A plate stays with the council, so the buyer must apply for their own.</div>
              </div>
              <div>
                <label style={label}>ULEZ / Clean Air Zone compliant?</label>
                <select style={inputStyle} value={ulez} onChange={(e) => setUlez(e.target.value)}>{ULEZ_OPTIONS.map((u) => <option key={u}>{u}</option>)}</select>
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', fontSize: '15px' }}>
              <input type="checkbox" checked={wav} onChange={(e) => setWav(e.target.checked)} /> Wheelchair accessible vehicle (WAV)
            </label>

            <div style={{ marginTop: '14px' }}>
              <label style={label}>Description</label>
              <textarea style={{ ...inputStyle, minHeight: '130px', resize: 'vertical' }} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={3000}
                placeholder="Service history, recent work (tyres, brakes, cambelt), number of owners, any faults, why you're selling, meter or card machine included..." />
              <div style={hint}>{description.length} / 3000</div>
            </div>
          </div>

          {/* Location + contact */}
          <div style={section}>
            <h2 style={{ fontSize: '17px', margin: '0 0 12px' }}>📍 Where is it and how do buyers contact you?</h2>
            <div style={grid}>
              <div><label style={label}>Town or city *</label><input style={inputStyle} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Aberdeen" maxLength={60} /></div>
              <div><label style={label}>Region</label><select style={inputStyle} value={region} onChange={(e) => setRegion(e.target.value)}>{UK_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}</select></div>
              <div><label style={label}>Phone</label><input style={inputStyle} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 07700 900123" maxLength={30} /></div>
              <div><label style={label}>Email</label><input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} /></div>
              <div><label style={label}>Best way / time to contact</label><input style={inputStyle} value={preferred} onChange={(e) => setPreferred(e.target.value)} placeholder="e.g. Text or WhatsApp, evenings" maxLength={60} /></div>
            </div>
            <p style={{ ...hint, marginTop: '10px' }}>🔒 Your phone and email are only shown to signed-in UK Driver Hub members, not to the public or Google.</p>
          </div>

          {!editId && (
            <label style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '14px', marginBottom: '14px', lineHeight: 1.4 }}>
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: '3px' }} />
              I confirm this car is mine (or I'm allowed to sell it), the details are true, and I've read the <Link href="/terms">terms</Link>.
            </label>
          )}

          {error && <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '12px 16px', borderRadius: '8px', fontSize: '14px', marginBottom: '12px' }}>{error}</div>}

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="submit" disabled={saving || uploading} style={{ ...yellowButton, fontSize: '16px', padding: '12px 24px', opacity: saving || uploading ? 0.6 : 1 }}>
              {saving ? 'Saving...' : editId ? 'Save changes' : 'Post to marketplace'}
            </button>
            <Link href={editId ? `/marketplace/used-cars/${editId}` : '/marketplace/used-cars'} style={{ ...greyButton, fontSize: '16px', padding: '12px 24px' }}>Cancel</Link>
          </div>
        </form>
      </main>
    </div>
  )
}
