import { DICT, type LandingDict, type LandingLang } from './i18n'

/** Cờ công khai từ `get-settings` → `thanh_toan_hien_thi` (BE PaymentMethodController::congKhai). */
export type PayPublic = { bank: boolean; crypto: boolean; crypto_cho_vn: boolean }

export type PayShow = { bank: boolean; usdt: boolean }

/**
 * Luật y hệt màn nạp tiền phía BE: crypto hiện khi đang mở VÀ (khách nước ngoài HOẶC admin bật
 * "hiện cho khách VN"). Quốc gia lấy từ header CF-IPCountry; không biết (thiếu, XX, T1) → coi như VN.
 * BE chưa trả cờ (chưa deploy) → ngân hàng hiện, USDT ẩn (an toàn hơn là hứa cách nạp khách không dùng được).
 */
export function payShow(pay: PayPublic | null | undefined, country: string | null | undefined): PayShow {
  const c = String(country || '').trim().toUpperCase()
  const foreign = /^[A-Z]{2}$/.test(c) && !['XX', 'T1', 'VN'].includes(c)

  return {
    bank: pay?.bank ?? true,
    usdt: Boolean(pay?.crypto && (pay.crypto_cho_vn || foreign))
  }
}

/**
 * Bỏ chữ USDT khỏi bước "Nạp tiền" và câu FAQ thanh toán khi USDT không dùng được.
 * Chỉ thay khi chữ vẫn là mặc định — admin đã tự sửa câu FAQ thì giữ nguyên chữ của admin.
 */
export function withPay(t: LandingDict, L: LandingLang, show: PayShow): LandingDict {
  if (show.usdt) return t
  const d = DICT[L]

  // Bước nạp tiền: không sửa được ở admin → luôn là chữ mặc định.
  const steps = t.steps.list.map(s =>
    s.meta.includes('USDT') ? { ...s, p: d.noCrypto.step, meta: s.meta.filter(m => m !== 'USDT') } : s
  )

  // FAQ: chỉ thay câu trả lời còn y nguyên mặc định có nhắc USDT.
  const defaultPayAnswers = d.faq.list.map(([, a]) => a).filter(a => a.includes('USDT'))
  const list = t.faq.list.map(([q, a]) => [q, defaultPayAnswers.includes(a) ? d.noCrypto.faq : a] as [string, string])

  return { ...t, steps: { ...t.steps, list: steps }, faq: { ...t.faq, list } }
}
