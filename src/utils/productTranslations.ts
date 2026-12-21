export const PRODUCT_TRANSLATION_LOCALES = [
  { code: 'en', label: 'English' },
  { code: 'ko', label: '한국어' },
  { code: 'ja', label: '日本語' },
  { code: 'cn', label: '中文' }
] as const

export type ProductTranslations = Partial<Record<string, { name?: string; note?: string }>>

export function readProductTranslations(metadata: unknown): ProductTranslations {
  let parsed = metadata

  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      return {}
    }
  }

  if (!parsed || typeof parsed !== 'object' || !('product_i18n' in parsed)) return {}
  const translations = parsed.product_i18n as ProductTranslations | undefined


return translations && typeof translations === 'object' ? cleanProductTranslations(translations) : {}
}

export function cleanProductTranslations(translations: ProductTranslations): ProductTranslations {
  return Object.fromEntries(
    PRODUCT_TRANSLATION_LOCALES.flatMap(({ code }) => {
      const entry = translations[code]
      const name = typeof entry?.name === 'string' ? entry.name.trim() : ''
      const note = typeof entry?.note === 'string' ? entry.note.trim() : ''


return name || note ? [[code, { ...(name ? { name } : {}), ...(note ? { note } : {}) }]] : []
    })
  )
}

export function localizedProductCopy(
  product: { name?: string; title?: string; code?: string; note?: string; metadata?: unknown },
  locale: string
) {
  const translations = readProductTranslations(product.metadata)
  const translation = locale === 'vi' ? undefined : translations[locale]
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }


return {
    name: translation?.name?.trim() || product.name || product.title || product.code || '',
    note: translation?.note?.trim()
      ? translation.note.replace(/[&<>"']/g, char => entities[char]).replace(/\r?\n/g, '<br />')
      : product.note || ''
  }
}
