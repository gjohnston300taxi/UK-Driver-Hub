'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'
import {
  UsedCar, FUELS, UK_REGIONS, formatPrice, formatMiles, carTitle, timeAgo,
  card, yellowButton, greyButton, inputStyle,
} from '@/lib/usedCars'
import SellCarPrompt from '@/components/SellCarPrompt'
import { SELL_PATH } from '@/lib/nextPath'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

type Sort = 'newest' | 'price-low' | 'price-high' | 'miles-low'

export default function UsedCarsPage() {
  const [userId, setUserId] = useState<string | null>(null)
  const [checkedUser, setCheckedUser] = useState(false)
  const [promptOpen, setPromptOpen] = useState(false)
  const [cars, setCars] = useState<UsedCar[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Filters
  const [search, setSearch] = useState('')
  const [region, setRegion] = useState('')
  const [fuel, setFuel] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [wavOnly, setWavOnly] = useState(false)
  const [showSold, setShowSold] = useState(false)
  const [mineOnly, setMineOnly] = useState(false)
  const [sort, setSort] = useState<Sort>('newest')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => { setUserId(user?.id || null); setCheckedUser(true) })
    loadCars()
  }, [])

  const loadCars = async () => {
    const { data, error } = await supabase
      .from('used_car_listings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) setLoadError('Could not load the cars. Please refresh the page.')
    else setCars((data || []) as UsedCar[])
    setLoading(false)
  }

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    const max = parseInt(maxPrice.replace(/[^0-9]/g, ''), 10)
    let list = cars.filter((c) => {
      if (mineOnly) return c.seller_id === userId
      if (c.status === 'removed') return false
      if (c.status === 'sold' && !showSold) return false
      if (q && !`${c.year} ${c.make} ${c.model} ${c.location} ${c.body_type || ''}`.toLowerCase().includes(q)) return false
      if (region && c.region !== region) return false
      if (fuel && c.fuel !== fuel) return false
      if (!isNaN(max) && c.price > max) return false
      if (wavOnly && !c.wheelchair_accessible) return false
      return true
    })
    list = [...list].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'active' ? -1 : 1   // sold cars go to the end
      if (sort === 'price-low') return a.price - b.price
      if (sort === 'price-high') return b.price - a.price
      if (sort === 'miles-low') return (a.mileage ?? 9e9) - (b.mileage ?? 9e9)
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
    return list
  }, [cars, search, region, fuel, maxPrice, wavOnly, showSold, mineOnly, sort, userId])

  const myCount = userId ? cars.filter((c) => c.seller_id === userId).length : 0

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f3f4f6' }}>
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '16px' }}>
        <Link href="/marketplace" style={{ fontSize: '14px', color: '#666', textDecoration: 'none' }}>← Marketplace</Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', margin: '8px 0 16px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 4px 0' }}>🚙 Used Cars</h1>
            <p style={{ color: '#666', margin: 0 }}>Taxis and private hire cars for sale by UK drivers. Free to list.</p>
          </div>
          <SellButton userId={userId} onPrompt={() => setPromptOpen(true)} style={{ ...yellowButton, fontSize: '16px', padding: '12px 20px' }} />
        </div>

        {/* Invite visitors who aren't signed in to join and sell */}
        {checkedUser && !userId && (
          <div style={{ ...card, padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', backgroundColor: '#fffbeb', borderColor: '#fde68a' }}>
            <span style={{ fontSize: '15px' }}>💷 <strong>Got a car to sell?</strong> List it free. Join UK Driver Hub in about a minute.</span>
            <button onClick={() => setPromptOpen(true)} style={yellowButton}>Join free and sell</button>
          </div>
        )}

        {/* Filters */}
        <div style={{ ...card, padding: '12px', marginBottom: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
          <input style={inputStyle} placeholder="Search make, model or town" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select style={inputStyle} value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">All regions</option>
            {UK_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select style={inputStyle} value={fuel} onChange={(e) => setFuel(e.target.value)}>
            <option value="">Any fuel</option>
            {FUELS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <input style={inputStyle} inputMode="numeric" placeholder="Max price £" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          <select style={inputStyle} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="newest">Newest first</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="miles-low">Lowest mileage</option>
          </select>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '4px', fontSize: '14px' }}>
            <label><input type="checkbox" checked={wavOnly} onChange={(e) => setWavOnly(e.target.checked)} /> Wheelchair accessible</label>
            <label><input type="checkbox" checked={showSold} onChange={(e) => setShowSold(e.target.checked)} /> Show sold cars</label>
          </div>
        </div>

        {userId && myCount > 0 && (
          <div style={{ marginBottom: '12px' }}>
            <button onClick={() => setMineOnly(!mineOnly)} style={mineOnly ? yellowButton : greyButton}>
              {mineOnly ? '← Show all cars' : `My listings (${myCount})`}
            </button>
          </div>
        )}

        {loading ? (
          <div style={{ ...card, padding: '40px', textAlign: 'center', color: '#666' }}>Loading cars...</div>
        ) : loadError ? (
          <div style={{ ...card, padding: '40px', textAlign: 'center', color: '#b91c1c' }}>{loadError}</div>
        ) : shown.length === 0 ? (
          <div style={{ ...card, padding: '40px', textAlign: 'center', color: '#666' }}>
            {cars.length === 0 ? (
              <>
                <p style={{ fontSize: '18px', margin: '0 0 8px 0' }}>No cars listed yet.</p>
                <p style={{ margin: '0 0 16px 0' }}>Selling your taxi or private hire car? Be the first to list it, free.</p>
                <SellButton userId={userId} onPrompt={() => setPromptOpen(true)} style={yellowButton} />
              </>
            ) : 'No cars match your search. Try removing a filter.'}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px' }}>
            {shown.map((c) => <CarCard key={c.id} car={c} mine={c.seller_id === userId} />)}
          </div>
        )}

        <p style={{ fontSize: '12px', color: '#888', marginTop: '20px', lineHeight: 1.5 }}>
          Cars are listed by drivers, not by UK Driver Hub. We don't check the cars or the sellers, so always see the car and its
          paperwork before you pay anything. Spot something wrong? Use “Report this listing” on the car's page.
        </p>
      </main>
      <SellCarPrompt open={promptOpen} onClose={() => setPromptOpen(false)} next={SELL_PATH} />
    </div>
  )
}

// Signed-in drivers go straight to the form; everyone else sees the "join free" pop-up
function SellButton({ userId, onPrompt, style }: { userId: string | null; onPrompt: () => void; style: React.CSSProperties }) {
  if (userId) return <Link href={SELL_PATH} style={style}>+ Sell your car</Link>
  return <button onClick={onPrompt} style={style}>+ Sell your car</button>
}

function CarCard({ car, mine }: { car: UsedCar; mine: boolean }) {
  const photo = car.images?.[0]
  return (
    <Link href={`/marketplace/used-cars/${car.id}`} style={{ ...card, overflow: 'hidden', textDecoration: 'none', color: 'inherit', display: 'block', opacity: car.status === 'active' ? 1 : 0.7 }}>
      <div style={{ position: 'relative', aspectRatio: '4 / 3', backgroundColor: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {photo
          ? <img src={photo} alt={carTitle(car)} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <span style={{ fontSize: '48px' }}>🚗</span>}
        {car.status !== 'active' && (
          <span style={{ position: 'absolute', top: 8, left: 8, backgroundColor: car.status === 'sold' ? '#111827' : '#b91c1c', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 700 }}>
            {car.status === 'sold' ? 'SOLD' : 'REMOVED'}
          </span>
        )}
        {mine && <span style={{ position: 'absolute', top: 8, right: 8, backgroundColor: '#eab308', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 700 }}>Your listing</span>}
      </div>
      <div style={{ padding: '10px 12px 12px' }}>
        <div style={{ fontSize: '18px', fontWeight: 700 }}>{formatPrice(car.price)}</div>
        <div style={{ fontSize: '15px', fontWeight: 500, margin: '2px 0' }}>{carTitle(car)}</div>
        <div style={{ fontSize: '13px', color: '#666' }}>
          {[formatMiles(car.mileage), car.fuel, car.transmission].filter(Boolean).join(' · ')}
        </div>
        {car.wheelchair_accessible && <div style={{ fontSize: '12px', color: '#1d4ed8', marginTop: '4px' }}>♿ Wheelchair accessible</div>}
        <div style={{ fontSize: '12px', color: '#888', marginTop: '6px' }}>📍 {car.location} · {timeAgo(car.created_at)}</div>
      </div>
    </Link>
  )
}
