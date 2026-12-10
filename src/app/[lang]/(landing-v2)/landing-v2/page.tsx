import type { Metadata } from 'next'

import { getServerBranding } from '@/utils/getServerBranding'
import LandingV2 from '@/views/LandingV2/LandingV2'
import { applyContent } from '@/views/LandingV2/content'
import { getDict, toLandingLang } from '@/views/LandingV2/i18n'

// Landing bản mới — chạy song song, chưa thay trang chủ. noindex cho tới khi chốt.
// Chữ theo ngôn ngữ của URL: /vi/landing-v2 tiếng Việt, /en/landing-v2 (và cn/ko/ja) tiếng Anh.
// Tiêu đề/mô tả = chữ mặc định + phần admin sửa (setting landing_v2, đọc phía server — cache 5' như layout).

const PATH = 'landing-v2'

async function load(lang: string) {
  const branding = await getServerBranding()
  const L = toLandingLang(lang)
  const t = applyContent(getDict(lang), branding.landing_v2?.[L])

  return { branding, L, t }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  const { branding, L, t } = await load(lang)
  const images = branding.og_image_url ? [{ url: branding.og_image_url, width: 1200, height: 630 }] : undefined

  return {
    title: t.meta.title,
    description: t.meta.description,
    robots: { index: false, follow: false },
    alternates: {
      canonical: `/${lang}/${PATH}`,
      languages: { vi: `/vi/${PATH}`, en: `/en/${PATH}`, 'x-default': `/vi/${PATH}` }
    },
    openGraph: {
      type: 'website',
      url: `/${lang}/${PATH}`,
      title: t.meta.title,
      description: t.meta.description,
      siteName: branding.site_name || undefined,
      locale: L === 'vi' ? 'vi_VN' : 'en_US',
      images
    },
    twitter: { card: 'summary_large_image', title: t.meta.title, description: t.meta.description, images }
  }
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const { branding, t } = await load(lang)
  const base = (process.env.NEXTAUTH_URL || '').replace(/\/$/, '')
  const name = branding.site_name || undefined

  // Dữ liệu có cấu trúc cho Google: tổ chức, website, câu hỏi thường gặp (lấy đúng chữ đang hiện trên trang)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name,
        url: base || undefined,
        logo: branding.logo_url || undefined,
        email: branding.organization_email || undefined,
        telephone: branding.organization_phone || undefined,
        sameAs: (branding.social_links || []).map(s => s.url).filter(Boolean)
      },
      { '@type': 'WebSite', name, url: base || undefined, inLanguage: lang },
      {
        '@type': 'FAQPage',
        mainEntity: t.faq.list.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a }
        }))
      }
    ]
  }

  return (
    <>
      <script
        type='application/ld+json'

        // Chặn chuỗi "</script>" trong nội dung admin nhập
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <LandingV2 lang={lang} />
    </>
  )
}
