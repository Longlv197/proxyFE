import { fixCountryCode } from '@/configs/tagConfig'

export function productCountryCodes(product: any): string[] {
  const column = product.country || product.country_code || ''
  const codes = new Set<string>()
  const normalize = (value: unknown) => {
    const raw = fixCountryCode(String(value ?? '').trim()).toUpperCase()
    const code = raw === 'UK' ? 'GB' : raw
    return /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : ''
  }
  for (const value of Array.isArray(column) ? column : String(column).split(',')) {
    const code = normalize(value)
    if (code) codes.add(code)
  }
  if (codes.size) return [...codes]

  const fields = [...(product.metadata?.custom_fields || []), ...(product.custom_fields || [])]
  const optionCodes = new Set<string>()

  for (const field of fields) {
    const isCountry = field.source === 'api_countries' || field.display_type === 'country_flag' || ['country', 'country_code'].includes(field.key || field.param)
    const options = [...(field.options || []), ...Object.values(field.options_by_parent || {}).flat()]
    for (const option of options as any[]) {
      const candidates = [option.flag, option.values?.country, ...(isCountry ? [option.provider_value, option.value, option.key] : [])]
      const code = candidates.map(normalize).find(Boolean)
      if (code) optionCodes.add(code)
    }
  }

  return [...optionCodes]
}
