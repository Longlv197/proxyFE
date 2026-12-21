'use client'

import { useState, useEffect, useMemo, memo, useCallback } from 'react'

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid2,
  Button,
  MenuItem,
  Chip,
  CircularProgress,

  Switch,
  FormControlLabel,
  Typography,
  Box,
  Alert,
  Collapse,
  IconButton,
  Checkbox,
  Radio,
  RadioGroup
} from '@mui/material'

import { toast } from 'react-toastify'
import { X, Plus, ChevronDown, AlertCircle, Eye, Zap, RefreshCw, Info, ShoppingCart, Globe, Tag, DollarSign, Trash2 } from 'lucide-react'
import { useForm, useWatch, Controller } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'

import CustomTextField from '@/@core/components/mui/TextField'

// RichTextEditor removed — using plain textarea for note
import { TAG_CONFIG, PREDEFINED_TAGS, getTagStyle, fixCountryCode } from '@/configs/tagConfig'
import {
  truongCoQuocGia, gomCoTheoNuoc, nguonQuocGiaCua, NHAN_NGUON_QUOC_GIA, type NguonQuocGia
} from '@/app/[lang]/(private)/(client)/components/proxy-card/productFieldsHelper'
import { useProviders } from '@/hooks/apis/useProviders'
import { useCountries } from '@/hooks/apis/useCountries'
import { productCountryCodes } from '@/utils/productCountryCodes'
import { cleanProductTranslations, readProductTranslations, type ProductTranslations } from '@/utils/productTranslations'
import ProductTranslationFields from './ProductTranslationFields'
import { useServiceType, useCreateServiceType, useUpdateServiceType } from '@/hooks/apis/useServiceType'
import { useComposingInput } from '@/hooks/useComposingInput'
import MultiInputModal from '@/views/Client/Admin/ServiceType/MultiInputModal'
// PriceByDurationModal removed — giá theo thời gian giờ inline trong form
import CollapsibleSection from '@/views/Client/Admin/ServiceType/CollapsibleSection'
import ResidentialConfigSection from '@/views/Client/Admin/ServiceType/ResidentialConfigSection'
import IspPackageSection, { readTariffId, type IspMetadata } from '@/views/Client/Admin/ServiceType/IspPackageSection'
import { useBranding } from '@/app/contexts/BrandingContext'

import { ROTATION_MODE_LABELS } from '@/constants/rotationMode'
import '@/views/Client/RotatingProxy/styles.css'
import '@/app/[lang]/(private)/(client)/components/proxy-card/styles.css'
import ProxyCard from '@/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard'

// ─── Hoist constants ngoài component — tránh tạo mới mỗi render ───
const PROTOCOLS = [
  { value: 'http', label: 'HTTP' },
  { value: 'socks5', label: 'SOCKS5' },
]

const IP_VERSION_OPTIONS = [
  { value: 'ipv4', label: 'IPV4' },
  { value: 'ipv6', label: 'IPV6' },
]

const STATIC_PLACEHOLDER = 'Proxy IPv4 dân cư Việt Nam, tốc độ cao, uptime 99.5%. Hỗ trợ HTTP/SOCKS5. Phù hợp cho SEO, social media marketing, và scraping. Băng thông không giới hạn.'
const ROTATING_PLACEHOLDER = 'Proxy xoay tự động mỗi 5-30 phút, pool 10,000+ IP Việt Nam. Phù hợp cho crawl data, multi-account, và automation. Hỗ trợ sticky session theo thời gian.'

const DEFAULT_DURATION_OPTIONS_CONST = [
  { value: '1', label: '1 ngày' }, { value: '3', label: '3 ngày' },
  { value: '7', label: '7 ngày' }, { value: '14', label: '14 ngày' },
  { value: '21', label: '21 ngày' }, { value: '30', label: '30 ngày' }
]

const LABEL_MAP_CONST: Record<string, string> = {
  '1': '1 ngày', '3': '3 ngày', '7': '7 ngày', '14': '14 ngày',
  '21': '21 ngày', '30': '30 ngày', '60': '60 ngày', '90': '90 ngày',
}

const FORM_DEFAULT_VALUES = {
  name: '',
  api_provider: '',
  cost_price: undefined as number | undefined,
  code: '',
  status: 'active',
  provider_id: '',
  type: '0',
  ip_version: 'ipv4',
  protocols: [] as string[],
  body_api: '',
  proxy_type: '',
  country: [] as string[],
  note: '',
  tag: '',
  is_purchasable: true,
  min_quantity: 1,
  max_quantity: 100,
  auth_type: '',
  bandwidth: '',
  rotation_type: '',
  rotation_mode: '',
  rotation_interval: '',
  request_limit: '',
  concurrent_connections: undefined as number | undefined,
  pool_size: '',
  metadata_json: '',
}

// Dialog sx styles — stable references
const DIALOG_PAPER_SX = { sx: { maxHeight: { xs: '100vh', sm: '92vh' }, m: { xs: 0, sm: '16px' }, borderRadius: { xs: 0, sm: '12px' } } }
const DIALOG_SX = { '& .MuiDialog-container': { alignItems: { xs: 'stretch', sm: 'center' } } }
const DIALOG_TITLE_SX = {
  background: 'var(--primary-gradient, linear-gradient(135deg, #F88A4B 0%, #F6734B 100%))',
  color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1.5
}
const DIALOG_CONTENT_SX = { mt: 1, pb: 1, position: 'relative' as const, display: 'flex', gap: 2, overflow: 'hidden', px: { xs: 1.5, sm: 2 } }
const FORM_BOX_SX = {
  flex: 1, minWidth: 0, overflowY: 'auto' as const, pr: 1,
  '& .MuiInputLabel-root': { fontSize: '0.8rem', mb: '2px' },
  '& .MuiInputBase-sizeSmall': { fontSize: '0.85rem' },
  '& .MuiInputBase-inputSizeSmall:not(textarea)': { py: '5px !important', px: '10px !important' },
  '& .MuiFormHelperText-root': { fontSize: '0.7rem', mt: '2px' },
}
const PREVIEW_BOX_SX = { width: 380, flexShrink: 0, overflowY: 'auto' as const, borderLeft: '1px solid #e2e8f0', pl: 2, display: { xs: 'none', md: 'block' } }

const schema = yup.object({
  name: yup
    .string()
    .nullable()
    .transform(value => (value ? value.trim() : value))
    .required('Tên dịch vụ là bắt buộc')
    .min(1, 'Tên dịch vụ là bắt buộc'),
  api_provider: yup
    .string()
    .nullable()
    .transform(value => (value ? value.trim() : value)),
  cost_price: yup
    .number()
    .nullable()
    .transform((value, original) => (original === '' || original === null ? null : value))
    .typeError('Giá nhập phải là số')
    .positive('Giá nhập phải lớn hơn 0'),
  code: yup
    .string()
    .nullable()
    .transform(value => (value ? value.trim() : value)),
  status: yup.string().nullable().required('Trạng thái là bắt buộc'),
  provider_id: yup.string().nullable(),
  type: yup.string().nullable().required('Loại dịch vụ là bắt buộc'),
  ip_version: yup.string().nullable().required('IP Version là bắt buộc'),
  protocols: yup
    .array()
    .nullable()
    .of(yup.string())
    .min(1, 'Vui lòng chọn ít nhất một giao thức')
    .required('Giao thức là bắt buộc')
    .default([]),
  body_api: yup
    .string()
    .nullable()
    .transform(value => (value ? value.trim() : value))
    .test('is-valid-json', 'Body Api phải là JSON hợp lệ', function (value) {
      if (!value) return true

      try {
        JSON.parse(value)
        
return true
      } catch (error) {
        return false
      }
    }),
  proxy_type: yup.string().nullable().required('Proxy type là bắt buộc'),

  // Quốc gia KHÔNG bắt buộc: sản phẩm có thể khai quốc gia ở "Tuỳ chọn mua hàng"
  // (ô chọn có cờ / combo có thành phần country) → ô này để trống được.
  country: yup.mixed().nullable(),
  note: yup
    .string()
    .nullable()
    .transform(value => (value ? value.trim() : value)),
  tag: yup
    .string()
    .nullable()
    .transform(value => (value ? value.trim() : value)),
  is_purchasable: yup.boolean().default(true),
  min_quantity: yup.number().nullable().min(1).default(1),
  max_quantity: yup.number().nullable().min(1).default(100),
  auth_type: yup.string().nullable(),
  bandwidth: yup.string().nullable(),
  rotation_type: yup.string().nullable(),
  rotation_mode: yup.string().nullable(),
  rotation_interval: yup.string().nullable(),
  request_limit: yup.string().nullable(),
  concurrent_connections: yup
    .number()
    .nullable()
    .transform((value, original) => (original === '' || original === null ? null : value))
    .integer('Phải là số nguyên')
    .min(0, 'Phải >= 0'),
  pool_size: yup.string().nullable(),
  metadata_json: yup.string().nullable(),
})

// ─── Helpers: format số theo chuẩn VN (1.000,50) ───
// Parse: "1.000,50" → 1000.5 | "1000.5" → 1000.5
const parseVN = (str: string): number => {
  if (!str) return 0
  const cleaned = str.replace(/\./g, '').replace(',', '.')
  return parseFloat(cleaned) || 0
}
// Format: 1000.5 → "1.000,5" | 1000 → "1.000" (chỉ hiện thập phân khi cần)
const formatVN = (num: number): string => {
  if (!num && num !== 0) return ''
  const rounded = Math.round(num * 100) / 100
  return rounded % 1 === 0
    ? rounded.toLocaleString('vi-VN')
    : rounded.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
}
// Chỉ cho nhập: số, dấu chấm (ngăn nghìn), dấu phẩy (thập phân)
const sanitizeVN = (str: string): string => str.replace(/[^0-9.,]/g, '')

// ─── Discount Tier Row — lưu cả % và giá, nhập cái nào thì cái đó chính xác ───
interface DiscountTier { min: string; max: string; discount: string; price?: string }

const DiscountTierRow = memo(function DiscountTierRow({ tier, idx, basePrice, baseCost, costTiers, color, onUpdate, onRemove }: {
  tier: DiscountTier; idx: number; basePrice: number
  baseCost?: number; costTiers?: DiscountTier[]; color: string
  onUpdate: (idx: number, tier: DiscountTier) => void
  onRemove: (idx: number) => void
}) {
  const disc = parseFloat(tier.discount) || 0
  const sellPrice = tier.price ? parseVN(tier.price)
    : (basePrice > 0 && disc > 0 ? Math.round(basePrice * (1 - disc / 100) * 100) / 100 : 0)
  const displayPrice = sellPrice > 0 ? formatVN(sellPrice) : ''
  const displayDisc = tier.discount || ''

  // Tính giá gốc tại mốc ngày này (từ cost_discount_tiers)
  const minDays = parseInt(tier.min) || 1
  let costAtTier = baseCost || 0
  if (baseCost && costTiers) {
    for (const ct of costTiers) {
      const ctMin = parseInt(ct.min) || 0
      const ctMax = parseInt(ct.max) || Infinity
      if (minDays >= ctMin && minDays <= ctMax) {
        costAtTier = ct.price ? parseVN(ct.price) : Math.round(baseCost * (1 - (parseFloat(ct.discount) || 0) / 100) * 100) / 100
        break
      }
    }
  }
  const profit = sellPrice > 0 && costAtTier > 0 ? sellPrice - costAtTier : 0
  const isLoss = profit < 0
  const showProfit = baseCost && baseCost > 0

  const inputSx = { '& input': { fontSize: '12px', padding: '5px 8px' } }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: showProfit ? '1fr 1fr 1fr 1fr 80px 40px' : '1fr 1fr 1fr 1fr 40px', gap: '6px', alignItems: 'center', padding: '6px 10px', borderTop: '1px solid #f1f5f9', background: isLoss ? '#fef2f2' : undefined }}>
      <CustomTextField size='small' type='number' placeholder='VD: 5' value={tier.min}
        onChange={(e: any) => onUpdate(idx, { ...tier, min: e.target.value })} sx={inputSx} />
      <CustomTextField size='small' type='number' placeholder='Không giới hạn' value={tier.max}
        onChange={(e: any) => onUpdate(idx, { ...tier, max: e.target.value })} sx={inputSx} />
      <CustomTextField size='small' placeholder='VD: 10,5' value={displayDisc}
        onChange={(e: any) => {
          const pct = sanitizeVN(e.target.value)
          const pctNum = parseFloat(pct) || 0
          const newPrice = basePrice > 0 && pctNum > 0
            ? String(Math.round(basePrice * (1 - pctNum / 100) * 100) / 100)
            : undefined
          onUpdate(idx, { ...tier, discount: pct, price: newPrice })
        }}
        sx={inputSx} />
      <CustomTextField size='small' placeholder='VD: 4.500' value={displayPrice}
        onChange={(e: any) => {
          const raw = sanitizeVN(e.target.value)
          const priceNum = parseVN(raw)
          const newDisc = basePrice > 0 && priceNum > 0
            ? String(Math.round((1 - priceNum / basePrice) * 10000) / 100)
            : tier.discount
          onUpdate(idx, { ...tier, discount: newDisc, price: String(priceNum) })
        }}
        sx={{ '& input': { fontSize: '12px', padding: '5px 8px', color: disc > 0 ? color : undefined, fontWeight: disc > 0 ? 600 : undefined } }} />
      {showProfit && (
        <span style={{ fontSize: '11px', fontWeight: 600, color: isLoss ? '#ef4444' : profit > 0 ? '#16a34a' : '#94a3b8', whiteSpace: 'nowrap' }}>
          {profit !== 0 ? `${profit > 0 ? '+' : ''}${formatVN(profit)}đ` : '—'}
        </span>
      )}
      <button type='button' onClick={() => onRemove(idx)}
        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 14 }}>✕</button>
    </div>
  )
})

// Mã kỹ thuật chỉ nhận [a-zA-Z0-9_]. Trước đây gõ tiếng Việt bị XOÁ THẲNG ký tự có dấu:
// "Quốc gia Việt Nam" ra "QucgiaVitNam" — mất chữ mà không báo gì, admin tưởng ô hỏng.
// Giờ bỏ dấu + đổi khoảng trắng thành _ → "Quoc_gia_Viet_Nam". Không mất chữ nào.
const toKeyCode = (s: string) =>
  s
    .normalize('NFD')                    // tách chữ và dấu thành 2 ký tự
    .replace(/[̀-ͯ]/g, '')     // bỏ phần dấu
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')                  // đ/Đ không có dấu tách rời nên phải xử riêng
    .replace(/\s+/g, '_')                // khoảng trắng → _
    .replace(/[^a-zA-Z0-9_]/g, '')       // còn lại thì bỏ

// Ô nhập CHỮ có xử lý BỘ GÕ TIẾNG VIỆT.
// Đo trên bản production: gõ CÓ DẤU 53 ms/chữ vs KHÔNG DẤU 18 ms/chữ — bộ gõ bắn nhiều event mỗi chữ,
// mỗi event là một lần cập nhật state + vẽ lại. Hook chỉ commit khi gõ XONG 1 chữ (compositionend).
// Thứ tự spread quan trọng: {...field} trước, {...bind} sau — để onChange của bind ghi đè của RHF.
const ComposingTextField = ({ field, ...rest }: any) => {
  const bind = useComposingInput(field.onChange)

  return <CustomTextField {...field} {...rest} {...bind} />
}

// ─── Preview component (cô lập re-render khỏi form chính) ───
const PREVIEW_FIELDS = ['name', 'type', 'tag', 'status', 'rotation_mode', 'rotation_type', 'protocols', 'auth_type', 'bandwidth',
  'rotation_interval', 'pool_size', 'request_limit', 'concurrent_connections', 'note', 'code',
  'country', 'ip_version', 'proxy_type', 'is_purchasable'] as const

const ServicePreview = memo(function ServicePreview({ control, serviceId, priceFields, allowCustomAuth, purchaseOptions, pricingMode, pricePerUnit, timeUnit, priceDisplayUnit, productTranslations }: {
  control: any; serviceId?: number | null
  priceFields: Array<{ key: string; value: string; cost?: string }>
  allowCustomAuth: boolean
  purchaseOptions?: PurchaseOption[]
  pricingMode?: string
  pricePerUnit?: string
  timeUnit?: string
  priceDisplayUnit?: string
  productTranslations: ProductTranslations
}) {
  // Khối xem trước theo dõi 19 field, gồm cả các ô gõ chữ (tên, mã, mô tả, tag) — gần như MỌI ô
  // chữ của form đều nằm trong đây. Trước khi sửa, gõ 1 ký tự là vẽ lại cả thẻ sản phẩm.
  // Đo bằng cách tắt hẳn khối này: 36 ms/ký tự → 19 ms/ký tự, tức nó chiếm ~17ms.
  // (Đã thử useDeferredValue trước: KHÔNG ăn thua — nó chỉ hạ ưu tiên chứ vẫn vẽ mỗi ký tự.)
  // Hoãn 250ms: gõ liên tục thì thẻ chỉ vẽ lại 1 lần sau khi ngừng, thay vì mỗi ký tự một lần.
  const previewDataRaw = useWatch({ control, name: PREVIEW_FIELDS as any })
  const [previewData, setPreviewData] = useState(previewDataRaw)

  useEffect(() => {
    // clearTimeout ngay đầu effect — modal KHÔNG unmount giữa 2 lần mở, timer sót lại
    // từng gây lỗi ở modal NCC (ghi đè trạng thái bằng giá trị của lần mở trước).
    const t = setTimeout(() => setPreviewData(previewDataRaw), 250)

    return () => clearTimeout(t)
  }, [previewDataRaw])

  const previewObj = useMemo(() => {
    const obj: any = {}

    PREVIEW_FIELDS.forEach((f, i) => { obj[f] = (previewData as any)?.[i] })

    return obj
  }, [previewData])

  // Build provider object cho ProxyCard
  const validPrices = priceFields.filter((field: any) => field.key && field.value && parseInt(field.value, 10) > 0)

  const previewProvider = useMemo(() => ({
    id: serviceId,
    code: previewObj.code,
    name: previewObj.name || 'Tên sản phẩm',
    tag: Array.isArray(previewObj.tag) ? previewObj.tag.join(',') : (previewObj.tag || ''),
    status: previewObj.status,
    type: previewObj.type,
    is_purchasable: previewObj.is_purchasable !== false,
    ip_version: previewObj.ip_version,
    proxy_type: previewObj.proxy_type,
    country: Array.isArray(previewObj.country) ? previewObj.country.join(',') : (previewObj.country || ''),
    protocols: previewObj.protocols,
    auth_type: previewObj.auth_type,
    bandwidth: previewObj.bandwidth,
    rotation_mode: previewObj.rotation_mode,
    rotation_type: previewObj.rotation_type,
    rotation_interval: previewObj.rotation_interval,
    pool_size: previewObj.pool_size,
    request_limit: previewObj.request_limit,
    concurrent_connections: previewObj.concurrent_connections,
    note: previewObj.note,
    pricing_mode: pricingMode || 'fixed',
    price_per_unit: parseInt(pricePerUnit || '0') || 0,
    time_unit: timeUnit || 'day',
    price_display_unit: priceDisplayUnit || null,
    price: validPrices[0] ? parseInt(validPrices[0].value, 10) : 0,
    price_by_duration: validPrices.map(p => ({ key: p.key, value: p.value })),
    metadata: {
      product_i18n: productTranslations,
      allow_custom_auth: allowCustomAuth,
      custom_fields: purchaseOptions?.filter(o => o.key && o.label).map(o => ({
        ...o,
        // Combo: GIỮ gói (flag/label/values) — combo không có provider_value, nếu lọc sẽ mất sạch.
        //   Sinh key tạm từ label để preview chọn được (giống lúc serialize).
        // Select: lọc option có provider_value như cũ.
        options: o.type === 'combo'
          ? (o.options || []).map((opt: any) => ({
              ...opt,
              key: opt.key || (opt.label || '').toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
            }))
          : (o.options?.filter((opt: any) => (opt as any).provider_value) || [])
      })) || [],
    },
  }), [previewObj, serviceId, validPrices, allowCustomAuth, purchaseOptions, pricingMode, pricePerUnit, timeUnit, priceDisplayUnit, productTranslations])

  return <ProxyCard provider={previewProvider} previewMode />
})

// ─── Purchase Options Section (cô lập state khỏi form chính) ───
interface PurchaseOption {
  key: string; param_name: string; label: string
  type: 'select' | 'text' | 'number' | 'combo'; required: boolean; default: string
  // 'dropdown' dùng cho trường combo (chọn cách bày cho khách: thẻ cờ hay dropdown).
  // Khai thiếu giá trị này nên chỗ dùng ở dòng ~622 báo lỗi kiểu.
  display_type?: 'country_flag' | 'dropdown' | ''
  /**
   * "Trường này quyết định giá bán" — chọn mẫu nào thì bao nhiêu tiền (BE 15.N+59).
   * Bật lên thì mỗi lựa chọn khai `price`/`cost` riêng. Mỗi sản phẩm chỉ MỘT trường được bật.
   */
  price_driver?: boolean

  /**
   * Ô NHẬP SỐ quyết định giá (bán theo GB): tiền = số khách nhập × `unit_price`.
   * Chỉ dùng khi type='number' + price_driver. Số gửi NCC qua param_name (vd traffic).
   */
  unit?: string
  min?: number
  max?: number
  step?: number
  unit_price?: number
  unit_cost?: number
  options: Array<{
    provider_value: string; label: string
    key?: string; flag?: string; value?: string
    /** Giá bán / giá vốn của riêng lựa chọn này — chỉ dùng khi trường bật `price_driver`. */
    price?: number; cost?: number
    // i18n override — admin tự nhập tên hiển thị theo locale. Priority cao hơn dictionary ISO.
    // VD: { vi: 'Mỹ', en: 'USA', ko: '미국' } để override 'Hợp chúng quốc Hoa Kỳ' (ISO)
    label_i18n?: Record<string, string>
    // Combo (Phase 2): mỗi option gói sẵn nhiều giá trị {component_key: value}, vd {country:'US', region:'California', city:'LA'}
    values?: Record<string, string>
  }>
  // Combo: khai báo thành phần — mỗi cái map key nội bộ → param gửi NCC (country→country_code...)
  components?: Array<{ key: string; param_name: string }>

  // Bước dùng field (NCC 2-stage như residential): 'buy' = gửi khi mua | 'fetch' = gửi khi tạo proxy.
  // Mặc định (không set) = 'buy' → hành vi cũ. Chỉ residential cần phân biệt.
  stage?: 'buy' | 'fetch'
}

/**
 * Chú thích dưới ô "Quốc gia" — cho admin THẤY TRƯỚC thẻ sản phẩm sẽ hiện gì.
 *
 * Ô Quốc gia ở Thông tin cơ bản và ô chọn quốc gia ở Tuỳ chọn mua hàng là HAI nguồn khác nhau,
 * mà thẻ chỉ lấy MỘT (ưu tiên ô chọn, vì đó mới là thứ khách chọn được khi mua). Không nói ra
 * thì lần sau vào sửa phải tự đoán — đúng thứ đã gây lỗi ở SP #42 (cột ghi vn,us nhưng ô chọn
 * bán 8 nước khác, khách nhìn thẻ thấy cờ Việt Nam mà mua thì không có).
 *
 * Dùng THẲNG `truongCoQuocGia`/`maCoCuaLuaChon` của productFieldsHelper — không chép lại luật.
 * Chép ra là lệch: đúng kiểu lệch đó (thẻ nhận 1 dấu hiệu, màn thanh toán nhận 3) mới sinh ra lỗi #42.
 */
function OChonQuocGiaHint({ options }: { options: PurchaseOption[] }) {
  const oQuocGia = (options || []).find(truongCoQuocGia)

  if (!oQuocGia) return null

  // Dùng chung hàm gộp của thẻ → chú thích và thẻ không thể lệch nhau.
  const { danhSach, soNuoc, soViTri } = gomCoTheoNuoc(oQuocGia.options || [])

  return (
    <div style={{ marginTop: 6, padding: '6px 8px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, fontSize: '11.5px', color: '#166534', lineHeight: 1.5 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
        <strong>Thẻ sản phẩm sẽ hiện:</strong>
        {danhSach.length > 0
          ? danhSach.map(({ ma, dem }) => (
            <img key={ma} src={`https://flagcdn.com/w20/${fixCountryCode(ma)}.png`}
              alt={ma.toUpperCase()} title={dem > 1 ? `${ma.toUpperCase()} (${dem} vị trí)` : ma.toUpperCase()}
              style={{ width: 18, height: 13, objectFit: 'cover', borderRadius: 2 }} />
          ))
          : <em>{oQuocGia.options?.length || 0} lựa chọn</em>}
        {soViTri > soNuoc && <span>({soNuoc} nước · {soViTri} vị trí)</span>}
      </div>
      <div style={{ marginTop: 2 }}>
        Lấy từ ô <strong>“{oQuocGia.label || oQuocGia.key}”</strong> ở mục Tuỳ chọn mua hàng — ô Quốc gia này <strong>để trống được</strong>.
      </div>
    </div>
  )
}

// Locales FE hỗ trợ — đồng bộ với configi18n.ts
const I18N_LOCALES: Array<{ code: string; label: string; flag: string }> = [
  { code: 'vi', label: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'ko', label: '한국어', flag: '🇰🇷' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  { code: 'cn', label: '中文', flag: '🇨🇳' }
]

const PurchaseOptionsSection = memo(function PurchaseOptionsSection({
  options, onChange, control, errors, countries, providerSupportsResidential,
  chanQuyetDinhGia, priceQuantityMode, onDoiCachTinhTien
}: {
  options: PurchaseOption[]
  onChange: (options: PurchaseOption[]) => void
  control: any; errors: any; countries?: any[]
  providerSupportsResidential?: boolean
  /** Lý do KHÔNG cho bật "Quyết định giá bán" (null = cho bật). Tính ở component cha. */
  chanQuyetDinhGia?: string | null
  /** `price_quantity_mode` cấp SẢN PHẨM — mượn ra đây để admin quyết ngay lúc bật công tắc giá. */
  priceQuantityMode?: 'multiply' | 'package'
  onDoiCachTinhTien?: (mode: 'multiply' | 'package') => void
}) {
  const update = (idx: number, patch: Partial<PurchaseOption>) => {
    onChange(options.map((o, i) => i === idx ? { ...o, ...patch } : o))
  }

  // Toggle expand bản dịch i18n per option value row. Key: `${optIdx}-${valIdx}`
  const [expandedI18n, setExpandedI18n] = useState<Set<string>>(new Set())
  const toggleI18n = (key: string) => setExpandedI18n(prev => {
    const n = new Set(prev)
    n.has(key) ? n.delete(key) : n.add(key)

    return n
  })

  // Combo: ẩn/hiện cấu hình "thành phần → param NCC" (auto-set, ít sửa) — gọn UI mặc định
  const [showComboParams, setShowComboParams] = useState<Set<number>>(new Set())
  const toggleComboParams = (idx: number) => setShowComboParams(prev => {
    const n = new Set(prev); n.has(idx) ? n.delete(idx) : n.add(idx); return n
  })

  // Di chuyển option lên/xuống — đổi thứ tự field hiển thị trên form mua proxy.
  const moveOption = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= options.length) return
    const next = [...options]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    onChange(next)
  }

  return (
    <Grid2 size={{ xs: 12 }}>
      <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <ShoppingCart size={16} color='#7c3aed' />
          <span style={{ fontWeight: 700, fontSize: 14, color: '#5b21b6' }}>Params gửi NCC khi mua hàng</span>
        </div>

        {/* Giải thích 3 lớp params */}
        <div style={{ fontSize: 12, color: '#475569', marginBottom: 14, background: '#f5f3ff', borderRadius: 8, padding: '10px 12px', border: '1px solid #e9d5ff', lineHeight: 1.8 }}>
          <div style={{ fontWeight: 600, color: '#7c3aed', marginBottom: 4 }}>Khi khách mua sản phẩm → hệ thống gửi params cho NCC theo 3 lớp:</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <span style={{ background: '#e2e8f0', padding: '1px 6px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>Lớp 1</span>
            <span><strong>Provider config</strong> — params cố định trong cấu hình NCC (URL, auth, quantity...)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <span style={{ background: '#ddd6fe', padding: '1px 6px', borderRadius: 4, fontSize: 11, fontWeight: 600, color: '#5b21b6' }}>Lớp 2</span>
            <span><strong>Mặc định sản phẩm</strong> (bên dưới) — params riêng cho SP này, khách không thấy</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ background: '#c4b5fd', padding: '1px 6px', borderRadius: 4, fontSize: 11, fontWeight: 600, color: '#fff' }}>Lớp 3</span>
            <span><strong>Khách chọn</strong> — hiện trên form checkout, khách tự chọn giá trị</span>
          </div>
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 6 }}>Trùng key → lớp sau ghi đè lớp trước. VD: SP đặt loaiproxy=Viettel, nhưng khách chọn loaiproxy=VNPT → gửi VNPT.</div>
        </div>

        {/* Lớp 2: Mặc định sản phẩm */}
        <div style={{ marginBottom: 16, padding: '10px 12px', background: '#fafbfc', border: '1px solid #e2e8f0', borderRadius: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#5b21b6', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ background: '#ddd6fe', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700, color: '#5b21b6' }}>Lớp 2</span>
            Mặc định sản phẩm — tự gửi kèm, khách không thấy
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>
            JSON object chứa params cố định cho SP này. VD: loại proxy, quốc gia, giao thức... Hệ thống gửi NCC cùng mỗi request mua.
          </div>
          <Controller name='body_api' control={control} render={({ field }) => (
            <CustomTextField {...field} rows={2} fullWidth multiline size='small'
              placeholder='VD: {"loaiproxy":"Viettel","type":"HTTP"}'
              error={!!errors.body_api} helperText={errors.body_api?.message} />
          )} />
        </div>

        {/* Lớp 3: Khách chọn */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#5b21b6', display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ background: '#c4b5fd', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700, color: '#fff' }}>Lớp 3</span>
            Khách chọn khi mua — hiện trên form checkout
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {providerSupportsResidential && (
              <Button size='small' variant='contained' type='button' sx={{ background: '#7c3aed', '&:hover': { background: '#6d28d9' } }}
                onClick={() => onChange([...options, {
                  key: 'location', param_name: '', label: 'Vị trí', type: 'combo', required: true, default: '', display_type: '',
                  stage: 'fetch',
                  components: [
                    { key: 'country_code', param_name: 'country_code' },
                    { key: 'region_name', param_name: 'region_name' },
                    { key: 'city', param_name: 'city' },
                  ],
                  options: [],
                }])}>
                + Gói vị trí (Combo)
              </Button>
            )}
            <Button size='small' variant='outlined' type='button'
              onClick={() => onChange([...options, { key: '', param_name: '', label: '', type: 'select', required: true, default: '', display_type: '', options: [{ provider_value: '', label: '' }] }])}>
              + Thêm tuỳ chọn
            </Button>
          </div>
        </div>

        {options.length === 0 && (
          <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
            Chưa có tuỳ chọn nào. User sẽ mua mà không cần chọn thêm.
          </p>
        )}

        {options.map((opt, optIdx) => {
          return (
          <div key={optIdx} style={{
            background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10,
            marginBottom: 12, overflow: 'hidden'
          }}>
            {/* ─── Header bar ─────────────────────────────── */}
            <div style={{
              padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8,
              background: '#f8fafc', borderBottom: '1px solid #e2e8f0'
            }}>
              <span style={{
                background: '#6366f1', color: '#fff', fontSize: 11, fontWeight: 700,
                borderRadius: 999, width: 22, height: 22, display: 'inline-flex',
                alignItems: 'center', justifyContent: 'center', flexShrink: 0
              }}>{optIdx + 1}</span>
              <button type='button' disabled={optIdx === 0} onClick={() => moveOption(optIdx, -1)} title='Lên trước'
                style={{ background: 'none', border: 'none', cursor: optIdx === 0 ? 'default' : 'pointer', color: optIdx === 0 ? '#cbd5e1' : '#64748b', padding: 2, lineHeight: 1, fontSize: 14 }}>▲</button>
              <button type='button' disabled={optIdx === options.length - 1} onClick={() => moveOption(optIdx, 1)} title='Xuống sau'
                style={{ background: 'none', border: 'none', cursor: optIdx === options.length - 1 ? 'default' : 'pointer', color: optIdx === options.length - 1 ? '#cbd5e1' : '#64748b', padding: 2, lineHeight: 1, fontSize: 14 }}>▼</button>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>
                {opt.label || opt.key || 'Tuỳ chọn mới'}
                {opt.required && <span style={{ color: '#ef4444', marginLeft: 4 }}>*</span>}
              </span>
              {opt.type === 'combo' && (
                <span style={{ fontSize: 10.5, background: '#ede9fe', color: '#6d28d9', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                  Combo · {(opt.options || []).length} gói
                </span>
              )}
              {opt.stage === 'fetch' && (
                <span style={{ fontSize: 10.5, background: '#dbeafe', color: '#1e40af', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                  Bước lấy proxy
                </span>
              )}
              <div style={{ flexGrow: 1 }} />
              <button type='button' onClick={() => onChange(options.filter((_, i) => i !== optIdx))} title='Xoá tuỳ chọn'
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 14, padding: 4, borderRadius: 4 }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#ef4444'; (e.currentTarget as HTMLElement).style.background = '#fef2f2' }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#94a3b8'; (e.currentTarget as HTMLElement).style.background = 'none' }}
              >✕</button>
            </div>

            {/* ─── Section 1: Field info ──────────────────── */}
            <div style={{ padding: 12 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 6 }}>
                Thông tin ô chọn
              </div>
              <Grid2 container spacing={1.5}>
                <Grid2 size={{ xs: 3 }}>
                  {/* Nhãn cũ "Key (gửi đi)" SAI NGHĨA: ô này KHÔNG gửi sang NCC, nó là mã nội bộ
                      mà khách / site con dùng khi gửi lựa chọn lên. Cái gửi NCC là ô "Tên tham số gửi NCC". */}
                  <CustomTextField fullWidth size='small'
                    label={opt.type === 'combo' ? 'Mã nội bộ (khách chọn)' : 'Mã nội bộ'}
                    placeholder={opt.type === 'combo' ? 'location' : 'country'} value={opt.key}
                    helperText='Gõ tiếng Việt cũng được — máy tự bỏ dấu (Quốc gia → Quoc_gia). Khách & site con gửi lựa chọn theo mã này, KHÔNG gửi sang NCC. Đổi là hỏng đơn cũ.'
                    onChange={(e: any) => update(optIdx, { key: toKeyCode(e.target.value) })} />
                </Grid2>
                {opt.type !== 'combo' && (
                  <Grid2 size={{ xs: 3 }}>
                    <CustomTextField fullWidth size='small' label='Tên tham số gửi NCC' placeholder='country_code' value={opt.param_name}
                      helperText='Tên NCC đòi trong request (máy tự bỏ dấu). Để trống thì tự dùng Mã nội bộ.'
                      onChange={(e: any) => update(optIdx, { param_name: toKeyCode(e.target.value) })} />
                  </Grid2>
                )}
                <Grid2 size={{ xs: opt.type === 'combo' ? 6 : 3 }}>
                  <CustomTextField fullWidth size='small' label='Tên hiển thị cho khách' placeholder='Quốc gia' value={opt.label}
                    onChange={(e: any) => update(optIdx, { label: e.target.value })} />
                </Grid2>
                <Grid2 size={{ xs: 1.5 }}>
                  <CustomTextField fullWidth size='small' select label='Loại' value={opt.type || 'select'}
                    onChange={(e: any) => {
                      const t = e.target.value
                      const patch: any = { type: t }
                      // Chọn combo lần đầu → tự khai báo 3 thành phần + đặt bước = lấy proxy (đỡ thao tác)
                      if (t === 'combo' && (!opt.components || opt.components.length === 0)) {
                        patch.components = [
                          { key: 'country_code', param_name: 'country_code' },
                          { key: 'region_name', param_name: 'region_name' },
                          { key: 'city', param_name: 'city' },
                        ]
                        patch.stage = 'fetch'
                      }
                      update(optIdx, patch)
                    }}>
                    <MenuItem value='select'>Select</MenuItem>
                    <MenuItem value='text'>Text</MenuItem>
                    <MenuItem value='number'>Number</MenuItem>
                    {providerSupportsResidential && <MenuItem value='combo'>Combo (gói vị trí)</MenuItem>}
                  </CustomTextField>
                </Grid2>
                <Grid2 size={{ xs: 1.5 }}>
                  <CustomTextField fullWidth size='small' select label='Bắt buộc' value={opt.required ? 'true' : 'false'}
                    onChange={(e: any) => update(optIdx, { required: e.target.value === 'true' })}>
                    <MenuItem value='true'>Có</MenuItem>
                    <MenuItem value='false'>Không</MenuItem>
                  </CustomTextField>
                </Grid2>
                {/* "Chọn mẫu nào thì bao nhiêu tiền" — bật lên thì mỗi lựa chọn hiện thêm ô giá bán/giá vốn.
                    CHỈ cho SELECT: text/number khách tự gõ, không có bảng giá để tra.
                    Bật ô này thì trường TỰ ĐỘNG thành bắt buộc — khách bỏ qua thì không biết tính tiền sao. */}
                {((opt.type || 'select') === 'select' || opt.type === 'number') && (
                  <Grid2 size={{ xs: 3 }}>
                    <CustomTextField fullWidth size='small' select label='Quyết định giá bán'
                      value={opt.price_driver ? 'true' : 'false'}
                      error={!!chanQuyetDinhGia && !!opt.price_driver}
                      helperText={
                        chanQuyetDinhGia
                          ? chanQuyetDinhGia
                          : opt.price_driver
                            ? opt.type === 'number' ? 'Tiền = số khách nhập × giá 1 đơn vị' : 'Mỗi lựa chọn một giá riêng'
                            : 'Dùng giá chung của sản phẩm'
                      }
                      onChange={(e: any) => {
                        const bat = e.target.value === 'true'

                        // Mỗi sản phẩm chỉ MỘT trường được quyết định giá — hai trường cùng quyết
                        // thì không biết nghe ai. Bật cái này thì tự tắt cái kia.
                        if (bat) {
                          onChange(options.map((o, i) => i === optIdx
                            ? { ...o, price_driver: true, required: true }
                            : { ...o, price_driver: false }))
                        } else {
                          update(optIdx, { price_driver: false })
                        }
                      }}>
                      <MenuItem value='false'>Không</MenuItem>
                      {/* Chặn BẬT khi sản phẩm chưa hợp: vẫn cho TẮT nếu lỡ bật rồi, không nhốt admin */}
                      <MenuItem value='true' disabled={!!chanQuyetDinhGia && !opt.price_driver}>
                        {opt.type === 'number' ? 'Có — tính theo số khách nhập (vd GB)' : 'Có — mỗi lựa chọn một giá'}
                      </MenuItem>
                    </CustomTextField>
                  </Grid2>
                )}
                {/* Bật giá theo lựa chọn thì PHẢI nói rõ giá đó nhân với số lượng hay không.
                    Trước đây tự ép sang "tính theo gói" — SAI với SP bán theo số IP (vd Static-V6
                    Multi Country: khách mua 10 IP trả tiền như 1 IP). Và ô gốc "Giá theo số lượng"
                    nằm trong mục Residential nên SP thường KHÔNG nhìn thấy để sửa lại.
                    Cố ý KHÔNG đẻ khoá mới ở cấp tuỳ chọn: `price_quantity_mode` cấp sản phẩm đã có
                    6 chỗ trong BE đọc; thêm khái niệm thứ hai là phải vá cả 6. Ô này chỉ ĐƯA CÁI
                    SẴN CÓ ra đúng lúc admin cần quyết. Thêm tuỳ chọn nữa sau này không phải sửa gì. */}
                {opt.price_driver && (
                  <Grid2 size={{ xs: 12 }}>
                    <Alert severity={priceQuantityMode === 'package' ? 'info' : 'warning'} sx={{ py: 0.5 }}
                      action={
                        <CustomTextField select size='small' sx={{ minWidth: 210 }} value={priceQuantityMode}
                          onChange={(e: any) => onDoiCachTinhTien?.(e.target.value)}>
                          <MenuItem value='package'>Giá TRỌN GÓI</MenuItem>
                          <MenuItem value='multiply'>Giá MỖI PROXY</MenuItem>
                        </CustomTextField>
                      }>
                      {priceQuantityMode === 'package'
                        ? 'Khách mua 5 proxy vẫn trả đúng 1× giá của lựa chọn — dùng cho gói dung lượng (5GB, 30GB…).'
                        : 'Khách mua 5 proxy trả 5× giá của lựa chọn — dùng khi lựa chọn quyết định giá MỖI proxy (chọn quốc gia, chọn nhà mạng).'}
                    </Alert>
                  </Grid2>
                )}
                {/* Ô nhập số quyết định giá (bán theo GB): khai đơn vị, khoảng cho nhập, giá + vốn 1 đơn vị.
                    Thiếu giá 1 đơn vị thì BE coi như KHÔNG bật (dùng giá chung SP) — không bán 0đ. */}
                {opt.type === 'number' && opt.price_driver && (
                  <Grid2 size={{ xs: 12 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                      <CustomTextField size='small' label='Đơn vị' placeholder='GB' value={opt.unit ?? ''} sx={{ width: 90 }}
                        onChange={(e: any) => update(optIdx, { unit: e.target.value })} />
                      <CustomTextField size='small' type='number' label='Tối thiểu' value={opt.min ?? ''} sx={{ width: 100 }}
                        onChange={(e: any) => update(optIdx, { min: e.target.value === '' ? undefined : Number(e.target.value) })} />
                      <CustomTextField size='small' type='number' label='Tối đa' value={opt.max ?? ''} sx={{ width: 100 }}
                        helperText='Trống = không giới hạn'
                        onChange={(e: any) => update(optIdx, { max: e.target.value === '' ? undefined : Number(e.target.value) })} />
                      <CustomTextField size='small' type='number' label='Bước' value={opt.step ?? ''} sx={{ width: 90 }}
                        helperText='Trống = 1'
                        onChange={(e: any) => update(optIdx, { step: e.target.value === '' ? undefined : Number(e.target.value) })} />
                      <CustomTextField size='small' type='number' label={`Giá bán / 1 ${opt.unit || 'đơn vị'}`} value={opt.unit_price ?? ''} sx={{ width: 160 }}
                        error={!opt.unit_price}
                        helperText={!opt.unit_price ? 'Bắt buộc' : undefined}
                        onChange={(e: any) => update(optIdx, { unit_price: e.target.value === '' ? undefined : Number(e.target.value) })} />
                      <CustomTextField size='small' type='number' label={`Giá vốn / 1 ${opt.unit || 'đơn vị'}`} value={opt.unit_cost ?? ''} sx={{ width: 160 }}
                        error={!!opt.unit_price && !opt.unit_cost}
                        helperText={opt.unit_price && !opt.unit_cost ? 'Thiếu vốn → báo cáo lãi sai' : undefined}
                        onChange={(e: any) => update(optIdx, { unit_cost: e.target.value === '' ? undefined : Number(e.target.value) })} />
                    </div>
                  </Grid2>
                )}
                {providerSupportsResidential && (
                  <Grid2 size={{ xs: 3 }}>
                    <CustomTextField fullWidth size='small' select label='Bước dùng' value={opt.stage || 'buy'}
                      onChange={(e: any) => update(optIdx, { stage: e.target.value })}>
                      <MenuItem value='buy'>Bước mua (gửi khi mua gói)</MenuItem>
                      <MenuItem value='fetch'>Bước lấy proxy (gửi khi tạo proxy)</MenuItem>
                    </CustomTextField>
                  </Grid2>
                )}
              </Grid2>
            </div>

            {/* ─── Section Combo: gói vị trí (country+region+city gói làm 1) ── */}
            {opt.type === 'combo' && (
              <div style={{ padding: '0 12px 12px', borderTop: '1px dashed #e2e8f0' }}>
                {/* Banner 1 ý: combo = 1 lựa chọn → nhiều params NCC; làm theo 2 bước */}
                <div style={{ fontSize: 11, color: '#6d28d9', marginTop: 12, marginBottom: 12, background: '#faf5ff', border: '1px solid #f0e6ff', borderRadius: 6, padding: '8px 10px', lineHeight: 1.6 }}>
                  <strong>Combo</strong> = khách chọn <strong>1 gói</strong> → hệ thống bung thành <strong>nhiều params</strong> gửi NCC. Cài field NCC ở <strong>Bước 1</strong>, tạo gói ở <strong>Bước 2</strong>. <span style={{ color: '#a78bda' }}>(Mã field ở trên không gửi NCC.)</span>
                </div>

                {/* Cách hiển thị cho khách trên form mua: thẻ cờ (ít gói) hoặc dropdown (nhiều gói) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#475569' }}>Hiển thị cho khách:</span>
                  <CustomTextField select size='small' value={opt.display_type === 'dropdown' ? 'dropdown' : 'card'}
                    onChange={(e: any) => update(optIdx, { display_type: e.target.value === 'dropdown' ? 'dropdown' : '' })}
                    sx={{ width: 220 }}>
                    <MenuItem value='card'>Thẻ cờ (ít gói, trực quan)</MenuItem>
                    <MenuItem value='dropdown'>Dropdown (nhiều gói, gọn)</MenuItem>
                  </CustomTextField>
                </div>

                {/* Bước 1 — định nghĩa các field gửi NCC (components). Linh hoạt: thêm/bớt tuỳ NCC. */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#6d28d9' }}>Bước 1 · Field gửi NCC</div>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>
                    {(opt.components || []).map(c => `${c.key}→${c.param_name}`).join(' · ') || '—'}
                  </span>
                  <button type='button' onClick={() => toggleComboParams(optIdx)}
                    style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 11, color: '#6366f1', cursor: 'pointer', padding: '2px 8px' }}>
                    {showComboParams.has(optIdx) ? 'Ẩn' : 'Sửa / Thêm'}
                  </button>
                </div>
                {showComboParams.has(optIdx) && (
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 6 }}>
                      <strong>Key gửi NCC</strong> = tên param trong body request gửi đối tác (vd <code>country_code</code>). <strong>Value</strong> của từng key điền theo mỗi gói ở Bước 2.
                    </div>
                    <Grid2 container spacing={1} sx={{ mb: 1 }}>
                      {(opt.components || []).map((comp, ci) => (
                        <Grid2 key={ci} size={{ xs: 6 }}>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <CustomTextField fullWidth size='small' label={`Key gửi NCC #${ci + 1}`} placeholder='country_code' value={comp.param_name}
                              onChange={(e: any) => { const v = e.target.value.replace(/[^a-zA-Z0-9_]/g, ''); const comps = [...(opt.components || [])]; comps[ci] = { key: v, param_name: v }; update(optIdx, { components: comps }) }} />
                            <button type='button' title='Xoá key này'
                              onClick={() => update(optIdx, { components: (opt.components || []).filter((_, i) => i !== ci) })}
                              style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 4, flexShrink: 0 }}
                              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#ef4444' }}
                              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = '#cbd5e1' }}>✕</button>
                          </div>
                        </Grid2>
                      ))}
                    </Grid2>
                    <Button size='small' variant='text' startIcon={<Plus size={13} />} sx={{ fontSize: 11 }}
                      onClick={() => update(optIdx, { components: [...(opt.components || []), { key: '', param_name: '' }] })}>
                      Thêm Key gửi NCC
                    </Button>
                  </div>
                )}

                <div style={{ fontSize: 11, fontWeight: 700, color: '#6d28d9', marginTop: 16, marginBottom: 6 }}>
                  Bước 2 · Danh sách gói ({(opt.options || []).length})
                  <span style={{ fontWeight: 400, color: '#94a3b8' }}> — mỗi dòng 1 gói khách thấy. Cột = <strong>Key gửi NCC</strong>, ô nhập = <strong>Value gửi NCC</strong> (preview "→ gửi NCC: key=value" ở dưới mỗi dòng)</span>
                </div>
                {(() => {
                  const comps = opt.components || []
                  const gridCols = `96px ${comps.map(() => 'minmax(88px,1fr)').join(' ')} minmax(150px,1.4fr) 32px`
                  return (
                    <>
                      {(opt.options || []).length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: gridCols, gap: 6, padding: '0 2px 4px', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.3 }}>
                          <div>Cờ</div>
                          {comps.map(c => <div key={c.key} title={`mã cột: ${c.key}`}>{c.param_name || c.key}</div>)}
                          <div>Tên hiển thị (khách thấy)</div>
                          <div />
                        </div>
                      )}
                      {(opt.options || []).map((cb, ci) => (
                        <div key={ci} style={{ marginBottom: 6 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: gridCols, gap: 6, alignItems: 'center' }}>
                          <CustomTextField size='small' fullWidth placeholder='cờ (us)' value={(cb as any).flag || ''}
                            onChange={(e: any) => { const opts = [...(opt.options || [])]; opts[ci] = { ...opts[ci], flag: e.target.value.toLowerCase().replace(/[^a-z]/g, '') } as any; update(optIdx, { options: opts }) }}
                            slotProps={{ input: { startAdornment: (cb as any).flag
                              ? <img src={`https://flagcdn.com/w20/${(cb as any).flag}.png`} alt='' style={{ width: 18, height: 12, objectFit: 'cover', borderRadius: 1, marginRight: 5, flexShrink: 0 }} />
                              : undefined } }} />
                          {comps.map((comp) => (
                            <CustomTextField key={comp.key} size='small' placeholder={`value ${comp.param_name || comp.key}`}
                              value={(cb as any).values?.[comp.key] || ''}
                              onChange={(e: any) => {
                                const opts = [...(opt.options || [])]
                                const values = { ...((opts[ci] as any).values || {}), [comp.key]: e.target.value }
                                opts[ci] = { ...opts[ci], values } as any
                                update(optIdx, { options: opts })
                              }} />
                          ))}
                          <CustomTextField size='small' placeholder='vd: Mỹ — California' value={cb.label}
                            onChange={(e: any) => { const opts = [...(opt.options || [])]; opts[ci] = { ...opts[ci], label: e.target.value } as any; update(optIdx, { options: opts }) }} />
                          <Button size='small' color='error' sx={{ minWidth: 32, px: 0 }}
                            onClick={() => update(optIdx, { options: (opt.options || []).filter((_, i) => i !== ci) })}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                        {comps.length > 0 && (
                          <div style={{ fontSize: 10.5, color: '#94a3b8', paddingLeft: 102, marginTop: 2 }}>
                            → gửi NCC: {comps.map(c => `${c.param_name || c.key}=${(cb as any).values?.[c.key] || '—'}`).join('  ·  ')}
                          </div>
                        )}
                        </div>
                      ))}
                    </>
                  )
                })()}
                {(opt.options || []).length === 0 && (
                  <p style={{ fontSize: 12, color: '#94a3b8', padding: '4px 0 8px' }}>Chưa có gói nào — bấm "Thêm gói" để tạo lựa chọn đầu tiên.</p>
                )}
                <Button size='small' variant='outlined' startIcon={<Plus size={14} />} sx={{ mt: 0.5 }}
                  onClick={() => {
                    const values: Record<string, string> = {}; (opt.components || []).forEach(c => { values[c.key] = '' })
                    update(optIdx, { options: [...(opt.options || []), { provider_value: '', label: '', key: '', flag: '', values } as any] })
                  }}>
                  Thêm gói
                </Button>
              </div>
            )}

            {/* ─── Giá trị khách chọn (chỉ select) ── */}
            {(opt.type || 'select') === 'select' && (
              <div style={{ padding: '12px', borderTop: '1px dashed #e2e8f0' }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 6 }}>
                  Giá trị khách chọn
                </div>
                <Grid2 container spacing={1.5} sx={{ mb: 1.5 }}>
                  <Grid2 size={{ xs: 4 }}>
                    {/* displayEmpty: MUI coi value='' là "chưa chọn gì" và bỏ trống ô — phải bật cờ này
                        thì dòng đầu tiên mới hiện ra thay vì ô rỗng trông như chưa chọn.
                        Nhãn nói HẬU QUẢ ("bung hết ra" / "gọn"), không nói tên kỹ thuật — admin nhìn là
                        biết khách sẽ thấy gì. Để trống = giữ đúng cách hiện trước giờ. */}
                    <CustomTextField fullWidth size='small' select label='Cách hiển thị' value={opt.display_type || ''}
                      slotProps={{ select: { displayEmpty: true } }}
                      helperText={
                        opt.display_type === 'dropdown'
                          ? 'Khách bấm mở ra mới thấy danh sách — hợp khi nhiều lựa chọn'
                          : opt.display_type === 'country_flag'
                            ? 'Hiện lưới thẻ có cờ, khách thấy hết các nước ngay'
                            : `Hiện hết ${opt.options?.length || 0} lựa chọn ra màn hình`
                      }
                      onChange={(e: any) => update(optIdx, { display_type: e.target.value || '' })}>
                      <MenuItem value=''>Tự động (bung hết ra)</MenuItem>
                      <MenuItem value='dropdown'>Dropdown (gọn, chọn 1 dòng)</MenuItem>
                      <MenuItem value='country_flag'>Cờ quốc gia</MenuItem>
                    </CustomTextField>
                  </Grid2>
                </Grid2>
              <>
                {opt.display_type === 'country_flag' ? (
                  <>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>Quốc gia — giá trị gửi NCC:</div>
                    {opt.options.map((option, valIdx) => (
                      <div key={valIdx} style={{ display: 'flex', gap: 6, marginBottom: 4, alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 140 }}>
                          {(option as any).flag && (
                            <img src={`https://flagcdn.com/w20/${(option as any).flag}.png`} alt='' style={{ width: 20, height: 14, objectFit: 'cover', borderRadius: 2 }} />
                          )}
                          <span style={{ fontSize: 12, fontWeight: 500, color: '#1e293b' }}>{option.label || '—'}</span>
                        </div>
                        <CustomTextField size='small' placeholder='Giá trị gửi NCC' value={(option as any).provider_value || ''} sx={{ width: 140 }}
                          onChange={(e: any) => {
                            const newOpts = [...opt.options]

                            newOpts[valIdx] = { ...newOpts[valIdx], provider_value: e.target.value }
                            update(optIdx, { options: newOpts })
                          }} />
                        <button type='button'
                          onClick={() => { if (opt.options.length <= 1) return; update(optIdx, { options: opt.options.filter((_, i) => i !== valIdx) }) }}
                          style={{ background: 'none', border: 'none', color: opt.options.length <= 1 ? '#cbd5e1' : '#ef4444', cursor: opt.options.length <= 1 ? 'default' : 'pointer', fontSize: 13, padding: 0, lineHeight: 1 }}>✕</button>
                      </div>
                    ))}
                    <CustomTextField size='small' select label='+ Thêm quốc gia' value='' sx={{ minWidth: 200, mt: 0.5 }}
                      onChange={(e: any) => {
                        const code = e.target.value

                        if (!code) return

                        const country = countries?.find((c: any) => c.code.toLowerCase() === code)
                        const exists = opt.options.some((o: any) => o.flag === code)

                        if (exists) return
                        update(optIdx, { options: [...opt.options, { key: code, value: '', label: country?.name || code.toUpperCase(), flag: code } as any] })
                      }}
                      slotProps={{ select: { MenuProps: { PaperProps: { style: { maxHeight: 250 } } } } }}
                    >
                      {(countries || []).map((c: any) => {
                        const exists = opt.options.some((o: any) => (o as any).flag === c.code.toLowerCase())

                        return (
                          <MenuItem key={c.code} value={c.code.toLowerCase()} disabled={exists}>
                            <img src={`https://flagcdn.com/w20/${c.code.toLowerCase()}.png`} alt='' style={{ width: 18, height: 13, marginRight: 8, objectFit: 'cover', borderRadius: 1 }} />
                            {c.name} {exists ? '(đã thêm)' : ''}
                          </MenuItem>
                        )
                      })}
                    </CustomTextField>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>Giá trị:</div>
                    {opt.options.map((option, valIdx) => {
                      const i18nKey = `${optIdx}-${valIdx}`
                      const expanded = expandedI18n.has(i18nKey)
                      const hasI18n = option.label_i18n && Object.values(option.label_i18n).some(v => v?.trim())

                      return (
                        <div key={valIdx} style={{ marginBottom: 4 }}>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <CustomTextField size='small' placeholder='Giá trị gửi NCC' value={(option as any).provider_value || ''} sx={{ flex: 1 }}
                              onChange={(e: any) => {
                                const newOpts = [...opt.options]; newOpts[valIdx] = { ...newOpts[valIdx], provider_value: e.target.value }
                                if (!newOpts[valIdx].label) newOpts[valIdx].label = e.target.value
                                update(optIdx, { options: newOpts })
                              }} />
                            <CustomTextField size='small' placeholder='Hiển thị (label mặc định)' value={option.label} sx={{ flex: 1 }}
                              onChange={(e: any) => {
                                const newOpts = [...opt.options]; newOpts[valIdx] = { ...newOpts[valIdx], label: e.target.value }
                                update(optIdx, { options: newOpts })
                              }} />
                            {/* Giá riêng cho lựa chọn này — chỉ hiện khi trường được bật "Quyết định giá bán".
                                Không bật mà vẫn hiện thì thành ô bấm cho vui, admin gõ vào không có tác dụng. */}
                            {opt.price_driver && (
                              <>
                                <CustomTextField size='small' type='number' placeholder='Giá bán' value={(option as any).price ?? ''}
                                  sx={{ width: 120 }}
                                  onChange={(e: any) => {
                                    const newOpts = [...opt.options]
                                    newOpts[valIdx] = { ...newOpts[valIdx], price: e.target.value === '' ? undefined : Number(e.target.value) } as any
                                    update(optIdx, { options: newOpts })
                                  }} />
                                <CustomTextField size='small' type='number' placeholder='Giá vốn' value={(option as any).cost ?? ''}
                                  sx={{ width: 120 }}
                                  // Khai giá bán mà quên vốn → báo cáo lãi lỗ sai (bán gói 30GB ghi vốn gói 1GB = lãi ảo).
                                  error={!!(option as any).price && !(option as any).cost}
                                  onChange={(e: any) => {
                                    const newOpts = [...opt.options]
                                    newOpts[valIdx] = { ...newOpts[valIdx], cost: e.target.value === '' ? undefined : Number(e.target.value) } as any
                                    update(optIdx, { options: newOpts })
                                  }} />
                              </>
                            )}
                            <button type='button'
                              onClick={() => toggleI18n(i18nKey)}
                              title={hasI18n ? 'Có bản dịch — click sửa' : 'Thêm bản dịch (vi/en/ko/ja/cn)'}
                              style={{
                                background: hasI18n ? '#eef2ff' : 'transparent',
                                border: hasI18n ? '1px solid #c7d2fe' : '1px solid #e2e8f0',
                                color: hasI18n ? '#6366f1' : '#94a3b8',
                                cursor: 'pointer', fontSize: 13, padding: '4px 8px', borderRadius: 6,
                                display: 'inline-flex', alignItems: 'center', gap: 4
                              }}>
                              🌐{hasI18n && <span style={{ fontSize: 10, fontWeight: 600 }}>{Object.values(option.label_i18n || {}).filter(v => v?.trim()).length}</span>}
                            </button>
                            <button type='button'
                              onClick={() => { if (opt.options.length <= 1) return; update(optIdx, { options: opt.options.filter((_, i) => i !== valIdx) }) }}
                              style={{ background: 'none', border: 'none', color: opt.options.length <= 1 ? '#cbd5e1' : '#ef4444', cursor: opt.options.length <= 1 ? 'default' : 'pointer', fontSize: 14, padding: '4px 6px' }}>✕</button>
                          </div>
                          {expanded && (
                            <div style={{
                              marginTop: 6, marginLeft: 8, padding: '10px 12px',
                              background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 6
                            }}>
                              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>
                                Override label theo ngôn ngữ user. Để trống = dùng "{option.label}" (hoặc auto dict ISO cho country).
                              </div>
                              {I18N_LOCALES.map(loc => (
                                <div key={loc.code} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                  <span style={{ width: 70, fontSize: 11.5, color: '#475569' }}>{loc.flag} {loc.code.toUpperCase()}:</span>
                                  <CustomTextField size='small' placeholder={`${loc.label} — vd: ${loc.code === 'vi' ? 'Mỹ' : loc.code === 'en' ? 'USA' : ''}`}
                                    value={option.label_i18n?.[loc.code] || ''}
                                    sx={{ flex: 1 }}
                                    onChange={(e: any) => {
                                      const newOpts = [...opt.options]
                                      const cur = newOpts[valIdx].label_i18n || {}
                                      newOpts[valIdx] = {
                                        ...newOpts[valIdx],
                                        label_i18n: { ...cur, [loc.code]: e.target.value }
                                      }
                                      update(optIdx, { options: newOpts })
                                    }} />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <Button size='small' variant='text' sx={{ fontSize: 12 }}
                    onClick={() => update(optIdx, { options: [...opt.options, { provider_value: '', label: '' } as any] })}>+ Thêm giá trị</Button>
                  <CustomTextField size='small' select label='Mặc định' sx={{ minWidth: 120 }}
                    value={opt.default || (opt.options[0] as any)?.provider_value || ''}
                    onChange={(e: any) => update(optIdx, { default: e.target.value })}>
                    {opt.options.filter(o => (o as any).provider_value).map(o => (
                      <MenuItem key={(o as any).provider_value} value={(o as any).provider_value}>{o.label || (o as any).provider_value}</MenuItem>
                    ))}
                  </CustomTextField>
                </div>
              </>
              </div>
            )}

            {(opt.type === 'text' || opt.type === 'number') && (
              <div style={{ padding: 12, borderTop: '1px dashed #e2e8f0' }}>
                <CustomTextField size='small' fullWidth label='Giá trị mặc định'
                  placeholder={opt.type === 'number' ? '300' : 'VD: giá trị mặc định'}
                  type={opt.type} value={opt.default}
                  onChange={(e: any) => update(optIdx, { default: e.target.value })} />
              </div>
            )}
          </div>
        )})}
      </div>
    </Grid2>
  )
})

// ─── NCC Renewal Preview — cô lập re-render ───
const NccRenewalPreview = memo(function NccRenewalPreview({
  providerId, providers, renewOverrideEnabled, setRenewOverrideEnabled,
  renewOverrideParams, setRenewOverrideParams
}: {
  providerId: string; providers: any[]; renewOverrideEnabled: boolean
  setRenewOverrideEnabled: (v: boolean) => void
  renewOverrideParams: any[]; setRenewOverrideParams: (v: any) => void
}) {
  const selectedProvider = providers?.find((p: any) => String(p.id) === String(providerId))
  const nccRenew = selectedProvider?.api_config?.renew
  const nccParams = nccRenew?.params || {}
  const nccInherit = nccRenew?.inherit_params || []
  const nccDuration = nccRenew?.duration_param

  const hasNccConfig = nccRenew && (Object.keys(nccParams).length > 0 || nccInherit.length > 0 || nccDuration)

  if (!hasNccConfig) return (
    <Grid2 size={{ xs: 12 }}>
      <Box sx={{ p: 1.5, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 1.5 }}>
        <Typography sx={{ fontSize: 12, color: '#991b1b' }}>
          NCC chưa cấu hình gia hạn. Vào trang NCC → tab Gia hạn để cấu hình trước.
        </Typography>
      </Box>
    </Grid2>
  )

  return (
    <>
      <Grid2 size={{ xs: 12 }}>
        <Box sx={{ p: 1.5, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 1.5 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600, color: '#0c4a6e', mb: 0.5 }}>
            Params gia hạn từ NCC ({selectedProvider?.provider_code || selectedProvider?.title})
          </Typography>
          <Box sx={{ fontSize: 12, fontFamily: 'monospace', color: '#334155', lineHeight: 2 }}>
            {Object.entries(nccParams).map(([k, v]) => (
              <div key={k}><strong>{k}</strong> = {String(v)}</div>
            ))}
            {nccDuration && <div><strong>{nccDuration}</strong> = số ngày gia hạn</div>}
            {nccInherit.map((ip: any, i: number) => (
              <div key={i}><strong>{ip.param}</strong> = {ip.source}.{ip.field}</div>
            ))}
          </Box>
          <Typography sx={{ fontSize: 11, color: '#64748b', mt: 0.5, fontStyle: 'italic' }}>
            Không thể bỏ — NCC yêu cầu. Sửa tại trang NCC.
          </Typography>
        </Box>
      </Grid2>

      {/* Override toggle */}
      <Grid2 size={{ xs: 12 }}>
        <FormControlLabel
          control={<Checkbox checked={renewOverrideEnabled} onChange={e => setRenewOverrideEnabled(e.target.checked)} size='small' />}
          label={<Typography variant='body2' sx={{ fontSize: 12 }}>Custom thêm / ghi đè params cho SP này</Typography>}
        />
      </Grid2>

      {/* Override params table */}
      {renewOverrideEnabled && (
        <Grid2 size={{ xs: 12 }}>
          <Box sx={{ p: 1.5, background: '#f5f3ff', border: '1px solid #c4b5fd', borderRadius: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography sx={{ fontSize: 12, fontWeight: 600, color: '#7c3aed' }}>
                Params ghi đè / thêm mới cho SP này
              </Typography>
              <Button size='small' startIcon={<Plus size={14} />}
                onClick={() => setRenewOverrideParams((prev: any[]) => [...prev, { param: '', source: 'default', value: '' }])}>
                Thêm
              </Button>
            </Box>
            <Typography sx={{ fontSize: 11, color: '#64748b', mb: 1 }}>
              Trùng tên param với NCC → SP ghi đè. Tên mới → thêm vào request.
            </Typography>

            {renewOverrideParams.length === 0 && (
              <Typography sx={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
                Chưa có. Bấm Thêm để ghi đè hoặc thêm params.
              </Typography>
            )}

            {renewOverrideParams.map((row, i) => (
              <Box key={i} sx={{ mb: 1, p: 1, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 0.5 }}>
                  <IconButton size='small' color='error'
                    onClick={() => setRenewOverrideParams((prev: any[]) => prev.filter((_: any, idx: number) => idx !== i))}>
                    <Trash2 size={14} />
                  </IconButton>
                </Box>
                <Grid2 container spacing={1}>
                  <Grid2 size={{ xs: 12, sm: 3 }}>
                    <CustomTextField size='small' fullWidth label='Param gửi đi' placeholder='VD: loaiproxy'
                      value={row.param} onChange={(e: any) => {
                        const next = [...renewOverrideParams]; next[i] = { ...next[i], param: e.target.value }; setRenewOverrideParams(next)
                      }} />
                  </Grid2>
                  <Grid2 size={{ xs: 12, sm: 3 }}>
                    <CustomTextField size='small' select fullWidth label='Nguồn giá trị'
                      value={row.source} onChange={(e: any) => {
                        const next = [...renewOverrideParams]; next[i] = { ...next[i], source: e.target.value }; setRenewOverrideParams(next)
                      }}>
                      <MenuItem value='order_items'>order_items</MenuItem>
                      <MenuItem value='orders'>orders</MenuItem>
                      <MenuItem value='user_input'>User nhập</MenuItem>
                      <MenuItem value='default'>Mặc định (cố định)</MenuItem>
                    </CustomTextField>
                  </Grid2>
                  {(row.source === 'orders' || row.source === 'order_items') && (
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                      <CustomTextField size='small' fullWidth label='Field trong DB' placeholder='provider_item_id, proxy.protocol'
                        value={row.field || ''} onChange={(e: any) => {
                          const next = [...renewOverrideParams]; next[i] = { ...next[i], field: e.target.value }; setRenewOverrideParams(next)
                        }} />
                    </Grid2>
                  )}
                  {row.source === 'default' && (
                    <Grid2 size={{ xs: 12, sm: 6 }}>
                      <CustomTextField size='small' fullWidth label='Giá trị cố định' placeholder='VD: 4Gvinaphone'
                        value={row.value || ''} onChange={(e: any) => {
                          const next = [...renewOverrideParams]; next[i] = { ...next[i], value: e.target.value }; setRenewOverrideParams(next)
                        }} />
                    </Grid2>
                  )}
                  {row.source === 'user_input' && (
                    <>
                      <Grid2 size={{ xs: 6, sm: 3 }}>
                        <CustomTextField size='small' fullWidth label='Label hiện user' placeholder='Số ngày'
                          value={row.input_label || ''} onChange={(e: any) => {
                            const next = [...renewOverrideParams]; next[i] = { ...next[i], input_label: e.target.value }; setRenewOverrideParams(next)
                          }} />
                      </Grid2>
                      <Grid2 size={{ xs: 6, sm: 3 }}>
                        <CustomTextField size='small' select fullWidth label='Loại input'
                          value={row.input_type || 'string'} onChange={(e: any) => {
                            const next = [...renewOverrideParams]; next[i] = { ...next[i], input_type: e.target.value }; setRenewOverrideParams(next)
                          }}>
                          <MenuItem value='number'>Số</MenuItem>
                          <MenuItem value='string'>Chữ</MenuItem>
                          <MenuItem value='select'>Chọn từ danh sách</MenuItem>
                        </CustomTextField>
                      </Grid2>
                    </>
                  )}
                </Grid2>
              </Box>
            ))}
          </Box>
        </Grid2>
      )}
    </>
  )
})

// Helpers LocationTree (dependent dropdown) đã bỏ — location dùng field type=combo.

interface ServiceFormModalProps {
  open: boolean
  onClose: () => void
  serviceId?: number | null
  initialData?: any
}

export default function ServiceFormModal({ open, onClose, serviceId, initialData }: ServiceFormModalProps) {
  const isEditMode = !!serviceId
  const { isChild } = useBranding()

  // Data fetching
  const { data: providers = [], isLoading: loadingProviders } = useProviders()

  // Fetch chi tiết khi edit để lấy field hidden (api_provider) — dùng initialData làm placeholder
  const { data: fetchedData, isLoading: loadingService } = useServiceType(serviceId ?? undefined, isEditMode && open)
  const serviceData = fetchedData ?? initialData
  // Bỏ useServiceTypes() — chỉ dùng để derive protocols/ipVersions, đã hardcode sẵn

  // Mutations
  const createMutation = useCreateServiceType()
  const updateMutation = useUpdateServiceType(serviceId ?? undefined)

  // Out-of-form state
  const [multiInputFields, setMultiInputFields] = useState<Array<{ key: string; value: string }>>([{ key: '', value: '' }])
  const [priceFields, setPriceFields] = useState<Array<{ key: string; value: string; cost?: string; unit?: string; qty?: string; quantity_tiers?: Array<{ min: string; max: string; price: string; cost: string }> }>>([{ key: '', value: '', cost: '' }])
  const [isMultiInputModalOpen, setIsMultiInputModalOpen] = useState(false)
  // quantity_tiers cho per_unit mode
  const [quantityTiers, setQuantityTiers] = useState<Array<{ min: string; max: string; discount: string }>>([])

  const [pricingMode, setPricingMode] = useState<'fixed' | 'per_unit'>('fixed')
  // Residential: 'package' = giá cố định theo gói (số lượng KHÔNG nhân) | 'multiply' = × số lượng proxy (mặc định = hành vi cũ).
  const [priceQuantityMode, setPriceQuantityMode] = useState<'multiply' | 'package'>('multiply')

  // ─── Rào cho "Quyết định giá bán" (giá theo lựa chọn) ───────────────────────────────────
  // Giá của lựa chọn hiện là MỘT con số phẳng, không phân biệt 30/60/90 ngày — nhưng ngày hết
  // hạn vẫn cộng đủ theo mốc khách chọn. Cho bật ở sản phẩm nhiều mốc = khách chọn mốc dài
  // nhất mà trả tiền như mốc ngắn nhất.
  //
  // 👉 THÁO RÀO: khi nào khai được giá theo (lựa chọn × thời hạn) thì xoá đúng hàm này là xong —
  //    luật chỉ nằm ở đây, không rải trong component con.
  const chanQuyetDinhGia = useMemo<string | null>(() => {
    if (pricingMode === 'per_unit') {
      return 'Sản phẩm tính tiền theo ngày, khách tự nhập thời hạn — chưa dùng được giá theo lựa chọn.'
    }

    const soMoc = priceFields.filter(f => f.key && f.value).length
    if (soMoc > 1) {
      return `Sản phẩm đang có ${soMoc} mốc thời hạn. Giá theo lựa chọn chỉ là một con số, không phân biệt thời hạn — khách sẽ chọn mốc dài nhất mà trả tiền như mốc ngắn nhất. Rút còn 1 mốc thì bật được.`
    }

    return null
  }, [pricingMode, priceFields])

  // Thẻ sản phẩm lấy quốc gia từ nguồn nào. Mặc định 'auto' = đúng hành vi trước giờ,
  // nên sản phẩm cũ không khai gì cũng không đổi cách hiện.
  const [countryDisplay, setCountryDisplay] = useState<NguonQuocGia>('auto')
  const [productTranslations, setProductTranslations] = useState<ProductTranslations>({})
  // Gói GB: bật → command sync:package-usage gọi info_package_url của NCC cập nhật dung lượng/hạn còn lại.
  const [trackPackageUsage, setTrackPackageUsage] = useState<boolean>(false)
  const [timeUnit, setTimeUnit] = useState<'day' | 'month'>('day')
  const [priceDisplayUnit, setPriceDisplayUnit] = useState<'' | 'day' | 'month'>('')
  const [pricePerUnit, setPricePerUnit] = useState('')
  const [costPerUnit, setCostPerUnit] = useState('')

  const [formErrors, setFormErrors] = useState<string[]>([])
  const [formSuccess, setFormSuccess] = useState('')

  const [responseMappingRows, setResponseMappingRows] = useState<{ from: string; to: string; store: string }[]>([])
  const [purchaseOptions, setPurchaseOptions] = useState<PurchaseOption[]>([])
  const [previewColumns, setPreviewColumns] = useState(3)
  const [allowCustomAuth, setAllowCustomAuth] = useState(false)
  const [requireIp, setRequireIp] = useState(false)
  const [maxIps, setMaxIps] = useState(1)
  const [providerAuthType, setProviderAuthType] = useState<string | null>(null) // auth_type gốc từ site mẹ
  const [providerMaxIps, setProviderMaxIps] = useState<number | null>(null) // max_ips gốc từ site mẹ
  const [renewable, setRenewable] = useState(false)
  const [renewalDuration, setRenewalDuration] = useState('ncc')
  const [allowExpiredRenew, setAllowExpiredRenew] = useState('')
  const [renewOverrideEnabled, setRenewOverrideEnabled] = useState(false)
  const [renewOverrideParams, setRenewOverrideParams] = useState<Array<{
    param: string; source: string; field?: string; value?: string
    input_type?: string; input_label?: string; min?: number; max?: number
    options?: Array<{ value: string; label: string }>; is_duration?: boolean
  }>>([])

  const [discountTiers, setDiscountTiers] = useState<DiscountTier[]>([])
  const [costDiscountTiers, setCostDiscountTiers] = useState<DiscountTier[]>([])


  // Form
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
    setValue,
  } = useForm({
    resolver: async (data, context, options) => {
      try {
        const values = await schema.validate(data, { abortEarly: false })

        
return { values, errors: {} }
      } catch (err: any) {
        if (!err.inner || !Array.isArray(err.inner)) {
          console.error('Validation error:', err)
          
return { values: {}, errors: { name: { type: 'validation', message: err.message || 'Lỗi validation' } } }
        }

        const formattedErrors = err.inner.reduce(
          (allErrors: any, currentError: any) => ({
            ...allErrors,
            [currentError.path]: {
              type: currentError.type ?? 'validation',
              message: currentError.message
            }
          }),
          {}
        )

        
return { values: {}, errors: formattedErrors }
      }
    },
    mode: 'onSubmit',
    defaultValues: FORM_DEFAULT_VALUES
  })

  // Subscribe thay đổi provider_id → cập nhật duration options
  // Dùng useWatch thay vì watch() subscription để chỉ re-render khi field này đổi
  const watchedProviderId = useWatch({ control, name: 'provider_id' })
  const watchedProxyType = useWatch({ control, name: 'proxy_type' })
  const isResidential = watchedProxyType === 'residential'
  const selectedProviderMain = providers?.find((p: any) => String(p.id) === String(watchedProviderId))

  // NCC proxy tĩnh ISP (Proxyma) → section "Proxy tĩnh ISP / Gói NCC" + lưu kind='isp' (xem IspPackageSection)
  const isIspProvider = selectedProviderMain?.api_config?.kind === 'isp'

  const [watchedBodyApi, watchedMinQty, watchedMaxQty, watchedCountry] = useWatch({
    control, name: ['body_api', 'min_quantity', 'max_quantity', 'country'] as const
  })

  // Chỉ set khi admin CHỌN gói trong phiên này — null = giữ nguyên isp_* cũ (đã sống sót qua khoaLa)
  const [ispMetaOverride, setIspMetaOverride] = useState<IspMetadata | null>(null)

  // Danh sách domain thay host (ẩn đối tác) — lấy từ provider.api_config.proxy_host_options. CHUNG, không gate residential.
  const hostOverrideOptions: string[] = (() => {
    const raw = selectedProviderMain?.api_config?.proxy_host_options
    if (!Array.isArray(raw)) return []
    return raw.map((x: any) => (typeof x === 'string' ? x : x?.host || '')).filter((h: string) => !!h)
  })()

  // Residential metadata (kind/proxy_host/tariff_durations/shared_proxy_hosts/custom_fields)
  // Tách state riêng để không động vào purchaseOptions cũ. Submit merge khi isResidential.
  const [residentialMeta, setResidentialMeta] = useState<any>({})
  // Cấu hình chế độ xoay (mode mới): cho xoay tay / cho bật auto / chu kỳ tối thiểu (sàn 60s)
  const [rotationConfig, setRotationConfig] = useState<{ allow_manual: boolean; allow_auto: boolean; min_interval: number }>({ allow_manual: true, allow_auto: true, min_interval: 60 })


  // Load service data when editing
  useEffect(() => {
    if (serviceData && isEditMode) {
      let bodyApiString = ''

      if (serviceData.api_body) {
        try {
          bodyApiString =
            typeof serviceData.api_body === 'string'
              ? serviceData.api_body
              : JSON.stringify(serviceData.api_body, null, 2)
        } catch (error) {
          bodyApiString = ''
        }
      }

      // Parse multi_inputs (có thể là JSON string hoặc array)
      let multiInputs = serviceData.multi_inputs

      if (typeof multiInputs === 'string') { try { multiInputs = JSON.parse(multiInputs) } catch { multiInputs = null } }

      if (multiInputs && Array.isArray(multiInputs)) {
        setMultiInputFields(multiInputs.length > 0 ? multiInputs : [{ key: '', value: '' }])
      }

      // Parse price_by_duration (có thể là JSON string hoặc array)
      let priceDurations = serviceData.price_by_duration

      if (typeof priceDurations === 'string') { try { priceDurations = JSON.parse(priceDurations) } catch { priceDurations = null } }

      if (priceDurations && Array.isArray(priceDurations)) {
        setPriceFields(
          priceDurations.length > 0
            ? priceDurations.map((item: any) => ({
                key: item.key || '',
                value: item.value || '',
                cost: item.cost || '',
                unit: item.unit || '',
                qty: item.qty != null ? String(item.qty) : '',
                quantity_tiers: item.quantity_tiers || []
              }))
            : [{ key: '', value: '', cost: '' }]
        )
      }

      // Load pricing mode fields
      setPricingMode(serviceData.pricing_mode || 'fixed')
      setTimeUnit(serviceData.time_unit || 'day')
      setPriceDisplayUnit(serviceData.price_display_unit || '')
      setPricePerUnit(serviceData.price_per_unit?.toString() || '')
      setCostPerUnit(serviceData.cost_per_unit?.toString() || '')

      // Parse protocols (có thể là JSON string hoặc array)
      let parsedProtocols = serviceData.protocols

      if (typeof parsedProtocols === 'string') { try { parsedProtocols = JSON.parse(parsedProtocols) } catch { parsedProtocols = [] } }

      reset({
        name: serviceData.name || '',
        api_provider: serviceData.api_provider || '',
        cost_price: serviceData.cost_price || undefined,
        code: serviceData.code || '',
        status: serviceData.status || 'active',
        provider_id: serviceData.provider_id || '',
        type: serviceData.type?.toString() || '0',
        ip_version: serviceData.ip_version?.toLowerCase() || 'ipv4',
        protocols: parsedProtocols || [],
        body_api: bodyApiString,
        proxy_type: serviceData.proxy_type?.toLowerCase() || '',
        country: Array.isArray(serviceData.country) ? serviceData.country
          : (serviceData.country ? serviceData.country.toLowerCase().split(',').map((c: string) => c.trim()).filter(Boolean) : []),
        note: serviceData.note || '',
        tag: serviceData.tag || '',
        is_purchasable: serviceData.is_purchasable !== false,
        min_quantity: serviceData.min_quantity ?? 1,
        max_quantity: serviceData.max_quantity ?? 100,
        auth_type: serviceData.auth_type || '',
        bandwidth: serviceData.bandwidth || '',
        rotation_type: serviceData.rotation_type || '',
        rotation_mode: serviceData.rotation_mode || '',
        rotation_interval: serviceData.rotation_interval || '',
        request_limit: serviceData.request_limit || '',
        concurrent_connections: serviceData.concurrent_connections ?? undefined,
        pool_size: serviceData.pool_size || '',
        metadata_json: '',
      })

      // Load purchase options + allow_custom_auth từ metadata
      const meta = serviceData.metadata || {}
      setAllowCustomAuth(!!meta.allow_custom_auth)
      setRequireIp(!!meta.require_ip)
      setMaxIps(meta.max_ips || 1)
      setProviderAuthType(meta.provider_auth_type || null)
      setProviderMaxIps(meta.provider_max_ips || meta.max_ips || null)
      setRenewable(!!meta.renewable)
      setRenewalDuration(meta.renewal_duration || 'ncc')
      setAllowExpiredRenew(meta.allow_expired_renew != null ? String(meta.allow_expired_renew) : '')
      setRenewOverrideEnabled(Array.isArray(meta.renew_override_params) && meta.renew_override_params.length > 0)
      setRenewOverrideParams(meta.renew_override_params || [])
      setDiscountTiers(meta.discount_tiers || [])
      setCostDiscountTiers(meta.cost_discount_tiers || [])
      setQuantityTiers(meta.quantity_tiers || [])
      setResponseMappingRows(
        Array.isArray(meta.response_mapping)
          ? meta.response_mapping.map((r: any) => ({ from: r.from || '', to: r.to || '', store: r.store || 'metadata' }))
          : []
      )
      setPriceQuantityMode(meta.price_quantity_mode === 'package' ? 'package' : 'multiply')
      setIspMetaOverride(null)
      setCountryDisplay(nguonQuocGiaCua({ metadata: meta }))
      setProductTranslations(readProductTranslations(meta))
      setTrackPackageUsage(meta.track_package_usage === true)
      // Cấu hình chế độ xoay — default cho cả 2 mode; SP cũ chưa có metadata.rotation thì lấy rotation_interval cũ làm min (sàn 60s)
      {
        const rot = meta.rotation || {}
        setRotationConfig({
          allow_manual: rot.allow_manual !== false,
          allow_auto: rot.allow_auto !== false,
          min_interval: Math.max(parseInt(rot.min_interval) || parseInt(serviceData.rotation_interval) || 60, 60),
        })
      }
      // Residential metadata — load nếu kind=residential
      if (meta.kind === 'residential') {
        setResidentialMeta({
          kind: 'residential',
          proxy_host: meta.proxy_host || '',
          shared_proxy_hosts: meta.shared_proxy_hosts || [],
          tariff_durations: meta.tariff_durations || {},
          custom_fields: meta.custom_fields || []
        })
      } else {
        // Non-residential vẫn có thể có proxy_host (domain thay host chung) → load để hiện lại.
        setResidentialMeta(meta.proxy_host ? { proxy_host: meta.proxy_host } : {})
      }

      if (meta.custom_fields && Array.isArray(meta.custom_fields)) {
        const loaded = meta.custom_fields.map((f: any) => ({
          key: f.key || f.param || '',
          param_name: f.param_name || f.param || '',
          label: f.label || '',
          type: f.type || 'select',
          required: f.required || false,
          default: f.default || '',
          // Di trú signal cũ: field country tạo qua picker api_countries có flag nhưng KHÔNG có display_type.
          // CheckoutModal render cờ cho chúng qua source='api_countries' (nay đã bỏ) → nâng thành country_flag
          // để re-save không mất cờ (f.source vẫn còn trong JSON cũ dù form mới không ghi nữa).
          display_type: f.display_type || (f.source === 'api_countries' ? 'country_flag' : ''),
          options: (f.options || [{ provider_value: '', label: '' }]).map((o: any) => ({
            ...o,
            provider_value: o.provider_value ?? o.value ?? '',
          })),
          stage: f.stage === 'fetch' ? 'fetch' : 'buy',
          // Thiếu dòng này thì mở form ra công tắc về "Không", bấm Lưu là MẤT cấu hình giá.
          // (`options` dùng `...o` nên price/cost của từng lựa chọn tự được giữ.)
          price_driver: !!f.price_driver,
          unit: f.unit,
          min: f.min,
          max: f.max,
          step: f.step,
          unit_price: f.unit_price,
          unit_cost: f.unit_cost,
          components: Array.isArray(f.components) ? f.components : undefined,

          // ⚠ GIỮ NGUYÊN BẢN GỐC — form chỉ hiểu một phần các khoá.
          // Khoá form không biết (source, depends_on, options_by_parent…) phải sống sót qua vòng
          // mở-ra-rồi-Lưu. Trước đây form dựng lại field từ danh sách trắng nên chúng bị xoá sạch:
          // SP "Proxyma Residential" mất hẳn 2 tuỳ chọn Khu vực / Thành phố.
          __raw: f,
        }))
        setPurchaseOptions(loaded)
      } else {
        setPurchaseOptions([])
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceData, isEditMode, reset, open])

  // Reset form when modal opens for create
  useEffect(() => {
    if (open && !isEditMode) {
      reset(FORM_DEFAULT_VALUES)
      setMultiInputFields([{ key: '', value: '' }])
      setPriceFields([{ key: '', value: '', cost: '' }])
      setPurchaseOptions([])
      setResponseMappingRows([])
      setAllowCustomAuth(false)
      setRequireIp(false)
      setMaxIps(1)
      setRenewable(false)
      setRenewalDuration('')
      setAllowExpiredRenew('')
      setRenewOverrideEnabled(false)
      setRenewOverrideParams([])
      setDiscountTiers([])
      setQuantityTiers([])
      setResidentialMeta({})
      setRotationConfig({ allow_manual: true, allow_auto: true, min_interval: 60 })
      setPricingMode('fixed')
      setPriceQuantityMode('multiply')
      setIspMetaOverride(null)
      setCountryDisplay('auto')
      setProductTranslations({})
      setTrackPackageUsage(false)
      setTimeUnit('day')
      setPricePerUnit('')
      setCostPerUnit('')

      setFormErrors([])
    }
  }, [open, isEditMode, reset])

  const MenuProps = useMemo(() => ({
    PaperProps: {
      style: {
        maxHeight: 48 * 4.5 + 8,
        width: 250
      }
    }
  }), [])

  const onSubmit = (data: any) => {
    setFormErrors([])

    // NCC bật "bắt buộc ẩn host đối tác" → SP phải chọn "Domain thay host", thiếu → chặn lưu (chống quên lộ NCC).
    if (selectedProviderMain?.api_config?.require_host_override === true && !residentialMeta?.proxy_host) {
      setFormErrors(['NCC này bắt buộc ẩn host đối tác — vui lòng chọn "Domain thay host" ở phần cấu hình cơ bản.'])
      return
    }

    // Normalize country: array → comma-separated string cho BE
    if (Array.isArray(data.country)) {
      data.country = data.country.join(',')
    }

    const formattedPriceFields = priceFields.map((field: any) => {
      const qtyTiers = (field.quantity_tiers || []).filter((t: any) => t.min && (t.price || t.cost))
      const qtyVal = parseInt(field.qty || '', 10)
      return {
        key: field.key,
        value: field.value,
        cost: field.cost ?? '',
        ...(field.unit ? { unit: field.unit } : {}),
        ...(qtyVal > 0 ? { qty: qtyVal } : {}),
        ...(qtyTiers.length > 0 ? { quantity_tiers: qtyTiers } : {})
      }
    })

    // Clean empty Tiptap content to null
    const cleanNote = data.note && data.note !== '<p></p>' ? data.note : null

    // Auto-tính cost_price từ min(price_by_duration[].cost)
    const costs = formattedPriceFields.map((p: any) => parseInt(p.cost) || 0).filter((c: number) => c > 0)
    const autoCostPrice = costs.length > 0 ? Math.min(...costs) : data.cost_price || 0

    // Build metadata từ purchase options.
    // Giữ field nếu: không phải select · HOẶC có option đã điền · HOẶC là dropdown PHỤ THUỘC
    // (Khu vực/Thành phố dùng options_by_parent chứ không dùng options phẳng → điều kiện cũ
    //  `options.some(provider_value)` xoá trắng chúng mỗi lần Lưu).
    const isDependentField = (o: any) => {
      const raw = o.__raw || {}

      return !!(raw.options_by_parent || raw.depends_on || o.depends_on)
    }

    const validOptions = purchaseOptions.filter(o =>
      o.key && o.label && (
        o.type !== 'select' ||
        o.options.some(opt => (opt as any).provider_value) ||
        isDependentField(o)
      )
    )

    // Ghi field: BẮT ĐẦU TỪ BẢN GỐC rồi mới đắp giá trị form lên.
    // Khoá nào form quản lý thì ghi đè hẳn (kể cả xoá khi admin bỏ trống); khoá form KHÔNG biết
    // thì giữ nguyên văn. Đây là luật "không hiểu thì để nguyên" — chống lặp lại sự cố mất
    // Khu vực/Thành phép khi mở ra bấm Lưu.
    const buildField = (o: any) => {
      const out: any = { ...(o.__raw || {}) }

      out.key = o.key
      out.param_name = o.param_name || o.key
      out.label = o.label
      out.type = o.type || 'select'
      out.required = o.required
      out.default = o.default || (o.type === 'select' ? o.options[0]?.value || '' : '')

      if (o.display_type) out.display_type = o.display_type
      else delete out.display_type

      if (o.stage === 'fetch') out.stage = 'fetch'
      else delete out.stage

      // "Trường này quyết định giá bán" — form QUẢN LÝ khoá này nên phải ghi tường minh.
      // Chỉ ghi khi bật; tắt thì xoá hẳn để cấu hình sạch, BE hiểu là dùng giá chung của SP.
      if (o.price_driver) out.price_driver = true
      else delete out.price_driver

      // Ô nhập số quyết định giá (bán theo GB) — form quản lý các khoá này: chỉ ghi khi đúng loại.
      const NUM_KEYS = ['unit', 'min', 'max', 'step', 'unit_price', 'unit_cost'] as const

      NUM_KEYS.forEach(k => {
        const v = o[k]

        if (o.type === 'number' && o.price_driver && v !== undefined && v !== null && v !== '') out[k] = k === 'unit' ? String(v) : Number(v)
        else delete out[k]
      })

      if (o.type === 'select') {
        const built = o.options.filter((opt: any) => opt.provider_value).map((opt: any) => {
          // Giữ luôn khoá lạ của từng lựa chọn (vd cờ, mã vùng NCC thêm sau)
          const OPT_KNOWN = ['provider_value', 'value', 'label', 'key', 'flag', 'label_i18n', 'values']
          const optExtra: any = {}

          Object.keys(opt || {}).forEach(k => { if (!OPT_KNOWN.includes(k)) optExtra[k] = opt[k] })

          const entry: any = { ...optExtra, provider_value: opt.provider_value, label: opt.label }

          entry.key = opt.key || opt.flag || opt.label.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
          if (opt.flag) entry.flag = opt.flag

          // Preserve label_i18n nếu admin đã nhập (chỉ giữ các locale có giá trị thật)
          const i18n = opt.label_i18n

          if (i18n && typeof i18n === 'object') {
            const filtered: Record<string, string> = {}

            Object.entries(i18n).forEach(([loc, val]) => {
              if (typeof val === 'string' && val.trim()) filtered[loc] = val.trim()
            })
            if (Object.keys(filtered).length > 0) entry.label_i18n = filtered
          }

          return entry
        })

        // CHỈ đè khi form thật sự dựng được danh sách. Dropdown phụ thuộc (Khu vực/Thành phố) không có
        // options phẳng → built rỗng → GIỮ NGUYÊN options gốc thay vì ghi đè thành mảng rỗng.
        if (built.length > 0) out.options = built
      }

      // Combo: lưu components (map param NCC) + options gói (key tự sinh từ label + values)
      if (o.type === 'combo') {
        out.components = (o.components || []).filter((c: any) => c.key && c.param_name)
        out.options = (o.options || []).filter((opt: any) => opt.label).map((opt: any) => {
          const key = opt.key || opt.label.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
          const entry: any = { key, label: opt.label, values: opt.values || {} }

          if (opt.flag) entry.flag = opt.flag

          return entry
        })
      }

      return out
    }

    const metadata = validOptions.length > 0 ? { custom_fields: validOptions.map(buildField) } : null

    // ⚠ GIỮ NGUYÊN KHOÁ metadata FORM KHÔNG QUẢN LÝ — cùng luật __raw đã dùng cho custom_fields.
    //
    // metadataFinal trước đây dựng lại từ danh sách trắng, nên khoá nào form không biết là mất sạch
    // khi Lưu. SP #43 "ISP 1 IP" và #44 "ISP 5 IP" có `kind='isp'` + 6 khoá `isp_*`
    // (isp_ports, isp_country, isp_plan_id, isp_cost_usd, isp_tariff_id, isp_purpose_id)
    // → mở ra bấm Lưu KHÔNG SỬA GÌ là bay toàn bộ cấu hình ISP.
    // BE ghi đè nguyên khối (`'metadata' => $validated['metadata'] ?? null`), KHÔNG gộp — nên mất là mất thật.
    // (Form site con không dính: nó đã `...existingMeta` sẵn — ChildServiceFormModal:669.)
    //
    // `kind` và `proxy_host` CỐ Ý không nằm trong danh sách dưới: form chỉ ghi chúng cho residential,
    // nên phải để chúng sống sót từ bản cũ rồi mới cho phần residential ghi đè bên dưới.
    const KHOA_FORM_QUAN_LY = [
      'custom_fields', 'price_quantity_mode', 'track_package_usage', 'allow_custom_auth',
      'require_ip', 'max_ips', 'renewable', 'renewal_duration', 'allow_expired_renew',
      'renew_override_params', 'discount_tiers', 'cost_discount_tiers', 'quantity_tiers',
      'response_mapping', 'provider_auth_type', 'provider_max_ips', 'shared_proxy_hosts', 'rotation',
      // Khoá MỚI (nguồn hiển thị quốc gia) — nằm trong danh sách này thì form BẮT BUỘC phải tự ghi
      // lại ở `metadataFinal` bên dưới, không thì mở ra bấm Lưu là mất. Đúng bài học 05/08.
      'country_display',
    ]

    const metaGoc = (serviceData?.metadata && typeof serviceData.metadata === 'object') ? serviceData.metadata : {}

    const khoaLa = Object.fromEntries(
      Object.entries(metaGoc).filter(([k]) => !KHOA_FORM_QUAN_LY.includes(k))
    )

    // Merge allow_custom_auth vào metadata
    const metadataFinal: Record<string, unknown> = {
      ...khoaLa,
      ...(metadata || {}),
      product_i18n: cleanProductTranslations(productTranslations),
      price_quantity_mode: priceQuantityMode === 'package' ? 'package' : undefined, // chỉ lưu khi package, mặc định bỏ → 'multiply'
      country_display: countryDisplay !== 'auto' ? countryDisplay : undefined, // 'auto' = hành vi cũ → không cần lưu
      track_package_usage: trackPackageUsage ? true : undefined, // bật → sync:package-usage cập nhật dung lượng còn lại
      allow_custom_auth: allowCustomAuth,
      require_ip: requireIp || undefined,
      max_ips: maxIps > 1 ? maxIps : undefined,
      renewable: renewable || undefined,
      renewal_duration: renewable ? (renewalDuration || 'ncc') : undefined,
      allow_expired_renew: allowExpiredRenew === 'true' ? true : (allowExpiredRenew === 'false' ? false : undefined),
      renew_override_params: renewOverrideEnabled && renewOverrideParams.filter(p => p.param).length > 0
        ? renewOverrideParams.filter(p => p.param) : undefined,
      discount_tiers: pricingMode === 'per_unit' ? discountTiers.filter(t => t.min && t.discount) : undefined,
      cost_discount_tiers: pricingMode === 'per_unit' ? costDiscountTiers.filter(t => t.min && t.discount) : undefined,
      quantity_tiers: pricingMode === 'per_unit' && quantityTiers.length > 0
        ? quantityTiers.filter(t => t.min && t.discount) : undefined,
      response_mapping: responseMappingRows.filter(r => r.from && r.to).length > 0
        ? responseMappingRows.filter(r => r.from && r.to).map(r => ({ from: r.from, to: r.to, store: r.store }))
        : undefined,
      provider_auth_type: providerAuthType || undefined,
      provider_max_ips: providerMaxIps || undefined,
    }

    // Domain thay host (ẩn đối tác) — CHUNG, lưu cho MỌI sản phẩm (không gate residential).
    if (residentialMeta?.proxy_host) metadataFinal.proxy_host = residentialMeta.proxy_host

    // Các field riêng residential.
    if (isResidential) {
      metadataFinal.kind = 'residential'
      if (residentialMeta?.shared_proxy_hosts)  metadataFinal.shared_proxy_hosts = residentialMeta.shared_proxy_hosts
    }

    // SP thuộc NCC ISP: kind LUÔN là 'isp' (kể cả khi lỡ chọn Proxy Type "Dân cư") + giá theo gói.
    // Trước đây kind='residential' dính lại vì form không quản lý kind của SP ISP (SP #46).
    if (isIspProvider) {
      metadataFinal.kind = 'isp'
      metadataFinal.price_quantity_mode = 'package'
      if (ispMetaOverride) Object.assign(metadataFinal, ispMetaOverride)
    }

    // Cấu hình chế độ xoay — chỉ SP xoay (type=1). min_interval sàn 60s.
    // Giữ cột rotation_interval = min_interval cho backfill/child-sync fallback (BE đọc khi item thiếu auto_rotate_interval).
    if (String(data.type) === '1') {
      const minInt = Math.max(Number(rotationConfig.min_interval) || 60, 60)
      metadataFinal.rotation = {
        allow_manual: rotationConfig.allow_manual,
        allow_auto: rotationConfig.allow_auto,
        min_interval: minInt,
      }
      data.rotation_interval = String(minInt)
    }

    const submitData: any = {
      ...data,
      note: cleanNote,
      api_type: 'buy_api',
      multi_inputs: multiInputFields,
      // per_unit: giữ price_by_duration cũ nếu có (không xóa mốc)
      price_by_duration: pricingMode === 'per_unit' && formattedPriceFields.filter((f: any) => f.key).length === 0
        ? (serviceData?.price_by_duration || [])
        : formattedPriceFields,
      cost_price: autoCostPrice,
      metadata: metadataFinal,
      pricing_mode: pricingMode,
      time_unit: timeUnit,
      price_display_unit: priceDisplayUnit || null,
      price_per_unit: pricingMode === 'per_unit' ? (parseInt(pricePerUnit) || null) : null,
      cost_per_unit: pricingMode === 'per_unit' ? (parseFloat(costPerUnit) || null) : null,
    }
    delete submitData.metadata_json

    // Validate giá BẮT BUỘC client-side (BE cũng validate ở ServiceTypeController::validatePricingOrFail)
    // Mục đích: user thấy lỗi NGAY không cần round-trip API + scroll lên đầu form.
    if (pricingMode === 'per_unit') {
      const ppu = parseInt(pricePerUnit) || 0
      if (ppu <= 0) {
        setFormErrors(['Giá theo đơn vị (đ/ngày) phải lớn hơn 0. Nhập giá ở mục "Giá per_unit" trước khi lưu.'])
        document.getElementById('service-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

        return
      }
    } else {
      const hasValidPrice = formattedPriceFields.some((p: any) => parseInt(p.value) > 0)
      if (!hasValidPrice) {
        setFormErrors(['Phải có ít nhất 1 mức giá bán > 0. Thêm mốc giá ở mục "Giá theo thời gian" trước khi lưu.'])
        document.getElementById('service-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

        return
      }
    }

    const mutation = isEditMode ? updateMutation : createMutation

    mutation.mutate(submitData, {
      onSuccess: () => {
        setFormErrors([])
        setFormSuccess(isEditMode ? 'Cập nhật dịch vụ thành công!' : 'Thêm dịch vụ thành công!')
        document.getElementById('service-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      },
      onError: (error: any) => {
        console.error('API error:', error?.response?.status, error?.response?.data || error?.message)
        const res = error?.response?.data
        const errors: string[] = []

        // Parse validation errors object từ Laravel → set lỗi trực tiếp vào field
        if (res?.errors && typeof res.errors === 'object') {
          Object.entries(res.errors).forEach(([field, fieldErrors]: [string, any]) => {
            const msg = Array.isArray(fieldErrors) ? fieldErrors[0] : fieldErrors
            const feField = field === 'api_body' ? 'body_api' : field

            setError(feField as any, { type: 'server', message: msg })
            errors.push(msg)
          })

        } else if (res?.message) {
          errors.push(res.message)
        } else {
          errors.push('Có lỗi xảy ra, vui lòng thử lại')
        }

        setFormErrors(errors)

        // Scroll to top of dialog to show error
        document.getElementById('service-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  }

  const onError = (validationErrors: any) => {
    console.error('Form validation errors:', validationErrors)

    const messages = Object.values(validationErrors)
      .map((error: any) => error?.message)
      .filter(Boolean) as string[]

    setFormErrors(messages)

    // Scroll to top of dialog to show error
    document.getElementById('service-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  // useWatch cô lập re-render — chỉ re-render khi các field này thay đổi
  const [watchedType, watchedRotationType, watchedTag, watchedStatus, watchedAuthType, watchedRotationMode] = useWatch({
    control,
    name: ['type', 'rotation_type', 'tag', 'status', 'auth_type', 'rotation_mode'],
  })

  // "Tự xoay" = nhà cung cấp tự đổi IP, KHÔNG có lệnh xoay để gọi → 2 công tắc bên dưới vô nghĩa.
  // BE khoá theo chính cột này nên đây chỉ là phần nói cho admin biết, không phải nơi quyết định.
  const isSelfRotatingProduct = watchedRotationMode === 'rotate_auto'

  // Duration options — useMemo thay vì useState+useEffect (tránh infinite loop)
  const { durationOptions, durationUrlMap } = useMemo(() => {
    try {
      const prov = providers?.find((p: any) => String(p.id) === String(watchedProviderId))

      if (!prov?.api_config) return { durationOptions: DEFAULT_DURATION_OPTIONS_CONST, durationUrlMap: {} as Record<string, string> }

      const config = typeof prov.api_config === 'string' ? JSON.parse(prov.api_config) : prov.api_config
      const buyKey = watchedType === '0' ? 'buy_static' : 'buy_rotating'
      const urlByDuration = (config?.[buyKey] ?? config?.buy)?.url_by_duration

      if (!urlByDuration || typeof urlByDuration !== 'object' || Object.keys(urlByDuration).length === 0) {
        return { durationOptions: DEFAULT_DURATION_OPTIONS_CONST, durationUrlMap: {} as Record<string, string> }
      }

      return {
        durationUrlMap: urlByDuration as Record<string, string>,
        durationOptions: Object.keys(urlByDuration)
          .map(key => ({ value: key, label: LABEL_MAP_CONST[key] || `${key} ngày` }))
          .sort((a, b) => Number(a.value) - Number(b.value))
      }
    } catch {
      return { durationOptions: DEFAULT_DURATION_OPTIONS_CONST, durationUrlMap: {} as Record<string, string> }
    }
  }, [providers, watchedProviderId, watchedType])

  const { data: countries } = useCountries()

  const toggleTag = useCallback((preset: string) => {
    const current = watchedTag ? watchedTag.split(',').map((t: string) => t.trim()).filter(Boolean) : []
    const updated = current.includes(preset) ? current.filter((t: string) => t !== preset) : [...current, preset]

    setValue('tag', updated.join(', '))
  }, [watchedTag, setValue])
  const notePlaceholder = watchedType === '1' ? ROTATING_PLACEHOLDER : STATIC_PLACEHOLDER

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth='xl' fullWidth
        PaperProps={DIALOG_PAPER_SX}
        sx={DIALOG_SX}
        fullScreen={false}>
        <DialogTitle sx={DIALOG_TITLE_SX}>
          <span style={{ fontWeight: 700, fontSize: '16px' }}>
            {isEditMode ? 'Chỉnh sửa dịch vụ' : 'Thêm dịch vụ mới'}
          </span>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              borderRadius: '6px',
              padding: '4px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              color: 'white'
            }}
          >
            <X size={20} />
          </button>
        </DialogTitle>

        <DialogContent sx={DIALOG_CONTENT_SX}>
          {/* Loading overlay khi đang xử lý */}
          {isPending && (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                zIndex: 10,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(2px)',
                borderRadius: '8px',
              }}
            >
              <CircularProgress size={48} sx={{ color: '#F6734B', mb: 2 }} />
              <Typography variant='body1' fontWeight={700} sx={{ color: '#1e293b' }}>
                {isEditMode ? 'Đang cập nhật dịch vụ...' : 'Đang tạo dịch vụ mới...'}
              </Typography>
              <Typography variant='caption' sx={{ color: '#64748b', mt: 0.5 }}>
                Vui lòng chờ trong giây lát
              </Typography>
            </Box>
          )}

          {/* Left: Form — compact inputs */}
          <Box sx={FORM_BOX_SX}>
          {loadingService && isEditMode && !initialData ? (
            <Box display='flex' justifyContent='center' alignItems='center' minHeight='300px'>
              <CircularProgress />
            </Box>
          ) : (
            <form id='service-form' onSubmit={handleSubmit(onSubmit, onError)}>
              {/* Inline error alert */}
              <Collapse in={formErrors.length > 0}>
                <Alert
                  severity='error'
                  icon={<AlertCircle size={20} />}
                  action={
                    <IconButton size='small' color='inherit' onClick={() => setFormErrors([])}>
                      <X size={16} />
                    </IconButton>
                  }
                  sx={{
                    mb: 2,
                    borderRadius: '8px',
                    border: '1px solid #fca5a5',
                    '& .MuiAlert-message': { width: '100%' }
                  }}
                >
                  <Typography variant='body2' fontWeight={700} sx={{ mb: formErrors.length > 1 ? 0.5 : 0 }}>
                    {isEditMode ? 'Cập nhật thất bại' : 'Tạo dịch vụ thất bại'}
                  </Typography>
                  {formErrors.length === 1 ? (
                    <Typography variant='body2'>{formErrors[0]}</Typography>
                  ) : (
                    <ul style={{ margin: '4px 0 0', paddingLeft: '18px' }}>
                      {formErrors.map((msg, i) => (
                        <li key={i}>
                          <Typography variant='body2'>{msg}</Typography>
                        </li>
                      ))}
                    </ul>
                  )}
                </Alert>
              </Collapse>

              {/* Inline success alert */}
              {formSuccess && (
                <div
                  data-form-alert
                  style={{
                    marginBottom: 16, padding: '12px 16px', borderRadius: 8,
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                    fontSize: 14, fontWeight: 600, animation: 'fadeIn 0.3s ease',
                    background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#15803d',
                  }}
                >
                  <span>✓ {formSuccess}</span>
                  <button onClick={() => setFormSuccess('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 18, padding: '0 4px', lineHeight: 1 }}>×</button>
                </div>
              )}

              {/* ========== Section 1: Thông tin cơ bản ========== */}
              <div style={{ background: '#fafbfc', borderRadius: '10px', padding: '14px 16px', marginBottom: '14px', border: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ width: '26px', height: '26px', borderRadius: '7px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Info size={13} color='#3b82f6' />
                  </div>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b' }}>Thông tin cơ bản</span>
                </div>
              <Grid2 container spacing={1.5}>
                {/* Row 1 — Sản phẩm: Provider | Tên | Mã (4-4-4) */}
                <Grid2 size={{ xs: 12, sm: 4 }}>
                  <Controller
                    name='provider_id'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField {...field} fullWidth select label='Provider' disabled={loadingProviders}>
                        <MenuItem value=''><em>{loadingProviders ? '...' : '—'}</em></MenuItem>
                        {providers?.filter((p: any) => p.status === 'active').map((provider: any) => (
                          <MenuItem key={provider.id} value={provider.id}>
                            <span style={{ color: '#94a3b8', fontSize: 12, marginRight: 4 }}>#{provider.id}</span>
                            {provider.title || provider.name}
                            {provider.provider_code && (
                              <span style={{ color: '#6366f1', fontSize: 11, marginLeft: 4, fontFamily: 'monospace' }}>
                                [{provider.provider_code}]
                              </span>
                            )}
                          </MenuItem>
                        ))}
                      </CustomTextField>
                    )}
                  />
                </Grid2>

                <Grid2 size={{ xs: 12, sm: 4 }}>
                  <Controller
                    name='name'
                    control={control}
                    render={({ field }) => (
                      <ComposingTextField
                        field={field}
                        required
                        fullWidth
                        label='Tên dịch vụ'
                        placeholder='Proxy Xoay VN SV1'
                        error={!!errors.name}
                        helperText={errors.name?.message}
                      />
                    )}
                  />
                </Grid2>

                <Grid2 size={{ xs: 12, sm: 4 }}>
                  <Controller
                    name='code'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField
                        {...field}
                        fullWidth
                        label='Mã sản phẩm (Code)'
                        placeholder='Để trống tự tạo'
                        helperText={serviceId ? `ID: ${serviceId}` : 'Site con dùng code này để mua hàng'}
                      />
                    )}
                  />
                </Grid2>

                {/* Row 2 — Phân loại: Loại | Proxy Type | IP Version | Chế độ xoay (3-3-3-3) */}
                <Grid2 size={{ xs: 6, sm: 3 }}>
                  <Controller
                    name='type'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField {...field} fullWidth select label='Loại' error={!!errors.type} helperText={errors.type?.message}>
                        <MenuItem value='0'>Tĩnh</MenuItem>
                        <MenuItem value='1'>Xoay</MenuItem>
                      </CustomTextField>
                    )}
                  />
                </Grid2>

                <Grid2 size={{ xs: 6, sm: 3 }}>
                  <Controller
                    name='proxy_type'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField {...field} fullWidth select label='Proxy Type' value={field.value || ''}>
                        <MenuItem value=''><em>—</em></MenuItem>
                        <MenuItem value='residential'>Dân cư</MenuItem>
                        <MenuItem value='datacenter'>Datacenter</MenuItem>
                      </CustomTextField>
                    )}
                  />
                </Grid2>

                {/* Domain thay host (ẩn đối tác) — CHUNG mọi sản phẩm. Dropdown compact, cùng style các field khác. */}
                {selectedProviderMain && (
                  <Grid2 size={{ xs: 12, sm: 6 }}>
                    {hostOverrideOptions.length > 0 ? (
                      <CustomTextField select fullWidth size='small' label='Domain thay host (ẩn đối tác)'
                        value={residentialMeta?.proxy_host || ''}
                        onChange={(e: any) => setResidentialMeta({ ...residentialMeta, proxy_host: e.target.value })}
                        helperText='Thay host NCC bằng domain này (CNAME). Trống = giữ host gốc.'>
                        <MenuItem value=''><em>— Không thay (giữ host NCC)</em></MenuItem>
                        {hostOverrideOptions.map(h => <MenuItem key={h} value={h}>{h}</MenuItem>)}
                      </CustomTextField>
                    ) : (
                      <CustomTextField select fullWidth size='small' label='Domain thay host (ẩn đối tác)' value='' disabled
                        helperText='NCC chưa có domain — thêm ở NCC → tab Residential → "Domain trung gian".'>
                        <MenuItem value=''>—</MenuItem>
                      </CustomTextField>
                    )}
                  </Grid2>
                )}

                <Grid2 size={{ xs: 6, sm: 3 }}>
                  <Controller
                    name='ip_version'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField {...field} fullWidth select label='IP Version'>
                        {IP_VERSION_OPTIONS.map(opt => (
                          <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                        ))}
                      </CustomTextField>
                    )}
                  />
                </Grid2>

                <Grid2 size={{ xs: 6, sm: 3 }}>
                  <Controller
                    name='rotation_mode'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField {...field} fullWidth select label='Chế độ xoay' value={field.value || ''}>
                        <MenuItem value=''><em>— Mặc định</em></MenuItem>
                        {Object.entries(ROTATION_MODE_LABELS).map(([value, label]) => (
                          <MenuItem key={value} value={value}>{label}</MenuItem>
                        ))}
                      </CustomTextField>
                    )}
                  />
                </Grid2>

                <Grid2 size={{ xs: 6, sm: 3 }}>
                  <Controller
                    name='country'
                    control={control}
                    render={({ field }) => {
                      // Normalize: string "us" → ["us"], array giữ nguyên, filter invalid codes
                      const values: string[] = (Array.isArray(field.value) ? field.value
                        : (field.value ? field.value.split(',').map((c: string) => c.trim().toLowerCase()) : [])
                      ).filter((c: string) => c.length >= 2)
                      return (
                        <CustomTextField
                          select fullWidth label='Quốc gia'
                          value={values}
                          onChange={(e: any) => field.onChange(e.target.value)}
                          slotProps={{
                            select: {
                              multiple: true,
                              MenuProps,
                              renderValue: (selected: any) => {
                                const vals = selected as string[]
                                if (!vals?.length) return <em>— Chọn —</em>
                                return (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                                    {vals.map(code => (
                                      <span key={code} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#f1f5f9', borderRadius: 4, padding: '1px 6px', fontSize: '11px' }}>
                                        <img src={`https://flagcdn.com/w20/${code}.png`} alt='' style={{ width: 16, height: 11 }} />
                                        {code.toUpperCase()}
                                      </span>
                                    ))}
                                  </div>
                                )
                              }
                            }
                          }}
                        >
                          {(countries || []).map((c: any) => (
                            <MenuItem key={c.code} value={c.code.toLowerCase()}>
                              <img src={`https://flagcdn.com/w20/${c.code.toLowerCase()}.png`} alt='' style={{ width: 20, height: 15, marginRight: 8 }} />
                              {c.name}
                            </MenuItem>
                          ))}
                        </CustomTextField>
                      )
                    }}
                  />
                  <OChonQuocGiaHint options={purchaseOptions} />
                </Grid2>

                <Grid2 size={{ xs: 12, sm: 4 }}>
                  <Controller
                    name='protocols'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField
                        select
                        fullWidth
                        label='Giao thức'
                        value={field.value || []}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        name={field.name}
                        error={!!errors.protocols}
                        helperText={errors.protocols?.message}
                        slotProps={{
                          select: {
                            multiple: true,
                            MenuProps,
                            renderValue: selected => {
                              const values = selected as unknown as string[]

                              if (!values || values.length === 0) return <em>Chọn giao thức</em>
                              
return (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                  {values.map(val => {
                                    const p = PROTOCOLS.find(p => p.value === val)

                                    
return <Chip key={val} label={p?.label || val} size='small' />
                                  })}
                                </div>
                              )
                            }
                          }
                        }}
                      >
                        {PROTOCOLS.map(protocol => (
                          <MenuItem key={protocol.value} value={protocol.value}>
                            {protocol.label}
                          </MenuItem>
                        ))}
                      </CustomTextField>
                    )}
                  />
                </Grid2>

                {/* Tags */}
                <Grid2 size={{ xs: 12, sm: 4 }}>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                      Tag sản phẩm
                      <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 400 }}>(nhấn để chọn/bỏ chọn)</span>
                    </div>
                    <div style={{
                      display: 'flex', flexWrap: 'wrap', gap: 6,
                      maxHeight: 116, overflowY: 'auto', paddingRight: 4,
                      border: '1px solid #e2e8f0', borderRadius: 6, padding: 6
                    }}>
                      {PREDEFINED_TAGS.map(preset => {
                        const tags = watchedTag ? watchedTag.split(',').map((t: string) => t.trim()) : []
                        const isActive = tags.includes(preset)
                        const style = getTagStyle(preset)

                        return (
                          <div key={preset} onClick={() => toggleTag(preset)} style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            height: 28, padding: '0 11px', borderRadius: 6, cursor: 'pointer',
                            fontSize: '12px', fontWeight: 600, transition: 'background .12s, border-color .12s, box-shadow .12s',
                            background: isActive ? (style.gradient || style.bgColor) : '#f8fafc',
                            color: isActive ? style.textColor : '#64748b',
                            border: isActive ? `1px solid ${style.borderColor}` : '1px solid #e2e8f0',
                            boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.12)' : 'none',
                          }}>
                            {style.icon && <span style={{ fontSize: '11px' }}>{style.icon}</span>}
                            {preset}
                            {isActive && <span style={{ fontSize: '11px', opacity: 0.9 }}>✓</span>}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </Grid2>

                {/* Switches */}
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '8px 14px', background: 'white', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <Controller
                      name='status'
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={<Switch size='small' checked={field.value === 'active'} onChange={e => field.onChange(e.target.checked ? 'active' : 'inactive')} color='success' />}
                          label={<Typography variant='body2' fontWeight={600} fontSize='12px'>{watchedStatus === 'active' ? 'Hiển thị' : 'Đang ẩn'}</Typography>}
                          sx={{ ml: 0, mr: 0 }}
                        />
                      )}
                    />
                    <Controller
                      name='is_purchasable'
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={<Switch size='small' checked={field.value !== false} onChange={e => field.onChange(e.target.checked)} color='primary' />}
                          label={<Typography variant='body2' fontWeight={600} fontSize='12px'>{field.value !== false ? 'Cho phép mua' : 'Tạm ngừng'}</Typography>}
                          sx={{ ml: 0, mr: 0 }}
                        />
                      )}
                    />
                  </div>
                </Grid2>

                {/* Số lượng / lần mua — box compact cùng style với switches → cân nhau */}
                <Grid2 size={{ xs: 12, sm: 6 }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '8px 14px', background: 'white', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <Typography variant='body2' fontWeight={600} fontSize='12px' sx={{ color: '#475569', whiteSpace: 'nowrap' }}>SL / lần mua</Typography>
                    <Controller name='min_quantity' control={control} render={({ field }) => (
                      <CustomTextField {...field} value={field.value ?? 1}
                        onChange={e => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                        type='number' size='small' placeholder='Min' sx={{ width: 80 }}
                        slotProps={{ input: { inputProps: { min: 1 } } }} />
                    )} />
                    <span style={{ color: '#94a3b8', fontWeight: 600 }}>–</span>
                    <Controller name='max_quantity' control={control} render={({ field }) => (
                      <CustomTextField {...field} value={field.value ?? 100}
                        onChange={e => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                        type='number' size='small' placeholder='Max' sx={{ width: 80 }}
                        slotProps={{ input: { inputProps: { min: 1 } } }} />
                    )} />
                  </div>
                </Grid2>

                {/* Mô tả ngắn */}
                <Grid2 size={{ xs: 12 }}>
                  <Controller
                    name='note'
                    control={control}
                    render={({ field }) => (
                      <ComposingTextField
                        field={field}
                        value={field.value || ''}
                        fullWidth
                        multiline
                        rows={2}
                        label='Mô tả ngắn'
                        placeholder='Mô tả ngắn về sản phẩm (hiển thị dưới tên sản phẩm trên card)'
                        inputProps={{ maxLength: 500 }}
                        helperText={`${(field.value || '').replace(/<[^>]+>/g, '').length}/500 ký tự`}
                        sx={{ '& .MuiInputBase-inputMultiline': { resize: 'vertical' } }}
                      />
                    )}
                  />
                </Grid2>
                <Grid2 size={{ xs: 12 }}>
                  <ProductTranslationFields value={productTranslations} onChange={setProductTranslations} />
                </Grid2>
              </Grid2>
              </div>

              {/* ========== Section: Chế độ xoay IP (chỉ Rotating) ========== */}
              {watchedType === '1' && (
              <CollapsibleSection title='Chế độ xoay IP' icon={RefreshCw} iconColor='#f59e0b' iconBg='#fffbeb'>
                {isSelfRotatingProduct ? (
                  <div style={{ fontSize: 12, color: '#475569', marginBottom: 12, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 12px', lineHeight: 1.7 }}>
                    Ô <strong>Chế độ xoay</strong> đang đặt <strong>"Tự xoay"</strong>: IP tự đổi theo nhịp khách chọn lúc mua,
                    hệ thống không có lệnh xoay nào để gọi. Vì vậy trang đơn của khách sẽ <strong>ẩn nút "Xoay IP" và mục tự động xoay</strong>,
                    chỉ còn xem IP hiện tại. Ba ô dưới đây <strong>không có tác dụng</strong> với sản phẩm loại này.
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 12px', lineHeight: 1.7 }}>
                    Đơn mới <strong>mặc định xoay thủ công</strong> — khách bấm "Xoay IP" mới gọi NCC. Khách có thể tự bật <strong>tự động xoay</strong> ở trang đơn (nếu cho phép) và chọn chu kỳ ≥ mức tối thiểu dưới đây.
                  </div>
                )}
                <Grid2 container spacing={1.5} alignItems='center'>
                  <Grid2 size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      disabled={isSelfRotatingProduct}
                      control={<Switch size='small' color='warning' checked={rotationConfig.allow_manual}
                        disabled={isSelfRotatingProduct}
                        onChange={e => setRotationConfig(c => ({ ...c, allow_manual: e.target.checked }))} />}
                      label={<Typography sx={{ fontSize: 13, fontWeight: 600 }}>Cho khách xoay thủ công</Typography>}
                      sx={{ ml: 0 }}
                    />
                  </Grid2>
                  <Grid2 size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      disabled={isSelfRotatingProduct}
                      control={<Switch size='small' color='warning' checked={rotationConfig.allow_auto}
                        disabled={isSelfRotatingProduct}
                        onChange={e => setRotationConfig(c => ({ ...c, allow_auto: e.target.checked }))} />}
                      label={<Typography sx={{ fontSize: 13, fontWeight: 600 }}>Cho khách bật tự động xoay</Typography>}
                      sx={{ ml: 0 }}
                    />
                  </Grid2>
                  <Grid2 size={{ xs: 12, sm: 6 }}>
                    <CustomTextField select fullWidth size='small' label='Chu kỳ tối thiểu'
                      disabled={isSelfRotatingProduct}
                      value={String(rotationConfig.min_interval)}
                      onChange={(e: any) => setRotationConfig(c => ({ ...c, min_interval: Number(e.target.value) }))}
                      helperText='Sàn chu kỳ auto + khoảng cách tối thiểu giữa 2 lần xoay tay (chống spam NCC)'>
                      <MenuItem value='60'>1 phút</MenuItem>
                      <MenuItem value='120'>2 phút</MenuItem>
                      <MenuItem value='300'>5 phút</MenuItem>
                      <MenuItem value='600'>10 phút</MenuItem>
                      <MenuItem value='1800'>30 phút</MenuItem>
                      <MenuItem value='3600'>1 giờ</MenuItem>
                    </CustomTextField>
                  </Grid2>
                </Grid2>
              </CollapsibleSection>
              )}

              {/* ========== Section: Thông số sản phẩm ========== */}
              <CollapsibleSection title='Thông số sản phẩm' icon={Zap} iconColor='#22c55e' iconBg='#f0fdf4' defaultOpen={true}>
              <Grid2 container spacing={1}>
                <Grid2 size={{ xs: 6, sm: 3 }}>
                  <Controller
                    name='auth_type'
                    control={control}
                    render={({ field }) => {
                      // Site con: không được nới rộng hơn auth_type site mẹ
                      const locked = isChild && !!providerAuthType && providerAuthType !== 'both'
                      return (
                        <CustomTextField
                          {...field} fullWidth select label='Xác thực' value={field.value || ''}
                          disabled={locked}
                          helperText={locked ? `Site mẹ bắt buộc: ${providerAuthType === 'ip_whitelist' ? 'IP Whitelist' : 'User:Pass'}` : undefined}
                        >
                          {isChild && providerAuthType === 'both' ? (
                            // Site mẹ cho chọn cả 2 → site con được thu hẹp
                            [
                              <MenuItem key='both' value='both'>User:Pass + IP (giữ nguyên)</MenuItem>,
                              <MenuItem key='userpass' value='userpass'>Chỉ User:Pass</MenuItem>,
                              <MenuItem key='ip_whitelist' value='ip_whitelist'>Chỉ IP Whitelist</MenuItem>,
                            ]
                          ) : (
                            [
                              <MenuItem key='' value=''><em>—</em></MenuItem>,
                              <MenuItem key='userpass' value='userpass'>User:Pass</MenuItem>,
                              <MenuItem key='ip_whitelist' value='ip_whitelist'>IP Whitelist</MenuItem>,
                              <MenuItem key='both' value='both'>User:Pass + IP</MenuItem>,
                            ]
                          )}
                        </CustomTextField>
                      )
                    }}
                  />
                </Grid2>

                {/* User:Pass mode — cho admin chọn + preview */}
                {(watchedAuthType === 'userpass' || watchedAuthType === 'both') && (
                  <Grid2 size={{ xs: 12 }}>
                    <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px', background: '#fafbfc' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>User:Pass cho khách hàng</div>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                      <button
                        type='button'
                        onClick={() => setAllowCustomAuth(false)}
                        style={{
                          padding: '6px 14px', fontSize: '12px', fontWeight: 600, borderRadius: 8, border: '1.5px solid',
                          cursor: 'pointer', transition: 'all 0.15s',
                          background: !allowCustomAuth ? '#1e293b' : '#fff',
                          color: !allowCustomAuth ? '#fff' : '#64748b',
                          borderColor: !allowCustomAuth ? '#1e293b' : '#e2e8f0',
                        }}
                      >
                        Random tự động
                      </button>
                      <button
                        type='button'
                        onClick={() => setAllowCustomAuth(true)}
                        style={{
                          padding: '6px 14px', fontSize: '12px', fontWeight: 600, borderRadius: 8, border: '1.5px solid',
                          cursor: 'pointer', transition: 'all 0.15s',
                          background: allowCustomAuth ? '#1e293b' : '#fff',
                          color: allowCustomAuth ? '#fff' : '#64748b',
                          borderColor: allowCustomAuth ? '#1e293b' : '#e2e8f0',
                        }}
                      >
                        Khách tự nhập
                      </button>
                    </div>
                    {/* Preview — admin thấy user sẽ nhìn thấy gì */}
                    <div style={{ padding: '8px 12px', borderRadius: 8, fontSize: '12px', border: '1px solid', background: allowCustomAuth ? '#eff6ff' : '#f0fdf4', borderColor: allowCustomAuth ? '#bfdbfe' : '#bbf7d0' }}>
                      {allowCustomAuth ? (
                        <div>
                          <strong style={{ color: '#1e40af' }}>Khách sẽ thấy:</strong> 2 ô nhập Username + Password tùy chọn
                          <div style={{ color: '#64748b', marginTop: 2 }}>Khách có thể tự đặt user:pass hoặc để trống (hệ thống random)</div>
                        </div>
                      ) : (
                        <div>
                          <strong style={{ color: '#166534' }}>Khách sẽ thấy:</strong> 🔑 User:Pass được tạo tự động sau khi mua
                          <div style={{ color: '#64748b', marginTop: 2 }}>Không hiện input — hệ thống tự sinh user:pass random</div>
                        </div>
                      )}
                    </div>
                    </div>
                  </Grid2>
                )}

                {/* IP Whitelist mode — bắt buộc hay không */}
                {(watchedAuthType === 'ip_whitelist' || watchedAuthType === 'both') && (
                  <Grid2 size={{ xs: 12 }}>
                    <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px', background: '#fafbfc' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>IP Whitelist khi mua</div>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                      <button
                        type='button'
                        onClick={() => setRequireIp(false)}
                        style={{
                          padding: '6px 14px', fontSize: '12px', fontWeight: 600, borderRadius: 8, border: '1.5px solid',
                          cursor: 'pointer', transition: 'all 0.15s',
                          background: !requireIp ? '#1e293b' : '#fff',
                          color: !requireIp ? '#fff' : '#64748b',
                          borderColor: !requireIp ? '#1e293b' : '#e2e8f0',
                        }}
                      >
                        Tùy chọn
                      </button>
                      <button
                        type='button'
                        onClick={() => setRequireIp(true)}
                        style={{
                          padding: '6px 14px', fontSize: '12px', fontWeight: 600, borderRadius: 8, border: '1.5px solid',
                          cursor: 'pointer', transition: 'all 0.15s',
                          background: requireIp ? '#1e293b' : '#fff',
                          color: requireIp ? '#fff' : '#64748b',
                          borderColor: requireIp ? '#1e293b' : '#e2e8f0',
                        }}
                      >
                        Bắt buộc
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ fontSize: '12px', color: '#475569' }}>Số IP tối đa:</div>
                      <select value={maxIps} onChange={e => setMaxIps(Number(e.target.value))} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: '12px' }}>
                        {[1, 2, 3, 5, 10].filter(n => !isChild || !providerMaxIps || n <= providerMaxIps).map(n => <option key={n} value={n}>{n} IP</option>)}
                      </select>
                      {isChild && providerMaxIps && <span style={{ fontSize: '11px', color: '#94a3b8' }}>(site mẹ tối đa {providerMaxIps})</span>}
                    </div>
                    <div style={{ padding: '8px 12px', borderRadius: 8, fontSize: '12px', border: '1px solid', background: requireIp ? '#fef2f2' : '#f0fdf4', borderColor: requireIp ? '#fecaca' : '#bbf7d0' }}>
                      {requireIp ? (
                        <div>
                          <strong style={{ color: '#dc2626' }}>Bắt buộc:</strong> Khách phải nhập IP whitelist khi mua
                          <div style={{ color: '#64748b', marginTop: 2 }}>Không nhập IP → không thể mua. Tối đa {maxIps} IP, cách nhau bởi dấu phẩy.</div>
                        </div>
                      ) : (
                        <div>
                          <strong style={{ color: '#166534' }}>Tùy chọn:</strong> Khách có thể nhập IP hoặc bỏ qua
                          <div style={{ color: '#64748b', marginTop: 2 }}>Tối đa {maxIps} IP, cách nhau bởi dấu phẩy.</div>
                        </div>
                      )}
                    </div>
                    </div>
                  </Grid2>
                )}

                {/* ═══ Gia hạn settings ═══ */}
                <Grid2 size={{ xs: 12 }}>
                  <Box sx={{ border: '1px solid #fcd34d', borderTop: '3px solid #f59e0b', borderRadius: 2, overflow: 'hidden' }}>
                    <Box sx={{ background: '#fffbeb', borderBottom: '1px solid #fde68a', px: 2, py: 1.25 }}>
                      <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#d97706' }}>
                        Gia hạn
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#475569', mt: 0.25 }}>
                        Cho phép khách hàng gia hạn proxy khi sắp hoặc đã hết hạn.
                      </Typography>
                    </Box>
                    <Box sx={{ p: 2 }}>
                      {/* Hướng dẫn nhanh */}
                      <Box sx={{ mb: 2, p: 1.5, background: '#fefce8', border: '1px solid #fde68a', borderRadius: 1.5 }}>
                        <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#854d0e', mb: 0.5 }}>Hướng dẫn cấu hình gia hạn</Typography>
                        <Box component='ol' sx={{ fontSize: 11.5, color: '#713f12', m: 0, pl: 2.5, lineHeight: 2, '& li::marker': { fontWeight: 700 } }}>
                          <li><strong>Bước 1 — Cấu hình NCC:</strong> Vào trang <em>Nhà cung cấp → tab Gia hạn</em> để cấu hình API gia hạn (URL, params, duration_param). Đây là nền tảng bắt buộc.</li>
                          <li><strong>Bước 2 — Bật gia hạn:</strong> Chọn <strong>"Cho phép gia hạn = Có"</strong> bên dưới.</li>
                          <li><strong>Bước 3 — Chọn thời hạn:</strong>
                            <Box component='ul' sx={{ pl: 2, mt: 0.25, mb: 0.5, '& li': { lineHeight: 1.8 } }}>
                              <li><strong>Theo NCC</strong> — khách nhập số ngày, có mốc giảm giá nếu cấu hình (phổ biến nhất)</li>
                              <li><strong>Như lần mua đầu</strong> — tự lấy số ngày từ đơn mua gốc, khách không cần chọn</li>
                            </Box>
                          </li>
                          <li><strong>Bước 4 — Hết hạn:</strong> Chọn có cho phép gia hạn khi proxy đã hết hạn hay chỉ khi còn hạn.</li>
                        </Box>
                        {!isChild && (
                          <Box sx={{ mt: 1, pt: 1, borderTop: '1px dashed #fbbf24', fontSize: 11, color: '#92400e', lineHeight: 1.8 }}>
                            <strong>Nâng cao (tuỳ chọn):</strong> Nếu sản phẩm này cần gửi params khác với cấu hình NCC mặc định, tick <em>"Custom thêm / ghi đè params"</em> để thêm hoặc ghi đè riêng cho SP này.
                          </Box>
                        )}
                      </Box>

                      <Grid2 container spacing={2}>
                        <Grid2 size={{ xs: 6, sm: 3 }}>
                          <CustomTextField
                            fullWidth select
                            label='Cho phép gia hạn'
                            value={renewable ? 'true' : 'false'}
                            onChange={e => setRenewable(e.target.value === 'true')}
                          >
                            <MenuItem value='false'>Không</MenuItem>
                            <MenuItem value='true'>Có</MenuItem>
                          </CustomTextField>
                        </Grid2>
                        {renewable && (
                          <>
                            <Grid2 size={{ xs: 6, sm: 3 }}>
                              <CustomTextField
                                fullWidth select
                                label='Thời hạn gia hạn'
                                value={renewalDuration}
                                onChange={e => setRenewalDuration(e.target.value)}
                                slotProps={{ select: { displayEmpty: true } }}
                                helperText={
                                  renewalDuration === 'original'
                                    ? 'Lấy từ đơn mua gốc, khách không cần chọn'
                                    : 'Khách nhập số ngày muốn gia hạn'
                                }
                              >
                                <MenuItem value='ncc'>Theo NCC — khách nhập số ngày</MenuItem>
                                <MenuItem value='original'>Như lần mua đầu — tự động</MenuItem>
                              </CustomTextField>
                            </Grid2>
                            <Grid2 size={{ xs: 6, sm: 3 }}>
                              <CustomTextField
                                fullWidth select
                                label='Gia hạn khi hết hạn'
                                value={allowExpiredRenew}
                                onChange={e => setAllowExpiredRenew(e.target.value)}
                                slotProps={{ select: { displayEmpty: true } }}
                                helperText={
                                  allowExpiredRenew === '' ? 'Tuỳ NCC cho phép hay không' :
                                  allowExpiredRenew === 'true' ? 'Proxy hết hạn vẫn gia hạn được' :
                                  'Chỉ gia hạn khi proxy còn hạn'
                                }
                              >
                                <MenuItem value=''>Theo NCC (mặc định)</MenuItem>
                                <MenuItem value='true'>Cho phép</MenuItem>
                                <MenuItem value='false'>Không cho phép</MenuItem>
                              </CustomTextField>
                            </Grid2>

                            {/* Tóm tắt trạng thái cấu hình */}
                            <Grid2 size={{ xs: 12 }}>
                              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                <Chip size='small' variant='outlined' color='success' label='Gia hạn: BẬT' sx={{ fontSize: 11, fontWeight: 600 }} />
                                <Chip size='small' variant='outlined'
                                  label={`Thời hạn: ${renewalDuration === 'original' ? 'Theo đơn mua' : 'Khách nhập'}`}
                                  sx={{ fontSize: 11 }} />
                                <Chip size='small' variant='outlined'
                                  color={allowExpiredRenew === 'false' ? 'error' : 'default'}
                                  label={`Hết hạn: ${allowExpiredRenew === '' ? 'Theo NCC' : allowExpiredRenew === 'true' ? 'Cho phép' : 'Không cho phép'}`}
                                  sx={{ fontSize: 11 }} />
                              </Box>
                            </Grid2>

                            {/* Preview NCC renew params — chỉ site mẹ */}
                            {!isChild && (
                              <NccRenewalPreview
                                providerId={watchedProviderId}
                                providers={providers}
                                renewOverrideEnabled={renewOverrideEnabled}
                                setRenewOverrideEnabled={setRenewOverrideEnabled}
                                renewOverrideParams={renewOverrideParams}
                                setRenewOverrideParams={setRenewOverrideParams}
                              />
                            )}
                          </>
                        )}
                      </Grid2>
                    </Box>
                  </Box>
                </Grid2>

                {/* ── Thông số hiển thị — user nhìn thấy trên trang sản phẩm ── */}
                <Grid2 size={{ xs: 12 }}>
                  <Box sx={{ p: 1.5, background: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
                    <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#475569', mb: 0.5 }}>Mô tả sản phẩm</Typography>
                    <Typography sx={{ fontSize: 11, color: '#94a3b8', mb: 1.5 }}>Hiển thị trên trang sản phẩm — chỉ để người mua tham khảo, không ảnh hưởng hệ thống</Typography>
                    <Grid2 container spacing={1}>
                      <Grid2 size={{ xs: 6, sm: 3 }}>
                        <Controller name='bandwidth' control={control} render={({ field }) => (
                          <CustomTextField {...field} fullWidth select label='Băng thông' value={field.value || ''}>
                            <MenuItem value=''><em>—</em></MenuItem>
                            <MenuItem value='unlimited'>Unlimited</MenuItem>
                            <MenuItem value='1GB'>1 GB</MenuItem>
                            <MenuItem value='5GB'>5 GB</MenuItem>
                            <MenuItem value='10GB'>10 GB</MenuItem>
                            <MenuItem value='50GB'>50 GB</MenuItem>
                            <MenuItem value='100GB'>100 GB</MenuItem>
                          </CustomTextField>
                        )} />
                      </Grid2>
                      <Grid2 size={{ xs: 6, sm: 3 }}>
                        <Controller name='request_limit' control={control} render={({ field }) => (
                          <CustomTextField {...field} fullWidth label='Giới hạn request' placeholder='—' />
                        )} />
                      </Grid2>
                      <Grid2 size={{ xs: 6, sm: 3 }}>
                        <Controller name='concurrent_connections' control={control} render={({ field }) => (
                          <CustomTextField {...field} value={field.value ?? ''} onChange={e => { field.onChange(e.target.value === '' ? null : Number(e.target.value)) }} fullWidth type='number' label='Kết nối đồng thời' placeholder='—' />
                        )} />
                      </Grid2>
                      {watchedType === '1' && (
                        <>
                          <Grid2 size={{ xs: 6, sm: 3 }}>
                            <Controller name='rotation_type' control={control} render={({ field }) => (
                              <CustomTextField {...field} fullWidth select label='Kiểu xoay' value={field.value || ''}>
                                <MenuItem value=''><em>—</em></MenuItem>
                                <MenuItem value='sticky'>Giữ IP cố định (Sticky)</MenuItem>
                                <MenuItem value='time_based'>Đổi IP theo thời gian</MenuItem>
                              </CustomTextField>
                            )} />
                          </Grid2>
                          <Grid2 size={{ xs: 6, sm: 3 }}>
                            <Controller name='pool_size' control={control} render={({ field }) => (
                              <CustomTextField {...field} fullWidth label='Pool size' placeholder='—' />
                            )} />
                          </Grid2>
                        </>
                      )}
                    </Grid2>
                  </Box>
                </Grid2>

                {/* Tuỳ chọn mua hàng + Location tree đã chuyển ra section riêng bên dưới */}

                {/* Residential config đã chuyển ra section "Residential / Gói GB" riêng bên dưới */}

                {/* Lưu thêm dữ liệu từ nhà cung cấp — per sản phẩm */}
                <Grid2 size={{ xs: 12 }}>
                  <Box sx={{ mt: 1, p: 1.5, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                      <Box>
                        <Typography variant='body2' fontWeight={600} sx={{ fontSize: 13, color: '#0c4a6e' }}>
                          Ánh xạ dữ liệu — ghi đè cho riêng sản phẩm này
                        </Typography>
                        <Typography sx={{ fontSize: 11.5, color: '#475569', mt: 0.5, lineHeight: 1.6 }}>
                          Khi mua SP này, hệ thống đọc thêm field từ response NCC → lưu vào DB. <strong>Ghi đè</strong> cấu hình mặc định NCC nếu trùng.
                          <br />
                          Để trống = dùng cấu hình mặc định trong trang NCC (tab Mua proxy → bước 4).
                        </Typography>
                      </Box>
                      <Button size='small' startIcon={<Plus size={14} />} onClick={() => setResponseMappingRows(prev => [...prev, { from: '', to: '', store: 'metadata' }])}>
                        Thêm
                      </Button>
                    </Box>
                    {responseMappingRows.length === 0 && (
                      <Typography variant='caption' color='text.secondary' sx={{ fontStyle: 'italic' }}>
                        Chưa có. Bấm "Thêm" nếu sản phẩm này cần lưu thêm dữ liệu riêng (khác mặc định nhà cung cấp).
                      </Typography>
                    )}
                    {responseMappingRows.map((row, i) => (
                      <Box key={i} sx={{ display: 'flex', gap: 1, mb: 0.5, alignItems: 'center' }}>
                        <CustomTextField
                          size='small' value={row.from}
                          onChange={e => { const next = [...responseMappingRows]; next[i] = { ...next[i], from: e.target.value }; setResponseMappingRows(next) }}
                          placeholder='Trường NCC trả về (VD: data.region)'
                          sx={{ flex: 1 }}
                        />
                        <CustomTextField
                          size='small' value={row.to}
                          onChange={e => { const next = [...responseMappingRows]; next[i] = { ...next[i], to: e.target.value }; setResponseMappingRows(next) }}
                          placeholder='Tên lưu trong hệ thống (VD: region)'
                          sx={{ flex: 1 }}
                        />
                        <CustomTextField
                          size='small' select value={row.store}
                          onChange={e => { const next = [...responseMappingRows]; next[i] = { ...next[i], store: e.target.value as any }; setResponseMappingRows(next) }}
                          sx={{ minWidth: 220 }}
                        >
                          <MenuItem value='metadata'>Thông tin thêm (xem trong chi tiết)</MenuItem>
                          <MenuItem value='proxy'>Gắn vào proxy (hiện cùng IP/Port)</MenuItem>
                        </CustomTextField>
                        <IconButton size='small' color='error' onClick={() => setResponseMappingRows(prev => prev.filter((_, idx) => idx !== i))}>
                          <Trash2 size={14} />
                        </IconButton>
                      </Box>
                    ))}
                  </Box>
                </Grid2>
              </Grid2>
              </CollapsibleSection>

              {/* ========== Section: Tuỳ chọn mua hàng (custom_fields + combo) ========== */}
              <CollapsibleSection title='Tuỳ chọn mua hàng' icon={ShoppingCart} iconColor='#6366f1' iconBg='#eef2ff' defaultOpen={true}>
                <PurchaseOptionsSection
                  options={purchaseOptions}
                  onChange={setPurchaseOptions}
                  control={control}
                  errors={errors}
                  countries={countries}
                  providerSupportsResidential={selectedProviderMain?.api_config?.kind === 'residential'}
                  chanQuyetDinhGia={chanQuyetDinhGia}
                  priceQuantityMode={priceQuantityMode}
                  onDoiCachTinhTien={setPriceQuantityMode}
                />
              </CollapsibleSection>

              {/* ========== Section: Proxy tĩnh ISP (chỉ khi NCC kind = isp) ========== */}
              {isIspProvider && (
                <CollapsibleSection title='Proxy tĩnh ISP / Gói NCC' icon={Tag} iconColor='#0891b2' iconBg='#ecfeff' defaultOpen={true}>
                  <IspPackageSection
                    providerId={selectedProviderMain?.id ?? null}
                    providerApiConfig={selectedProviderMain?.api_config}
                    currentTariffId={readTariffId(watchedBodyApi)}
                    minQuantity={watchedMinQty}
                    maxQuantity={watchedMaxQty}
                    proxyType={watchedProxyType || ''}
                    country={Array.isArray(watchedCountry) ? watchedCountry : []}
                    purposeInfo={(() => {
                      // 2 ô do hệ thống sinh từ NCC (source='isp_plan') — đếm để báo admin SP đang có gì
                      const raw = (k: string) => (purchaseOptions.find(o => o.key === k) as any)?.__raw
                      const pf = raw('purpose')
                      const cf = raw('country')

                      return pf?.source === 'isp_plan' && cf?.source === 'isp_plan'
                        ? { purposes: (pf.options || []).length, countries: (cf.options || []).length }
                        : null
                    })()}
                    onApplyPurposeFields={(fields: any[]) => {
                      // Thay 2 ô purpose/country cũ bằng bản mới từ NCC, GIỮ các ô admin tự thêm.
                      // __raw = bản gốc → buildField giữ nguyên depends_on/options_by_parent/source khi Lưu.
                      const converted = fields.map((f: any) => ({
                        key: f.key,
                        param_name: f.param_name,
                        label: f.label,
                        type: 'select' as const,
                        required: !!f.required,
                        default: f.default || '',
                        display_type: (f.display_type || '') as any,
                        options: (f.options || []).map((o: any) => ({ ...o, provider_value: o.provider_value ?? '' })),
                        stage: 'buy',
                        price_driver: false,
                        __raw: f
                      }))

                      setPurchaseOptions(prev => [
                        ...prev.filter(o => o.key !== 'purpose' && o.key !== 'country'),
                        ...(converted as any)
                      ])
                      const codes = productCountryCodes({ metadata: { custom_fields: fields } })
                      setValue('country', codes.map(code => code.toLowerCase()), { shouldDirty: true })
                    }}
                    onPickTariff={(t, meta) => {
                      // SL = SỐ GÓI = 1 (BE tự tạo isp_ports dòng proxy cho 1 gói, gửi NCC quantity=1)
                      setValue('body_api', JSON.stringify({ tariff_id: Number(t.tariff_id) }))
                      setValue('min_quantity', 1)
                      setValue('max_quantity', 1)
                      setPriceQuantityMode('package')
                      setIspMetaOverride(meta)
                    }}
                  />
                </CollapsibleSection>
              )}

              {/* ========== Section: Residential / Gói GB (chỉ khi proxy_type = Dân cư) ========== */}
              {isResidential && (
                <CollapsibleSection title='Residential / Gói GB' icon={Tag} iconColor='#a855f7' iconBg='#faf5ff' defaultOpen={true}>
                  {selectedProviderMain && (
                    <ResidentialConfigSection
                      providerCode={selectedProviderMain.provider_code}
                      providerApiConfig={selectedProviderMain.api_config}
                      value={residentialMeta}
                      onChange={setResidentialMeta}
                    />
                  )}
                  <Grid2 container spacing={1.5} sx={{ mt: 1.5 }}>
                    <Grid2 size={{ xs: 12, sm: 4 }}>
                      <CustomTextField select fullWidth size='small' label='Thẻ SP hiện quốc gia theo' value={countryDisplay}
                        onChange={(e) => setCountryDisplay(e.target.value as NguonQuocGia)}
                        helperText={NHAN_NGUON_QUOC_GIA.find(n => n.value === countryDisplay)?.mota}>
                        {NHAN_NGUON_QUOC_GIA.map(n => (
                          <MenuItem key={n.value} value={n.value}>{n.label}</MenuItem>
                        ))}
                      </CustomTextField>
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 4 }}>
                      <CustomTextField select fullWidth size='small' label='Giá theo số lượng' value={priceQuantityMode}
                        onChange={(e) => setPriceQuantityMode(e.target.value as 'multiply' | 'package')}
                        helperText={priceQuantityMode === 'package' ? 'Mua bao nhiêu proxy cũng 1× giá gói' : 'Giá × số lượng proxy'}>
                        <MenuItem value='multiply'>Tính theo số lượng (× SL)</MenuItem>
                        <MenuItem value='package'>Cố định theo gói (không × SL)</MenuItem>
                      </CustomTextField>
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 4 }}>
                      <CustomTextField select fullWidth size='small' label='Đồng bộ dung lượng gói (GB)' value={trackPackageUsage ? 'true' : 'false'}
                        onChange={(e) => setTrackPackageUsage(e.target.value === 'true')}
                        helperText='Bật → tự cập nhật dung lượng/hạn còn lại (cần "Info package" ở NCC).'>
                        <MenuItem value='false'>Không</MenuItem>
                        <MenuItem value='true'>Có — sync mỗi 30 phút</MenuItem>
                      </CustomTextField>
                    </Grid2>
                  </Grid2>
                </CollapsibleSection>
              )}

              {/* ========== Section: Cấu hình API (nhà cung cấp) ========== */}
              <CollapsibleSection title='Cấu hình Provider' icon={Globe} iconColor='#16a34a' iconBg='#f0fdf4'>
                <Grid2 container spacing={1}>
                  <Grid2 size={{ xs: 6, sm: 4 }}>
                    <Controller
                      name='api_provider'
                      control={control}
                      render={({ field }) => (
                        <CustomTextField {...field} fullWidth label='API Endpoint' placeholder='URL đối tác' />
                      )}
                    />
                  </Grid2>
                  <Grid2 size={{ xs: 12 }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Button onClick={() => setIsMultiInputModalOpen(true)} variant='contained' color='secondary' size='small' className='text-white' startIcon={<Plus size={14} />}>
                        Thêm nhiều trường
                      </Button>
                    </div>
                  </Grid2>
                </Grid2>
              </CollapsibleSection>

              {/* ========== Section: Chế độ giá ========== */}
              <CollapsibleSection title='Chế độ giá' icon={DollarSign} iconColor='#d97706' iconBg='#fffbeb' border='1px solid #e2e8f0'>
                <Grid2 container spacing={2}>
                  <Grid2 size={{ xs: 12, sm: 4 }}>
                    <CustomTextField
                      select
                      fullWidth
                      size='small'
                      label='Pricing mode'
                      value={pricingMode}
                      onChange={(e) => {
                        const mode = e.target.value as 'fixed' | 'per_unit'

                        setPricingMode(mode)

                        // Đổi về fixed mà chưa có mốc giá → tạo mặc định
                        if (mode === 'fixed' && priceFields.filter(f => f.key && f.value).length === 0) {
                          setPriceFields([
                            { key: '1', value: '', cost: '' },
                            { key: '7', value: '', cost: '' },
                            { key: '30', value: '', cost: '' },
                          ])
                        }
                      }}
                    >
                      <MenuItem value='fixed'>Mốc cố định</MenuItem>
                      <MenuItem value='per_unit'>Nhập tự do (per unit)</MenuItem>
                    </CustomTextField>
                  </Grid2>

                  {/* Giá theo gói + Đồng bộ dung lượng đã chuyển sang section "Residential / Gói GB" */}

                  <Grid2 size={{ xs: 12 }}>
                    {(() => {
                      let basePerUnit = 0

                      if (pricingMode === 'per_unit') {
                        basePerUnit = parseFloat(pricePerUnit) || 0
                      } else {
                        const perUnitPrices = priceFields
                          .filter(f => parseFloat(f.value) > 0 && parseInt(f.key) > 0)
                          .map(f => parseFloat(f.value) / parseInt(f.key))

                        basePerUnit = perUnitPrices.length ? Math.min(...perUnitPrices) : 0
                      }

                      const previewDay = timeUnit === 'month' ? Math.round(basePerUnit / 30) : Math.round(basePerUnit)
                      const previewMonth = timeUnit === 'day' ? Math.round(basePerUnit * 30) : Math.round(basePerUnit)
                      const fmt = (n: number) => n > 0 ? n.toLocaleString('vi-VN') + 'đ' : '—'
                      const currentDisplay = priceDisplayUnit || timeUnit

                      return (
                        <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 14px', background: '#fafbfc' }}>
                          <div style={{ fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                            Khách thấy giá trên trang danh sách theo đơn vị nào?
                          </div>
                          <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: 6 }}>
                            Chỉ thay đổi cách hiển thị. Cách bán/tính tiền vẫn theo đơn vị bán.
                          </div>
                          <RadioGroup
                            row
                            value={currentDisplay}
                            onChange={(e) => setPriceDisplayUnit(e.target.value as 'day' | 'month')}
                          >
                            <FormControlLabel
                              value='day'
                              control={<Radio size='small' />}
                              label={<span style={{ fontSize: 13 }}>Theo ngày → <strong>chỉ từ {fmt(previewDay)}/ngày</strong></span>}
                            />
                            <FormControlLabel
                              value='month'
                              control={<Radio size='small' />}
                              label={<span style={{ fontSize: 13 }}>Theo tháng → <strong>chỉ từ {fmt(previewMonth)}/tháng</strong></span>}
                            />
                          </RadioGroup>
                        </div>
                      )
                    })()}
                  </Grid2>

                  {pricingMode === 'per_unit' && (
                    <>
                      <Grid2 size={{ xs: 12, sm: 2.5 }}>
                        <CustomTextField
                          select
                          fullWidth
                          size='small'
                          label='Đơn vị bán'
                          value={timeUnit}
                          onChange={(e) => setTimeUnit(e.target.value as 'day' | 'month')}
                        >
                          <MenuItem value='day'>Ngày</MenuItem>
                          <MenuItem value='month'>Tháng</MenuItem>
                        </CustomTextField>
                      </Grid2>
                      <Grid2 size={{ xs: 12, sm: 2.5 }}>
                        <CustomTextField
                          fullWidth
                          size='small'
                          type='number'
                          label={`Giá bán/${timeUnit === 'month' ? 'tháng' : 'ngày'}`}
                          value={pricePerUnit}
                          onChange={(e) => setPricePerUnit(e.target.value)}
                        />
                      </Grid2>
                      <Grid2 size={{ xs: 12, sm: 2.5 }}>
                        <CustomTextField
                          fullWidth
                          size='small'
                          type='number'
                          label={`Giá vốn/${timeUnit === 'month' ? 'tháng' : 'ngày'}`}
                          value={costPerUnit}
                          onChange={(e) => setCostPerUnit(e.target.value)}
                        />
                      </Grid2>
                    </>
                  )}

                  {/* Chiết khấu theo khoảng ngày */}
                  {pricingMode === 'per_unit' && (
                    <Grid2 size={{ xs: 12 }}>
                      <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px', background: '#fafbfc' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b' }}>Chiết khấu giá BÁN theo số {timeUnit === 'month' ? 'tháng' : 'ngày'}</div>
                            <div style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.5 }}>Giảm giá bán cho <strong>khách thường + site con</strong> khi mua nhiều {timeUnit === 'month' ? 'tháng' : 'ngày'}. Không áp cho đại lý.{parseInt(pricePerUnit) > 0 && <><br/>VD: Giá bán {parseInt(pricePerUnit).toLocaleString('vi-VN')}đ, giảm 10% → khách trả {Math.round(parseInt(pricePerUnit) * 0.9).toLocaleString('vi-VN')}đ/{timeUnit === 'month' ? 'tháng' : 'ngày'}.</>}</div>
                          </div>
                          <Button
                            size='small' variant='outlined'
                            onClick={() => setDiscountTiers(prev => [...prev, { min: '', max: '', discount: '' }])}
                            sx={{ fontSize: '11px', textTransform: 'none' }}
                          >
                            + Thêm mức
                          </Button>
                        </div>

                        {discountTiers.length === 0 && (
                          <div style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', padding: '8px 0' }}>
                            Chưa có chiết khấu — khách thường trả full đơn giá bán bất kể số {timeUnit === 'month' ? 'tháng' : 'ngày'}.
                          </div>
                        )}

                        {discountTiers.length > 0 && (
                          <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: parseFloat(costPerUnit) > 0 ? '1fr 1fr 1fr 1fr 80px 40px' : '1fr 1fr 1fr 1fr 40px', gap: '6px', background: '#f1f5f9', padding: '6px 10px', fontSize: '11px', fontWeight: 600, color: '#64748b' }}>
                              <span>Từ ({timeUnit === 'month' ? 'tháng' : 'ngày'})</span>
                              <span>Đến ({timeUnit === 'month' ? 'tháng' : 'ngày'})</span>
                              <span>Giảm (%)</span>
                              <span>Bán sau giảm</span>
                              {parseFloat(costPerUnit) > 0 && <span>Lãi/lỗ</span>}
                              <span></span>
                            </div>
                            {discountTiers.map((tier, idx) => (
                              <DiscountTierRow key={idx} tier={tier} idx={idx} basePrice={parseFloat(pricePerUnit) || 0}
                                baseCost={parseFloat(costPerUnit) || 0} costTiers={costDiscountTiers}
                                color='#16a34a'
                                onUpdate={(i, tier) => setDiscountTiers(prev => prev.map((t, j) => j === i ? tier : t))}
                                onRemove={(i) => setDiscountTiers(prev => prev.filter((_, j) => j !== i))} />
                            ))}
                          </div>
                        )}

                        {/* Preview cho admin */}
                        {discountTiers.length > 0 && parseFloat(pricePerUnit) > 0 && (
                          <div style={{ marginTop: 8, padding: '8px 10px', background: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe', fontSize: '11.5px', color: '#1e40af' }}>
                            <strong>Khách sẽ thấy khi nhập số {timeUnit === 'month' ? 'tháng' : 'ngày'}:</strong>
                            {discountTiers.filter(t => t.min && (t.discount || t.price)).map((t, i) => {
                              const base = parseFloat(pricePerUnit) || 0
                              const disc = parseFloat(t.discount) || 0
                              // Dùng giá lưu trực tiếp nếu có, không tính ngược từ %
                              const price = t.price ? parseVN(t.price) : Math.round(base * (1 - disc / 100) * 100) / 100

                              return (
                                <span key={i}>
                                  {' '}{i > 0 ? '· ' : ''}{t.min}{t.max ? `-${t.max}` : '+'} {timeUnit === 'month' ? 'tháng' : 'ngày'}: <strong>{formatVN(price)}đ (-{disc}%)</strong>
                                </span>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </Grid2>
                  )}

                  {/* Chiết khấu giá GỐC Provider theo khoảng ngày */}
                  {pricingMode === 'per_unit' && parseFloat(costPerUnit) > 0 && (
                    <Grid2 size={{ xs: 12 }}>
                      <div style={{ border: '1px solid #fde68a', borderRadius: 10, padding: '12px 14px', background: '#fffbeb' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#92400e' }}>Chiết khấu giá GỐC (Provider) theo số {timeUnit === 'month' ? 'tháng' : 'ngày'}</div>
                            <div style={{ fontSize: '11px', color: '#92400e', lineHeight: 1.5 }}>Chỉ áp cho <strong>đại lý (reseller)</strong>. Nhập chính sách giá từ Provider — giá vốn giảm khi mua nhiều {timeUnit === 'month' ? 'tháng' : 'ngày'}.{parseFloat(costPerUnit) > 0 && <><br/>VD: Gốc {parseFloat(costPerUnit).toLocaleString('vi-VN')}đ, giảm 20% → vốn {Math.round(parseFloat(costPerUnit) * 0.8).toLocaleString('vi-VN')}đ, đại lý +15% → trả {Math.round(parseFloat(costPerUnit) * 0.8 * 1.15).toLocaleString('vi-VN')}đ/{timeUnit === 'month' ? 'tháng' : 'ngày'}.</>}</div>
                          </div>
                          <Button
                            size='small' variant='outlined' color='warning'
                            onClick={() => setCostDiscountTiers(prev => [...prev, { min: '', max: '', discount: '' }])}
                            sx={{ fontSize: '11px', textTransform: 'none' }}
                          >
                            + Thêm mức
                          </Button>
                        </div>

                        {costDiscountTiers.length === 0 && (
                          <div style={{ fontSize: '12px', color: '#b45309', textAlign: 'center', padding: '8px 0' }}>
                            Chưa có chiết khấu Provider — đại lý mua với giá gốc cố định ({parseFloat(costPerUnit) > 0 ? `${parseFloat(costPerUnit).toLocaleString('vi-VN')}đ` : '...'} × markup%) bất kể số {timeUnit === 'month' ? 'tháng' : 'ngày'}.
                          </div>
                        )}

                        {costDiscountTiers.length > 0 && (
                          <div style={{ border: '1px solid #fde68a', borderRadius: 8, overflow: 'hidden' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 40px', gap: '6px', background: '#fef3c7', padding: '6px 10px', fontSize: '11px', fontWeight: 600, color: '#92400e' }}>
                              <span>Từ ({timeUnit === 'month' ? 'tháng' : 'ngày'})</span>
                              <span>Đến ({timeUnit === 'month' ? 'tháng' : 'ngày'})</span>
                              <span>Giảm (%)</span>
                              <span>Gốc sau giảm</span>
                              <span></span>
                            </div>
                            {costDiscountTiers.map((tier, idx) => (
                              <DiscountTierRow key={idx} tier={tier} idx={idx} basePrice={parseFloat(costPerUnit) || 0}
                                color='#d97706'
                                onUpdate={(i, tier) => setCostDiscountTiers(prev => prev.map((t, j) => j === i ? tier : t))}
                                onRemove={(i) => setCostDiscountTiers(prev => prev.filter((_, j) => j !== i))} />
                            ))}
                          </div>
                        )}
                      </div>
                    </Grid2>
                  )}

                  {/* Khi per_unit: hiện mốc giá cũ đã lưu (read-only) */}
                  {pricingMode === 'per_unit' && priceFields.filter(f => f.key && f.value).length > 0 && (
                    <Grid2 size={{ xs: 12 }}>
                      <div style={{ fontSize: '11.5px', color: '#94a3b8', padding: '6px 10px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                        Có {priceFields.filter(f => f.key && f.value).length} mốc giá cố định đã lưu trước đó — sẽ được giữ lại để dùng khi đổi về "Mốc cố định"
                      </div>
                    </Grid2>
                  )}

                  {/* Fixed mode: bảng mốc giá inline */}
                  {pricingMode === 'fixed' && (
                    <Grid2 size={{ xs: 12 }}>
                      <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '8px 12px', borderBottom: '1px solid #e2e8f0' }}>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Mốc giá theo thời gian</span>
                          <Button size='small' startIcon={<Plus size={13} />}
                            onClick={() => setPriceFields(prev => [...prev, { key: '', value: '', cost: '' }])}
                            disabled={priceFields.length >= durationOptions.length}
                          >Thêm mốc</Button>
                        </div>
                        {priceFields.map((field, index) => {
                          const qtyTiers = field.quantity_tiers || []
                          const hasQtyTiers = qtyTiers.length > 0
                          const sellPrice = parseFloat(field.value) || 0
                          const costPrice = parseFloat(field.cost || '') || 0
                          const profit = sellPrice && costPrice ? sellPrice - costPrice : 0
                          const profitPct = costPrice > 0 ? ((profit / costPrice) * 100) : 0
                          const profitColor = profit > 0 ? '#16a34a' : profit < 0 ? '#ef4444' : '#94a3b8'
                          return (
                            <div key={index} style={{ borderBottom: '1px solid #e2e8f0', padding: '10px 12px' }}>
                              {/* Row 1: inputs */}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'flex-end' }}>
                                <div style={{ flex: '0 0 auto' }}>
                                  <div style={{ fontSize: '10px', color: '#64748b', marginBottom: 2 }}>Tổng ngày</div>
                                  <CustomTextField size='small' select value={field.key} onChange={(e: any) => {
                                    setPriceFields(prev => prev.map((f, i) => i === index ? { ...f, key: e.target.value } : f))
                                  }} slotProps={{ select: { displayEmpty: true } }} sx={{ minWidth: 110 }}>
                                    <MenuItem value=''><em>Chọn</em></MenuItem>
                                    {durationOptions
                                      .filter(o => o.value === field.key || !priceFields.some(f => f.key === o.value))
                                      .map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                                  </CustomTextField>
                                </div>
                                <div style={{ flex: '0 0 auto' }}>
                                  <div style={{ fontSize: '10px', color: '#64748b', marginBottom: 2 }}>Đơn vị</div>
                                  <CustomTextField size='small' select value={field.unit || ''} onChange={(e: any) => {
                                    setPriceFields(prev => prev.map((f, i) => i === index ? { ...f, unit: e.target.value } : f))
                                  }} slotProps={{ select: { displayEmpty: true } }} sx={{ minWidth: 100 }}>
                                    <MenuItem value=''><em>Auto</em></MenuItem>
                                    <MenuItem value='half_day'>Nửa ngày</MenuItem>
                                    <MenuItem value='day'>Ngày</MenuItem>
                                    <MenuItem value='week'>Tuần</MenuItem>
                                    <MenuItem value='month'>Tháng</MenuItem>
                                    <MenuItem value='quarter'>Quý</MenuItem>
                                    <MenuItem value='year'>Năm</MenuItem>
                                    <MenuItem value='custom'>Tùy chỉnh</MenuItem>
                                  </CustomTextField>
                                </div>
                                <div style={{ flex: '0 0 70px' }}>
                                  <div style={{ fontSize: '10px', color: '#64748b', marginBottom: 2 }}>Số đơn vị</div>
                                  <CustomTextField size='small' type='number' placeholder='1' value={field.qty || ''} fullWidth
                                    onChange={(e: any) => setPriceFields(prev => prev.map((f, i) => i === index ? { ...f, qty: e.target.value } : f))} />
                                </div>
                                <div style={{ flex: '0 1 120px', minWidth: 80 }}>
                                  <div style={{ fontSize: '10px', color: '#64748b', marginBottom: 2 }}>Giá bán</div>
                                  <CustomTextField size='small' type='number' placeholder='đ' value={field.value} fullWidth
                                    onChange={(e: any) => setPriceFields(prev => prev.map((f, i) => i === index ? { ...f, value: e.target.value } : f))} />
                                </div>
                                <div style={{ flex: '0 1 120px', minWidth: 80 }}>
                                  <div style={{ fontSize: '10px', color: '#64748b', marginBottom: 2 }}>Giá vốn</div>
                                  <CustomTextField size='small' type='number' placeholder='đ' value={field.cost || ''} fullWidth
                                    onChange={(e: any) => setPriceFields(prev => prev.map((f, i) => i === index ? { ...f, cost: e.target.value } : f))} />
                                </div>
                                {/* Profit badge */}
                                {sellPrice > 0 && costPrice > 0 ? (
                                  <span style={{ fontSize: '11px', fontWeight: 600, color: profitColor, background: profit > 0 ? '#f0fdf4' : profit < 0 ? '#fef2f2' : '#f8fafc', borderRadius: 4, padding: '3px 8px', whiteSpace: 'nowrap', lineHeight: 1.4 }}>
                                    {profit > 0 ? '+' : ''}{profit.toLocaleString('vi-VN')}đ ({profitPct > 0 ? '+' : ''}{profitPct.toFixed(1)}%)
                                  </span>
                                ) : null}
                                <Button size='small' variant={hasQtyTiers ? 'contained' : 'outlined'} color={hasQtyTiers ? 'success' : 'inherit'}
                                  sx={{ fontSize: '10px', minWidth: 0, px: 1, py: 0.3, flex: '0 0 auto' }}
                                  onClick={() => {
                                    if (!hasQtyTiers) {
                                      setPriceFields(prev => prev.map((f, i) => i === index ? { ...f, quantity_tiers: [{ min: '', max: '', price: '', cost: '' }] } : f))
                                    } else {
                                      setPriceFields(prev => prev.map((f, i) => i === index ? { ...f, quantity_tiers: [] } : f))
                                    }
                                  }}>
                                  {hasQtyTiers ? `${qtyTiers.length} mức` : '+ SL'}
                                </Button>
                                {priceFields.length > 1 && (
                                  <IconButton size='small' color='error' sx={{ p: '2px', flex: '0 0 auto' }}
                                    onClick={() => setPriceFields(prev => prev.filter((_, i) => i !== index))}>
                                    <X size={14} />
                                  </IconButton>
                                )}
                              </div>
                              {/* Row 2: URL */}
                              {field.key && durationUrlMap[field.key] && (
                                <a href={durationUrlMap[field.key]} target='_blank' rel='noopener noreferrer'
                                  style={{ display: 'inline-block', fontSize: '11px', color: '#6366f1', marginTop: 6, textDecoration: 'none', wordBreak: 'break-all', lineHeight: 1.4 }}>
                                  ↗ {durationUrlMap[field.key]}
                                </a>
                              )}
                              {/* Sub-rows: qty tiers — grid layout với preview dưới SL */}
                              {hasQtyTiers && (
                                <div style={{ background: '#fafbfc', borderTop: '1px dashed #e2e8f0', padding: '6px 12px 8px 16px', marginTop: 6, borderRadius: '0 0 6px 6px' }}>
                                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, marginBottom: 4 }}>Giảm giá theo số lượng:</div>
                                  <div style={{
                                    display: 'grid', gridTemplateColumns: '1fr 1fr 90px 90px 30px',
                                    gap: 6, padding: '2px 4px 4px',
                                    fontSize: 9.5, fontWeight: 600, color: '#94a3b8'
                                  }}>
                                    <span>Từ SL</span>
                                    <span>Đến SL</span>
                                    <span>Giá bán</span>
                                    <span>Giá vốn</span>
                                    <span></span>
                                  </div>
                                  {qtyTiers
                                    .map((qt, origIdx) => ({ qt, origIdx }))
                                    .sort((a, b) => (parseInt(a.qt.min) || 0) - (parseInt(b.qt.min) || 0))
                                    .map(({ qt, origIdx: qIdx }) => {
                                      const qtMin = parseInt(qt.min) || 0
                                      const qtMax = qt.max ? parseInt(qt.max) : 0
                                      const qtSell = parseFloat(qt.price) || 0
                                      const qtCost = parseFloat(qt.cost) || 0
                                      const qtProfit = qtSell && qtCost ? qtSell - qtCost : 0
                                      const isLoss = qtSell > 0 && qtCost > 0 && qtProfit < 0
                                      const totalRevMin = qtMin * qtSell
                                      const totalCostMin = qtMin * qtCost
                                      const totalProfitMin = totalRevMin - totalCostMin
                                      const pctMin = totalCostMin > 0 ? Math.round((totalProfitMin / totalCostMin) * 100) : 0
                                      const totalRevMax = qtMax * qtSell
                                      const totalCostMax = qtMax * qtCost
                                      const totalProfitMax = totalRevMax - totalCostMax
                                      const pctMax = totalCostMax > 0 ? Math.round((totalProfitMax / totalCostMax) * 100) : 0
                                      const fmtVN = (n: number) => n.toLocaleString('vi-VN')

                                      const PreviewAt = ({ qty, rev, cost, profit, pct }: { qty: number; rev: number; cost: number; profit: number; pct: number }) => (
                                        <div style={{ marginTop: 4, padding: '3px 5px', background: '#fff', borderRadius: 3, fontSize: 9.5, lineHeight: 1.45, border: '1px solid #f1f5f9' }}>
                                          <div style={{ color: '#64748b', fontWeight: 600 }}>Tại {qty}:</div>
                                          <div>Doanh thu: <strong>{fmtVN(rev)}đ</strong></div>
                                          <div style={{ color: '#94a3b8' }}>Vốn: {fmtVN(cost)}đ</div>
                                          <div style={{ color: profit >= 0 ? '#16a34a' : '#ef4444', fontWeight: 700 }}>
                                            Lãi: {profit >= 0 ? '+' : ''}{fmtVN(profit)}đ {cost > 0 ? `(${profit >= 0 ? '+' : ''}${pct}%)` : ''}
                                          </div>
                                        </div>
                                      )

                                      return (
                                        <div key={qIdx} style={{
                                          display: 'grid', gridTemplateColumns: '1fr 1fr 90px 90px 30px',
                                          gap: 6, alignItems: 'start', padding: '4px',
                                          borderTop: '1px dashed #e2e8f0',
                                          background: isLoss ? '#fef2f2' : 'transparent'
                                        }}>
                                          <div>
                                            <CustomTextField size='small' type='number' placeholder='Từ SL' value={qt.min}
                                              onChange={(e: any) => setPriceFields(prev => prev.map((f, i) => i === index ? {
                                                ...f, quantity_tiers: (f.quantity_tiers || []).map((t, j) => j === qIdx ? { ...t, min: e.target.value } : t)
                                              } : f))} fullWidth sx={{ '& input': { fontSize: '11px', p: '4px 8px' } }} />
                                            {qtMin > 0 && qtSell > 0 && qtCost > 0 && (
                                              <PreviewAt qty={qtMin} rev={totalRevMin} cost={totalCostMin} profit={totalProfitMin} pct={pctMin} />
                                            )}
                                          </div>
                                          <div>
                                            <CustomTextField size='small' type='number' placeholder='Đến SL' value={qt.max}
                                              onChange={(e: any) => setPriceFields(prev => prev.map((f, i) => i === index ? {
                                                ...f, quantity_tiers: (f.quantity_tiers || []).map((t, j) => j === qIdx ? { ...t, max: e.target.value } : t)
                                              } : f))} fullWidth sx={{ '& input': { fontSize: '11px', p: '4px 8px' } }} />
                                            {qtMax > 0 && qtSell > 0 && qtCost > 0 && (
                                              <PreviewAt qty={qtMax} rev={totalRevMax} cost={totalCostMax} profit={totalProfitMax} pct={pctMax} />
                                            )}
                                          </div>
                                          <div>
                                            <CustomTextField size='small' type='number' placeholder='Giá bán' value={qt.price}
                                              onChange={(e: any) => setPriceFields(prev => prev.map((f, i) => i === index ? {
                                                ...f, quantity_tiers: (f.quantity_tiers || []).map((t, j) => j === qIdx ? { ...t, price: e.target.value } : t)
                                              } : f))} fullWidth sx={{ '& input': { fontSize: '11px', p: '4px 8px', fontWeight: 600 } }} error={isLoss} />
                                            {qtSell > 0 && qtCost > 0 && (
                                              <div style={{ marginTop: 4, fontSize: 9.5, color: qtProfit > 0 ? '#16a34a' : qtProfit < 0 ? '#ef4444' : '#94a3b8', fontWeight: 700, padding: '3px 5px' }}>
                                                Lãi/proxy: {qtProfit > 0 ? '+' : ''}{qtProfit.toLocaleString('vi-VN')}đ
                                              </div>
                                            )}
                                          </div>
                                          <CustomTextField size='small' type='number' placeholder='Giá vốn' value={qt.cost}
                                            onChange={(e: any) => setPriceFields(prev => prev.map((f, i) => i === index ? {
                                              ...f, quantity_tiers: (f.quantity_tiers || []).map((t, j) => j === qIdx ? { ...t, cost: e.target.value } : t)
                                            } : f))} fullWidth sx={{ '& input': { fontSize: '11px', p: '4px 8px' } }} />
                                          <IconButton size='small' sx={{ p: '1px', mt: '3px' }} color='error'
                                            onClick={() => setPriceFields(prev => prev.map((f, i) => i === index ? {
                                              ...f, quantity_tiers: (f.quantity_tiers || []).filter((_, j) => j !== qIdx)
                                            } : f))}>
                                            <X size={12} />
                                          </IconButton>
                                        </div>
                                      )
                                  })}
                                  <Button size='small' sx={{ fontSize: '10px', mt: 0.5 }} startIcon={<Plus size={11} />}
                                    onClick={() => setPriceFields(prev => prev.map((f, i) => i === index ? {
                                      ...f, quantity_tiers: [...(f.quantity_tiers || []), { min: '', max: '', price: '', cost: '' }]
                                    } : f))}>
                                    Thêm mức SL
                                  </Button>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </Grid2>
                  )}

                  {/* Per_unit: chiết khấu theo số lượng */}
                  {pricingMode === 'per_unit' && (
                    <Grid2 size={{ xs: 12 }}>
                      <div style={{ border: '1px solid #dbeafe', borderRadius: 8, overflow: 'hidden' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#eff6ff', padding: '8px 12px', borderBottom: '1px solid #dbeafe' }}>
                          <div>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: '#1e40af' }}>Chiết khấu theo số lượng</span>
                            <div style={{ fontSize: '10px', color: '#64748b' }}>Mua nhiều proxy → giảm giá thêm (áp dụng sau chiết khấu thời gian)</div>
                          </div>
                          <Button size='small' startIcon={<Plus size={13} />}
                            onClick={() => setQuantityTiers(prev => [...prev, { min: '', max: '', discount: '' }])}>
                            Thêm mức
                          </Button>
                        </div>
                        {quantityTiers.length === 0 && (
                          <div style={{ padding: '12px', fontSize: '11.5px', color: '#94a3b8', textAlign: 'center' }}>
                            Chưa có chiết khấu SL — giá giống nhau dù mua 1 hay 100 proxy
                          </div>
                        )}
                        {quantityTiers.map((tier, idx) => (
                          <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 12px', borderBottom: '1px solid #f1f5f9' }}>
                            <CustomTextField size='small' type='number' placeholder='Từ SL' value={tier.min}
                              onChange={(e: any) => setQuantityTiers(prev => prev.map((t, i) => i === idx ? { ...t, min: e.target.value } : t))}
                              sx={{ width: 80 }} />
                            <CustomTextField size='small' type='number' placeholder='Đến SL' value={tier.max}
                              onChange={(e: any) => setQuantityTiers(prev => prev.map((t, i) => i === idx ? { ...t, max: e.target.value } : t))}
                              sx={{ width: 80 }} />
                            <CustomTextField size='small' type='number' placeholder='Giảm %' value={tier.discount}
                              onChange={(e: any) => setQuantityTiers(prev => prev.map((t, i) => i === idx ? { ...t, discount: e.target.value } : t))}
                              sx={{ width: 80 }} />
                            {parseFloat(pricePerUnit) > 0 && parseFloat(tier.discount) > 0 && (
                              <span style={{ fontSize: '11px', color: '#16a34a', whiteSpace: 'nowrap' }}>
                                = {Math.round(parseFloat(pricePerUnit) * (1 - parseFloat(tier.discount) / 100)).toLocaleString('vi-VN')}đ/{timeUnit === 'month' ? 'th' : 'ng'}
                              </span>
                            )}
                            <IconButton size='small' color='error'
                              onClick={() => setQuantityTiers(prev => prev.filter((_, i) => i !== idx))}>
                              <X size={14} />
                            </IconButton>
                          </div>
                        ))}
                      </div>
                    </Grid2>
                  )}
                </Grid2>
              </CollapsibleSection>
            </form>
          )}
          </Box>

          {/* Right: Preview — 100% giống card khách hàng */}
          <Box sx={PREVIEW_BOX_SX}>
            <Box sx={{ position: 'sticky', top: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Eye size={16} color='#16a34a' />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#15803d' }}>Xem trước</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: '#f1f5f9', borderRadius: 6, padding: 2 }}>
                  <span style={{ fontSize: 10, color: '#64748b', paddingLeft: 4 }}>Cột:</span>
                  {[3, 4, 5].map(n => (
                    <button
                      key={n}
                      type='button'
                      onClick={() => setPreviewColumns(n)}
                      style={{
                        width: 24, height: 22, border: 'none', borderRadius: 4, fontSize: 11, fontWeight: 600,
                        cursor: 'pointer',
                        background: previewColumns === n ? '#fff' : 'transparent',
                        color: previewColumns === n ? '#1e293b' : '#94a3b8',
                        boxShadow: previewColumns === n ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ maxWidth: previewColumns === 3 ? 380 : previewColumns === 4 ? 300 : 240 }}>
                <ServicePreview
                  control={control}
                  serviceId={serviceId}
                  priceFields={priceFields}
                  allowCustomAuth={allowCustomAuth}
                  purchaseOptions={purchaseOptions}
                  pricingMode={pricingMode}
                  pricePerUnit={pricePerUnit}
                  timeUnit={timeUnit}
                  priceDisplayUnit={priceDisplayUnit}
                  productTranslations={productTranslations}
                />
              </div>

              <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '11px', color: '#94a3b8' }}>
                Khách hàng sẽ thấy card này trên trang sản phẩm ({previewColumns} cột/hàng)
              </div>
            </Box>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 2, pb: 1.5, pt: 1 }}>
          <Button onClick={onClose} variant='outlined' disabled={isPending}>
            Hủy
          </Button>
          <Button
            type='submit'
            form='service-form'
            variant='contained'
            className='text-white'
            disabled={isPending || (isEditMode && loadingService && !initialData)}
            startIcon={isPending ? <CircularProgress size={18} color='inherit' /> : null}
            sx={{
              background: 'var(--primary-gradient, linear-gradient(135deg, #F88A4B 0%, #F6734B 100%))',
              '&:hover': { opacity: 0.9 },
              fontWeight: 700,
              px: 3,
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            }}
          >
            {isPending
              ? (isEditMode ? 'Đang cập nhật...' : 'Đang thêm...')
              : (isEditMode ? 'Cập nhật dịch vụ' : 'Thêm dịch vụ')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Sub-modals */}
      <MultiInputModal
        isOpen={isMultiInputModalOpen}
        onClose={() => setIsMultiInputModalOpen(false)}
        onSave={(fields) => {
          toast.success(`Đã lưu ${fields.length} trường thành công!`)
          setIsMultiInputModalOpen(false)
        }}
        title='Thêm nhiều trường'
        keyLabel='Key'
        valueLabel='Value'
        fields={multiInputFields}
        setFields={setMultiInputFields}
      />

      {/* PriceByDurationModal removed — giá theo thời gian giờ inline trong form */}
    </>
  )
}
