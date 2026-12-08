import type { Metadata } from 'next'

import LandingV2 from '@/views/LandingV2/LandingV2'
import { getDict, toLandingLang } from '@/views/LandingV2/i18n'

// Landing bản mới — chạy song song, chưa thay trang chủ. noindex cho tới khi chốt.
// Chữ theo ngôn ngữ của URL: /vi/landing-v2 tiếng Việt, /en/landing-v2 (và cn/ko/ja) tiếng Anh.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  const t = getDict(lang)

  return {
    title: t.meta.title,
    description: t.meta.description,
    robots: { index: false, follow: false },
    alternates: { languages: { vi: '/vi/landing-v2', en: '/en/landing-v2' } },
    openGraph: { title: t.meta.title, description: t.meta.description, locale: toLandingLang(lang) === 'vi' ? 'vi_VN' : 'en_US' }
  }
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params

  return <LandingV2 lang={lang} />
}
