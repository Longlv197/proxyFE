import type { Metadata } from 'next'

import { PartnerCard } from '@components/UI/PartnerCard'

import axiosInstance from '@/libs/axios'
import { localizePartner } from '@/utils/partnerI18n'

// Server component → không dùng được useTranslation, lấy chuỗi thẳng từ file locale
const LOCALES: Record<string, () => Promise<any>> = {
  vi: () => import('@/locales/vi.json'),
  en: () => import('@/locales/en.json'),
  cn: () => import('@/locales/cn.json'),
  ko: () => import('@/locales/ko.json'),
  ja: () => import('@/locales/ja.json')
}

async function getDict(lang: string) {
  const mod = await (LOCALES[lang] ?? LOCALES.vi)()
  const dict = mod.default ?? mod

  return dict.partnerPage ?? {}
}

async function getPartners() {
  try {
    const res = await axiosInstance.get('/get-partners')

    return res?.data?.data ?? []
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  const t = await getDict(lang)

  return { title: t.title ?? 'Đối tác' }
}

export default async function Partner({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const [rawPartners, t] = await Promise.all([getPartners(), getDict(lang)])

  // Tên, tiêu đề phụ, mô tả, banner theo ngôn ngữ trang (bản dịch → bản tiếng Việt)
  const partners = rawPartners.map((partner: any) => localizePartner(partner, lang))

  return (
    <>
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
        {partners.map((partner: any) => (
          <PartnerCard
            key={partner.id}
            visitLabel={t.visit}
            partner={{
              id: partner.id,
              name: partner.name,
              subtitle: partner.subtitle || '',

              // Dữ liệu cũ có thể lưu description dạng chuỗi → chuẩn hoá về mảng
              description: Array.isArray(partner.description)
                ? partner.description
                : partner.description
                  ? [String(partner.description)]
                  : [],
              logoUrl: partner.logo_url || '',
              link: partner.link || '',
              title: partner.name
            }}
          />
        ))}
        {partners.length === 0 && <div className='col-span-3 text-center text-gray-500 py-10'>{t.empty}</div>}
      </div>
    </>
  )
}
