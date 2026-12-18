import type { Metadata } from 'next'
import { DemoProvider } from '../lib/demo'
import './globals.css'
import './store.css'
import './admin.css'
export const metadata: Metadata = {
  title: {
    default: 'Bengalina · Everyday, Elevated.',
    template: '%s · Bengalina',
  },
  description: 'Considered everyday fashion from Bangladesh.',
}
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <DemoProvider>{children}</DemoProvider>
      </body>
    </html>
  )
}
