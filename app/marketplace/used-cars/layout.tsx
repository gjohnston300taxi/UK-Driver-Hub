import type { Metadata } from 'next'

// Title and description that Google shows for the used cars pages.
export const metadata: Metadata = {
  title: 'Used Taxis & Private Hire Cars for Sale by UK Drivers',
  description: 'Buy and sell used taxis, private hire cars and wheelchair accessible vehicles, listed by UK drivers. Free to list for registered drivers.',
  alternates: { canonical: '/marketplace/used-cars' },
  openGraph: {
    url: '/marketplace/used-cars',
    title: 'Used Taxis & Private Hire Cars for Sale by UK Drivers',
    description: 'Buy and sell used taxis, private hire cars and wheelchair accessible vehicles, listed by UK drivers.',
  },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
