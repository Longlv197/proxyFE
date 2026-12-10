// Giá thật cho Landing v2 — tính từ API công khai `/get-proxy-static` + `/get-proxy-rotating`
// (cùng nguồn với trang mua /proxy-tinh, /proxy-xoay; khách đã đăng nhập nhận giá riêng của họ).
//
// Cách quy giá về "từ X / IP / ngày" giống ProxyCard (components/proxy-card/ProxyCard.tsx):
//  - per_unit : price_per_unit (theo time_unit; tháng → chia 30)
//  - fixed    : mốc rẻ nhất trong price_by_duration, value / số ngày của mốc
//  - bán theo GB (custom field `price_driver` type number, đơn vị GB): unit_price / GB
// Khác ProxyCard: KHÔNG tính giá sỉ (quantity_tiers) — landing hiện giá mua lẻ 1 IP cho khỏi gây hiểu nhầm.

import { shouldHideByTag } from '@/configs/tagConfig'

import type { ProductKey } from './data'
import type { LandingDict } from './i18n'

type Plan = Record<string, any>

export type GroupSummary = {

  /** Giá thấp nhất (VNĐ) — theo IP/ngày, hoặc theo GB nếu `perGb`. */
  min: number
  perGb: boolean
  count: number
  protocols: string[]
  auths: string[]

  /** Các mốc thời hạn (ngày) của gói giá cố định. */
  days: number[]

  /** Có gói cho khách tự chọn số ngày (per_unit). */
  flexibleDays: boolean
  countries: string[]
  kinds: string[]
  ipVersions: string[]
  unlimited: boolean
}

export type PriceSummary = Partial<Record<ProductKey, GroupSummary>>

const fieldsOf = (pl: Plan): any[] => {
  const top = Array.isArray(pl.custom_fields) ? pl.custom_fields : []
  const meta = Array.isArray(pl.metadata?.custom_fields) ? pl.metadata.custom_fields : []

  return [...top, ...meta]
}

/** Ô nhập số quyết định giá theo GB — khớp `laONhapSo` của CheckoutModal. */
const gbDriver = (pl: Plan) =>
  fieldsOf(pl).find(
    f =>
      f?.type === 'number' &&
      f?.price_driver &&
      Number(f?.unit_price) > 0 &&
      String(f?.unit || '').toUpperCase() === 'GB'
  )

/** Xếp sản phẩm vào 4 nhóm của landing. type '0' = tĩnh, '1' = xoay. */
export const groupOf = (pl: Plan): ProductKey => {
  if (String(pl.type) === '1') return gbDriver(pl) ? 'res-gb' : 'rotate'

  return pl.proxy_type === 'residential' ? 'res-ip' : 'static'
}

/** Giá lẻ thấp nhất của 1 sản phẩm (VNĐ / IP / ngày, hoặc / GB). 0 = không xác định. */
const minPriceOf = (pl: Plan): number => {
  const gb = gbDriver(pl)

  if (gb) return Number(gb.unit_price) || 0

  if (pl.pricing_mode === 'per_unit') {
    const base = Number(pl.price_per_unit) || 0

    return pl.time_unit === 'month' ? base / 30 : base
  }

  const opts = Array.isArray(pl.price_by_duration) ? pl.price_by_duration : []
  let min = Infinity

  opts.forEach((o: any) => {
    const days = parseInt(o?.key) || 1
    const v = Number(o?.value) || 0

    if (v > 0 && v / days < min) min = v / days
  })

  if (min !== Infinity) return min

  return Number(pl.price) || 0
}

const splitCountries = (pl: Plan): string[] => {
  const list = String(pl.country || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean)

  // Sản phẩm GB khai quốc gia trong lựa chọn "Vị trí" (options có flag)
  fieldsOf(pl).forEach(f => {
    if (Array.isArray(f?.options)) f.options.forEach((o: any) => o?.flag && list.push(String(o.flag).toLowerCase()))
  })

  return list
}

export function summarize(plans: Plan[]): PriceSummary {
  const out: PriceSummary = {}

  plans.forEach(pl => {
    if (!pl || pl.is_purchasable === false || shouldHideByTag(pl.tag)) return
    const price = minPriceOf(pl)

    if (!(price > 0)) return

    const key = groupOf(pl)

    const g = (out[key] ??= {
      min: Infinity,
      perGb: key === 'res-gb',
      count: 0,
      protocols: [],
      auths: [],
      days: [],
      flexibleDays: false,
      countries: [],
      kinds: [],
      ipVersions: [],
      unlimited: true
    })

    const add = (arr: string[], v?: string | null) => v && !arr.includes(v) && arr.push(v)

    g.min = Math.min(g.min, price)
    g.count++
    ;(Array.isArray(pl.protocols) ? pl.protocols : []).forEach((x: string) => add(g.protocols, String(x).toLowerCase()))
    add(g.auths, pl.auth_type)
    add(g.kinds, pl.proxy_type)
    add(g.ipVersions, /6/.test(String(pl.ip_version)) ? 'ipv6' : 'ipv4')
    splitCountries(pl).forEach(c => add(g.countries, c))

    if (pl.pricing_mode === 'per_unit') g.flexibleDays = true
    ;(Array.isArray(pl.price_by_duration) ? pl.price_by_duration : []).forEach((o: any) => {
      const d = parseInt(o?.key)

      if (d > 0 && !g.days.includes(d)) g.days.push(d)
    })
    if (key !== 'res-gb' && pl.bandwidth !== 'unlimited') g.unlimited = false
  })

  Object.values(out).forEach(g => {
    if (!g) return
    g.min = Math.round(g.min)
    g.days.sort((a, b) => a - b)
  })

  return out
}

// ---- Nhãn hiển thị ----

export const protocolsLabel = (g: GroupSummary) =>
  g.protocols.length ? g.protocols.map(x => (x === 'socks5' ? 'SOCKS5' : x.toUpperCase())).join(' · ') : '—'

export const authLabel = (g: GroupSummary) => {
  const m: Record<string, string[]> = {
    userpass: ['user:pass'],
    ip_whitelist: ['IP whitelist'],
    both: ['user:pass', 'IP whitelist']
  }

  const list = [...new Set(g.auths.flatMap(a => m[a] || [a]))]

  return list.length ? list.join(' · ') : '—'
}

export const daysLabel = (g: GroupSummary, L: LandingDict['pricing']) => {
  if (g.flexibleDays) return L.flexibleDays
  if (!g.days.length) return '—'

  return L.days(g.days.join(' · '))
}

export const countriesLabel = (g: GroupSummary, L: LandingDict['pricing']) => {
  const n = g.countries.length

  if (!n) return L.byPackage
  const hasVn = g.countries.includes('vn')

  if (n === 1) return hasVn ? L.vietnam : L.oneCountry

  return hasVn ? L.vnPlus(n - 1) : L.countries(n)
}

export const kindsLabel = (g: GroupSummary) => {
  const m: Record<string, string> = {
    datacenter: 'Datacenter',
    residential: 'Residential',
    mobile: 'Mobile',
    isp: 'ISP'
  }

  return g.kinds.map(k => m[k] || k)
}

// ---- Bảng giá theo thời hạn (mục #pricing) ----

/** Các cột thời hạn hiện trên landing (ngày). */
export const PRICE_DAYS = [1, 7, 30] as const

export type DurationCell = {

  /** Tổng tiền cả kỳ cho 1 proxy (VNĐ) — rẻ nhất trong nhóm */
  v: number

  /** % giảm so với giá 1 ngày × số ngày của CHÍNH gói đó (làm tròn xuống). Không có = không so được / giảm < 5%. */
  off?: number
}

export type DurationPrices = Partial<Record<ProductKey, Partial<Record<number, DurationCell>>>>

const UNIT_DAYS: Record<string, number> = { day: 1, week: 7, month: 30 }

/**
 * Giá lẻ thấp nhất cho 1 proxy theo từng thời hạn trong PRICE_DAYS (VNĐ, tổng tiền cả kỳ).
 *  - fixed   : mốc price_by_duration có key = số ngày
 *  - per_unit: price_per_unit × số đơn vị — chỉ khi số ngày chia hết cho đơn vị (gói tháng không bán 1 ngày)
 * Nhãn giảm giá chỉ tính TRONG CÙNG GÓI (gói fixed có cả mốc 1 ngày) — không lấy giá 1 ngày của gói này
 * so với giá 30 ngày của gói khác (sẽ thổi phồng %). per_unit giá tuyến tính → không có nhãn.
 * Sản phẩm theo GB không nằm ở đây (dùng summary.min / GB).
 */
export function durationPrices(plans: Plan[]): DurationPrices {
  const out: DurationPrices = {}

  plans.forEach(pl => {
    if (!pl || pl.is_purchasable === false || shouldHideByTag(pl.tag) || gbDriver(pl)) return
    const key = groupOf(pl)
    const row = (out[key] ??= {})

    const put = (d: number, v: number, oneDay?: number) => {
      if (!(v > 0)) return
      const cur = row[d]

      if (cur && cur.v <= v) return
      const off = oneDay && d > 1 ? Math.floor((1 - v / (oneDay * d)) * 100) : 0

      row[d] = { v: Math.round(v), off: off >= 5 ? off : undefined }
    }

    if (pl.pricing_mode === 'per_unit') {
      const base = Number(pl.price_per_unit) || 0
      const unit = UNIT_DAYS[pl.time_unit] || 1

      PRICE_DAYS.forEach(d => d % unit === 0 && put(d, (base * d) / unit))

      return
    }

    const opts: any[] = Array.isArray(pl.price_by_duration) ? pl.price_by_duration : []
    const oneDay = Number(opts.find(o => parseInt(o?.key) === 1)?.value) || 0

    opts.forEach(o => {
      const d = parseInt(o?.key)

      if ((PRICE_DAYS as readonly number[]).includes(d)) put(d, Number(o?.value) || 0, oneDay)
    })
  })

  return out
}
