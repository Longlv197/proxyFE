import type { Metadata } from 'next'

import HistoryOrderPage from '@/views/Client/HistoryOrder/HistoryOrderPage'

import './styles.css'

const LOCALES: Record<string, () => Promise<any>> = {
  vi: () => import('@/locales/vi.json'),
  en: () => import('@/locales/en.json'),
  cn: () => import('@/locales/cn.json'),
  ko: () => import('@/locales/ko.json'),
  ja: () => import('@/locales/ja.json')
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  const mod = await (LOCALES[lang] ?? LOCALES.vi)()
  const dict = mod.default ?? mod

  return { title: dict.historyOrder?.pageTitle ?? 'Lịch sử đơn hàng' }
}

export default function HistoryOrder() {
  return (
    <div className='main-page'>
      <HistoryOrderPage />
    </div>
  )
}
