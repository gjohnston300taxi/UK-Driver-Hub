'use client'

// Admin → Used Cars: see every driver listing, the reports against it, and remove / restore / delete.

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'
import { UsedCar, formatPrice, carTitle, timeAgo } from '@/lib/usedCars'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface Report { id: string; listing_id: string; reason: string; created_at: string }

export default function UsedCarsManager() {
  const [cars, setCars] = useState<UsedCar[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [names, setNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [reportedOnly, setReportedOnly] = useState(false)

  useEffect(() => { load() }, [])

  const load = async () => {
    const [{ data: c }, { data: r }] = await Promise.all([
      supabase.from('used_car_listings').select('*').order('created_at', { ascending: false }),
      supabase.from('used_car_reports').select('*').order('created_at', { ascending: false }),
    ])
    const list = (c || []) as UsedCar[]
    setCars(list)
    setReports((r || []) as Report[])
    const ids = Array.from(new Set(list.map((x) => x.seller_id)))
    if (ids.length) {
      const { data: p } = await supabase.from('profiles').select('id, name').in('id', ids)
      setNames(Object.fromEntries((p || []).map((x: any) => [x.id, x.name])))
    }
    setLoading(false)
  }

  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('used_car_listings').update({ status }).eq('id', id)
    if (error) alert(error.message); else load()
  }
  const remove = async (id: string) => {
    if (!confirm('Delete this listing for good?')) return
    const { error } = await supabase.from('used_car_listings').delete().eq('id', id)
    if (error) alert(error.message); else load()
  }
  const clearReports = async (id: string) => {
    const { error } = await supabase.from('used_car_reports').delete().eq('listing_id', id)
    if (error) alert(error.message); else load()
  }

  const reportsFor = (id: string) => reports.filter((r) => r.listing_id === id)
  const shown = reportedOnly ? cars.filter((c) => reportsFor(c.id).length) : cars
  const small: React.CSSProperties = { padding: '4px 8px', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', color: 'white' }

  if (loading) return <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '16px' }}>Loading...</div>

  return (
    <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: '18px', margin: 0 }}>Used Cars from drivers ({cars.length})</h2>
        <label style={{ fontSize: '14px' }}>
          <input type="checkbox" checked={reportedOnly} onChange={(e) => setReportedOnly(e.target.checked)} /> Only reported ({cars.filter((c) => reportsFor(c.id).length).length})
        </label>
      </div>
      {shown.length === 0 && <p style={{ color: '#666' }}>No listings.</p>}
      <div style={{ display: 'grid', gap: '10px' }}>
        {shown.map((c) => {
          const rs = reportsFor(c.id)
          return (
            <div key={c.id} style={{ padding: '12px', backgroundColor: '#f9fafb', borderRadius: '8px', border: rs.length ? '2px solid #ef4444' : '1px solid #e5e7eb', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              {c.images?.[0] && <img src={c.images[0]} alt="" style={{ width: 90, height: 68, objectFit: 'cover', borderRadius: '6px' }} />}
              <div style={{ flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '4px', backgroundColor: c.status === 'active' ? '#dcfce7' : c.status === 'sold' ? '#e5e7eb' : '#fee2e2' }}>{c.status}</span>
                {rs.length > 0 && <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '4px', backgroundColor: '#ef4444', color: 'white', marginLeft: '6px' }}>🚩 {rs.length} report{rs.length > 1 ? 's' : ''}</span>}
                <h3 style={{ margin: '6px 0 2px', fontSize: '15px' }}>
                  <Link href={`/marketplace/used-cars/${c.id}`} target="_blank">{carTitle(c)}</Link> · {formatPrice(c.price)}
                </h3>
                <div style={{ fontSize: '12px', color: '#666' }}>{names[c.seller_id] || 'Unknown seller'} · {c.location} · {timeAgo(c.created_at)}</div>
                {rs.map((r) => <div key={r.id} style={{ fontSize: '12px', color: '#b91c1c', marginTop: '4px' }}>“{r.reason}” ({timeAgo(r.created_at)})</div>)}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {c.status !== 'removed'
                  ? <button onClick={() => setStatus(c.id, 'removed')} style={{ ...small, backgroundColor: '#f59e0b' }}>Remove</button>
                  : <button onClick={() => setStatus(c.id, 'active')} style={{ ...small, backgroundColor: '#10b981' }}>Restore</button>}
                {rs.length > 0 && <button onClick={() => clearReports(c.id)} style={{ ...small, backgroundColor: '#6b7280' }}>Clear reports</button>}
                <button onClick={() => remove(c.id)} style={{ ...small, backgroundColor: '#ef4444' }}>Delete</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
