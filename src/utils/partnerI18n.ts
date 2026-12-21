import { PRODUCT_TRANSLATION_LOCALES } from '@/utils/productTranslations'

/** Ngôn ngữ có bản dịch đối tác riêng — tiếng Việt là bản mặc định (cột gốc). Dùng chung danh sách với sản phẩm. */
export const PARTNER_TRANSLATION_LOCALES = PRODUCT_TRANSLATION_LOCALES

/** BE trả `i18n` (Partner::getI18nAttribute): chỉ có ngôn ngữ/trường đã nhập. */
export interface PartnerI18nEntry {
  name?: string
  subtitle?: string
  description?: string[]
  logo_url?: string
  logo_landing_url?: string
}

type LocalizablePartner = {
  name: string
  subtitle?: string | null
  description?: string[] | null
  logo_url?: string | null
  logo_landing_url?: string | null
  logo_non_vi_url?: string | null
  i18n?: Record<string, PartnerI18nEntry> | null
}

/**
 * Nội dung đối tác theo ngôn ngữ đang xem. Trường nào chưa dịch → dùng bản tiếng Việt.
 * Banner header ngôn ngữ khác: bản dịch → `logo_non_vi_url` (banner chung kiểu cũ) → banner mặc định.
 */
export function localizePartner<T extends LocalizablePartner>(partner: T, locale: string): T {
  if (!locale || locale === 'vi') return partner

  const tr = partner.i18n?.[locale] ?? {}

  return {
    ...partner,
    name: tr.name || partner.name,
    subtitle: tr.subtitle || partner.subtitle,
    description: tr.description?.length ? tr.description : partner.description,
    logo_url: tr.logo_url || partner.logo_non_vi_url || partner.logo_url,
    logo_landing_url: tr.logo_landing_url || partner.logo_landing_url
  }
}
