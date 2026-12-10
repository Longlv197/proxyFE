// Nội dung Landing v2 admin sửa được (Cài đặt site → Landing Page → Landing v2).
// Lưu ở setting `landing_v2` = { vi: { 'hero:h1': '...' }, en: {...} }. Khoá = đường dẫn trong từ điển
// i18n.ts, nối bằng ':' (không dùng '.' vì Laravel validate coi '.' là cấp lồng).
// Ô trống / không có khoá = dùng chữ mặc định trong i18n.ts. Thêm ô mới: chỉ cần thêm vào CONTENT_GROUPS
// (BE không cần sửa — BE chỉ kiểm tra hình dạng + độ dài).

import { LOCATIONS } from './data'
import { DICT, type LandingDict, type LandingLang } from './i18n'

export type ContentValue = string | string[] | [string, string][]

export type LandingV2Content = Partial<Record<LandingLang, Record<string, ContentValue>>>

export type FieldKind = 'text' | 'textarea' | 'list' | 'pairs'

export type ContentField = {
  key: string
  label: string
  kind?: FieldKind
  hint?: string

  /** kind 'pairs': tên 2 ô của mỗi dòng, ô thứ 2 nhiều dòng không, số dòng tối đa */
  pair?: { a: string; b: string; longB?: boolean; max: number; addLabel: string }
}

export type ContentGroup = { id: string; title: string; desc?: string; parentOnly?: boolean; fields: ContentField[] }

const head = (prefix: string, withP = true): ContentField[] => [
  { key: `${prefix}:kicker`, label: 'Nhãn nhỏ phía trên' },
  { key: `${prefix}:h2`, label: 'Tiêu đề' },
  ...(withP ? [{ key: `${prefix}:p`, label: 'Mô tả', kind: 'textarea' as const }] : [])
]

export const CONTENT_GROUPS: ContentGroup[] = [
  {
    id: 'seo',
    title: 'SEO (Google, chia sẻ Facebook/Zalo)',
    desc: 'Tiêu đề và mô tả hiện trên kết quả Google. Tên site tự thêm vào cuối tiêu đề.',
    fields: [
      { key: 'meta:title', label: 'Tiêu đề trang', hint: 'Nên 50–60 ký tự, có từ khoá chính (vd "mua proxy tĩnh").' },
      { key: 'meta:description', label: 'Mô tả trang', kind: 'textarea', hint: 'Nên 140–160 ký tự.' }
    ]
  },
  {
    id: 'promo',
    title: 'Thanh thông báo trên cùng',
    desc: 'Để trống chữ = ẩn thanh.',
    fields: [
      { key: 'promo:text', label: 'Nội dung', hint: 'Vd: Giảm 20% đơn đầu với mã WELCOME.' },
      { key: 'promo:link', label: 'Chữ của link (tuỳ chọn)', hint: 'Vd: Mua ngay' },
      { key: 'promo:href', label: 'Link tới', hint: 'Trang trong site: /proxy-tinh · Trang ngoài: https://…' }
    ]
  },
  {
    id: 'hero',
    title: 'Hero (đầu trang)',
    desc: 'Phần đầu tiên khách nhìn thấy.',
    fields: [
      { key: 'hero:protocols', label: 'Dòng nhỏ trên tiêu đề' },
      { key: 'hero:h1', label: 'Tiêu đề — phần thường' },
      { key: 'hero:h1Em', label: 'Tiêu đề — phần tô màu', hint: 'Hiện ngay sau phần thường, được tô màu nhấn.' },
      { key: 'hero:sub', label: 'Mô tả dưới tiêu đề', kind: 'textarea' },
      { key: 'hero:see', label: 'Nút chính (xem gói)' },
      { key: 'hero:check', label: 'Nút phụ (kiểm tra proxy)' },
      {
        key: 'hero:stats',
        label: 'Dải số liệu dưới hero',
        kind: 'pairs',
        hint: 'Nên đủ 4 dòng cho cân. Đang là số mẫu — thay bằng số thật.',
        pair: { a: 'Con số', b: 'Mô tả', max: 4, addLabel: 'Thêm số liệu' }
      }
    ]
  },
  { id: 'products', title: 'Sản phẩm', fields: head('products') },
  {
    id: 'prices',
    title: 'Bảng giá theo thời hạn',
    desc: 'Giá lấy tự động từ bảng giá sản phẩm.',
    fields: [...head('prices'), { key: 'prices:note', label: 'Ghi chú dưới bảng', kind: 'textarea' }]
  },
  {
    id: 'check',
    title: 'Kiểm tra proxy',
    fields: [
      ...head('check'),
      { key: 'check:points', label: 'Các ý nổi bật', kind: 'list', hint: 'Mỗi dòng một ý.' }
    ]
  },
  { id: 'features', title: 'Tính năng', fields: head('features') },
  {
    id: 'useCases',
    title: 'Dùng cho công việc & tích hợp',
    fields: [
      { key: 'useCases:title', label: 'Tiêu đề dải công việc' },
      { key: 'useCases:list', label: 'Danh sách công việc', kind: 'list', hint: 'Mỗi dòng một mục.' },
      { key: 'intg:title', label: 'Tiêu đề phần tích hợp phần mềm' }
    ]
  },
  {
    id: 'locations',
    title: 'Vị trí',
    fields: [
      ...head('locations'),
      ...LOCATIONS.map(l => ({
        key: `locations:countries:${l.code}:sub`,
        label: `${DICT.vi.locations.countries[l.code].name} — dòng mô tả`,
        hint: 'Vd: 12.000+ IP · Viettel, VNPT'
      }))
    ]
  },
  { id: 'steps', title: 'Cách mua', fields: head('steps') },
  { id: 'promises', title: 'Cam kết', fields: head('promises', false) },
  {
    id: 'reseller',
    title: 'Đại lý',
    parentOnly: true,
    fields: [...head('reseller'), { key: 'reseller:cta', label: 'Nút đăng ký' }]
  },
  {
    id: 'reviews',
    title: 'Đánh giá khách hàng',
    desc: 'Chưa nhập đánh giá = ẩn cả mục. Chỉ nên dùng đánh giá thật.',
    fields: [
      { key: 'reviews:kicker', label: 'Nhãn nhỏ phía trên' },
      { key: 'reviews:h2', label: 'Tiêu đề' },
      {
        key: 'reviews:list',
        label: 'Các đánh giá',
        kind: 'pairs',
        pair: { a: 'Người đánh giá', b: 'Nội dung', longB: true, max: 9, addLabel: 'Thêm đánh giá' }
      }
    ]
  },
  {
    id: 'faq',
    title: 'Hỏi đáp',
    fields: [
      ...head('faq'),
      {
        key: 'faq:list',
        label: 'Câu hỏi & trả lời',
        kind: 'pairs',
        hint: 'Có nhập thì thay toàn bộ danh sách mặc định.',
        pair: { a: 'Câu hỏi', b: 'Trả lời', longB: true, max: 20, addLabel: 'Thêm câu hỏi' }
      }
    ]
  },
  {
    id: 'footer',
    title: 'Thanh toán, chân trang, thanh mua (mobile)',
    fields: [
      { key: 'pay:title', label: 'Tiêu đề phương thức thanh toán' },
      { key: 'footer:about', label: 'Giới thiệu ở chân trang', kind: 'textarea' },
      { key: 'footer:support247', label: 'Dòng hỗ trợ cuối trang' },
      { key: 'mbar:fallback', label: 'Thanh mua mobile — chữ khi chưa chọn gói' },
      { key: 'mbar:buy', label: 'Thanh mua mobile — nút mua' }
    ]
  }
]

export const CONTENT_FIELDS: ContentField[] = CONTENT_GROUPS.flatMap(g => g.fields)

const FIELD_BY_KEY = new Map(CONTENT_FIELDS.map(f => [f.key, f]))

/** Chữ mặc định của 1 ô (để làm placeholder trong admin). */
export function getDefault(dict: LandingDict, key: string): unknown {
  return key.split(':').reduce<any>((o, k) => (o == null ? undefined : o[k]), dict)
}

/** Chuẩn hoá giá trị: trả undefined nếu rỗng / sai hình dạng → dùng mặc định. */
export function cleanValue(kind: FieldKind = 'text', v: unknown): ContentValue | undefined {
  if (kind === 'text' || kind === 'textarea') {
    return typeof v === 'string' && v.trim() ? v.trim() : undefined
  }

  if (!Array.isArray(v)) return undefined

  if (kind === 'list') {
    const list = v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim())

    return list.length ? list : undefined
  }

  const pairs = v
    .filter((x): x is [string, string] => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string')
    .map(([q, a]) => [q.trim(), a.trim()] as [string, string])
    .filter(([q, a]) => q && a)

  return pairs.length ? pairs : undefined
}

/** Bỏ ô rỗng + khoá lạ trước khi lưu. */
export function cleanContent(content: LandingV2Content | null | undefined): LandingV2Content {
  const out: LandingV2Content = {}

  for (const lang of ['vi', 'en'] as LandingLang[]) {
    const src = content?.[lang]

    if (!src) continue
    const kept: Record<string, ContentValue> = {}

    for (const [k, v] of Object.entries(src)) {
      const f = FIELD_BY_KEY.get(k)
      const c = f && cleanValue(f.kind, v)

      if (c !== undefined) kept[k] = c
    }

    if (Object.keys(kept).length) out[lang] = kept
  }

  return out
}

/** Ghép nội dung admin vào từ điển (copy nông theo đường dẫn — giữ nguyên các hàm trong từ điển). */
export function applyContent(dict: LandingDict, overrides?: Record<string, ContentValue> | null): LandingDict {
  if (!overrides) return dict
  let out: any = dict

  for (const [key, raw] of Object.entries(overrides)) {
    const f = FIELD_BY_KEY.get(key)
    const value = f && cleanValue(f.kind, raw)

    if (value === undefined) continue

    const path = key.split(':')

    const set = (node: any, i: number): any => {
      if (i === path.length) return value
      if (node == null || typeof node !== 'object') return node

      return { ...node, [path[i]]: set(node[path[i]], i + 1) }
    }

    out = set(out, 0)
  }

  return out as LandingDict
}

/** Khoá sessionStorage để admin xem trước nội dung chưa lưu. */
export const PREVIEW_KEY = 'landing_v2_preview'
