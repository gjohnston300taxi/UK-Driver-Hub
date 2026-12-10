import type React from 'react'

// Shared settings and helpers for the "Used Cars" marketplace
// (registered drivers selling their own cars).

export interface UsedCar {
  id: string
  seller_id: string
  make: string
  model: string
  year: number
  price: number
  mileage: number | null
  fuel: string
  transmission: string
  body_type: string | null
  seats: number | null
  colour: string | null
  wheelchair_accessible: boolean
  licence_status: string | null
  ulez_compliant: string | null
  mot_expiry: string | null
  registration: string | null
  description: string | null
  location: string
  region: string | null
  images: string[]
  status: 'active' | 'sold' | 'removed'
  created_at: string
  updated_at: string
}

export interface UsedCarContact {
  listing_id: string
  seller_id: string
  phone: string | null
  email: string | null
  preferred: string | null
}

export const MAX_PHOTOS = 8

export const FUELS = ['Diesel', 'Petrol', 'Hybrid', 'Plug-in hybrid', 'Electric', 'LPG']
export const TRANSMISSIONS = ['Automatic', 'Manual']
export const BODY_TYPES = ['Saloon', 'Estate', 'Hatchback', 'MPV / People carrier', 'SUV', 'Black cab (purpose built)', 'Minibus', 'Other']
export const ULEZ_OPTIONS = ['Yes', 'No', 'Not sure']

// Same list as the sign-up / onboarding page
export const UK_REGIONS = [
  'Scotland 🏴󠁧󠁢󠁳󠁣󠁴󠁿',
  'Wales 🏴󠁧󠁢󠁷󠁬󠁳󠁿',
  'Northern Ireland 🇬🇧',
  'London 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'North East England 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'North West England 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'Yorkshire & Humber 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'East Midlands 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'West Midlands 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'East England 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'South East England 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'South West England 🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'Republic of Ireland 🇮🇪',
]

export const SAFETY_TIPS = [
  'See the car in person, in daylight, before paying anything.',
  'Never pay a deposit to "hold" a car you have not seen.',
  'Check the MOT history on GOV.UK and run a history check (outstanding finance, write-off, stolen).',
  'Make sure the name and address on the V5C logbook match the seller.',
  'If the car is plated, check with the council what is needed to license it in your name.',
  'Pay by bank transfer once you are happy, and get a written receipt.',
]

export const MOT_CHECK_URL = 'https://www.gov.uk/check-mot-history'

export const formatPrice = (p: number) => '£' + p.toLocaleString('en-GB')
export const formatMiles = (m: number | null) => (m == null ? '' : m.toLocaleString('en-GB') + ' miles')
export const carTitle = (c: Pick<UsedCar, 'year' | 'make' | 'model'>) => `${c.year} ${c.make} ${c.model}`

export const timeAgo = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} hours ago`
  const d = Math.round(s / 86400)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

// Shrink a phone photo to max 1600px wide JPEG before upload (keeps the original shape)
export const resizePhoto = (file: File, maxSide = 1600): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) { reject(new Error('No canvas')); return }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process photo'))), 'image/jpeg', 0.85)
      URL.revokeObjectURL(img.src)
    }
    img.onerror = () => reject(new Error('Could not load photo'))
    img.src = URL.createObjectURL(file)
  })

// Shared look (the site uses inline styles throughout)
export const card: React.CSSProperties = {
  backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb',
}
export const yellowButton: React.CSSProperties = {
  padding: '10px 16px', backgroundColor: '#eab308', color: 'black', border: 'none', borderRadius: '8px',
  fontWeight: 600, fontSize: '14px', cursor: 'pointer', textDecoration: 'none', display: 'inline-block',
}
export const greyButton: React.CSSProperties = {
  ...yellowButton, backgroundColor: '#f3f4f6', color: '#333', border: '1px solid #e5e7eb',
}
export const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '16px',
  fontFamily: 'inherit', boxSizing: 'border-box', backgroundColor: 'white',
}
