'use client'

import React, { useRef, useState, useEffect } from 'react'

import { X, ShoppingCart, Loader, AlertTriangle, Tag, Clock, CheckCircle } from 'lucide-react'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useDispatch, useSelector } from 'react-redux'
import { purchaseText, purchaseFieldLabel } from '@/utils/purchaseI18n'
import { useParams, useRouter } from 'next/navigation'

import { resolveCountryLabel } from '@/utils/countryI18n'

import QuantityControl from '@components/form/input-quantity/QuantityControl'
import { FIELD_TYPE_COMBO, PRICE_QUANTITY_MODE } from '@/constants/proxyConfig'
import ProtocolSelector from '@components/form/protocol-selector/ProtocolSelector'
import { setBalance } from '@/store/userSlice'
import type { AppDispatch, RootState } from '@/store'
import useAxiosAuth from '@/hocs/useAxiosAuth'
import { useValidateVoucher } from '@/hooks/apis/useVouchers'
import { useTienTe } from '@/app/contexts/TienTeContext'

import './styles.css'

export interface PriceOption {
  key: string
  label: string
  price: number
  unit?: string  // Phase 2: 'day' | 'week' | 'month' | 'quarter' | 'year' | 'half_day' | 'custom'
  qty?: number   // Phase 2: số đơn vị (vd 3 tháng)
}

// Format label đẹp cho user theo unit + qty (vd '3 tháng', '1 quý', '1 năm')
// Fallback: 'X ngày' nếu không có unit
const UNIT_LABELS: Record<string, string> = {
  half_day: 'nửa ngày',
  day: 'ngày',
  week: 'tuần',
  month: 'tháng',
  quarter: 'quý',
  year: 'năm',
}

export function formatDurationLabel(opt: PriceOption, locale = 'vi'): string {
  if (locale !== 'vi') {
    if (opt.unit && UNIT_LABELS[opt.unit] && opt.qty) {
      const unit = opt.unit === 'half_day' ? 'half day' : opt.unit
      return `${opt.qty} ${unit}${opt.qty === 1 ? '' : 's'}`
    }
    if (opt.label) {
      const translated = purchaseText(locale, opt.label)
      if (translated !== opt.label) return translated
      return opt.label.replace(/^(\d+) (ngày|tháng)$/, (_, qty, unit) =>
        `${qty} ${unit === 'tháng' ? 'month' : 'day'}${Number(qty) === 1 ? '' : 's'}`
      )
    }
    return `${opt.key} days`
  }
  if (opt.unit && UNIT_LABELS[opt.unit] && opt.qty) {
    return `${opt.qty} ${UNIT_LABELS[opt.unit]}`
  }

  // Fallback: dùng label cũ hoặc "X ngày"
  return opt.label || `${opt.key} ngày`
}

interface CheckoutModalProps {
  open: boolean
  onClose: () => void
  productName: string
  productType: 'static' | 'rotating'
  /** Discriminator chi tiết hơn productType — vd 'residential' → label "Residential V4". */
  kind?: string
  serviceTypeId: number
  priceOptions: PriceOption[]
  protocols: string[]
  ipVersion?: string
  proxyType?: string
  country?: string
  extraPayload?: Record<string, any>
  authType?: 'userpass' | 'ip_whitelist' | 'both' | null
  pricingMode?: 'fixed' | 'per_unit'
  timeUnit?: 'day' | 'month'
  pricePerUnit?: number
  allowCustomAuth?: boolean
  maxIps?: number
  /** Giới hạn số lượng từ SP (Proxyma residential: min=max=1). */
  minQuantity?: number
  maxQuantity?: number
  /** Residential: 'package' = giá cố định theo gói (total KHÔNG nhân số lượng). Mặc định 'multiply'. */
  priceQuantityMode?: 'multiply' | 'package'
  discountTiers?: Array<{ min: string; max: string; discount: string }>
  quantityTiers?: Array<{ min: string; max: string; discount?: string; price?: string }>
  customFields?: Array<{
    key: string
    param?: string
    label: string
    type: 'select' | 'text' | 'number' | 'combo'
    required?: boolean
    options?: Array<{ key?: string; value?: string; label: string; price?: number; flag?: string; values?: Record<string, string> }>
    default?: string
    source?: 'manual' | 'api_tariffs' | 'api_countries' | 'api_regions' | 'api_cities'
    depends_on?: string
    // Snapshot subset per parent value (admin cấu hình trước, KHÔNG fetch live)
    options_by_parent?: Record<string, Array<{ key?: string; value?: string; label: string }>>
    // Combo (Phase 2): components map sang param NCC
    components?: Array<{ key: string; param_name: string }>

    // Ô nhập số quyết định giá (bán theo GB — BE OptionPricingService): tiền = số nhập × unit_price
    price_driver?: boolean
    unit?: string
    min?: number
    max?: number
    step?: number
    unit_price?: number
  }>
}

type CheckoutField = NonNullable<CheckoutModalProps['customFields']>[number]

/** Ô nhập số quyết định giá (bán theo GB): type=number + có giá 1 đơn vị — khớp BE `laONhapSo`. */
const laONhapSo = (f?: CheckoutField | null): boolean =>
  !!f && f.type === 'number' && !!f.price_driver && Number(f.unit_price) > 0

/** Khoảng/bước của ô số — mặc định khớp BE `soHopLe` (bước 1, min = bước). */
const khoangONhapSo = (f: CheckoutField) => {
  const step = Number(f.step) > 0 ? Number(f.step) : 1
  const min = f.min !== undefined && f.min !== null && !isNaN(Number(f.min)) ? Number(f.min) : step
  const max = Number(f.max) > 0 ? Number(f.max) : null

  return { step, min, max }
}

/** Số hợp lệ hay null — cùng luật với BE để FE không hiện giá mà BE lại chặn. */
const soHopLe = (f: CheckoutField, v: any): number | null => {
  if (v === '' || v === null || v === undefined || isNaN(Number(v))) return null
  const n = Number(v)
  const { step, min, max } = khoangONhapSo(f)

  if (n <= 0 || n < min || (max !== null && n > max)) return null
  const k = n / step

  return Math.abs(k - Math.round(k)) > 1e-6 ? null : n
}

const loiONhapSo = (f: CheckoutField, locale = 'vi') => {
  const { step, min, max } = khoangONhapSo(f)

  if (locale !== 'vi') return `${purchaseFieldLabel(locale, f)} must be ${max !== null ? `between ${min} and ${max}` : `at least ${min}`}${step !== 1 ? ` (step ${step})` : ''} ${f.unit || ''}`.trim() + '.'

  return `${f.label} phải ${max !== null ? `từ ${min} đến ${max}` : `từ ${min} trở lên`}${step !== 1 ? `, bước ${step}` : ''} ${f.unit || ''}`.trim() + '.'
}

// Dropdown tuỳ biến cho combo nhiều gói (hiển thị cờ + tên trong list, cuộn được, đóng khi click ngoài)
function ComboDropdown({ options, value, onSelect, locale }: {
  locale: string
  options: Array<{ key?: string; label: string; flag?: string }>
  value: string
  onSelect: (key: string) => void
}) {
  const [open, setOpen] = useState(false)
  const sel = options.find(o => (o.key || '') === value)
  return (
    <div style={{ position: 'relative' }}>
      <div onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', border: '1px solid #cbd5e1', borderRadius: 8, padding: '9px 12px', background: '#fff' }}>
        {sel?.flag && <img src={`https://flagcdn.com/w20/${sel.flag}.png`} alt='' style={{ width: 20, height: 14, objectFit: 'cover', borderRadius: 2, flexShrink: 0 }} />}
        <span style={{ fontSize: 13, color: sel ? '#1e293b' : '#94a3b8' }}>{sel?.label || purchaseText(locale, 'Chọn...')}</span>
        <span style={{ marginLeft: 'auto', color: '#94a3b8', fontSize: 12 }}>▾</span>
      </div>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 10 }} />
          <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 11, maxHeight: 240, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
            {options.map((o) => {
              const k = o.key || ''
              const active = k === value
              return (
                <div key={k} onClick={() => { onSelect(k); setOpen(false) }}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', cursor: 'pointer', background: active ? '#eef2ff' : '#fff', fontSize: 13, fontWeight: active ? 600 : 400 }}>
                  {o.flag && <img src={`https://flagcdn.com/w20/${o.flag}.png`} alt='' style={{ width: 20, height: 14, objectFit: 'cover', borderRadius: 2, flexShrink: 0 }} />}
                  <span>{o.label}</span>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  onClose,
  productName,
  productType,
  kind,
  serviceTypeId,
  priceOptions,
  protocols,
  ipVersion,
  proxyType,
  country,
  extraPayload,
  authType,
  pricingMode = 'fixed',
  timeUnit = 'day',
  pricePerUnit = 0,
  allowCustomAuth = false,
  maxIps = 1,
  minQuantity = 1,
  // 100 = đúng mặc định BE dùng khi sản phẩm không khai trần (QuantityLimitService::DEFAULT_MAX).
  // Trước để 9999: caller nào quên truyền là khách gõ được 9999 rồi BE mới trả 422 — lệch 100 lần.
  maxQuantity = 100,
  priceQuantityMode = 'multiply',
  discountTiers = [],
  quantityTiers = [],
  customFields
}) => {
  const [selectedDuration, setSelectedDuration] = useState(priceOptions[0]?.key || '1')
  const [customDuration, setCustomDuration] = useState(1)
  const [selectedProtocol, setSelectedProtocol] = useState(protocols[0] || 'http')
  const [quantity, setQuantity] = useState(Math.max(1, minQuantity))
  const [discountCode, setDiscountCode] = useState('')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [voucherFeedback, setVoucherFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [purchaseSuccess, setPurchaseSuccess] = useState(false)
  const [apiError, setApiError] = useState('')
  const [showTopBanner, setShowTopBanner] = useState(false)
  const [authMethod, setAuthMethod] = useState<'userpass' | 'ip_whitelist'>('userpass')
  const [customUser, setCustomUser] = useState('')
  const [customPass, setCustomPass] = useState('')
  const [allowIp, setAllowIp] = useState('')
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({})

  // Cascade reset: khi parent thay đổi → reset child + grandchild values
  const setFieldValue = (key: string, value: string) => {
    setCustomFieldValues(prev => {
      const next = { ...prev, [key]: value }
      customFields?.forEach(f => {
        if (f.depends_on === key) {
          const childKey = f.key || f.param || ''

          delete next[childKey]

          // Ô con có mặc định (VD proxy ISP: Quốc gia = Any) và mặc định có trong danh sách của lựa chọn
          // cha mới → đặt lại mặc định, khỏi bắt khách chọn lại (để trống thì BE báo thiếu trường bắt buộc).
          const childOpts = f.options_by_parent?.[value] || []

          if (f.default && childOpts.some(o => (o.key || o.value) === f.default)) next[childKey] = f.default
          customFields?.forEach(g => {
            if (g.depends_on === (f.key || f.param || '')) {
              delete next[g.key || g.param || '']
            }
          })
        }
      })
      return next
    })
  }

  // Search filter local cho mỗi field (region/city) — pill grid với search inline
  const [fieldSearch, setFieldSearch] = useState<Record<string, string>>({})

  // Locale từ Next.js [lang] dynamic segment (vi/en/ko/ja/cn). Default 'vi'.
  const params = useParams<{ lang?: string }>()
  const locale = (params?.lang as string) || 'vi'
  const tr = (text: string) => purchaseText(locale, text)

  // Resolve label theo locale: nếu opt là country (có flag/key match ISO) → dùng dictionary.
  // Else fallback opt.label_i18n[locale] (Phase 1b) → opt.label gốc.
  const resolveLabel = React.useCallback((opt: any, isCountry: boolean): string => {
    if (isCountry) {
      const code = (opt.flag || opt.values?.country || opt.key || opt.value || '').toString()

      return resolveCountryLabel(code, locale, opt.label)
    }
    if (opt.label_i18n && typeof opt.label_i18n === 'object') {
      return opt.label_i18n[locale] || (locale !== 'vi' && opt.label_i18n.en) || purchaseText(locale, opt.label)
    }

    return purchaseText(locale, opt.label)
  }, [locale])

  // Hiện auth options nếu sản phẩm hỗ trợ
  const showAuthOptions = authType === 'both'
  const showUserPassFields = authType === 'userpass' || authType === 'both'
  const showIpField = authType === 'ip_whitelist' || (authType === 'both' && authMethod === 'ip_whitelist')

  const dispatch = useDispatch<AppDispatch>()
  const queryClient = useQueryClient()
  const axiosAuth = useAxiosAuth()
  const router = useRouter()
  const { sodu } = useSelector((state: RootState) => state.user)
  const { tienTe, hien } = useTienTe()
  const isSubmitting = useRef(false)

  // Reset state khi options thay đổi (product khác)
  useEffect(() => {
    setSelectedDuration(priceOptions[0]?.key || '1')
    setSelectedProtocol(protocols[0] || 'http')
    setQuantity(1)
    setDiscountCode('')
    setPurchaseSuccess(false)
    setShowTopBanner(false)
    setCustomUser('')
    setCustomPass('')
    setAllowIp('')
    setAuthMethod('userpass')
    // Init custom field defaults
    const defaults: Record<string, string> = {}
    customFields?.forEach(field => {
      const fieldKey = field.key || field.param || ''
      if (field.default && fieldKey) defaults[fieldKey] = field.default
    })
    setCustomFieldValues(defaults)
    isSubmitting.current = false
  }, [priceOptions, protocols, customFields])

  // Reset success state khi modal mở lại
  useEffect(() => {
    if (open) {
      setPurchaseSuccess(false)
      setApiError('')
      setShowTopBanner(false)
      isSubmitting.current = false
    }
  }, [open])

  const isPerUnit = pricingMode === 'per_unit'
  const selectedOption = priceOptions.find(p => p.key === selectedDuration) || priceOptions[0]

  // Per_unit: tìm discount tier theo khoảng ngày
  const activeDiscount =
    isPerUnit && discountTiers.length > 0
      ? discountTiers.find(t => {
          const min = parseInt(t.min) || 0
          const max = parseInt(t.max) || Infinity

          return customDuration >= min && customDuration <= max
        })
      : null
  const discountPct = parseInt(activeDiscount?.discount || '0') || 0
  const effectivePricePerUnit = discountPct > 0 ? Math.round(pricePerUnit * (1 - discountPct / 100)) : pricePerUnit
  const fullPriceTotal = pricePerUnit * customDuration

  // Quantity discount — per_unit mode
  const activeQtyTier =
    quantityTiers.length > 0
      ? quantityTiers.find(t => {
          const min = parseInt(t.min) || 0
          const max = parseInt(t.max) || Infinity
          return quantity >= min && quantity <= max
        })
      : null
  const qtyDiscountPct = parseFloat(activeQtyTier?.discount || '0') || 0
  const qtyFixedPrice = activeQtyTier?.price ? parseInt(activeQtyTier.price) : 0
  const priceAfterQtyDiscount =
    qtyFixedPrice > 0
      ? qtyFixedPrice
      : qtyDiscountPct > 0
        ? Math.round(effectivePricePerUnit * (1 - qtyDiscountPct / 100))
        : effectivePricePerUnit

  // Fixed mode: quantity tiers nhúng trong price option
  const fixedQtyTiers = !isPerUnit && selectedOption ? (selectedOption as any).quantity_tiers || [] : []
  const activeFixedQtyTier =
    fixedQtyTiers.length > 0
      ? fixedQtyTiers.find((t: any) => {
          const min = parseInt(t.min) || 0
          const max = parseInt(t.max) || Infinity
          return quantity >= min && quantity <= max
        })
      : null
  const fixedQtyDiscountPct = parseFloat(activeFixedQtyTier?.discount || '0') || 0
  const fixedQtyPrice = activeFixedQtyTier?.price
    ? parseInt(activeFixedQtyTier.price)
    : fixedQtyDiscountPct > 0
      ? Math.round((selectedOption?.price || 0) * (1 - fixedQtyDiscountPct / 100))
      : 0

  // Giá theo LỰA CHỌN khách chọn — "chọn mẫu nào thì bao nhiêu tiền" (BE 15.N+59).
  // Admin bật "Quyết định giá bán" ở MỘT trường; lựa chọn nào có `price` thì giá là con số đó.
  // Không sản phẩm nào bật → `null` → mọi thứ chạy y như trước.
  const giaTheoLuaChon = (() => {
    const truong = customFields?.find((f: any) => f.price_driver)
    if (!truong) return null

    // Ô nhập số (bán theo GB): tiền = số nhập × giá 1 đơn vị. Số sai → 0 (KHÔNG rơi về giá SP — BE cũng chặn).
    if (laONhapSo(truong)) {
      const n = soHopLe(truong, customFieldValues[truong.key || truong.param || ''])

      return n === null ? 0 : Math.round(n * Number(truong.unit_price))
    }

    const khoa = truong.key || truong.param || ''
    const daChon = customFieldValues[khoa] || truong.default
    if (!daChon) return null

    const opt = (truong.options || []).find((o: any) => (o.key ?? o.value) === daChon || o.provider_value === daChon)
    const gia = opt ? (opt as any).price : null

    return typeof gia === 'number' && gia > 0 ? gia : null
  })()

  // Pricing — dùng cấu trúc chung của hệ thống (price_by_duration / per_unit),
  // TRỪ khi sản phẩm khai giá theo lựa chọn (khi đó lựa chọn quyết định).
  const unitPrice = giaTheoLuaChon ?? (isPerUnit
    ? priceAfterQtyDiscount * customDuration
    : fixedQtyPrice > 0
      ? fixedQtyPrice
      : selectedOption?.price || 0)
  // Giá gốc để so "có đang giảm không". SP bán theo lựa chọn thì giá gốc CHÍNH LÀ giá lựa chọn —
  // không lấy giá chung của SP, không thì gói rẻ hơn giá chung sẽ hiện gạch ngang giảm giá ảo.
  const baseUnitPrice = giaTheoLuaChon ?? (isPerUnit ? effectivePricePerUnit * customDuration : selectedOption?.price || 0)
  const hasQtyDiscount = unitPrice < baseUnitPrice

  const activeDuration = isPerUnit ? String(customDuration) : selectedDuration
  // Package mode (residential): giá cố định theo gói, số lượng proxy KHÔNG nhân vào tiền (khớp BE).
  const total = priceQuantityMode === PRICE_QUANTITY_MODE.PACKAGE ? unitPrice : unitPrice * quantity

  // Tổng sau giảm giá voucher (không âm). discountAmount = 0 khi chưa/không áp mã.
  const finalTotal = Math.max(0, total - discountAmount)

  const calculateDiscount = (key: string, price: number) => {
    if (priceOptions.length <= 1) return null
    const sorted = [...priceOptions].sort((a, b) => parseInt(a.key) - parseInt(b.key))
    const base = sorted[0]
    const baseDays = parseInt(base.key) || 1
    const basePrice = base.price

    if (!basePrice) return null
    const currentDays = parseInt(key) || 0

    if (!currentDays) return null
    const originalPrice = (basePrice / baseDays) * currentDays

    if (price >= originalPrice) return null
    const pct = (1 - price / originalPrice) * 100

    return pct > 0 ? Math.round(pct) : null
  }

  const { mutate, isPending } = useMutation({
    mutationFn: (orderData: any) => {
      const endpoint = productType === 'static' ? '/buy-proxy-static' : '/buy-proxy-rotating'

      return axiosAuth.post(endpoint, orderData)
    },
    onSuccess: data => {
      isSubmitting.current = false

      if (data.data.success === false) {
        toast.error(tr('Lỗi hệ thống, xin vui lòng liên hệ Admin.'))
      } else {
        setPurchaseSuccess(true)
        setApiError('')
        setShowTopBanner(true)

        // Số dư thật từ response — không cần gọi /me
        if (data.data?.new_balance != null) {
          dispatch(setBalance(data.data.new_balance))
        }

        const queryKey = productType === 'static' ? 'orderProxyStatic' : 'proxyData'

        queryClient.invalidateQueries({ queryKey: [queryKey] })
        queryClient.invalidateQueries({ queryKey: ['userOrders'] })
        queryClient.invalidateQueries({ queryKey: ['profile'] })
      }
    },
    onError: (error: any) => {
      isSubmitting.current = false
      setApiError(error.response?.data?.message || tr('Lỗi không xác định, vui lòng thử lại.'))
      setShowTopBanner(true)
    }
  })

  const { mutate: validateVoucher, isPending: isValidatingVoucher } = useValidateVoucher()

  // Đổi số lượng / thời hạn / sản phẩm → giảm giá cũ không còn đúng → reset, buộc áp lại.
  useEffect(() => {
    setDiscountAmount(0)
    setVoucherFeedback(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quantity, activeDuration, serviceTypeId])

  const handlePurchase = () => {
    if (isSubmitting.current || isPending || purchaseSuccess) return
    isSubmitting.current = true
    setApiError('')

    // Validate user:pass pair
    if (customUser && !customPass) {
      toast.error(tr('Đã nhập username thì phải nhập password.'))
      isSubmitting.current = false
      return
    }
    if (!customUser && customPass) {
      toast.error(tr('Đã nhập password thì phải nhập username.'))
      isSubmitting.current = false
      return
    }
    // Validate IP nếu chọn ip_whitelist
    if (showIpField && authMethod === 'ip_whitelist') {
      const ips = allowIp
        .split(',')
        .map((ip: string) => ip.trim())
        .filter(Boolean)
      if (ips.length === 0) {
        toast.error(tr('Vui lòng nhập IP whitelist.'))
        isSubmitting.current = false
        return
      }
      const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/
      const invalidIp = ips.find((ip: string) => !ipRegex.test(ip))
      if (invalidIp) {
        toast.error(locale === 'vi' ? `IP không hợp lệ: ${invalidIp}` : `Invalid IP: ${invalidIp}`)
        isSubmitting.current = false
        return
      }
      if (maxIps > 0 && ips.length > maxIps) {
        toast.error(locale === 'vi' ? `Tối đa ${maxIps} IP` : `Maximum ${maxIps} IP addresses`)
        isSubmitting.current = false
        return
      }
    }
    // Validate required custom fields
    const missingField = customFields?.find(
      field => field.required && !customFieldValues[field.key || field.param || '']
    )
    if (missingField) {
      toast.error(locale === 'vi' ? `Vui lòng chọn ${missingField.label}.` : `Please select ${purchaseFieldLabel(locale, missingField)}.`)
      isSubmitting.current = false
      return
    }

    const oSoSai = customFields?.find(f => laONhapSo(f) && soHopLe(f, customFieldValues[f.key || f.param || '']) === null)

    if (oSoSai) {
      toast.error(loiONhapSo(oSoSai, locale))
      isSubmitting.current = false

      return
    }

    const orderData: any = {
      serviceTypeId,
      quantity,
      protocol: selectedProtocol,
      days: activeDuration,
      total: finalTotal,
      ...(discountAmount > 0 && { voucher_code: discountCode.trim() }),
      ...(productType === 'static' && {
        price: unitPrice,
        ip_version: ipVersion,
        proxy_type: proxyType,
        country,
        isPrivate: 'true'
      }),
      ...(productType === 'rotating' && {
        time: activeDuration,
        ...extraPayload
      }),
      // Auth options
      ...(customUser && { custom_user: customUser, custom_pass: customPass }),
      ...(showAuthOptions && { auth_method: authMethod }),
      ...(showIpField &&
        allowIp && {
          ip_whitelist: allowIp
            .split(',')
            .map((ip: string) => ip.trim())
            .filter(Boolean)
        }),
      ...(Object.keys(customFieldValues).length > 0 && { custom_fields: customFieldValues })
    }

    mutate(orderData)
  }

  const handleApplyDiscount = () => {
    const code = discountCode.trim()

    if (!code) {
      setVoucherFeedback({ type: 'error', text: tr('Vui lòng nhập mã giảm giá.') })

      return
    }
    if (isValidatingVoucher) return

    validateVoucher(
      { code, serviceTypeId, quantity, duration: activeDuration },
      {
        onSuccess: res => {
          if (res.success && (res.discount ?? 0) > 0) {
            setDiscountAmount(res.discount ?? 0)
            setVoucherFeedback({
              type: 'success',
              text: locale === 'vi' ? `Áp dụng thành công — giảm ${hien(res.discount ?? 0)}` : `Applied successfully — save ${hien(res.discount ?? 0)}`
            })
          } else {
            setDiscountAmount(0)
            setVoucherFeedback({ type: 'error', text: res.message || tr('Mã giảm giá không hợp lệ.') })
          }
        },
        onError: (err: any) => {
          setDiscountAmount(0)
          setVoucherFeedback({
            type: 'error',
            text: err?.response?.data?.message || tr('Không kiểm tra được mã, vui lòng thử lại.')
          })
        }
      }
    )
  }

  if (!open) return null

  return (
    <div className='checkout-overlay' onClick={() => !isPending && onClose()}>
      <div className='checkout-modal' onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className='checkout-header'>
          <h2 className='checkout-title'>
            <ShoppingCart size={20} />
            {tr("Thanh Toán")}
          </h2>
          <button type='button' className='checkout-close' onClick={onClose} disabled={isPending}>
            <X size={20} />
          </button>
        </div>

        <div className='checkout-body'>
          {/* Banner nổi — sticky đầu body, click X → về vị trí cuối */}
          {showTopBanner && (apiError || purchaseSuccess) && (
            <div
              style={{
                position: 'sticky',
                top: -20,
                zIndex: 10,
                margin: '-20px -20px 12px -20px',
                padding: '10px 14px',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                background: purchaseSuccess ? '#f0fdf4' : '#fef2f2',
                borderBottom: `1px solid ${purchaseSuccess ? '#bbf7d0' : '#fecaca'}`,
                color: purchaseSuccess ? '#16a34a' : '#dc2626'
              }}
            >
              {purchaseSuccess ? (
                <CheckCircle size={16} style={{ flexShrink: 0 }} />
              ) : (
                <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              )}
              <span style={{ flex: 1 }}>{purchaseSuccess ? tr('Mua proxy thành công!') : apiError}</span>
              <button
                type='button'
                onClick={() => setShowTopBanner(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2, flexShrink: 0 }}
              >
                <X size={14} color='#94a3b8' />
              </button>
            </div>
          )}

          <p className='checkout-product-name'>
            {productName} <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8' }}>#{serviceTypeId}</span>
          </p>

          {/* Per-unit duration input */}
          {isPerUnit && (
            <div className='checkout-section'>
              <label className='checkout-section-label'>
                <Clock size={16} />
                {timeUnit === 'month' ? tr('CHỌN SỐ THÁNG') : tr('CHỌN SỐ NGÀY')}
              </label>

              {/* Mốc nhanh theo discount tiers */}
              {discountTiers.length > 0 && (
                <div className='perunit-tiers'>
                  {/* Mốc 1 (không CK) */}
                  {(() => {
                    // Lấy ra 5 tier đầu để hiển thị, nếu nhiều hơn 5 thì user có thể tự nhập ở input bên dưới
                    const limit5Tiers = discountTiers.slice(0, 5)
                    const unitLabel = timeUnit === 'month' ? tr('tháng') : tr('ngày')
                    return (
                      <>
                        <button
                          type='button'
                          className={`perunit-tier ${customDuration === 1 ? 'active' : ''}`}
                          onClick={() => setCustomDuration(1)}
                        >
                          <span className='perunit-tier-top'>
                            <span className='perunit-tier-days'>1</span>
                            <span className='perunit-tier-unit'>{unitLabel}</span>
                          </span>
                          <span className='perunit-tier-price'>{hien(pricePerUnit)}</span>
                        </button>
                        {limit5Tiers.map((tier, i) => {
                          const minDays = parseInt(tier.min) || 1
                          const disc = parseInt(tier.discount) || 0
                          const tierPrice = Math.round(pricePerUnit * (1 - disc / 100))

                          return (
                            <button
                              type='button'
                              key={i}
                              className={`perunit-tier ${customDuration === minDays ? 'active' : ''}`}
                              onClick={() => setCustomDuration(minDays)}
                            >
                              <span className='perunit-tier-badge'>-{disc}%</span>
                              <span className='perunit-tier-top'>
                                <span className='perunit-tier-days'>{minDays}</span>
                                <span className='perunit-tier-unit'>{unitLabel}</span>
                              </span>
                              <span className='perunit-tier-price'>{hien(tierPrice)}</span>
                            </button>
                          )
                        })}
                      </>
                    )
                  })()}
                </div>
              )}

              {/* Input tự nhập + tổng giá */}
              <div className='perunit-input-row'>
                <span className='perunit-input-label'>{tr("Hoặc nhập:")}</span>
                <div className='perunit-input-wrap'>
                  <input
                    type='number'
                    min={1}
                    max={9999}
                    value={customDuration || ''}
                    onChange={e => {
                      const val = e.target.value
                      if (val === '') { setCustomDuration(0); return }
                      const num = parseInt(val)
                      if (!isNaN(num)) setCustomDuration(Math.max(num, 1))
                    }}
                    onBlur={() => { if (!customDuration || customDuration < 1) setCustomDuration(1) }}
                    className='perunit-input'
                  />
                  <span className='perunit-input-unit'>{timeUnit === 'month' ? tr('tháng') : tr('ngày')}</span>
                </div>
                <span className='perunit-calc'>
                  = <strong>{hien(unitPrice)}</strong>
                </span>
              </div>

              {/* Discount info */}
              {discountPct > 0 && (
                <div className='perunit-saving'>
                  <span className='perunit-saving-pct'>-{discountPct}%</span>
                  <span className='perunit-saving-detail'>
                    <s>{hien(fullPriceTotal)}</s> {locale === 'vi' ? 'tiết kiệm' : 'save'}{' '}
                    <strong>{hien(fullPriceTotal - unitPrice)}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Duration selector (mốc cố định) */}
          {!isPerUnit && priceOptions.length > 1 && (
            <div className='checkout-section'>
              <label className='checkout-section-label'>
                <Clock size={16} />
                {tr("THỜI GIAN")}
              </label>
              <div className='checkout-duration-options'>
                {priceOptions.map(option => {
                  const discount = calculateDiscount(option.key, option.price)

                  return (
                    <label
                      key={option.key}
                      className={`checkout-duration-option ${selectedDuration === option.key ? 'active' : ''}`}
                    >
                      <input
                        type='radio'
                        value={option.key}
                        checked={selectedDuration === option.key}
                        onChange={() => setSelectedDuration(option.key)}
                      />
                      <span>{formatDurationLabel(option, locale)}</span>
                      {discount !== null && discount > 0 && <span className='duration-discount'>-{discount}%</span>}
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {/* Protocol selector */}
          {protocols.length > 1 && (
            <div className='checkout-section'>
              <ProtocolSelector
                protocols={protocols}
                selectedProtocol={selectedProtocol}
                onProtocolChange={setSelectedProtocol}
                label={tr("GIAO THỨC")}
              />
            </div>
          )}

          {/* Custom fields (tuỳ chọn mua hàng từ ServiceType) */}
          {customFields?.map((field, fieldIdx) => {
            const fieldKey = field.key || field.param || ''
            // Auto-detect country flag: display_type='country_flag' HOẶC source='api_countries'/key='country'
            const isCountryFlag = (field as any).display_type === 'country_flag' ||
              field.source === 'api_countries' ||
              fieldKey === 'country'
            // Tariff card không còn — đã bỏ pricing per option. Detect chỉ bằng source.
            // Nếu admin muốn card nổi bật cho tariff, dùng display_type='card' (Phase sau).
            const isTariffCard = false
            const isDependent = field.source === 'api_regions' || field.source === 'api_cities' || (!!field.depends_on && !!field.options_by_parent) // ISP: Quốc gia lọc theo Mục đích
            const parentKey = field.depends_on || ''
            const parentValue = parentKey ? customFieldValues[parentKey] : ''
            // Dependent → đọc snapshot options_by_parent[parentValue] (admin đã chọn trước)
            const fieldOptions = isDependent
              ? (field.options_by_parent?.[parentValue] || [])
              : (field.options || [])
            const isLoading = false  // Không còn fetch live — snapshot mode
            const isLocked = isDependent && !parentValue
            const parentLabel = purchaseFieldLabel(locale, customFields?.find(f => (f.key || f.param) === parentKey) || { key: parentKey })
            const stepNum = ['①', '②', '③', '④', '⑤', '⑥'][fieldIdx] || `${fieldIdx + 1}.`
            const selectedValue = customFieldValues[fieldKey] || field.default
            const selectedOpt = fieldOptions.find((o: any) => (o.key || o.value) === selectedValue)

            return (
              <div className='checkout-section' key={fieldKey}
                style={{ opacity: isLocked ? 0.5 : 1, transition: 'opacity .2s' }}
              >
                <label className='checkout-section-label' style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: 20, height: 20, borderRadius: '50%',
                    background: selectedOpt ? '#10b981' : (isLocked ? '#cbd5e1' : '#6366f1'),
                    color: '#fff', fontSize: 11, fontWeight: 700
                  }}>{selectedOpt ? '✓' : stepNum}</span>
                  {purchaseFieldLabel(locale, field).toUpperCase()}
                  {field.required && <span style={{ color: '#ef4444' }}>*</span>}
                  {isLoading && <span style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>{tr("Đang tải…")}</span>}
                </label>

                {isLocked ? (
                  <div style={{ padding: '12px', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 8, fontSize: 12.5, color: '#64748b', textAlign: 'center' }}>
                    {locale === 'vi' ? 'Chọn' : 'Choose'} <strong style={{ color: '#475569' }}>{parentLabel}</strong> {locale === 'vi' ? 'ở bước trên để hiện danh sách' : 'above to show options'}
                  </div>
                ) : isLoading ? (
                  <div style={{ padding: '12px', background: '#f1f5f9', borderRadius: 8, fontSize: 12, color: '#64748b', textAlign: 'center' }}>
                    {tr("⏳ Đang tải danh sách từ NCC…")}
                  </div>
                ) : isDependent && fieldOptions.length === 0 ? (
                  <div style={{ padding: '10px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, fontSize: 12, color: '#991b1b' }}>
                    {locale === 'vi' ? 'Không có lựa chọn phù hợp.' : 'No matching options.'} {!field.required ? (locale === 'vi' ? 'Có thể bỏ qua.' : 'Optional.') : (locale === 'vi' ? 'Chọn lại field trên.' : 'Change the selection above.')}
                  </div>
                ) : field.type === FIELD_TYPE_COMBO ? (
                  (field as any).display_type === 'dropdown' ? (
                    // Combo nhiều gói → dropdown gọn (cờ + tên trong list)
                    <ComboDropdown locale={locale} options={(field.options || []).map(option => ({ ...option, label: resolveLabel(option, false) }))} value={selectedValue || ''} onSelect={(k) => setFieldValue(fieldKey, k)} />
                  ) : (
                  // Combo gói vị trí — lưới thẻ cờ, mỗi gói = cờ + tên, click chọn key (bên trong tự bung country/region/city)
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 8 }}>
                    {(field.options || []).map((opt: any) => {
                      const ok = opt.key
                      const selected = selectedValue === ok
                      return (
                        <div key={ok} onClick={() => setFieldValue(fieldKey, ok)}
                          style={{
                            cursor: 'pointer', padding: '10px 12px', borderRadius: 8,
                            border: selected ? '2px solid #6366f1' : '1px solid #e2e8f0',
                            background: selected ? '#eef2ff' : '#fff',
                            display: 'flex', alignItems: 'center', gap: 8, transition: 'all .15s'
                          }}>
                          {opt.flag && <img src={`https://flagcdn.com/w20/${opt.flag}.png`} alt='' style={{ width: 20, height: 14, objectFit: 'cover', borderRadius: 2, flexShrink: 0 }} />}
                          <span style={{ fontSize: 13, fontWeight: selected ? 600 : 400 }}>{resolveLabel(opt, false)}</span>
                        </div>
                      )
                    })}
                  </div>
                  )
                ) : (field.type || 'select') === 'select' && fieldOptions.length ? (
                  // Admin chọn "Dropdown (gọn)" thì PHẢI ra dropdown — đặt trước mọi nhánh đoán theo
                  // số lượng bên dưới. Trước đây `display_type` chỉ được đọc cho `combo`, còn `select`
                  // thì mọi nhánh đều bung hết ra (thẻ cờ / lưới pill / radio) → admin đặt gì cũng vô
                  // tác dụng. Dùng lại ComboDropdown, KHÔNG dựng dropdown thứ hai.
                  (field as any).display_type === 'dropdown' ? (
                    <ComboDropdown locale={locale}
                      options={fieldOptions.map((o: any) => ({
                        key: o.key || o.value,
                        label: resolveLabel(o, isCountryFlag),
                        flag: o.flag
                      }))}
                      value={selectedValue || ''}
                      onSelect={(k) => setFieldValue(fieldKey, k)}
                    />
                  ) :
                  // Còn lại: đoán theo data (giữ nguyên hành vi cũ cho SP chưa khai gì)
                  isTariffCard && fieldOptions.length <= 12 ? (
                    // Tariff card — hiển thị tên + traffic + giá nổi bật
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                      {fieldOptions.map((opt: any) => {
                        const optId = opt.key || opt.value
                        const active = selectedValue === optId
                        const label = resolveLabel(opt, false)
                        const parts = String(label || '').split('—').map(s => s.trim())
                        const name = parts[0] || label
                        const detail = parts[1] || ''
                        return (
                          <label key={optId}
                            style={{
                              display: 'block', padding: '12px 14px', cursor: 'pointer',
                              borderRadius: 10, position: 'relative',
                              border: active ? '2px solid #6366f1' : '1px solid #e2e8f0',
                              background: active ? 'linear-gradient(135deg,#eef2ff 0%,#f5f3ff 100%)' : '#fff',
                              boxShadow: active ? '0 2px 8px rgba(99,102,241,.15)' : 'none',
                              transition: 'all .15s ease'
                            }}
                          >
                            <input type='radio' value={optId} checked={active} onChange={() => setFieldValue(fieldKey, optId)} style={{ display: 'none' }} />
                            {active && (
                              <span style={{ position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: '50%', background: '#6366f1', color: '#fff', fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>✓</span>
                            )}
                            <div style={{ fontSize: 13.5, fontWeight: 700, color: active ? '#3730a3' : '#1e293b', marginBottom: 2 }}>{name}</div>
                            {detail && <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 6 }}>{detail}</div>}
                            {typeof opt.price === 'number' && opt.price > 0 && (
                              <div style={{ fontSize: 16, fontWeight: 700, color: active ? '#6366f1' : '#16a34a' }}>
                                {hien(opt.price)}
                              </div>
                            )}
                          </label>
                        )
                      })}
                    </div>
                  ) : isCountryFlag && fieldOptions.length <= 30 ? (
                    // Country card — flag lớn + tên
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8 }}>
                      {fieldOptions.map((opt: any) => {
                        const optId = opt.key || opt.value
                        const active = selectedValue === optId
                        const flagCode = (opt.flag || opt.key || opt.value || '').toLowerCase()
                        return (
                          <label key={optId}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px',
                              cursor: 'pointer', borderRadius: 8, position: 'relative',
                              border: active ? '2px solid #6366f1' : '1px solid #e2e8f0',
                              background: active ? '#eef2ff' : '#fff',
                              transition: 'all .15s ease'
                            }}
                          >
                            <input type='radio' value={optId} checked={active} onChange={() => setFieldValue(fieldKey, optId)} style={{ display: 'none' }} />
                            <img src={`https://flagcdn.com/w40/${flagCode}.png`} alt=''
                              style={{ width: 28, height: 20, objectFit: 'cover', borderRadius: 2, flexShrink: 0, boxShadow: '0 0 0 1px rgba(0,0,0,.05)' }} />
                            <span style={{ fontSize: 13, fontWeight: active ? 600 : 500, color: active ? '#3730a3' : '#334155' }}>
                              {resolveLabel(opt, true)}
                            </span>
                            {active && (
                              <span style={{ position: 'absolute', top: 6, right: 6, width: 14, height: 14, borderRadius: '50%', background: '#6366f1', color: '#fff', fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</span>
                            )}
                          </label>
                        )
                      })}
                    </div>
                  ) : fieldOptions.length > 8 ? (
                    // Nhiều options non-country → pill grid + search inline (UX đẹp hơn datalist HTML5)
                    (() => {
                      const searchKey = fieldKey
                      const query = (fieldSearch[searchKey] || '').toLowerCase().trim()
                      const filtered = query
                        ? fieldOptions.filter((o: any) => o.label.toLowerCase().includes(query))
                        : fieldOptions
                      const showSearch = fieldOptions.length > 12

                      return (
                        <div>
                          {showSearch && (
                            <div style={{ position: 'relative', marginBottom: 8 }}>
                              <input
                                type='text'
                                className='discount-input'
                                placeholder={locale === 'vi' ? `Tìm trong ${fieldOptions.length} lựa chọn...` : `Search ${fieldOptions.length} options...`}
                                value={fieldSearch[searchKey] || ''}
                                onChange={e => setFieldSearch(prev => ({ ...prev, [searchKey]: e.target.value }))}
                                style={{ width: '100%', fontSize: 12.5, padding: '8px 12px' }}
                              />
                              {query && (
                                <button
                                  type='button'
                                  onClick={() => setFieldSearch(prev => ({ ...prev, [searchKey]: '' }))}
                                  style={{
                                    position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                                    border: 'none', background: 'transparent', cursor: 'pointer',
                                    color: '#94a3b8', fontSize: 16, padding: 4, lineHeight: 1
                                  }}
                                  title={tr("Xoá tìm")}
                                >×</button>
                              )}
                            </div>
                          )}
                          {filtered.length === 0 ? (
                            <div style={{ padding: '14px', textAlign: 'center', fontSize: 12, color: '#64748b', background: '#f8fafc', borderRadius: 8 }}>
                              {locale === 'vi' ? 'Không có kết quả' : 'No matching results'}: {query}
                            </div>
                          ) : (
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
                              gap: 6,
                              maxHeight: 220, overflowY: 'auto',
                              padding: '2px',
                              border: '1px solid #e2e8f0', borderRadius: 8,
                              background: '#fafbfc'
                            }}>
                              {filtered.map((opt: any) => {
                                const optId = opt.key || opt.value
                                const active = selectedValue === optId

                                return (
                                  <label
                                    key={optId}
                                    style={{
                                      display: 'flex', alignItems: 'center', gap: 6,
                                      padding: '7px 10px', cursor: 'pointer',
                                      borderRadius: 6, fontSize: 12.5, fontWeight: active ? 600 : 500,
                                      border: active ? '1.5px solid #6366f1' : '1px solid transparent',
                                      background: active ? '#eef2ff' : '#fff',
                                      color: active ? '#3730a3' : '#334155',
                                      transition: 'all .12s ease',
                                      position: 'relative'
                                    }}
                                  >
                                    <input
                                      type='radio' value={optId} checked={active}
                                      onChange={() => setFieldValue(fieldKey, optId)}
                                      style={{ display: 'none' }}
                                    />
                                    <span style={{
                                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                      width: 14, height: 14, borderRadius: '50%', flexShrink: 0,
                                      border: active ? '4px solid #6366f1' : '1.5px solid #cbd5e1',
                                      background: active ? '#fff' : '#fff',
                                      transition: 'all .12s'
                                    }} />
                                    <span style={{
                                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                                    }}>{resolveLabel(opt, isCountryFlag)}</span>
                                  </label>
                                )
                              })}
                            </div>
                          )}
                          {selectedValue && selectedOpt && (
                            <div style={{
                              marginTop: 8, padding: '8px 12px',
                              background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8,
                              fontSize: 12, color: '#065f46',
                              display: 'flex', alignItems: 'center', gap: 6
                            }}>
                              <span style={{ fontSize: 14 }}>✓</span>
                              <span>{tr("Đã chọn:")}</span>
                              <strong style={{ color: '#047857' }}>{resolveLabel(selectedOpt, isCountryFlag)}</strong>
                              <button
                                type='button'
                                onClick={() => setFieldValue(fieldKey, '')}
                                style={{
                                  marginLeft: 'auto', border: 'none', background: 'transparent',
                                  color: '#059669', cursor: 'pointer', fontSize: 11.5, fontWeight: 500,
                                  textDecoration: 'underline'
                                }}
                              >{tr("Bỏ chọn")}</button>
                            </div>
                          )}
                        </div>
                      )
                    })()
                  ) : (
                    // Ít options (≤8) → radio buttons
                    <div className='checkout-duration-options'>
                      {fieldOptions.map((opt: any) => {
                        const optId = opt.key || opt.value
                        return (
                        <label
                          key={optId}
                          className={`checkout-duration-option ${selectedValue === optId ? 'active' : ''}`}
                        >
                          <input
                            type='radio' value={optId}
                            checked={selectedValue === optId}
                            onChange={() => setFieldValue(fieldKey, optId)}
                          />
                          <span>{resolveLabel(opt, isCountryFlag)}</span>
                        </label>
                        )
                      })}
                    </div>
                  )
                ) : laONhapSo(field) ? (
                  (() => {
                    const { step, min, max } = khoangONhapSo(field)
                    const raw = customFieldValues[fieldKey] ?? ''
                    const n = soHopLe(field, raw)
                    const cur = Number(raw) || 0
                    const lam = (v: number) => Math.round(v / step) * step
                    const dat = (v: number) => setFieldValue(fieldKey, String(+lam(Math.min(max ?? Infinity, Math.max(min, v))).toFixed(4)))

                    return (
                      <div>
                        <div className='gb-row'>
                          <div className={`gb-stepper ${n === null ? 'is-error' : ''}`}>
                            <button type='button' className='gb-btn' onClick={() => dat(cur - step)} disabled={cur <= min} aria-label={tr("Giảm")}>−</button>
                            <input
                              type='number'
                              className='gb-input'
                              min={min}
                              max={max ?? undefined}
                              step={step}
                              value={raw}
                              onChange={e => setFieldValue(fieldKey, e.target.value)}
                              onBlur={() => { if (raw === '' || cur < min) dat(min) }}
                            />
                            {field.unit && <span className='gb-unit'>{field.unit}</span>}
                            <button type='button' className='gb-btn' onClick={() => dat(cur + step)} disabled={max !== null && cur >= max} aria-label={tr("Tăng")}>+</button>
                          </div>
                          {n !== null && (
                            <div className='gb-calc'>
                              <span className='gb-calc-unit'>× {hien(Number(field.unit_price))}</span>
                              <span className='gb-calc-eq'>=</span>
                              <span className='gb-calc-total'>{hien(Math.round(n * Number(field.unit_price)))}</span>
                            </div>
                          )}
                        </div>
                        <div className={`gb-hint ${n === null ? 'is-error' : ''}`}>
                          {n === null
                            ? loiONhapSo(field, locale)
                            : (locale === 'vi' ? `Từ ${min} đến ${max ?? '∞'} ${field.unit || ''} · dung lượng dùng chung cho mọi proxy trong đơn` : `From ${min} to ${max ?? '∞'} ${field.unit || ''} · shared traffic across the order`)}
                        </div>
                      </div>
                    )
                  })()
                ) : (
                  <input
                    type={field.type === 'number' ? 'number' : 'text'}
                    className='discount-input'
                    placeholder={field.default || ''}
                    value={customFieldValues[fieldKey] || ''}
                    onChange={e => setFieldValue(fieldKey, e.target.value)}
                    style={{ width: '100%' }}
                  />
                )}
              </div>
            )
          })}

          {/* Auth section */}
          {(authType === 'userpass' || authType === 'ip_whitelist' || authType === 'both') && (
            <div className='checkout-section'>
              <label className='checkout-section-label'>{tr("CÁCH KẾT NỐI PROXY")}</label>

              {/* Giải thích chung */}
              <div
                style={{
                  fontSize: '11.5px',
                  color: '#64748b',
                  marginBottom: 10,
                  lineHeight: 1.5,
                  padding: '8px 12px',
                  background: '#f8fafc',
                  borderRadius: 8
                }}
              >
                {authType === 'both'
                  ? tr('Chọn cách xác thực proxy. Bạn có thể đổi sau khi mua.')
                  : authType === 'userpass'
                    ? tr('Proxy sử dụng User:Pass để xác thực kết nối.')
                    : tr('Proxy sử dụng IP Whitelist — chỉ IP bạn đăng ký mới dùng được.')}
              </div>

              {/* Radio chọn mode — chỉ khi both */}
              {authType === 'both' && (
                <div className='checkout-duration-options' style={{ marginBottom: 12 }}>
                  <label className={`checkout-duration-option ${authMethod === 'userpass' ? 'active' : ''}`}>
                    <input
                      type='radio'
                      value='userpass'
                      checked={authMethod === 'userpass'}
                      onChange={() => setAuthMethod('userpass')}
                    />
                    <span>User:Pass</span>
                  </label>
                  <label className={`checkout-duration-option ${authMethod === 'ip_whitelist' ? 'active' : ''}`}>
                    <input
                      type='radio'
                      value='ip_whitelist'
                      checked={authMethod === 'ip_whitelist'}
                      onChange={() => setAuthMethod('ip_whitelist')}
                    />
                    <span>IP Whitelist</span>
                  </label>
                </div>
              )}

              {/* User:Pass fields */}
              {(authType === 'userpass' || (authType === 'both' && authMethod === 'userpass')) && (
                <div style={{ padding: '12px', background: '#fafbfc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  {allowCustomAuth ? (
                    <>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                        {tr("Tài khoản proxy")}
                      </div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: 8 }}>
                        {tr("Tự đặt username/password hoặc bỏ trống để hệ thống tạo ngẫu nhiên.")}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '10px', color: '#64748b', marginBottom: 3, fontWeight: 500 }}>
                            Username
                          </div>
                          <input
                            type='text'
                            placeholder='VD: myproxy01'
                            value={customUser}
                            onChange={e => setCustomUser(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ''))}
                            className='discount-input'
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              border: '1px solid #d1d5db',
                              borderRadius: 6,
                              fontSize: '13px'
                            }}
                            maxLength={50}
                          />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '10px', color: '#64748b', marginBottom: 3, fontWeight: 500 }}>
                            Password
                          </div>
                          <input
                            type='text'
                            placeholder='VD: pass1234'
                            value={customPass}
                            onChange={e => setCustomPass(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, ''))}
                            className='discount-input'
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              border: '1px solid #d1d5db',
                              borderRadius: 6,
                              fontSize: '13px'
                            }}
                            maxLength={50}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: '#dbeafe',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        <span style={{ fontSize: '14px' }}>~</span>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>{tr("Tự động tạo tài khoản")}</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                          {tr("Username và password sẽ được tạo ngẫu nhiên sau khi mua thành công.")}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* IP Whitelist field */}
              {(authType === 'ip_whitelist' || (authType === 'both' && authMethod === 'ip_whitelist')) && (
                <div style={{ padding: '12px', background: '#fafbfc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                    {tr("IP được phép sử dụng proxy")}
                  </div>
                  <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: 8 }}>
                    {tr('Chỉ thiết bị có IP này mới kết nối được.')}
                    {maxIps > 1 ? (locale === 'vi' ? ` Tối đa ${maxIps} IP, cách nhau bởi dấu phẩy.` : ` Up to ${maxIps} IP addresses, separated by commas.`) : ''}
                  </div>
                  <div>
                    <div style={{ fontSize: '10px', color: '#64748b', marginBottom: 3, fontWeight: 500 }}>
                      {tr("Địa chỉ IP")}
                    </div>
                    <input
                      type='text'
                      placeholder='VD: 123.45.67.89, 98.76.54.32'
                      value={allowIp}
                      onChange={e => setAllowIp(e.target.value.replace(/[^0-9.,\s]/g, ''))}
                      className='discount-input'
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        border: '1px solid #d1d5db',
                        borderRadius: 6,
                        fontSize: '13px'
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Price + Quantity table */}
          <div className='checkout-price-table'>
            <div className='price-table-header'>
              <span>{tr("Giá")}</span>
              <span>{tr("Số lượng")}</span>
              <span>{tr("Thành tiền")}</span>
            </div>
            <div className='price-table-row'>
              <span className='price-cell'>
                {hasQtyDiscount && (
                  <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontSize: '11px', marginRight: 4 }}>
                    {hien(baseUnitPrice)}
                  </span>
                )}
                {hien(unitPrice)}
              </span>
              <div className='qty-cell'>
                {/* Respect SP min/max. Khi min=max (vd Proxyma residential) → control disabled. */}
                <QuantityControl
                  min={Math.max(1, minQuantity)}
                  max={Math.max(minQuantity, maxQuantity)}
                  value={quantity}
                  onChange={setQuantity}
                />
              </div>
              <span className='subtotal-cell'>{hien(total)}</span>
            </div>

            {/* Nói thẳng cái trần ra, ngay dưới ô số lượng.
                Trước đây gõ quá trần thì ô lặng lẽ không nhận và nút "+" mờ đi — khách tưởng web hỏng.
                Trần này do admin site mẹ đặt; site con nhập sản phẩm về là mang theo đúng trần đó.
                Sản phẩm gói GB cũng có trần, nên không loại trừ trường hợp nào. */}
            {(() => {
              const minQ = Math.max(1, minQuantity)

              // Cấu hình mâu thuẫn (tối thiểu > tối đa — thường do site con đặt mức tối thiểu cao hơn
              // trần site mẹ). BE từ chối MỌI số lượng, nên nói thật thay vì vẽ câu "mua từ 10 đến 5".
              if (maxQuantity < minQ) {
                return (
                  <div className='qty-limit-note'>
                    <span className='qty-limit-note-hit'>
                      {locale === 'vi' ? `Sản phẩm đang cấu hình sai số lượng (tối thiểu ${minQ} nhưng tối đa ${maxQuantity}). Vui lòng liên hệ hỗ trợ.` : `Invalid product quantity configuration (minimum ${minQ}, maximum ${maxQuantity}). Please contact support.`}
                    </span>
                  </div>
                )
              }

              const maxQ = maxQuantity
              if (minQ === maxQ) {
                return (
                  <div className='qty-limit-note'>
                    {locale === 'vi' ? 'Sản phẩm này bán cố định' : 'Fixed quantity:'} <strong>{maxQ}</strong> {locale === 'vi' ? 'proxy mỗi đơn.' : 'proxies per order.'}
                  </div>
                )
              }

              return (
                <div className='qty-limit-note'>
                  {locale === 'vi' ? 'Mỗi đơn mua từ' : 'Order between'} <strong>{minQ}</strong> {locale === 'vi' ? 'đến' : 'and'} <strong>{maxQ}</strong> {locale === 'vi' ? 'proxy' : 'proxies'}
                  {quantity >= maxQ && <span className='qty-limit-note-hit'>{locale === 'vi' ? ' — đã chạm mức tối đa' : ' — maximum reached'}</span>}
                </div>
              )
            })()}

            {/* Qty discount tiers */}
            {(quantityTiers.length > 0 || fixedQtyTiers.length > 0) && (() => {
              const tiers = isPerUnit ? quantityTiers : fixedQtyTiers
              const sortedTiers = [...tiers]
                .filter((t: any) => t.min && (t.discount || t.price))
                .sort((a: any, b: any) => (parseInt(a.min) || 0) - (parseInt(b.min) || 0))
              const basePrice = baseUnitPrice
              const saveNow = hasQtyDiscount ? (baseUnitPrice - unitPrice) * quantity : 0
              const nextTier = sortedTiers.find((t: any) => quantity < (parseInt(t.min) || 0))

              return (
                <div style={{ padding: '12px 14px', background: '#f0fdf4', borderRadius: '0 0 8px 8px' }}>
                  {/* Status banner */}
                  {hasQtyDiscount ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, padding: '8px 10px', background: '#dcfce7', borderRadius: 6, border: '1px solid #86efac' }}>
                      <span style={{ fontSize: 16 }}>🎉</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#15803d' }}>
                          {tr("Đang được giảm giá!")}
                        </div>
                        <div style={{ fontSize: 11, color: '#166534' }}>
                          {locale === 'vi' ? 'Tiết kiệm' : 'Save'} {hien(saveNow)} {locale === 'vi' ? 'cho' : 'on'} {quantity} proxy
                        </div>
                      </div>
                    </div>
                  ) : nextTier ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, padding: '8px 10px', background: '#fef3c7', borderRadius: 6, border: '1px solid #fcd34d' }}>
                      <span style={{ fontSize: 16 }}>💡</span>
                      <div style={{ fontSize: 11.5, color: '#92400e' }}>
                        {locale === 'vi' ? 'Mua thêm' : 'Buy'} <strong>{(parseInt(nextTier.min) || 0) - quantity}</strong> {locale === 'vi' ? 'proxy (tổng' : 'more proxies (total'} {nextTier.min}+) {locale === 'vi' ? 'để được giảm giá' : 'to unlock the discount'}
                      </div>
                    </div>
                  ) : null}

                  {/* Tier cards — click để nhảy đến mốc */}
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                    {tr("CHIẾT KHẤU THEO SỐ LƯỢNG — click để áp dụng")}
                  </div>
                  <div className='perunit-tiers'>
                    {/* Card mốc 1 proxy (không CK) — nếu tier đầu min >= 2 */}
                    {basePrice > 0 && sortedTiers[0] && (parseInt(sortedTiers[0].min) || 0) >= 2 && (() => {
                      const firstMin = parseInt(sortedTiers[0].min) || 2
                      const isBaseActive = quantity < firstMin

                      return (
                        <button
                          type='button'
                          className={`perunit-tier ${isBaseActive ? 'active' : ''}`}
                          onClick={() => setQuantity(1)}
                        >
                          <span className='perunit-tier-top'>
                            <span className='perunit-tier-days'>1-{firstMin - 1}</span>
                            <span className='perunit-tier-unit'>proxy</span>
                          </span>
                          <span className='perunit-tier-price'>{hien(basePrice)}</span>
                        </button>
                      )
                    })()}

                    {sortedTiers.map((t: any, i: number) => {
                      const min = parseInt(t.min) || 0
                      const max = parseInt(t.max) || Infinity
                      const isActive = quantity >= min && quantity <= max
                      const disc = parseFloat(t.discount) || 0
                      const tierPrice = t.price ? parseInt(t.price) : (disc && basePrice ? Math.round(basePrice * (1 - disc / 100)) : 0)
                      const savingsPct = basePrice > 0 && tierPrice > 0 ? Math.round((1 - tierPrice / basePrice) * 100) : 0
                      const rangeLabel = t.max ? `${t.min}-${t.max}` : `${t.min}+`

                      return (
                        <button
                          type='button'
                          key={i}
                          className={`perunit-tier ${isActive ? 'active' : ''}`}
                          onClick={() => setQuantity(min)}
                        >
                          {savingsPct > 0 && <span className='perunit-tier-badge'>-{savingsPct}%</span>}
                          <span className='perunit-tier-top'>
                            <span className='perunit-tier-days'>{rangeLabel}</span>
                            <span className='perunit-tier-unit'>proxy</span>
                          </span>
                          <span className='perunit-tier-price'>{hien(tierPrice)}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })()}
          </div>

          {/* Discount code */}
          <div className='checkout-discount'>
            <div className='discount-input-wrapper'>
              <Tag size={16} className='discount-icon' />
              <input
                type='text'
                placeholder={tr("Mã giảm giá")}
                value={discountCode}
                onChange={e => {
                  setDiscountCode(e.target.value)
                  if (voucherFeedback) setVoucherFeedback(null)
                }}
                className='discount-input'
                disabled={isValidatingVoucher || purchaseSuccess}
              />
            </div>
            <button
              type='button'
              className='discount-btn'
              onClick={handleApplyDiscount}
              disabled={isValidatingVoucher || purchaseSuccess}
            >
              {isValidatingVoucher ? tr('Đang kiểm tra…') : tr('Áp dụng')}
            </button>
          </div>
          {voucherFeedback && (
            <div
              style={{
                marginTop: 6,
                fontSize: '12px',
                fontWeight: 500,
                color: voucherFeedback.type === 'success' ? '#16a34a' : '#dc2626'
              }}
            >
              {voucherFeedback.text}
            </div>
          )}

          {/* Order summary */}
          <div className='checkout-summary'>
            {ipVersion && (
              <div className='summary-row'>
                <span className='summary-label'>{tr("Loại IP")}:</span>
                <span className='summary-value'>
                  {/* Label derive: kind=residential → Residential; productType=rotating → Rotating; else Static.
                      Tránh hardcode "Static" sai cho residential. */}
                  {kind === 'residential'
                    ? 'Residential'
                    : productType === 'rotating'
                      ? 'Rotating'
                      : 'Static'}
                  {' '}{ipVersion?.toUpperCase()}{country ? ` · ${String(country).split(',').map(code => resolveCountryLabel(code.trim(), locale)).join(', ')}` : ''}
                </span>
              </div>
            )}
            <div className='summary-row'>
              <span className='summary-label'>{tr("Thời lượng")}:</span>
              <span className='summary-value'>{selectedOption ? formatDurationLabel(selectedOption, locale) : ''}</span>
            </div>
            <div className='summary-row'>
              <span className='summary-label'>{tr("Giao thức")}:</span>
              <span className='summary-value'>{selectedProtocol?.toUpperCase()}</span>
            </div>

            {/* Hiện giá trị các custom field đã chọn (Gói GB, Quốc gia, Khu vực, Thành phố...) —
                để user verify TRƯỚC khi bấm Thanh Toán, không phải scroll lên. */}
            {customFields?.map(f => {
              const key = f.key || f.param || ''
              const value = customFieldValues[key]
              if (!value) return null
              const options = f.depends_on && f.options_by_parent
                ? f.options_by_parent[customFieldValues[f.depends_on]] || []
                : f.options || []
              const opt = options.find((o: any) => (o.value ?? o.key) === value || (o.provider_value === value))
              // Detect country field để dùng i18n dictionary
              const isCountryF = (f as any).display_type === 'country_flag' ||
                f.source === 'api_countries' || key === 'country'
              const label = opt ? resolveLabel(opt, isCountryF) : f.type === 'number' && f.unit ? `${value} ${f.unit}` : value

              return (
                <div className='summary-row' key={key}>
                  <span className='summary-label'>{purchaseFieldLabel(locale, f)}:</span>
                  <span className='summary-value'>{label}</span>
                </div>
              )
            })}
            <div className='summary-row'>
              <span className='summary-label'>{tr("Giá")}:</span>
              <span className='summary-value'>
                {hien(unitPrice)}
                {(() => {
                  const disc = !isPerUnit ? calculateDiscount(selectedDuration, unitPrice) : null

                  if (!disc || disc <= 0) return null
                  const sorted = [...priceOptions].sort((a, b) => parseInt(a.key) - parseInt(b.key))
                  const base = sorted[0]
                  const baseDays = parseInt(base.key) || 1
                  const currentDays = parseInt(selectedDuration) || 0
                  const originalPrice = (base.price / baseDays) * currentDays

                  return (
                    <span style={{ fontSize: '11px', color: '#22c55e', fontWeight: 600, marginLeft: 6 }}>
                      {locale === 'vi' ? 'Tiết kiệm' : 'Save'} {disc}%{' '}
                      <span style={{ textDecoration: 'line-through', color: '#94a3b8', fontWeight: 400 }}>
                        ({hien(originalPrice)})
                      </span>
                    </span>
                  )
                })()}
              </span>
            </div>
            <div className='summary-row'>
              <span className='summary-label'>{tr("Số lượng")}:</span>
              <span className='summary-value'>{quantity}</span>
            </div>
            {discountAmount > 0 && (
              <div className='summary-row'>
                <span className='summary-label'>{tr("Giảm giá")}:</span>
                <span className='summary-value' style={{ color: '#16a34a', fontWeight: 600 }}>
                  −{hien(discountAmount)}
                </span>
              </div>
            )}
          </div>

          {/* Lỗi từ API — hiển thị ở cuối */}
          {apiError && !purchaseSuccess && !showTopBanner && (
            <div className='checkout-warning'>
              <AlertTriangle size={16} />
              <span>{apiError}</span>
            </div>
          )}

          {/* Mua thành công — hiển thị ở cuối */}
          {purchaseSuccess && !showTopBanner && (
            <div
              style={{
                padding: '10px 14px',
                background: '#f0fdf4',
                borderRadius: 8,
                border: '1px solid #bbf7d0',
                fontSize: '13px',
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <CheckCircle size={16} />
              <span>{tr("Mua proxy thành công!")}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className='checkout-footer'>
          <div className='checkout-total'>
            <span className='total-text'>{tr("Tổng Cộng")}:</span>
            <span className='total-amount'>
              {discountAmount > 0 && (
                <span
                  style={{
                    textDecoration: 'line-through',
                    color: '#94a3b8',
                    fontWeight: 400,
                    fontSize: '0.8em',
                    marginRight: 6
                  }}
                >
                  {hien(total)}
                </span>
              )}
              {hien(finalTotal)}
            </span>
          </div>
          {/* Đang xem bằng USD/CNY → nói rõ số VNĐ THẬT sẽ trừ khỏi ví (ví tính bằng VNĐ). */}
          {tienTe !== 'VND' && (
            <div style={{ fontSize: 12, color: 'var(--mui-palette-text-secondary)', textAlign: 'right', marginTop: -4 }}>
              {locale === 'vi' ? 'Trừ ví:' : 'Wallet debit:'} {finalTotal.toLocaleString('vi-VN')}đ
            </div>
          )}
          {purchaseSuccess ? (
            <div style={{ display: 'flex', gap: 8, width: '100%' }}>
              <button
                type='button'
                className='checkout-pay-btn'
                style={{ flex: 1 }}
                onClick={() => {
                  setPurchaseSuccess(false)
                  setApiError('')
                  setShowTopBanner(false)
                  isSubmitting.current = false
                }}
              >
                <ShoppingCart size={18} /> {tr("Mua tiếp")}
              </button>
              <button
                type='button'
                className='checkout-pay-btn'
                style={{ flex: 1, background: '#334155' }}
                onClick={() => {
                  onClose()
                  router.push('/history-order')
                }}
              >
                {tr("Lịch sử đơn hàng")}
              </button>
            </div>
          ) : (
            <button type='button' className='checkout-pay-btn' onClick={handlePurchase} disabled={isPending}>
              {isPending ? (
                <>
                  <Loader size={18} className='animate-pulse' /> {tr("Đang xử lý...")}
                </>
              ) : (
                <>
                  <ShoppingCart size={18} /> {tr("Thanh Toán")}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default CheckoutModal
