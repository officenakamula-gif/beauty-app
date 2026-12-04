import type { Metadata } from 'next'
import './globals.css'
import ToastHost from '@/components/ToastHost'
import DialogHost from '@/components/DialogHost'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://beauty-app-mhst.vercel.app'
const description = '美容室・ネイル・エステなど、美容サロンをオンラインで探して予約できるサイトです。'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Salon de Beauty｜美容サロン予約サイト',
    template: '%s｜Salon de Beauty',
  },
  description,
  openGraph: {
    type: 'website',
    locale: 'ja_JP',
    siteName: 'Salon de Beauty',
    title: 'Salon de Beauty｜美容サロン予約サイト',
    description,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        {children}
        <ToastHost />
        <DialogHost />
      </body>
    </html>
  )
}
