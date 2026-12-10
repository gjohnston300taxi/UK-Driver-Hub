import type { Metadata } from 'next'

// The sell form is for signed-in drivers only, so keep it out of Google.
export const metadata: Metadata = {
  title: 'Sell Your Car',
  robots: { index: false, follow: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
