'use client'

/**
 * Form thêm/sửa sản phẩm cho SITE CON.
 * Đơn giản hơn form site mẹ:
 * - Chọn SP từ site mẹ (dropdown)
 * - Bảng giá: giá nhập (read-only) | giá bán (editable)
 * - Tên, mô tả, tag, trạng thái
 * - KHÔNG có: provider, api_provider, body_api, code
 */

import { useState, useEffect, useMemo, memo } from 'react'

import {
  Dialog,
  DialogContent,
  Button,
  TextField,
  MenuItem,
  Grid2,
  Alert,
  IconButton,
  Chip,
  Switch,
  FormControlLabel,
  Tooltip,
  Box,
  Typography,
  Radio,
  RadioGroup
} from '@mui/material'
import {
  X,
  Save,
  Loader2,
  Package,
  Info,
  RefreshCw,
  ShoppingCart
} from 'lucide-react'
import { useFormNotification } from '@/hooks/useFormNotification'
import { ROTATION_MODE_LABELS } from '@/constants/rotationMode'
import FormAlert from '@/components/FormAlert'
import { useForm, Controller } from 'react-hook-form'

import CustomTextField from '@/@core/components/mui/TextField'
import CollapsibleSection from '@/views/Client/Admin/ServiceType/CollapsibleSection'
import { useServiceType, useCreateServiceType, useUpdateServiceType } from '@/hooks/apis/useServiceType'
import { useCheckSupplierProduct, type SupplierProduct } from '@/hooks/apis/useSupplierProducts'
import { cleanProductTranslations, readProductTranslations, type ProductTranslations } from '@/utils/productTranslations'
import ProductTranslationFields from './ProductTranslationFields'
import { useCountries } from '@/hooks/apis/useCountries'
import { computeChildConfigDiff, type ConfigDiffItem } from '@/utils/childConfigDiff'
import {
  nguonQuocGiaCua, NHAN_NGUON_QUOC_GIA, type NguonQuocGia
} from '@/app/[lang]/(private)/(client)/components/proxy-card/productFieldsHelper'

import { PREDEFINED_TAGS, getTagStyle } from '@/configs/tagConfig'
import '@/app/[lang]/(private)/(client)/components/proxy-card/styles.css'
import ProxyCard from '@/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard'

interface Props {
  open: boolean
  onClose: () => void
  serviceId?: number | null
  initialData?: any
}

// ─── Discount Tier Row cho site con (local state cho ô giá — tránh computed value ghi đè) ───
// Helpers format VN
const parseVN = (str: string): number => {
  if (!str) return 0
  return parseFloat(str.replace(/\./g, '').replace(',', '.')) || 0
}
const formatVN = (num: number): string => {
  if (!num && num !== 0) return ''
  const rounded = Math.round(num * 100) / 100
  return rounded % 1 === 0
    ? rounded.toLocaleString('vi-VN')
    : rounded.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
}
const sanitizeVN = (str: string): string => str.replace(/[^0-9.,]/g, '')

interface DiscountTier {
  min: string
  max: string
  discount: string
  price?: string
}

const ChildDiscountTierRow = memo(function ChildDiscountTierRow({
  tier,
  idx,
  sellBase,
  costAt,
  profit,
  isLoss,
  onUpdate,
  onRemove
}: {
  tier: DiscountTier
  idx: number
  sellBase: number
  costAt: number
  profit: number
  isLoss: boolean
  onUpdate: (idx: number, tier: DiscountTier) => void
  onRemove: (idx: number) => void
}) {
  const disc = parseFloat(tier.discount) || 0
  const displayPrice = tier.price
    ? formatVN(parseVN(tier.price))
    : sellBase > 0 && disc > 0
      ? formatVN(Math.round(sellBase * (1 - disc / 100) * 100) / 100)
      : ''

  const inputStyle = { width: '100%', padding: '4px 6px', border: '1px solid #e2e8f0', borderRadius: 4, fontSize: 12 }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1fr 32px',
        gap: 2,
        alignItems: 'center',
        padding: '5px 8px',
        borderTop: '1px solid #f1f5f9',
        background: isLoss ? '#fef2f2' : undefined
      }}
    >
      <input
        type='number'
        placeholder='5'
        value={tier.min}
        onChange={e => onUpdate(idx, { ...tier, min: e.target.value })}
        style={inputStyle}
      />
      <input
        type='number'
        placeholder='∞'
        value={tier.max}
        onChange={e => onUpdate(idx, { ...tier, max: e.target.value })}
        style={inputStyle}
      />
      <input
        placeholder='VD: 10,5'
        value={tier.discount}
        onChange={e => {
          const pct = sanitizeVN(e.target.value)
          const pctNum = parseFloat(pct) || 0
          const newPrice =
            sellBase > 0 && pctNum > 0 ? String(Math.round(sellBase * (1 - pctNum / 100) * 100) / 100) : undefined
          onUpdate(idx, { ...tier, discount: pct, price: newPrice })
        }}
        style={inputStyle}
      />
      <input
        placeholder='VD: 4.500'
        value={displayPrice}
        onChange={e => {
          const raw = sanitizeVN(e.target.value)
          const priceNum = parseVN(raw)
          const newDisc =
            sellBase > 0 && priceNum > 0 ? String(Math.round((1 - priceNum / sellBase) * 10000) / 100) : tier.discount
          onUpdate(idx, { ...tier, discount: newDisc, price: String(priceNum) })
        }}
        style={{ ...inputStyle, fontWeight: disc > 0 ? 600 : 400, color: disc > 0 ? '#1e293b' : '#94a3b8' }}
      />
      <span style={{ fontSize: 11, color: '#6366f1' }}>{costAt > 0 ? formatVN(costAt) + 'đ' : '—'}</span>
      <span style={{ fontSize: 11, fontWeight: 700, color: isLoss ? '#ef4444' : profit > 0 ? '#16a34a' : '#94a3b8' }}>
        {profit !== 0 ? `${profit > 0 ? '+' : ''}${formatVN(profit)}đ` : '—'}
      </span>
      <button
        type='button'
        onClick={() => onRemove(idx)}
        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 13, padding: 0 }}
      >
        ✕
      </button>
    </div>
  )
})

/**
 * Đồng bộ ô từ site mẹ mà KHÔNG mất giá bán 1 đơn vị của site con (ô bán theo GB).
 * Site mẹ trả unit_price = giá đại lý trả = giá NHẬP của con → đưa vào __raw.unit_cost; giá bán
 * giữ con số con đã đặt (state hiện tại / bản đã lưu). Chưa từng đặt → tạm = giá nhập.
 */
const giuGiaBanGb = (moi: any[], cu: any[]) =>
  moi.map(o => {
    const raw = o.__raw || {}

    if (o.type !== 'number' || !raw.price_driver) return o
    const giaNhap = Number(raw.unit_cost ?? raw.unit_price) || undefined
    const old = (cu || []).find(c => c.key === o.key)
    const giaBanCu = old ? (old.unit_price ?? old.__raw?.unit_price) : undefined

    return { ...o, __raw: { ...raw, unit_cost: giaNhap }, unit_price: giaBanCu ?? giaNhap }
  })

export default function ChildServiceFormModal({ open, onClose, serviceId, initialData }: Props) {
  const isEditMode = !!serviceId

  // Data
  const { data: fetchedData, isLoading: loadingService } = useServiceType(serviceId, isEditMode && open)
  const serviceData = fetchedData || initialData
  const checkProductMutation = useCheckSupplierProduct()
  const { data: countries } = useCountries()

  // Mutations
  const createMutation = useCreateServiceType()
  const updateMutation = useUpdateServiceType(serviceId)

  // State
  const [supplierCodeInput, setSupplierCodeInput] = useState('')
  const [checkedProduct, setCheckedProduct] = useState<(SupplierProduct & { already_imported?: boolean }) | null>(null)
  // Bảng đối chiếu cấu hình con↔mẹ khi kiểm tra/đồng bộ (Mới/Bỏ/Đổi) — admin xem trước khi Lưu.
  // null = chưa đối chiếu; [] = đã đối chiếu, không có gì đổi.
  const [syncDiff, setSyncDiff] = useState<ConfigDiffItem[] | null>(null)
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null)
  const [selectedSupplierCode, setSelectedSupplierCode] = useState<string | null>(null)
  const { notification, showSuccess, showError, clear: clearNotification } = useFormNotification()
  const [priceFields, setPriceFields] = useState<Array<{ key: string; value: string; cost: string; quantity_tiers?: any[] }>>([])

  // Snapshot chiết khấu SL site mẹ áp cho site con — read-only reference cho admin
  const [providerQuantityTiers, setProviderQuantityTiers] = useState<Record<string, any[]>>({})

  // Chiết khấu riêng của site con theo số lượng per mốc thời gian
  // Shape: { "<duration_key>": [{ min, max, price }, ...] }
  const [childQuantityTiers, setChildQuantityTiers] = useState<Record<string, Array<{ min: string; max: string; price: string }>>>({})
  const [pricingMode, setPricingMode] = useState<'fixed' | 'per_unit'>('fixed')
  const [parentPricingMode, setParentPricingMode] = useState<'fixed' | 'per_unit'>('fixed')
  const [timeUnit, setTimeUnit] = useState<'day' | 'month'>('day')
  const [priceDisplayUnit, setPriceDisplayUnit] = useState<'' | 'day' | 'month'>('')
  const [pricePerUnit, setPricePerUnit] = useState('')
  const [costPerUnit, setCostPerUnit] = useState('')
  const [allowCustomAuth, setAllowCustomAuth] = useState(false)

  // Thẻ sản phẩm của site con hiện quốc gia theo nguồn nào — con tự quyết, không theo mẹ.
  // 'auto' = hành vi cũ nên SP đã nhập trước đây không đổi cách hiện.
  const [countryDisplay, setCountryDisplay] = useState<NguonQuocGia>('auto')
  const [productTranslations, setProductTranslations] = useState<ProductTranslations>({})
  const [renewable, setRenewable] = useState(false)
  const [renewalDuration, setRenewalDuration] = useState<string>('ncc')
  const [allowExpiredRenew, setAllowExpiredRenew] = useState(false)
  const [parentRenewable, setParentRenewable] = useState<boolean | null>(null)
  const [discountTiers, setDiscountTiers] = useState<DiscountTier[]>([])
  const [syncStatus, setSyncStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [pendingNote, setPendingNote] = useState<string | null>(null)
  const [previewColumns, setPreviewColumns] = useState(3)
  const [purchaseOptions, setPurchaseOptions] = useState<
    Array<{
      key: string
      param_name: string
      label: string
      type: 'select' | 'text' | 'number'
      required: boolean
      default: string
      // 'dropdown' = admin mẹ chọn hiện gọn; con nhận qua đồng bộ và tôn trọng y nguyên
      display_type?: 'country_flag' | 'dropdown' | ''
      options: Array<{ provider_value: string; label: string; key?: string; flag?: string; value?: string }>
    }>
  >([])

  // All supplier products (imported + available)
  // selectedProduct = product đã check từ site mẹ (hoặc load từ metadata khi edit)
  const selectedProduct = checkedProduct

  // Form
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors }
  } = useForm({
    defaultValues: {
      name: '',
      code: '',
      status: 'active',
      type: '0',
      ip_version: 'ipv4',
      proxy_type: 'residential',
      protocols: [] as string[],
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
      pool_size: '',
      request_limit: '',
      concurrent_connections: ''
    }
  })

  const watchTag = watch('tag')

  // Watch all fields for preview
  const watchAll = watch()

  // Load service data when editing
  useEffect(() => {
    if (serviceData && isEditMode) {
      const meta =
        typeof serviceData.metadata === 'string' ? JSON.parse(serviceData.metadata || '{}') : serviceData.metadata || {}

      const supplierId = meta.provider_product_id || null
      let supplierCode = meta.provider_product_code || null

      setSelectedSupplierId(supplierId)

      setSelectedSupplierCode(supplierCode)
      setSupplierCodeInput(supplierCode || '')

      // Auto-fetch product từ site mẹ theo code — sync config nếu có thay đổi
      if (supplierCode && !checkedProduct) {
        checkProductMutation.mutate(supplierCode, {
          onSuccess: data => {
            setCheckedProduct(data)
            // Auto-fill auth_type nếu local chưa set
            if (data.auth_type && !serviceData?.auth_type) {
              setValue('auth_type', data.auth_type)
            }

            // Auto-sync custom_fields nếu site mẹ có mà local thiếu/khác
            if (data.custom_fields && Array.isArray(data.custom_fields)) {
              const parentKeys = data.custom_fields.map((f: any) => f.key).sort().join(',')
              const localKeys = (meta.custom_fields || []).map((f: any) => f.key || f.param || '').sort().join(',')

              if (parentKeys !== localKeys) {
                setPurchaseOptions(prev => giuGiaBanGb(
                  data.custom_fields.map((f: any) => ({
                    key: f.key || '',
                    param_name: f.param_name || f.key || '',
                    label: f.label || '',
                    type: f.type || 'select',
                    required: f.required || false,
                    default: f.default || '',
                    display_type: f.display_type || '',
                    options: (f.options || [{ provider_value: '', label: '' }]).map((o: any) => ({ ...o, provider_value: o.provider_value ?? o.value ?? o.key ?? '' })),
                    __raw: f // giữ nguyên khoá form không hiểu (depends_on, options_by_parent, source…)
                  })), prev))
              }
            }
          }
        })
      }

      // Parse price_by_duration
      let prices = serviceData.price_by_duration

      if (typeof prices === 'string')
        try {
          prices = JSON.parse(prices)
        } catch {
          prices = []
        }

      if (prices && Array.isArray(prices)) {
        const supplierPrices = meta.provider_prices || {}

        setPriceFields(
          prices.map((p: any) => ({
            key: p.key || '',
            value: String(p.value || ''),
            cost: String(supplierPrices[p.key] || p.cost || ''),
            quantity_tiers: p.quantity_tiers || []
          }))
        )
      }

      // Load snapshot tiers site mẹ áp
      setProviderQuantityTiers(meta.provider_quantity_tiers || {})
      setChildQuantityTiers(meta.child_quantity_tiers || {})

      // Load pricing mode
      setPricingMode(serviceData.pricing_mode || 'fixed')
      setParentPricingMode(meta.parent_pricing_mode || serviceData.pricing_mode || 'fixed')
      setTimeUnit(serviceData.time_unit || 'day')
      setPriceDisplayUnit(serviceData.price_display_unit || '')
      setPricePerUnit(serviceData.price_per_unit?.toString() || '')
      setCostPerUnit(serviceData.cost_per_unit?.toString() || '')
      setAllowCustomAuth(!!meta.allow_custom_auth)
      setCountryDisplay(nguonQuocGiaCua({ metadata: meta }))
      setProductTranslations(readProductTranslations(meta))
      setRenewable(!!meta.renewable)
      setRenewalDuration(meta.renewal_duration || 'ncc')
      setAllowExpiredRenew(!!meta.allow_expired_renew)
      setParentRenewable(meta.provider_renewable != null ? !!meta.provider_renewable : null)
      setDiscountTiers(meta.discount_tiers || [])

      // Load purchase options (custom fields)
      if (meta.custom_fields && Array.isArray(meta.custom_fields)) {
        setPurchaseOptions(
          meta.custom_fields.map((f: any) => ({
            key: f.key || f.param || '',
            param_name: f.param_name || f.param || '',
            label: f.label || '',
            type: f.type || 'select',
            required: f.required || false,
            default: f.default || '',
            display_type: f.display_type || '',
            options: (f.options || [{ provider_value: '', label: '' }]).map((o: any) => ({ ...o, provider_value: o.provider_value ?? o.value ?? o.key ?? '' })),
            __raw: f // giữ nguyên khoá form không hiểu (depends_on, options_by_parent, source…)
          }))
        )
      } else {
        setPurchaseOptions([])
      }

      let parsedProtocols = serviceData.protocols

      if (typeof parsedProtocols === 'string')
        try {
          parsedProtocols = JSON.parse(parsedProtocols)
        } catch {
          parsedProtocols = []
        }

      reset({
        name: serviceData.name || '',
        code: serviceData.code || '',
        status: serviceData.status || 'active',
        type: serviceData.type?.toString() || '0',
        ip_version: serviceData.ip_version?.toLowerCase() || 'ipv4',
        proxy_type: serviceData.proxy_type || 'residential',
        protocols: parsedProtocols || [],
        country: serviceData.country ? serviceData.country.toLowerCase().split(',').map((c: string) => c.trim()).filter(Boolean) : [],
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
        pool_size: serviceData.pool_size || '',
        request_limit: serviceData.request_limit || '',
        concurrent_connections: serviceData.concurrent_connections?.toString() || ''
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceData, isEditMode, reset, open])

  // When selecting a supplier product (new import)
  useEffect(() => {
    if (!selectedProduct || isEditMode) return

    // Auto fill from supplier product
    setValue('name', selectedProduct.name)
    setProductTranslations(readProductTranslations({ product_i18n: selectedProduct.product_i18n }))
    setValue('type', selectedProduct.type === 'ROTATING' ? '1' : '0')
    setValue('country', selectedProduct.country ? selectedProduct.country.toLowerCase().split(',').map((c: string) => c.trim()).filter(Boolean) : [])
    if (selectedProduct.ip_version) setValue('ip_version', selectedProduct.ip_version.toLowerCase())
    if (selectedProduct.proxy_type) setValue('proxy_type', selectedProduct.proxy_type)
    if (selectedProduct.rotation_mode) setValue('rotation_mode', selectedProduct.rotation_mode)

    if (selectedProduct.protocols) {
      setValue('protocols', selectedProduct.protocols)
    }

    // Auto fill auth_type + max_ips từ site mẹ
    if (selectedProduct.auth_type) {
      setValue('auth_type', selectedProduct.auth_type)
    }

    // Trần số lượng của site mẹ — kéo về đúng con số mẹ đặt (kể cả sản phẩm gói GB, gói cũng có trần).
    // Thiếu bước này thì form con giữ mặc định 1..100, khách con chọn quá trần mẹ → mẹ trả 422 lúc
    // đặt đơn, khách chỉ thấy "lỗi" không rõ lý do. Con được bán HẸP hơn mẹ, không được rộng hơn.
    if (selectedProduct.min_quantity != null) setValue('min_quantity', Number(selectedProduct.min_quantity))
    if (selectedProduct.max_quantity != null) setValue('max_quantity', Number(selectedProduct.max_quantity))

    // Đồng bộ thông số kỹ thuật từ site mẹ
    if (selectedProduct.bandwidth) setValue('bandwidth', selectedProduct.bandwidth)
    if (selectedProduct.request_limit) setValue('request_limit', selectedProduct.request_limit)
    if (selectedProduct.concurrent_connections) setValue('concurrent_connections', selectedProduct.concurrent_connections)
    if (selectedProduct.rotation_type) setValue('rotation_type', selectedProduct.rotation_type)
    if (selectedProduct.rotation_interval) setValue('rotation_interval', selectedProduct.rotation_interval)
    if (selectedProduct.pool_size) setValue('pool_size', selectedProduct.pool_size)
    if (selectedProduct.note) setValue('note', selectedProduct.note)

    // Nạp LỰA CHỌN MUA (custom_fields) từ SP site mẹ → preview hiện đúng quốc gia + cờ + các lựa chọn.
    // Trước đây luồng import MỚI không nạp cái này (chỉ edit/auto-sync mới nạp) → preview trống
    // quốc gia/lựa chọn, admin con thấy khác hẳn thẻ site mẹ. Map giống hệt luồng edit (khoá lạ giữ ở __raw).
    if (Array.isArray((selectedProduct as any).custom_fields)) {
      setPurchaseOptions(
        (selectedProduct as any).custom_fields.map((f: any) => ({
          key: f.key || f.param || '',
          param_name: f.param_name || f.param || f.key || '',
          label: f.label || '',
          type: f.type || 'select',
          required: f.required || false,
          default: f.default || '',
          display_type: f.display_type || '',
          options: (f.options || [{ provider_value: '', label: '' }]).map((o: any) => ({ ...o, provider_value: o.provider_value ?? o.value ?? o.key ?? '' })),
          __raw: f
        }))
      )
    }

    // Set pricing mode theo site mẹ
    const parentMode = selectedProduct.pricing_mode || 'fixed'
    setParentPricingMode(parentMode)
    setPricingMode(parentMode)
    setTimeUnit(selectedProduct.time_unit || 'day')

    if (parentMode === 'per_unit') {
      // Per_unit: giá nhập = cost_per_unit (giá vốn gốc), fallback price_per_unit
      setCostPerUnit(String(selectedProduct.cost_per_unit || selectedProduct.price_per_unit || 0))
      setPricePerUnit('') // Admin nhập giá bán
      setPriceFields([])
    } else {
      // Fixed: provider_prices giờ trả giá vốn gốc, sell_prices trả giá bán tham khảo
      const costs = selectedProduct.provider_prices || {}
      const sells = selectedProduct.sell_prices || {}

      // Lookup quantity_tiers theo key từ price_by_duration raw
      const tiersByKey: Record<string, any[]> = {}

      ;(selectedProduct.price_by_duration || []).forEach((p: any) => {
        if (p.key) tiersByKey[p.key] = p.quantity_tiers || []
      })

      setPriceFields(
        Object.entries(costs).map(([key, cost]) => ({
          key,
          value: String(sells[key] || ''),
          cost: String(cost),
          quantity_tiers: tiersByKey[key] || []
        }))
      )

      // Snapshot tiers site mẹ áp (cho admin reference)
      setProviderQuantityTiers(tiersByKey)
    }
  }, [selectedProduct, isEditMode, setValue])

  // Reset when modal opens
  useEffect(() => {
    clearNotification()

    if (open && !isEditMode) {
      reset({
        name: '',
        code: '',
        status: 'active',
        type: '0',
        ip_version: 'ipv4',
        proxy_type: 'residential',
        protocols: [],
        country: [],
        note: '',
        tag: '',
        is_purchasable: true,
        auth_type: '',
        bandwidth: '',
        rotation_type: '',
        rotation_mode: '',
        rotation_interval: '',
        pool_size: '',
        request_limit: '',
        concurrent_connections: '',
        min_quantity: 1,
        max_quantity: 100
      })
      setSelectedSupplierId(null)
      setSelectedSupplierCode(null)
      setSupplierCodeInput('')
      setCheckedProduct(null)
      setPriceFields([])
      setProviderQuantityTiers({})
      setChildQuantityTiers({})
      setAllowCustomAuth(false)
      setCountryDisplay('auto')
      setProductTranslations({})
      setRenewable(false)
      setRenewalDuration('ncc')
      setAllowExpiredRenew(false)
      setParentRenewable(null)
      setPurchaseOptions([])
      setPricingMode('fixed')
      setTimeUnit('day')
      setPricePerUnit('')
      setCostPerUnit('')
    }
  }, [open, isEditMode, reset])

  const getDurationLabel = (key: string) => {
    const days = parseInt(key)

    if (days === 1) return '1 ngày'
    if (days === 7) return '7 ngày (tuần)'
    if (days === 30) return '30 ngày (tháng)'
    if (days === 90) return '90 ngày (quý)'
    if (days === 365) return '365 ngày (năm)'

    return `${key} ngày`
  }

  const toggleTag = (preset: string) => {
    const current = watchTag
      ? watchTag
          .split(',')
          .map((t: string) => t.trim())
          .filter(Boolean)
      : []
    const exists = current.includes(preset)
    const updated = exists ? current.filter((t: string) => t !== preset) : [...current, preset]

    setValue('tag', updated.join(', '))
  }

  // Trần site mẹ đã chép về lúc nhập sản phẩm (chỉ có ở SP nhập sau bản vá trần số lượng).
  // BE kẹp trần con theo 2 số này, nên form phải nói ra — không thì ô "SL tối đa" là ô chết.
  const tranMe = (() => {
    const m = serviceData?.metadata
    const meta = typeof m === 'string' ? (() => { try { return JSON.parse(m || '{}') } catch { return {} } })() : (m || {})

    return {
      min: meta?.provider_min_quantity != null ? Number(meta.provider_min_quantity) : null,
      max: meta?.provider_max_quantity != null ? Number(meta.provider_max_quantity) : null
    }
  })()

  // Metadata CON hiện tại (đọc từ SP đang sửa) → dùng để đối chiếu với cấu hình MẸ khi kiểm tra/đồng bộ.
  const currentChildMeta = () => {
    const m = serviceData?.metadata
    return typeof m === 'string' ? (() => { try { return JSON.parse(m || '{}') } catch { return {} } })() : (m || {})
  }
  // Đối chiếu con↔mẹ + hiện bảng Mới/Bỏ/Đổi. Gọi ở mọi nút Kiểm tra/Đồng bộ.
  // Trần số lượng là CỘT (không nằm trong metadata) nên truyền riêng — lấy từ SP con đang lưu.
  const runConfigDiff = (parentData: any) =>
    setSyncDiff(
      computeChildConfigDiff(currentChildMeta(), parentData, {
        min: serviceData?.min_quantity ?? null,
        max: serviceData?.max_quantity ?? null
      })
    )

  const onSubmit = (data: any) => {
    if (pricingMode === 'per_unit') {
      // Per_unit: validate giá bán/đơn vị
      const sell = parseInt(pricePerUnit)
      const cost = parseInt(costPerUnit)

      if (!sell || sell <= 0) {
        showError('Vui lòng nhập giá bán / đơn vị')
        return
      }

      if (cost > 0 && sell <= cost) {
        showError(
          `Giá bán phải cao hơn giá nhập (${cost.toLocaleString('vi-VN')}đ/${timeUnit === 'month' ? 'tháng' : 'ngày'})`
        )
        return
      }
    } else {
      // Fixed: validate giá bán
      const emptyPrices = priceFields.filter(p => !p.value || parseInt(p.value) <= 0)

      if (priceFields.length > 0 && emptyPrices.length > 0) {
        showError('Vui lòng nhập giá bán cho tất cả thời gian')
        document.getElementById('child-form-alert')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        return
      }

      const underPriced = priceFields.filter(p => parseInt(p.value) <= parseInt(p.cost))

      if (underPriced.length > 0) {
        const label = getDurationLabel(underPriced[0].key)
        showError(`Giá bán ${label} phải cao hơn giá nhập (${parseInt(underPriced[0].cost).toLocaleString('vi-VN')}đ)`)
        document.getElementById('child-form-alert')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        return
      }
    }

    const submitData: any = {
      ...data,
      pricing_mode: pricingMode,
      time_unit: timeUnit,
      price_display_unit: priceDisplayUnit || null,
      price_per_unit: pricingMode === 'per_unit' ? parseInt(pricePerUnit) || null : null,
      // Luôn giữ cost_per_unit — cần để tính giá nhập khi đổi mode
      cost_per_unit: parseInt(costPerUnit) || null,
      price: pricingMode === 'per_unit' ? parseInt(pricePerUnit) || 0 : parseInt(priceFields[0]?.value || '0'),
      // per_unit: giữ price_by_duration cũ nếu có, không xóa mốc
      price_by_duration:
        pricingMode === 'per_unit'
          ? serviceData?.price_by_duration || []
          : priceFields.map(p => {
              // Ưu tiên field.cost (đã đồng bộ/nhập), fallback tính từ đơn giá mẹ
              const cost =
                parseInt(p.cost) ||
                (parentPricingMode === 'per_unit' ? (parseInt(costPerUnit) || 0) * (parseInt(p.key) || 0) : 0)

              const entry: any = { key: p.key, value: parseInt(p.value), cost }

              if (p.quantity_tiers && p.quantity_tiers.length > 0) {
                entry.quantity_tiers = p.quantity_tiers
              }

              return entry
            }),
      cost_price:
        pricingMode === 'per_unit'
          ? parseInt(costPerUnit) || 0
          : (() => {
              const costs = priceFields
                .map(
                  p =>
                    parseInt(p.cost) ||
                    (parentPricingMode === 'per_unit' ? (parseInt(costPerUnit) || 0) * (parseInt(p.key) || 0) : 0)
                )
                .filter(v => v > 0)

              return costs.length > 0 ? Math.min(...costs) : 0
            })(),
      proxy_type: data.proxy_type || 'residential',
      country: Array.isArray(data.country) ? data.country.join(',') : (data.country || ''),
      api_type: 'buy_api',
      api_provider: '', // Site con không cần — SupplierService tự xử lý
      body_api: null,
      code: data.code || null,
      auth_type: data.auth_type || '',
      bandwidth: data.bandwidth || '',
      rotation_type: data.rotation_type || '',
      rotation_mode: data.rotation_mode || '',
      rotation_interval: data.rotation_interval || '',
      pool_size: data.pool_size || '',
      request_limit: data.request_limit || '',
      concurrent_connections: data.concurrent_connections ? parseInt(data.concurrent_connections) : null,
      min_quantity: data.min_quantity || 1,
      max_quantity: data.max_quantity || 100,
      status: data.status || 'active',
    }

    // Luôn gửi metadata — cả tạo mới và cập nhật
    if (selectedSupplierId || selectedSupplierCode) {
      // Giữ metadata cũ + merge supplier info mới
      const existingMeta =
        isEditMode && serviceData?.metadata
          ? typeof serviceData.metadata === 'string'
            ? JSON.parse(serviceData.metadata || '{}')
            : serviceData.metadata
          : {}

      submitData.metadata = {
        ...existingMeta,
        product_i18n: cleanProductTranslations(productTranslations),
        ...(selectedSupplierCode ? { provider_product_code: selectedSupplierCode } : {}),
        ...(selectedSupplierId ? { provider_product_id: selectedSupplierId } : {}),
        parent_pricing_mode: parentPricingMode,
        allow_custom_auth: allowCustomAuth,
        // Nguồn hiển thị quốc gia trên thẻ — 'auto' là hành vi cũ nên không cần lưu.
        // (Form con dựng metadata bằng `...existingMeta` nên khoá lạ vốn đã an toàn.)
        country_display: countryDisplay !== 'auto' ? countryDisplay : undefined,
        max_ips: selectedProduct?.max_ips || existingMeta?.max_ips || null,
        renewable: renewable,
        renewal_duration: renewalDuration,
        allow_expired_renew: allowExpiredRenew,
        provider_renewable: selectedProduct?.provider_renewable ?? existingMeta?.provider_renewable ?? null,
        // Trần gốc site mẹ — BE (QuantityLimitService) đọc 2 khoá này để kẹp trần con, tránh khách
        // con chọn quá mức mẹ cho phép rồi bị mẹ từ chối SAU khi con đã trừ tiền (đơn treo, không
        // tự hoàn). Modal này tạo SP qua `add-service-type`, KHÔNG qua `import()` của BE — nên phải
        // tự gửi lên, không thì SP tạo bằng modal sẽ không được kẹp.
        provider_min_quantity: selectedProduct?.min_quantity ?? existingMeta?.provider_min_quantity ?? null,
        provider_max_quantity: selectedProduct?.max_quantity ?? existingMeta?.provider_max_quantity ?? null,
        discount_tiers: pricingMode === 'per_unit' ? discountTiers.filter(t => t.min && t.discount) : undefined,
        // Lưu mốc giá nhập từ site mẹ → dùng tính giá vốn khi tạo đơn
        cost_discount_tiers: (() => {
          // Ưu tiên data mới từ site mẹ, fallback existing metadata
          const tiers = selectedProduct?.provider_discount_tiers || existingMeta?.cost_discount_tiers
          if (!tiers?.length || pricingMode !== 'per_unit') return existingMeta?.cost_discount_tiers || undefined
          return tiers
            .filter((t: any) => t.min && (t.discount || t.price))
            .map((t: any) => ({
              min: t.min,
              max: t.max || null,
              discount: t.discount || '0',
              ...(t.price ? { price: t.price } : {})
            }))
        })(),

        // Luật "không hiểu thì để nguyên": bắt đầu từ bản gốc (__raw) rồi đắp giá trị form lên.
        // Trước đây dựng lại từ danh sách trắng nên dropdown phụ thuộc (Khu vực/Thành phố) bị xoá
        // khỏi BẢN SAO của site con → khách site con không còn ô để chọn → site mẹ chặn đơn.
        custom_fields: purchaseOptions
          .filter(o => o.key && o.label && (
            o.type !== 'select' ||
            o.options.some(opt => (opt as any).provider_value) ||
            !!((o as any).__raw?.options_by_parent || (o as any).__raw?.depends_on)
          ))
          .map(o => {
            const out: any = { ...((o as any).__raw || {}) }

            out.key = o.key
            out.param_name = o.param_name || o.key
            out.label = o.label
            out.type = o.type || 'select'
            out.required = o.required
            out.default = o.default || (o.type === 'select' ? o.options[0]?.value || '' : '')

            if (o.display_type) out.display_type = o.display_type
            else delete out.display_type

            // Ô nhập số quyết định giá (bán theo GB): site con CHỈ MỘT chỗ đặt giá — giá bán 1 đơn vị = giá bán
            // của mốc thời hạn (SP theo GB chỉ 1 mốc). Trước đây ô giữ nguyên unit_price chép từ mẹ (= giá NHẬP)
            // → modal mua hiện giá nhập dù admin đã sửa giá bán SP. Giá nhập giữ ở __raw.unit_cost.
            if (o.type === 'number' && (o as any).__raw?.price_driver) {
              const giaMoc = parseInt(priceFields.find(p => parseInt(p.value) > 0)?.value || '0')

              if (giaMoc > 0) out.unit_price = giaMoc
              else if ((o as any).unit_price !== undefined) out.unit_price = Number((o as any).unit_price)
            }

            if (o.type === 'select') {
              const built = o.options.filter(opt => (opt as any).provider_value).map(opt => {
                // Giữ khoá lạ của từng lựa chọn (price/cost của ô quyết định giá, label_i18n…). Trước đây
                // chỉ chép provider_value/label/key/flag → Lưu SP là MẤT giá từng lựa chọn → site con
                // rơi về giá chung SP (gói 30GB bán giá gói 1GB). Cùng luật với form site mẹ (OPT_KNOWN).
                const OPT_KNOWN = ['provider_value', 'value', 'label', 'key', 'flag']
                const optExtra: any = {}

                Object.keys(opt || {}).forEach(k => { if (!OPT_KNOWN.includes(k)) optExtra[k] = (opt as any)[k] })

                const entry: any = { ...optExtra, provider_value: (opt as any).provider_value, label: opt.label }

                entry.key = (opt as any).key || opt.flag || opt.label.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
                if (opt.flag) entry.flag = opt.flag

                return entry
              })

              // Chỉ đè khi form dựng được danh sách — dropdown phụ thuộc không có options phẳng
              if (built.length > 0) out.options = built
            }

            // CHẮN CUỐI: không nhánh nào được phép để trường đi ra ngoài mà mất sạch lựa chọn.
            // Nhánh dựng lại ở trên chỉ chạy cho `select`; `combo` (ô Vị trí) trông cậy hết vào
            // `__raw`. Lỡ `__raw` trống (bug nhánh sync vừa vá) thì lấy lại từ state của form.
            // Trường tự nhập (text/number) không có lựa chọn — đó là bình thường, bỏ qua.
            const laTruongTuNhap = out.type === 'text' || out.type === 'number'
            if (!laTruongTuNhap && !out.options?.length) {
              const cuu = (o.options || []).filter(
                (opt: any) => (opt.provider_value || opt.key || opt.value) && opt.label
              )

              if (cuu.length > 0) {
                out.options = cuu.map((opt: any) => {
                  const entry: any = {
                    key: opt.key || opt.provider_value || opt.value,
                    label: opt.label,
                    provider_value: opt.provider_value ?? opt.value ?? opt.key
                  }

                  if (opt.flag) entry.flag = opt.flag
                  if (opt.values) entry.values = opt.values

                  return entry
                })
              }
            }

            return out
          }),
        provider_prices:
          pricingMode === 'per_unit'
            ? { per_unit: parseInt(costPerUnit) || 0 }
            : Object.fromEntries(
                priceFields.map(p => {
                  const cost =
                    parseInt(p.cost) ||
                    (parentPricingMode === 'per_unit' ? (parseInt(costPerUnit) || 0) * (parseInt(p.key) || 0) : 0)

                  return [p.key, cost]
                })
              ),

        // Snapshot chiết khấu SL site mẹ áp (internal, strip khỏi user API)
        provider_quantity_tiers: providerQuantityTiers,

        // Chiết khấu riêng của site con per mốc thời gian (ưu tiên khi user con mua)
        child_quantity_tiers: (() => {
          const filtered: Record<string, Array<{ min: string; max: string; price: string }>> = {}

          Object.entries(childQuantityTiers).forEach(([key, tiers]) => {
            const valid = (tiers || []).filter(t => t.min && t.price)

            if (valid.length > 0) filtered[key] = valid
          })

          return Object.keys(filtered).length > 0 ? filtered : undefined
        })()
      }
    }

    if (!submitData.metadata && (Object.keys(productTranslations).length || Object.keys(readProductTranslations(serviceData?.metadata)).length)) {
      const existingMeta = typeof serviceData?.metadata === 'string' ? JSON.parse(serviceData.metadata) : serviceData?.metadata || {}
      submitData.metadata = { ...existingMeta, product_i18n: cleanProductTranslations(productTranslations) }
    }

    const mutation = isEditMode ? updateMutation : createMutation

    clearNotification()

    mutation.mutate(submitData, {
      onSuccess: () => {
        showSuccess(isEditMode ? 'Cập nhật thành công!' : 'Thêm sản phẩm thành công!')
      },
      onError: (error: any) => {
        const res = error?.response?.data

        // Parse validation errors → set lỗi vào từng field
        if (res?.errors && typeof res.errors === 'object') {
          console.error('Validation errors:', res.errors)
          const errorMessages: string[] = []

          Object.entries(res.errors).forEach(([field, fieldErrors]: [string, any]) => {
            const msg = Array.isArray(fieldErrors) ? fieldErrors[0] : fieldErrors

            setError(field as any, { type: 'server', message: msg })
            errorMessages.push(`${field}: ${msg}`)
          })

          showError('Lỗi: ' + errorMessages.join(', '))
        } else {
          showError(res?.message || 'Có lỗi xảy ra')
        }
      }
    })
  }

  const isPending = createMutation.isPending || updateMutation.isPending
  const isLoading = loadingService

  // Preview: build provider object cho ProxyCard
  const validPreviewPrices = priceFields.filter((p: any) => p.key && p.value && parseInt(p.value, 10) > 0)

  const previewProvider = useMemo(() => ({
    id: serviceId,
    code: watchAll.code,
    name: watchAll.name || 'Tên sản phẩm',
    tag: Array.isArray(watchAll.tag) ? watchAll.tag.join(',') : (watchAll.tag || ''),
    status: watchAll.status,
    type: watchAll.type,
    is_purchasable: watchAll.is_purchasable !== false,
    ip_version: watchAll.ip_version,
    proxy_type: watchAll.proxy_type,
    country: Array.isArray(watchAll.country) ? watchAll.country.join(',') : (watchAll.country || ''),
    protocols: watchAll.protocols,
    auth_type: watchAll.auth_type,
    bandwidth: watchAll.bandwidth,
    rotation_mode: watchAll.rotation_mode,
    rotation_type: watchAll.rotation_type,
    rotation_interval: watchAll.rotation_interval,
    pool_size: watchAll.pool_size,
    request_limit: watchAll.request_limit,
    concurrent_connections: watchAll.concurrent_connections,
    note: watchAll.note,
    pricing_mode: pricingMode,
    price_per_unit: parseInt(pricePerUnit) || 0,
    time_unit: timeUnit,
    price_display_unit: priceDisplayUnit || null,
    price: validPreviewPrices[0] ? parseInt(validPreviewPrices[0].value, 10) : 0,
    price_by_duration: validPreviewPrices.map(p => {
      const entry: any = { key: p.key, value: p.value }

      if (p.quantity_tiers && p.quantity_tiers.length > 0) {
        entry.quantity_tiers = p.quantity_tiers
      }

      return entry
    }),
    metadata: {
      product_i18n: productTranslations,
      allow_custom_auth: allowCustomAuth,
      // Có mặt ở đây thì admin đổi ô "hiện quốc gia theo" là THẤY thẻ xem trước đổi ngay.
      // Thiếu thì ô đó thành điều khiển chết ở màn xem trước — bấm mà không có gì nhúc nhích.
      country_display: countryDisplay,
      child_quantity_tiers: childQuantityTiers,
      custom_fields: purchaseOptions
        .filter(o => o.key && o.label)
        .map(o => ({ ...o, options: o.options?.filter(opt => (opt as any).provider_value) })),
    },
  }), [watchAll, serviceId, validPreviewPrices, allowCustomAuth, countryDisplay, purchaseOptions, pricingMode, pricePerUnit, timeUnit, priceDisplayUnit, childQuantityTiers, productTranslations])

  return (
    <>
    <Dialog open={open} onClose={onClose} maxWidth='lg' fullWidth closeAfterTransition={false}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          borderBottom: '1px solid #e5e7eb'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'color-mix(in srgb, var(--primary-hover, #6366f1) 12%, white)'
            }}
          >
            <Package size={16} style={{ color: 'var(--primary-hover, #6366f1)' }} />
          </div>
          <span style={{ fontSize: '14px', fontWeight: 600, color: '#1f2937' }}>
            {isEditMode ? 'Sửa sản phẩm' : 'Thêm sản phẩm từ nhà cung cấp'}
          </span>
        </div>
        <IconButton onClick={onClose} size='small' sx={{ color: '#9ca3af' }}>
          <X size={18} />
        </IconButton>
      </div>

      <FormAlert notification={notification} onClose={clearNotification} />

      <DialogContent sx={{ pt: 2.5 }}>
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Đang tải...</div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)}>
            {/* Bảng đối chiếu cấu hình con↔mẹ sau khi Kiểm tra/Đồng bộ — admin xem Mới/Bỏ/Đổi trước khi Lưu */}
            {syncDiff !== null && (
              <div style={{ marginBottom: 16, borderRadius: 10, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#f8fafc', borderBottom: syncDiff.length ? '1px solid #e2e8f0' : 'none' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1e293b' }}>
                    {syncDiff.length === 0 ? '✓ Cấu hình đã khớp site mẹ — không có gì thay đổi' : `Đối chiếu cấu hình site mẹ: ${syncDiff.length} thay đổi`}
                  </span>
                  <button type='button' onClick={() => setSyncDiff(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: 16, lineHeight: 1 }}>×</button>
                </div>
                {syncDiff.length > 0 && (
                  <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {(['added', 'removed', 'changed'] as const).map(kind => {
                      const items = syncDiff.filter(d => d.kind === kind)
                      if (!items.length) return null
                      const cfg = kind === 'added'
                        ? { dot: '#10b981', tag: 'MỚI' }
                        : kind === 'removed'
                          ? { dot: '#ef4444', tag: 'BỎ' }
                          : { dot: '#f59e0b', tag: 'ĐỔI' }
                      return items.map((d, i) => (
                        <div key={`${kind}-${i}`} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12 }}>
                          <span style={{ flexShrink: 0, marginTop: 5, width: 7, height: 7, borderRadius: '50%', background: cfg.dot }} />
                          <span style={{ flexShrink: 0, fontWeight: 700, color: cfg.dot, minWidth: 30 }}>{cfg.tag}</span>
                          <span style={{ color: '#334155' }}>{d.label}</span>
                        </div>
                      ))
                    })}
                    <div style={{ marginTop: 6, fontSize: 11, color: '#64748b' }}>
                      Cấu hình mới từ site mẹ đã nạp vào form. Bấm <strong>Cập nhật</strong> để lưu, hoặc <strong>Hủy</strong> để giữ nguyên.
                    </div>
                  </div>
                )}
              </div>
            )}
            <div style={{ display: 'flex', gap: 24 }}>
              {/* Left: Form */}
              <div style={{ flex: 3 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {/* Nhập code SP site mẹ (chỉ khi tạo mới) */}
                  {!isEditMode && (
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: 8 }}>
                        Nhập code sản phẩm từ Provider
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                        <CustomTextField
                          fullWidth
                          size='small'
                          value={supplierCodeInput}
                          onChange={(e: any) => {
                            setSupplierCodeInput(e.target.value.trim())
                            setCheckedProduct(null)
                          }}
                          placeholder='VD: proxy-vn-rotate-a3f2'
                          helperText={
                            checkedProduct?.already_imported
                              ? 'Sản phẩm này đã được import trước đó'
                              : checkedProduct
                                ? `✓ ${checkedProduct.name} (${checkedProduct.type})`
                                : 'Nhập code rồi bấm Kiểm tra để xác nhận sản phẩm tồn tại'
                          }
                          error={checkProductMutation.isError}
                          sx={{
                            '& .MuiFormHelperText-root': {
                              color: checkedProduct?.already_imported
                                ? '#d97706'
                                : checkedProduct
                                  ? '#16a34a'
                                  : undefined
                            }
                          }}
                        />
                        <Button
                          size='small'
                          variant='outlined'
                          disabled={!supplierCodeInput || checkProductMutation.isPending}
                          onClick={() => {
                            checkProductMutation.mutate(supplierCodeInput, {
                              onSuccess: data => {
                                setCheckedProduct(data)
                                setSelectedSupplierId(data.supplier_id)
                                setSelectedSupplierCode(data.supplier_code || supplierCodeInput)
                                runConfigDiff(data)
                              },
                              onError: () => setCheckedProduct(null)
                            })
                          }}
                          sx={{ whiteSpace: 'nowrap', minWidth: 90, height: 40 }}
                        >
                          {checkProductMutation.isPending ? '...' : 'Kiểm tra'}
                        </Button>
                      </div>
                      {checkProductMutation.isError && (
                        <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>
                          {(checkProductMutation.error as any)?.response?.data?.message ||
                            'Không tìm thấy sản phẩm với code này'}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tên + Code + Trạng thái */}
                  {/* Hàng 1: Tên + Trạng thái */}
                  <Grid2 container spacing={1.5}>
                    <Grid2 size={{ xs: 12, sm: 9 }}>
                      <Controller
                        name='name'
                        control={control}
                        render={({ field }) => (
                          <CustomTextField
                            {...field}
                            fullWidth
                            label='Tên sản phẩm'
                            placeholder='VD: Proxy IPv4 Việt Nam'
                            error={!!errors.name}
                            helperText={errors.name?.message as string}
                          />
                        )}
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 12, sm: 3 }}>
                      <Controller
                        name='status'
                        control={control}
                        render={({ field }) => (
                          <CustomTextField {...field} fullWidth select label='Trạng thái'>
                            <MenuItem value='active'>Đang bán</MenuItem>
                            <MenuItem value='inactive'>Tạm ẩn</MenuItem>
                          </CustomTextField>
                        )}
                      />
                    </Grid2>
                  </Grid2>

                  {/* Hàng 2: Code site con + Code site mẹ — cùng 1 hàng, cùng style */}
                  <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
                    <Controller
                      name='code'
                      control={control}
                      render={({ field }) => (
                        <CustomTextField
                          {...field}
                          fullWidth
                          label='Code sản phẩm (site bạn)'
                          placeholder='Để trống sẽ tự tạo'
                          error={!!errors.code}
                          helperText={serviceId ? `ID: ${serviceId}` : 'Mã riêng trên site của bạn'}
                        />
                      )}
                    />
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <CustomTextField
                        fullWidth
                        label='Code sản phẩm (site mẹ)'
                        value={selectedSupplierCode || ''}
                        onChange={(e: any) => {
                          setSelectedSupplierCode(e.target.value || null)
                          if (isEditMode) setCheckedProduct(null)
                        }}
                        placeholder={isEditMode ? 'Nhập code SP trên site mẹ' : 'Tự động khi chọn SP'}
                        helperText={
                          checkedProduct
                            ? `✓ ${checkedProduct.name} (ID: ${checkedProduct.supplier_id}) — ${Object.keys(checkedProduct.provider_prices || {}).length} mốc giá`
                            : selectedSupplierId
                              ? `ID trên site mẹ: ${selectedSupplierId}`
                              : 'Dùng để mua hàng từ site mẹ'
                        }
                        sx={{
                          '& input': { fontFamily: 'monospace' },
                          '& .MuiFormHelperText-root': { color: checkedProduct && isEditMode ? '#16a34a' : undefined }
                        }}
                      />
                      {isEditMode && (
                        <Button
                          size='small'
                          variant='outlined'
                          disabled={!selectedSupplierCode || checkProductMutation.isPending}
                          onClick={() => {
                            checkProductMutation.mutate(selectedSupplierCode!, {
                              onSuccess: data => {
                                setCheckedProduct(data)
                                setSelectedSupplierId(data.supplier_id)
                                setSelectedSupplierCode(data.supplier_code || selectedSupplierCode)
                                // Auto-fill auth_type nếu admin chưa chọn
                                if (data.auth_type && !watch('auth_type')) {
                                  setValue('auth_type', data.auth_type)
                                }
                                runConfigDiff(data)
                              },
                              onError: () => setCheckedProduct(null)
                            })
                          }}
                          sx={{ whiteSpace: 'nowrap', minWidth: 90, height: 40, mt: '20px' }}
                        >
                          {checkProductMutation.isPending ? '...' : 'Kiểm tra'}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Banner cảnh báo IP Whitelist từ site mẹ */}
                  {checkedProduct?.auth_type &&
                    (checkedProduct.auth_type === 'ip_whitelist' || checkedProduct.auth_type === 'both') && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '10px 14px',
                          borderRadius: 8,
                          background: '#fef2f2',
                          border: '1px solid #fecaca'
                        }}
                      >
                        <span style={{ fontSize: '18px' }}>🔒</span>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700, color: '#991b1b' }}>
                            Site mẹ bắt buộc nhập IP Whitelist
                          </div>
                          <div style={{ fontSize: '11px', color: '#dc2626', marginTop: 2 }}>
                            Khách hàng phải nhập IP trước khi mua. Đảm bảo mục "Xác thực" bên dưới chọn "
                            {checkedProduct.auth_type === 'ip_whitelist' ? 'IP Whitelist' : 'Cả hai'}".
                            {checkedProduct.max_ips ? ` Tối đa ${checkedProduct.max_ips} IP.` : ''}
                          </div>
                        </div>
                      </div>
                    )}

                  {/* Banner khi SP local chưa set auth_type nhưng site mẹ yêu cầu */}
                  {checkedProduct?.auth_type &&
                    (checkedProduct.auth_type === 'ip_whitelist' || checkedProduct.auth_type === 'both') &&
                    watch('auth_type') !== checkedProduct.auth_type && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '10px 14px',
                          borderRadius: 8,
                          background: '#fffbeb',
                          border: '1px solid #fde68a'
                        }}
                      >
                        <span style={{ fontSize: '18px' }}>⚠️</span>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700, color: '#92400e' }}>
                            Xác thực chưa khớp với site mẹ!
                          </div>
                          <div style={{ fontSize: '11px', color: '#b45309', marginTop: 2 }}>
                            Bạn đang chọn "{watch('auth_type') || 'Không chọn'}" nhưng site mẹ yêu cầu "
                            {checkedProduct.auth_type === 'ip_whitelist' ? 'IP Whitelist' : 'Cả hai'}". Nếu không khớp,
                            đơn hàng có thể lỗi.
                          </div>
                        </div>
                      </div>
                    )}

                  {/* Chế độ giá — site con được chọn riêng */}
                  {(selectedProduct || isEditMode) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Chế độ giá bán:</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type='button'
                          onClick={() => {
                            setPricingMode('fixed')
                            if (pricingMode !== 'fixed' && priceFields.length === 0) {
                              setPriceFields([
                                { key: '1', value: '', cost: '' },
                                { key: '7', value: '', cost: '' },
                                { key: '30', value: '', cost: '' }
                              ])
                            }
                          }}
                          style={{
                            padding: '4px 12px',
                            fontSize: '12px',
                            fontWeight: 600,
                            borderRadius: 6,
                            border: '1px solid',
                            cursor: 'pointer',
                            transition: 'all 0.15s',
                            background: pricingMode === 'fixed' ? '#1e293b' : '#fff',
                            color: pricingMode === 'fixed' ? '#fff' : '#64748b',
                            borderColor: pricingMode === 'fixed' ? '#1e293b' : '#e2e8f0'
                          }}
                        >
                          Mốc cố định
                        </button>
                        {/* Per_unit chỉ khả dụng khi mẹ per_unit — mẹ fixed chỉ bán theo mốc */}
                        <button
                          type='button'
                          onClick={() => {
                            if (parentPricingMode === 'per_unit') setPricingMode('per_unit')
                          }}
                          disabled={parentPricingMode === 'fixed'}
                          title={
                            parentPricingMode === 'fixed' ? 'Site mẹ bán theo mốc cố định — không thể bán tự do' : ''
                          }
                          style={{
                            padding: '4px 12px',
                            fontSize: '12px',
                            fontWeight: 600,
                            borderRadius: 6,
                            border: '1px solid',
                            transition: 'all 0.15s',
                            cursor: parentPricingMode === 'fixed' ? 'not-allowed' : 'pointer',
                            opacity: parentPricingMode === 'fixed' ? 0.4 : 1,
                            background: pricingMode === 'per_unit' ? '#1e293b' : '#fff',
                            color: pricingMode === 'per_unit' ? '#fff' : '#64748b',
                            borderColor: pricingMode === 'per_unit' ? '#1e293b' : '#e2e8f0'
                          }}
                        >
                          Nhập tự do ({timeUnit === 'month' ? 'tháng' : 'ngày'})
                        </button>
                      </div>
                      {parentPricingMode === 'fixed' && pricingMode === 'fixed' && (
                        <span style={{ fontSize: '11px', color: '#64748b' }}>
                          Site mẹ bán theo mốc — chỉ hỗ trợ bán mốc cố định
                        </span>
                      )}
                    </div>
                  )}

                  {/* Đơn vị hiển thị giá trên trang danh sách (radio + preview) */}
                  {(selectedProduct || isEditMode) && (() => {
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
                      <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 14px', background: '#fafbfc', marginBottom: 8 }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                          Khách thấy giá trên trang danh sách theo đơn vị nào?
                        </div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: 6 }}>
                          Chỉ thay đổi cách hiển thị. Cách bán/tính tiền vẫn theo đơn vị bán.
                        </div>
                        <RadioGroup
                          row
                          value={currentDisplay}
                          onChange={e => setPriceDisplayUnit(e.target.value as 'day' | 'month')}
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

                  {/* Per_unit: giá nhập + giá bán / đơn vị */}
                  {pricingMode === 'per_unit' && (selectedProduct || isEditMode) && (
                    <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, marginBottom: 8 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 8
                        }}
                      >
                        <div style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                          Giá theo {timeUnit === 'month' ? 'tháng' : 'ngày'}
                        </div>
                        {selectedSupplierCode && (
                          <button
                            type='button'
                            onClick={() => {
                              setSyncStatus('loading')
                              checkProductMutation.mutate(selectedSupplierCode, {
                                onSuccess: data => {
                                  setCheckedProduct(data)
                                  if (data?.price_per_unit) {
                                    setCostPerUnit(String(parseInt(data.price_per_unit) || 0))
                                  }

                                  if (data?.pricing_mode) {
                                    setParentPricingMode(data.pricing_mode)

                                    if (data.pricing_mode !== pricingMode) {
                                      setPricingMode(data.pricing_mode)
                                    }
                                  }

                                  if (data?.provider_discount_tiers?.length) {
                                    setDiscountTiers(data.provider_discount_tiers.map((t: any) => ({
                                      min: t.min || '',
                                      max: t.max || '',
                                      discount: t.discount || '0',
                                    })))
                                  }

                                  if (data?.custom_fields) {
                                    setPurchaseOptions(prev => giuGiaBanGb(
                                      data.custom_fields.map((f: any) => ({
                                        key: f.key || '',
                                        param_name: f.param_name || f.key || '',
                                        label: f.label || '',
                                        type: f.type || 'select',
                                        required: f.required || false,
                                        default: f.default || '',
                                        display_type: f.display_type || '',
                                        options: (f.options || [{ provider_value: '', label: '' }]).map((o: any) => ({ ...o, provider_value: o.provider_value ?? o.value ?? o.key ?? '' })),
                                        __raw: f // giữ khoá lạ (depends_on/options_by_parent/components) — trước đây nhánh này bỏ sót → mất ô phụ thuộc
                                      })), prev))
                                  }

                                  if (data?.allow_custom_auth !== undefined)
                                    setAllowCustomAuth(!!data.allow_custom_auth)

                                  // Sync cấu hình chung từ site mẹ
                                  if (data?.auth_type) setValue('auth_type', data.auth_type)
                                  if (data?.protocols) setValue('protocols', data.protocols)
                                  if (data?.time_unit) setTimeUnit(data.time_unit)
                                  if (data?.ip_version) setValue('ip_version', data.ip_version.toLowerCase())
                                  if (data?.proxy_type) setValue('proxy_type', data.proxy_type)
                                  if (data?.rotation_mode) setValue('rotation_mode', data.rotation_mode)

                                  // Sync thông số kỹ thuật
                                  if (data?.bandwidth) setValue('bandwidth', data.bandwidth)
                                  if (data?.request_limit) setValue('request_limit', data.request_limit)
                                  if (data?.concurrent_connections) setValue('concurrent_connections', data.concurrent_connections)
                                  if (data?.rotation_type) setValue('rotation_type', data.rotation_type)
                                  if (data?.rotation_interval) setValue('rotation_interval', data.rotation_interval)
                                  if (data?.pool_size) setValue('pool_size', data.pool_size)

                                  // Ghi chú: hỏi admin trước khi ghi đè
                                  if (data?.note) {
                                    const currentNote = watch('note')

                                    if (!currentNote) {
                                      setValue('note', data.note)
                                    } else {
                                      setPendingNote(data.note)
                                    }
                                  }

                                  // Sync renewal
                                  if (data?.renewable != null) {
                                    setParentRenewable(!!data.renewable)
                                    setRenewable(!!data.renewable)
                                  }

                                  if (data?.renewal_duration) setRenewalDuration(data.renewal_duration)
                                  if (data?.allow_expired_renew !== undefined) setAllowExpiredRenew(!!data.allow_expired_renew)
                                  runConfigDiff(data)
                                  setSyncStatus('done')
                                  setTimeout(() => setSyncStatus('idle'), 2000)
                                },
                                onError: () => {
                                  setSyncStatus('error')
                                  setTimeout(() => setSyncStatus('idle'), 2000)
                                }
                              })
                            }}
                            disabled={syncStatus === 'loading'}
                            style={{
                              fontSize: '11.5px',
                              padding: '4px 10px',
                              borderRadius: 6,
                              border: '1px solid',
                              cursor: syncStatus === 'loading' ? 'wait' : 'pointer',
                              fontWeight: 600,
                              background:
                                syncStatus === 'done' ? '#f0fdf4' : syncStatus === 'error' ? '#fef2f2' : '#eff6ff',
                              color: syncStatus === 'done' ? '#16a34a' : syncStatus === 'error' ? '#ef4444' : '#2563eb',
                              borderColor:
                                syncStatus === 'done' ? '#bbf7d0' : syncStatus === 'error' ? '#fecaca' : '#3b82f6'
                            }}
                          >
                            {syncStatus === 'loading'
                              ? 'Đang đồng bộ...'
                              : syncStatus === 'done'
                                ? '✓ Đã đồng bộ'
                                : '↻ Đồng bộ giá & cấu hình'}
                          </button>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                        <TextField
                          size='small'
                          label={`Giá nhập/${timeUnit === 'month' ? 'tháng' : 'ngày'}`}
                          value={costPerUnit ? parseInt(costPerUnit).toLocaleString('vi-VN') : ''}
                          disabled
                          sx={{ width: 160, '& input': { fontSize: '13px' } }}
                        />
                        <TextField
                          size='small'
                          label={`Giá bán/${timeUnit === 'month' ? 'tháng' : 'ngày'}`}
                          value={pricePerUnit ? parseInt(pricePerUnit).toLocaleString('vi-VN') : ''}
                          onChange={e => setPricePerUnit(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder='Nhập giá bán'
                          error={
                            !!pricePerUnit &&
                            parseInt(costPerUnit) > 0 &&
                            parseInt(pricePerUnit) <= parseInt(costPerUnit)
                          }
                          sx={{ width: 160, '& input': { fontSize: '13px' } }}
                        />
                        {parseInt(pricePerUnit) > 0 && parseInt(costPerUnit) > 0 && (
                          <div style={{ fontSize: '13px', paddingTop: 8 }}>
                            <span
                              style={{
                                fontWeight: 600,
                                color: parseInt(pricePerUnit) > parseInt(costPerUnit) ? '#22c55e' : '#ef4444'
                              }}
                            >
                              +{(parseInt(pricePerUnit) - parseInt(costPerUnit)).toLocaleString('vi-VN')}đ (
                              {Math.round(
                                ((parseInt(pricePerUnit) - parseInt(costPerUnit)) / parseInt(costPerUnit)) * 100
                              )}
                              %)
                            </span>
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: 6 }}>
                        Khách hàng sẽ nhập số {timeUnit === 'month' ? 'tháng' : 'ngày'}, tổng = giá bán × số lượng.
                      </div>

                      {/* ── Giảm giá khi khách mua nhiều ngày ── */}
                      <div style={{ marginTop: 10, borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 4
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                              Giảm giá khi mua nhiều {timeUnit === 'month' ? 'tháng' : 'ngày'}
                            </div>
                            <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                              Khách mua càng nhiều {timeUnit === 'month' ? 'tháng' : 'ngày'} → được giảm giá → bạn vẫn
                              có lãi nếu set đúng
                            </div>
                          </div>
                          <button
                            type='button'
                            onClick={() => setDiscountTiers(prev => [...prev, { min: '', max: '', discount: '' }])}
                            style={{
                              fontSize: '11px',
                              padding: '3px 10px',
                              borderRadius: 6,
                              border: '1px solid #e2e8f0',
                              background: '#fff',
                              cursor: 'pointer',
                              color: '#475569',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            + Thêm mức
                          </button>
                        </div>

                        {/* Bảng mốc từ site mẹ — admin chọn áp dụng + nhập giá bán */}
                        {(() => {
                          const supplierTiers = selectedProduct?.provider_discount_tiers || []
                          const costBase = parseFloat(costPerUnit) || 0
                          const sellBase = parseFloat(pricePerUnit) || 0
                          const unitLabel = timeUnit === 'month' ? 'tháng' : 'ngày'

                          if (supplierTiers.length === 0 && costBase <= 0) return null

                          const getCostAt = (days: number) => {
                            for (const st of supplierTiers) {
                              const sMin = parseInt(st.min as any) || 0
                              const sMax = parseInt(st.max as any) || Infinity
                              // Dùng price nếu có (chính xác), fallback tính từ %
                              const stPrice = (st as any).price ? parseFloat((st as any).price) : 0
                              const sDisc = parseFloat(st.discount as any) || 0
                              if (days >= sMin && days <= sMax && (sDisc > 0 || stPrice > 0)) {
                                return stPrice > 0 ? stPrice : Math.round(costBase * (1 - sDisc / 100) * 100) / 100
                              }
                            }
                            return costBase
                          }

                          const allMilestones = [
                            { days: 1, costDisc: 0, cost: costBase },
                            ...supplierTiers
                              .filter(t => t.min && (t.discount || (t as any).price))
                              .map(t => ({
                                days: parseInt(t.min as any) || 1,
                                costDisc: parseFloat(t.discount as any) || 0,
                                cost: getCostAt(parseInt(t.min as any) || 1)
                              }))
                          ]

                          // Tìm discount tier đang áp cho mốc ngày
                          const findTierIdx = (days: number) => {
                            return discountTiers.findIndex(dt => {
                              const min = parseInt(dt.min) || 0
                              const max = parseInt(dt.max) || Infinity
                              return days >= min && days <= max
                            })
                          }

                          // Áp nhanh: tạo discount tier từ mốc site mẹ
                          const applyMilestone = (m: (typeof allMilestones)[0]) => {
                            if (m.costDisc === 0) return // mốc 1 ngày không cần
                            // Check đã có tier chưa
                            const existing = findTierIdx(m.days)
                            if (existing >= 0) return // đã có

                            // Tìm max của mốc trước
                            const nextMilestone = allMilestones.find(mm => mm.days > m.days)
                            const maxDay = nextMilestone ? String(nextMilestone.days - 1) : ''

                            // Gợi ý % giảm = giữ lợi nhuận tương đương mốc 1 ngày
                            const profitAt1 = sellBase - costBase
                            const suggestedSell = m.cost + profitAt1
                            const suggestedDisc = sellBase > 0 ? Math.round((1 - suggestedSell / sellBase) * 100) : 0

                            setDiscountTiers(prev => [
                              ...prev,
                              {
                                min: String(m.days),
                                max: maxDay,
                                discount: String(Math.max(0, suggestedDisc))
                              }
                            ])
                          }

                          // Bỏ mốc
                          const removeMilestone = (days: number) => {
                            const idx = findTierIdx(days)
                            if (idx >= 0) setDiscountTiers(prev => prev.filter((_, i) => i !== idx))
                          }

                          return (
                            <div
                              style={{
                                border: '1px solid #e0e7ff',
                                borderRadius: 8,
                                overflow: 'hidden',
                                marginBottom: 8
                              }}
                            >
                              <div
                                style={{
                                  background: '#eef2ff',
                                  padding: '6px 10px',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  color: '#4338ca',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center'
                                }}
                              >
                                <span>Các mốc giá từ site mẹ — bấm "Áp dụng" để thêm mức giảm giá</span>
                                <button
                                  type='button'
                                  onClick={() => {
                                    // Áp tất cả mốc cùng lúc
                                    allMilestones.filter(m => m.costDisc > 0).forEach(m => applyMilestone(m))
                                  }}
                                  style={{
                                    fontSize: 10,
                                    padding: '2px 8px',
                                    borderRadius: 4,
                                    border: '1px solid #a5b4fc',
                                    background: '#e0e7ff',
                                    cursor: 'pointer',
                                    color: '#4338ca',
                                    fontWeight: 600
                                  }}
                                >
                                  Áp dụng tất cả
                                </button>
                              </div>
                              <div
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: '55px 1fr 1fr 1fr 80px',
                                  gap: 2,
                                  padding: '4px 10px',
                                  fontSize: '10px',
                                  fontWeight: 600,
                                  color: '#64748b',
                                  background: '#f8fafc'
                                }}
                              >
                                <span>Mốc</span>
                                <span>Trả site mẹ</span>
                                <span>Bán cho khách</span>
                                <span>Lợi nhuận</span>
                                <span></span>
                              </div>
                              {allMilestones.map((m, i) => {
                                const tierIdx = findTierIdx(m.days)
                                const isApplied = tierIdx >= 0
                                const sellDisc = isApplied ? parseInt(discountTiers[tierIdx].discount) || 0 : 0
                                const sellPrice = sellDisc > 0 ? Math.round(sellBase * (1 - sellDisc / 100)) : sellBase
                                const profit = sellPrice - m.cost
                                const isLoss = profit < 0
                                const isFirst = i === 0

                                return (
                                  <div
                                    key={i}
                                    style={{
                                      display: 'grid',
                                      gridTemplateColumns: '55px 1fr 1fr 1fr 80px',
                                      gap: 2,
                                      alignItems: 'center',
                                      padding: '6px 10px',
                                      borderTop: '1px solid #f1f5f9',
                                      background: isLoss ? '#fef2f2' : isApplied ? '#f0fdf4' : undefined
                                    }}
                                  >
                                    <span style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                                      {m.days} {unitLabel}
                                    </span>
                                    <span style={{ fontSize: 11, color: '#6366f1' }}>
                                      <span>
                                        {m.cost.toLocaleString('vi-VN')}đ/{unitLabel}
                                      </span>
                                      {m.costDisc > 0 && (
                                        <span style={{ fontSize: 9, color: '#94a3b8', marginLeft: 2 }}>
                                          (-{m.costDisc}%)
                                        </span>
                                      )}
                                      <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 400 }}>
                                        Tổng: {(m.cost * m.days).toLocaleString('vi-VN')}đ
                                      </div>
                                    </span>
                                    <span style={{ fontSize: 11, fontWeight: 600, color: '#1e293b' }}>
                                      {isApplied ? (
                                        <>
                                          <input
                                            type='number'
                                            value={sellPrice || ''}
                                            onChange={e => {
                                              const val = parseInt(e.target.value) || 0
                                              const newDisc = sellBase > 0 ? Math.round((1 - val / sellBase) * 100) : 0
                                              setDiscountTiers(prev =>
                                                prev.map((t, ti) =>
                                                  ti === tierIdx ? { ...t, discount: String(Math.max(0, newDisc)) } : t
                                                )
                                              )
                                            }}
                                            style={{
                                              width: 80,
                                              padding: '4px 6px',
                                              border: '1px solid #e2e8f0',
                                              borderRadius: 4,
                                              fontSize: 12,
                                              fontWeight: 600,
                                              textAlign: 'right'
                                            }}
                                          />
                                          <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 400 }}>
                                            Tổng: {(sellPrice * m.days).toLocaleString('vi-VN')}đ
                                            {sellDisc > 0 && (
                                              <span style={{ color: '#16a34a', marginLeft: 3 }}>(-{sellDisc}%)</span>
                                            )}
                                          </div>
                                        </>
                                      ) : (
                                        <>
                                          <span>{sellBase.toLocaleString('vi-VN')}đ</span>
                                          <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 400 }}>
                                            Tổng: {(sellBase * m.days).toLocaleString('vi-VN')}đ
                                          </div>
                                        </>
                                      )}
                                    </span>
                                    <span>
                                      <span
                                        style={{ fontSize: 11, fontWeight: 700, color: isLoss ? '#ef4444' : '#16a34a' }}
                                      >
                                        {profit > 0 ? '+' : ''}
                                        {profit.toLocaleString('vi-VN')}đ
                                      </span>
                                      {m.cost > 0 && (
                                        <div
                                          style={{
                                            fontSize: 10,
                                            fontWeight: 600,
                                            color: isLoss ? '#ef4444' : '#16a34a'
                                          }}
                                        >
                                          {profit >= 0 ? '+' : ''}
                                          {Math.round((profit / m.cost) * 100)}% so với gốc
                                        </div>
                                      )}
                                    </span>
                                    <span>
                                      {isFirst ? (
                                        <span style={{ fontSize: 10, color: '#94a3b8' }}>Giá gốc</span>
                                      ) : isApplied ? (
                                        <button
                                          type='button'
                                          onClick={() => removeMilestone(m.days)}
                                          style={{
                                            fontSize: 10,
                                            padding: '2px 8px',
                                            borderRadius: 4,
                                            border: '1px solid #fecaca',
                                            background: '#fef2f2',
                                            cursor: 'pointer',
                                            color: '#ef4444',
                                            fontWeight: 600
                                          }}
                                        >
                                          Bỏ
                                        </button>
                                      ) : (
                                        <button
                                          type='button'
                                          onClick={() => applyMilestone(m)}
                                          style={{
                                            fontSize: 10,
                                            padding: '2px 8px',
                                            borderRadius: 4,
                                            border: '1px solid #bbf7d0',
                                            background: '#f0fdf4',
                                            cursor: 'pointer',
                                            color: '#16a34a',
                                            fontWeight: 600
                                          }}
                                        >
                                          Áp dụng
                                        </button>
                                      )}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )
                        })()}

                        {discountTiers.length > 0 &&
                          (() => {
                            const unitLabel = timeUnit === 'month' ? 'tháng' : 'ngày'
                            const sellBase = parseFloat(pricePerUnit) || 0
                            const costBase = parseFloat(costPerUnit) || 0
                            const supplierTiers = selectedProduct?.provider_discount_tiers || []

                            // Helper: tìm giá nhập tại mốc ngày
                            const getCostAt = (days: number) => {
                              for (const st of supplierTiers) {
                                const sMin = parseInt(st.min as any) || 0
                                const sMax = parseInt(st.max as any) || Infinity
                                const stPrice = (st as any).price ? parseFloat((st as any).price) : 0
                                const sDisc = parseFloat(st.discount as any) || 0
                                if (days >= sMin && days <= sMax && (sDisc > 0 || stPrice > 0)) {
                                  return stPrice > 0 ? stPrice : Math.round(costBase * (1 - sDisc / 100) * 100) / 100
                                }
                              }
                              return costBase
                            }

                            return (
                              <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                                <div
                                  style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1fr 32px',
                                    gap: 2,
                                    background: '#f8fafc',
                                    padding: '5px 8px',
                                    fontSize: '10px',
                                    fontWeight: 600,
                                    color: '#64748b'
                                  }}
                                >
                                  <span>Từ ({unitLabel})</span>
                                  <span>Đến ({unitLabel})</span>
                                  <span>Giảm giá (%)</span>
                                  <span>Bán/{unitLabel}</span>
                                  <span>Gốc/{unitLabel}</span>
                                  <span>Lợi nhuận</span>
                                  <span></span>
                                </div>
                                {discountTiers.map((tier, idx) => {
                                  const disc = parseInt(tier.discount) || 0
                                  const sellAfter =
                                    sellBase > 0 && disc > 0 ? Math.round(sellBase * (1 - disc / 100)) : sellBase
                                  const minDays = parseInt(tier.min) || 1
                                  const costAt = getCostAt(minDays)
                                  const profit = sellAfter > 0 && costAt > 0 ? sellAfter - costAt : 0
                                  const isLoss = profit < 0

                                  return (
                                    <ChildDiscountTierRow
                                      key={idx}
                                      tier={tier}
                                      idx={idx}
                                      sellBase={sellBase}
                                      costAt={costAt}
                                      profit={profit}
                                      isLoss={isLoss}
                                      onUpdate={(i, tier) =>
                                        setDiscountTiers(prev => prev.map((t, j) => (j === i ? tier : t)))
                                      }
                                      onRemove={i => setDiscountTiers(prev => prev.filter((_, j) => j !== i))}
                                    />
                                  )
                                })}
                              </div>
                            )
                          })()}

                        {/* Giải thích cho admin */}
                        {discountTiers.length > 0 && (
                          <div style={{ marginTop: 6, fontSize: '10.5px', color: '#64748b', lineHeight: 1.5 }}>
                            <strong>Cách đọc:</strong> "Bán/ng" là giá bạn bán cho khách sau giảm. "Nhập/ng" là giá bạn
                            phải trả site mẹ.
                            <strong style={{ color: '#16a34a' }}> Lãi xanh = có lời</strong>,
                            <strong style={{ color: '#ef4444' }}> lãi đỏ = bạn đang bù lỗ!</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Bảng giá fixed */}
                  {pricingMode === 'fixed' &&
                    priceFields.length > 0 &&
                    (() => {
                      // Mẹ per_unit → giá nhập = costPerUnit × số ngày (tính realtime)
                      const parentIsPerUnit = parentPricingMode === 'per_unit'
                      const parentCostPerDay = parseInt(costPerUnit) || 0
                      const unitLabel = timeUnit === 'month' ? 'tháng' : 'ngày'

                      // Đồng bộ giá nhập từ supplier product
                      const applySyncData = (product: any) => {
                        // Sync custom_fields (tuỳ chọn khi mua) từ site mẹ
                        if (product?.custom_fields && Array.isArray(product.custom_fields)) {
                          setPurchaseOptions(prev => giuGiaBanGb(
                            product.custom_fields.map((f: any) => ({
                              key: f.key || '',
                              param_name: f.param_name || f.key || '',
                              label: f.label || '',
                              type: f.type || 'select',
                              required: f.required || false,
                              default: f.default || '',
                              display_type: f.display_type || '',
                              options: (f.options || [{ provider_value: '', label: '' }]).map((o: any) => ({ ...o, provider_value: o.provider_value ?? o.value ?? o.key ?? '' })),
                              // 🔴 THIẾU DÒNG NÀY LÀ MẤT DỮ LIỆU THẬT. Không có `__raw` thì lúc Lưu,
                              // `out = {...(__raw || {})}` ra object RỖNG; mà nhánh dựng lại options chỉ
                              // chạy cho type='select' → trường `combo` (ô Vị trí) bay sạch options.
                              // Đã xảy ra thật: SP #20 site con mất cả 8 lựa chọn Vị trí → khách thấy ô
                              // bắt buộc mà trống, thẻ thì rơi về cột country và hiện SAI nước.
                              // Hai nhánh sync kia đã có `__raw`, chỉ nhánh này sót.
                              __raw: f
                            })), prev))
                        }
                        if (product?.allow_custom_auth !== undefined) {
                          setAllowCustomAuth(!!product.allow_custom_auth)
                        }

                        // Sync cấu hình chung từ site mẹ
                        if (product?.auth_type) setValue('auth_type', product.auth_type)
                        if (product?.protocols) setValue('protocols', product.protocols)
                        if (product?.time_unit) setTimeUnit(product.time_unit)

                        // Sync pricing_mode + discount_tiers từ site mẹ
                        if (product?.pricing_mode) {
                          setParentPricingMode(product.pricing_mode)

                          if (product.pricing_mode !== pricingMode) {
                            setPricingMode(product.pricing_mode)
                          }
                        }

                        if (product?.provider_discount_tiers?.length) {
                          setDiscountTiers(product.provider_discount_tiers.map((t: any) => ({
                            min: t.min || '',
                            max: t.max || '',
                            discount: t.discount || '0',
                          })))
                        }

                        // Sync renewal settings từ site mẹ vào state + selectedProduct
                        if (product) {
                          setParentRenewable(product.renewable != null ? !!product.renewable : null)
                          if (product.renewable !== undefined) setRenewable(!!product.renewable)
                          if (product.renewal_duration) setRenewalDuration(product.renewal_duration)
                          if (product.allow_expired_renew !== undefined) setAllowExpiredRenew(!!product.allow_expired_renew)
                          setCheckedProduct((prev: any) => ({
                            ...prev,
                            provider_renewable: product.renewable,
                            renewable: product.renewable,
                            renewal_duration: product.renewal_duration,
                            allow_expired_renew: product.allow_expired_renew,
                          }))
                        }
                        if (parentIsPerUnit && product?.price_per_unit) {
                          const newCostPerDay = parseInt(product.price_per_unit) || 0

                          setCostPerUnit(String(newCostPerDay))
                          setPriceFields(prev =>
                            prev.map(p => ({
                              ...p,
                              cost: String((parseInt(p.key) || 0) * newCostPerDay)
                            }))
                          )
                          setSyncStatus('done')
                        } else if (product?.provider_prices) {
                          const sp = product.provider_prices

                          // Lookup quantity_tiers từ parent price_by_duration
                          const tiersByKey: Record<string, any[]> = {}

                          ;(product.price_by_duration || []).forEach((p: any) => {
                            if (p.key) tiersByKey[p.key] = p.quantity_tiers || []
                          })

                          setPriceFields(prev => {
                            const updated = prev.map(p => ({
                              ...p,
                              cost: String(sp[p.key] || p.cost || ''),
                              quantity_tiers: tiersByKey[p.key] || p.quantity_tiers || []
                            }))
                            const existingKeys = new Set(prev.map(p => p.key))
                            const newFields = Object.entries(sp)
                              .filter(([key]) => !existingKeys.has(key))
                              .map(([key, cost]) => ({ key, value: '', cost: String(cost), quantity_tiers: tiersByKey[key] || [] }))

                            return [...updated, ...newFields]
                          })
                          setProviderQuantityTiers(tiersByKey)
                          setSyncStatus('done')
                        } else {
                          setSyncStatus('error')
                        }
                        setTimeout(() => setSyncStatus('idle'), 2000)
                      }

                      const handleSyncCost = () => {
                        setSyncStatus('loading')
                        // Luôn gọi API site mẹ lấy giá mới nhất
                        if (selectedSupplierCode) {
                          checkProductMutation.mutate(selectedSupplierCode, {
                            onSuccess: data => {
                              setCheckedProduct(data)
                              setSelectedSupplierId(data.supplier_id)
                              applySyncData(data)
                            },
                            onError: () => {
                              setSyncStatus('error')
                              setTimeout(() => setSyncStatus('idle'), 2000)
                            }
                          })
                        } else {
                          setSyncStatus('error')
                          setTimeout(() => setSyncStatus('idle'), 2000)
                        }
                      }

                      return (
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: 4
                            }}
                          >
                            <div style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                              Bảng giá mốc cố định
                            </div>
                            <button
                              type='button'
                              onClick={handleSyncCost}
                              disabled={syncStatus === 'loading'}
                              style={{
                                fontSize: '11.5px',
                                padding: '4px 10px',
                                borderRadius: 6,
                                border: '1px solid',
                                cursor: syncStatus === 'loading' ? 'wait' : 'pointer',
                                fontWeight: 600,
                                background:
                                  syncStatus === 'done' ? '#f0fdf4' : syncStatus === 'error' ? '#fef2f2' : '#eff6ff',
                                color:
                                  syncStatus === 'done' ? '#16a34a' : syncStatus === 'error' ? '#ef4444' : '#2563eb',
                                borderColor:
                                  syncStatus === 'done' ? '#bbf7d0' : syncStatus === 'error' ? '#fecaca' : '#3b82f6'
                              }}
                            >
                              {syncStatus === 'loading' ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} /> Đang đồng
                                  bộ...
                                </span>
                              ) : syncStatus === 'done' ? (
                                '✓ Đã đồng bộ'
                              ) : syncStatus === 'error' ? (
                                '✗ Không tìm thấy giá'
                              ) : (
                                '↻ Đồng bộ giá & cấu hình'
                              )}
                            </button>
                          </div>
                          {parentIsPerUnit && parentCostPerDay > 0 && (
                            <div
                              style={{
                                fontSize: '11.5px',
                                color: '#3b82f6',
                                background: '#eff6ff',
                                padding: '6px 10px',
                                borderRadius: 8,
                                marginBottom: 8
                              }}
                            >
                              Site mẹ tính giá tự do:{' '}
                              <strong>
                                {parentCostPerDay.toLocaleString('vi-VN')}đ/{unitLabel}
                              </strong>{' '}
                              → Giá nhập mỗi mốc = đơn giá × số {unitLabel}
                            </div>
                          )}
                          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                            {/* Header */}
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '100px 1fr 1fr 1fr',
                                background: '#f8fafc',
                                padding: '8px 12px',
                                fontSize: '12px',
                                fontWeight: 600,
                                color: '#64748b',
                                borderBottom: '1px solid #e2e8f0'
                              }}
                            >
                              <span>Số {unitLabel}</span>
                              <span>Giá nhập{parentIsPerUnit ? ' (tự tính)' : ' (site mẹ)'}</span>
                              <span>Giá bán (của bạn)</span>
                              <span>Lợi nhuận</span>
                            </div>
                            {/* Rows */}
                            {priceFields.map((field, idx) => {
                              const days = parseInt(field.key) || 0
                              // Ưu tiên field.cost (đã đồng bộ/lưu), fallback tính từ đơn giá mẹ
                              const cost = parseInt(field.cost) || (parentIsPerUnit ? parentCostPerDay * days : 0)
                              const sell = parseInt(field.value) || 0
                              const profit = sell - cost
                              const profitPct = cost > 0 ? Math.round((profit / cost) * 100) : 0

                              return (
                                <div
                                  key={idx}
                                  style={{
                                    display: 'grid',
                                    gridTemplateColumns: '100px 1fr 1fr 1fr',
                                    alignItems: 'center',
                                    padding: '8px 12px',
                                    borderBottom: idx < priceFields.length - 1 ? '1px solid #f1f5f9' : 'none'
                                  }}
                                >
                                  {/* Số ngày — editable chỉ khi mẹ per_unit (con tự tạo mốc) */}
                                  {parentIsPerUnit ? (
                                    <TextField
                                      size='small'
                                      value={field.key}
                                      onChange={e => {
                                        const raw = e.target.value.replace(/[^0-9]/g, '')

                                        setPriceFields(prev => prev.map((p, i) => (i === idx ? { ...p, key: raw } : p)))
                                      }}
                                      placeholder='Nhập'
                                      sx={{
                                        '& input': { fontSize: '13px', padding: '6px 10px', fontWeight: 600 },
                                        width: 70
                                      }}
                                    />
                                  ) : (
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                                      {getDurationLabel(field.key)}
                                    </span>
                                  )}
                                  {/* Giá nhập */}
                                  <span
                                    style={{
                                      fontSize: '13px',
                                      fontWeight: cost > 0 ? 600 : 400,
                                      color: cost > 0 ? '#1e293b' : '#cbd5e1'
                                    }}
                                  >
                                    {cost > 0
                                      ? `${cost.toLocaleString('vi-VN')}đ`
                                      : parentIsPerUnit && days === 0
                                        ? 'Nhập số ngày'
                                        : '—'}
                                  </span>
                                  {/* Giá bán */}
                                  <TextField
                                    size='small'
                                    value={field.value ? parseInt(field.value).toLocaleString('vi-VN') : ''}
                                    onChange={e => {
                                      const raw = e.target.value.replace(/[^0-9]/g, '')

                                      setPriceFields(prev => prev.map((p, i) => (i === idx ? { ...p, value: raw } : p)))
                                    }}
                                    placeholder='Nhập giá bán'
                                    sx={{ '& input': { fontSize: '13px', padding: '6px 10px' } }}
                                    error={!!field.value && cost > 0 && sell <= cost}
                                  />
                                  {/* Lợi nhuận */}
                                  {sell > 0 && cost > 0 ? (
                                    <div
                                      style={{
                                        padding: '3px 8px',
                                        borderRadius: 6,
                                        fontSize: '12px',
                                        fontWeight: 700,
                                        background: profit > 0 ? '#f0fdf4' : '#fef2f2',
                                        color: profit > 0 ? '#16a34a' : '#ef4444',
                                        border: `1px solid ${profit > 0 ? '#bbf7d0' : '#fecaca'}`
                                      }}
                                    >
                                      {profit > 0 ? '+' : ''}
                                      {profit.toLocaleString('vi-VN')}đ
                                      <span
                                        style={{ fontSize: '10.5px', fontWeight: 500, marginLeft: 3, opacity: 0.8 }}
                                      >
                                        ({profitPct}%)
                                      </span>
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '13px', color: '#94a3b8' }}>—</span>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                          <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: 6 }}>
                            {parentIsPerUnit
                              ? `Giá nhập tự tính: ${parentCostPerDay.toLocaleString('vi-VN')}đ/${unitLabel} × số ${unitLabel}. Bạn tự đặt giá bán cho từng mốc.`
                              : 'Giá nhập lấy tự động từ site mẹ. Phần chênh lệch là lợi nhuận của bạn.'}
                          </div>

                          {/* Khu A — Chính sách chiết khấu site mẹ (chỉ tham khảo, không sửa được) */}
                          {priceFields.some(f => f.quantity_tiers && f.quantity_tiers.length > 0) && (
                            <div style={{ marginTop: 16 }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontSize: 14 }}>📋</span>
                                Chính sách chiết khấu từ site mẹ <span style={{ fontSize: 10, fontWeight: 500, color: '#64748b' }}>(chỉ tham khảo)</span>
                              </div>
                              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>
                                Đây là giá mẹ đang áp với bạn. Để đặt giá bán riêng cho khách của bạn, dùng{' '}
                                <strong>&quot;Chiết khấu riêng của bạn&quot;</strong>
                                {' bên dưới.'}
                              </div>

                              {priceFields.map((pf, pfIdx) => {
                                if (!pf.quantity_tiers || pf.quantity_tiers.length === 0) return null
                                const basePrice = parseInt(pf.value) || 0
                                const baseCost = parseInt(pf.cost) || 0
                                const sortedTiers = [...pf.quantity_tiers].sort((a: any, b: any) => (parseInt(a.min) || 0) - (parseInt(b.min) || 0))

                                return (
                                  <div key={pfIdx} style={{ border: '1px solid #e0e7ff', borderRadius: 8, overflow: 'hidden', marginBottom: 8 }}>
                                    <div style={{ background: '#eef2ff', padding: '6px 10px', fontSize: 11, fontWeight: 600, color: '#4338ca' }}>
                                      📦 Mốc {getDurationLabel(pf.key)} — {sortedTiers.length} mức chiết khấu
                                    </div>

                                    <div style={{
                                      display: 'grid', gridTemplateColumns: '120px 1fr',
                                      gap: 2, padding: '4px 10px',
                                      fontSize: 10, fontWeight: 600, color: '#64748b', background: '#f8fafc'
                                    }}>
                                      <span>Số lượng</span>
                                      <span>Bạn trả mẹ / proxy</span>
                                    </div>

                                    {/* Mốc 1 (không chiết khấu) — base */}
                                    {sortedTiers[0] && (parseInt(sortedTiers[0].min) || 0) >= 2 && (
                                      <div style={{
                                        display: 'grid', gridTemplateColumns: '120px 1fr',
                                        gap: 2, alignItems: 'center', padding: '6px 10px',
                                        borderTop: '1px solid #f1f5f9', background: '#fff'
                                      }}>
                                        <span style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                                          1-{(parseInt(sortedTiers[0].min) || 2) - 1}
                                        </span>
                                        <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                                          {baseCost > 0 ? `${baseCost.toLocaleString('vi-VN')}đ` : '—'}
                                        </span>
                                      </div>
                                    )}

                                    {/* Các mốc chiết khấu */}
                                    {sortedTiers.map((t: any) => {
                                      const tierIdx = pf.quantity_tiers!.indexOf(t)
                                      const cost = t.cost ? parseInt(t.cost) : 0
                                      const range = t.max ? `${t.min}-${t.max}` : `${t.min}+`
                                      const costSavingPct = baseCost > 0 && cost > 0 ? Math.round((1 - cost / baseCost) * 100) : 0

                                      return (
                                        <div key={tierIdx} style={{
                                          display: 'grid', gridTemplateColumns: '120px 1fr',
                                          gap: 2, alignItems: 'center', padding: '6px 10px',
                                          borderTop: '1px solid #f1f5f9',
                                          background: '#f0fdf4'
                                        }}>
                                          <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d' }}>
                                            {range}
                                          </span>
                                          <span style={{ fontSize: 12, color: '#334155', fontWeight: 600 }}>
                                            {cost > 0 ? `${cost.toLocaleString('vi-VN')}đ` : '—'}
                                            {costSavingPct > 0 && (
                                              <span style={{ marginLeft: 4, padding: '1px 5px', borderRadius: 3, fontSize: 9.5, background: '#fef3c7', color: '#92400e', fontWeight: 700 }}>
                                                -{costSavingPct}%
                                              </span>
                                            )}
                                          </span>
                                        </div>
                                      )
                                    })}
                                  </div>
                                )
                              })}
                            </div>
                          )}

                          {/* Khu B — Chiết khấu riêng của site con per mốc thời gian */}
                          {priceFields.filter(f => f.key && parseInt(f.value) > 0).length > 0 && (
                            <div style={{ marginTop: 16 }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: '#0369a1', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontSize: 14 }}>🎯</span>
                                Chiết khấu riêng của bạn <span style={{ fontSize: 10, fontWeight: 500, color: '#64748b' }}>(ưu tiên khi khách của bạn mua)</span>
                              </div>
                              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>
                                Đặt chiết khấu riêng theo số lượng cho từng mốc thời gian. Khi khách mua, hệ thống dùng tier của bạn; nếu không khớp sẽ rơi về giá gốc.
                              </div>

                              {priceFields.filter(f => f.key && parseInt(f.value) > 0).map(pf => {
                                const durKey = pf.key
                                const pfValue = parseInt(pf.value) || 0
                                const pfCost = parseInt(pf.cost) || 0
                                const tiers = childQuantityTiers[durKey] || []

                                const lookupParentCost = (qty: number): number => {
                                  const parentTiers = (pf.quantity_tiers || []).slice().sort((a: any, b: any) => (parseInt(a.min) || 0) - (parseInt(b.min) || 0))

                                  for (const t of parentTiers) {
                                    const min = parseInt(t.min) || 0
                                    const max = t.max ? parseInt(t.max) : Infinity

                                    if (qty >= min && qty <= max) return parseInt(t.cost) || 0
                                  }

                                  return pfCost
                                }

                                const updateTier = (idx: number, patch: Partial<{ min: string; max: string; price: string }>) => {
                                  setChildQuantityTiers(prev => {
                                    const curr = prev[durKey] || []
                                    const next = curr.map((t, i) => i === idx ? { ...t, ...patch } : t)

                                    return { ...prev, [durKey]: next }
                                  })
                                }

                                const addTier = () => {
                                  setChildQuantityTiers(prev => {
                                    const curr = prev[durKey] || []

                                    return { ...prev, [durKey]: [...curr, { min: '', max: '', price: '' }] }
                                  })
                                }

                                const removeTier = (idx: number) => {
                                  setChildQuantityTiers(prev => {
                                    const curr = prev[durKey] || []

                                    return { ...prev, [durKey]: curr.filter((_, i) => i !== idx) }
                                  })
                                }

                                const parentTiers = pf.quantity_tiers || []

                                const copyFromParent = () => {
                                  setChildQuantityTiers(prev => {
                                    const curr = prev[durKey] || []
                                    const existingMins = new Set(curr.map(t => String(parseInt(t.min) || 0)))

                                    const toAdd = parentTiers
                                      .filter((pt: any) => pt.min && !existingMins.has(String(parseInt(pt.min) || 0)))
                                      .map((pt: any) => ({
                                        min: String(pt.min || ''),
                                        max: pt.max ? String(pt.max) : '',
                                        price: pt.price ? String(pt.price) : ''
                                      }))

                                    if (toAdd.length === 0) return prev

                                    return { ...prev, [durKey]: [...curr, ...toAdd] }
                                  })
                                }

                                const parentMinsNotCopied = parentTiers.filter((pt: any) => {
                                  const existingMins = new Set((tiers || []).map(t => String(parseInt(t.min) || 0)))

                                  return pt.min && !existingMins.has(String(parseInt(pt.min) || 0))
                                }).length

                                return (
                                  <div key={durKey} style={{ border: '1px solid #bae6fd', borderRadius: 8, overflow: 'hidden', marginBottom: 8, background: '#f0f9ff' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#e0f2fe', padding: '6px 10px', flexWrap: 'wrap', gap: 6 }}>
                                      <span style={{ fontSize: 11, fontWeight: 600, color: '#075985' }}>
                                        📦 Mốc {getDurationLabel(durKey)} — {tiers.length === 0 ? 'Chưa có tier riêng' : `${tiers.length} tier riêng`}
                                      </span>
                                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                        {parentTiers.length > 0 && (
                                          <button
                                            type='button'
                                            onClick={copyFromParent}
                                            disabled={parentMinsNotCopied === 0}
                                            title={parentMinsNotCopied === 0 ? 'Đã copy hết tier mẹ — không còn mốc nào chưa copy' : `Copy ${parentMinsNotCopied} mốc mẹ chưa có`}
                                            style={{
                                              fontSize: 11,
                                              padding: '3px 10px',
                                              borderRadius: 5,
                                              border: '1px solid #10b981',
                                              background: parentMinsNotCopied === 0 ? '#f1f5f9' : '#ecfdf5',
                                              color: parentMinsNotCopied === 0 ? '#94a3b8' : '#047857',
                                              cursor: parentMinsNotCopied === 0 ? 'not-allowed' : 'pointer',
                                              fontWeight: 600
                                            }}
                                          >
                                            📋 Copy từ mẹ {parentMinsNotCopied > 0 ? `(${parentMinsNotCopied})` : ''}
                                          </button>
                                        )}
                                        <button
                                          type='button'
                                          onClick={addTier}
                                          style={{ fontSize: 11, padding: '3px 10px', borderRadius: 5, border: '1px solid #0ea5e9', background: '#fff', color: '#0369a1', cursor: 'pointer', fontWeight: 600 }}
                                        >
                                          + Thêm mức
                                        </button>
                                      </div>
                                    </div>

                                    {tiers.length === 0 ? (
                                      <div style={{ fontSize: 11, color: '#64748b', padding: '8px 10px', fontStyle: 'italic' }}>
                                        Chưa đặt tier riêng. Khách mua mốc này sẽ trả theo giá gốc.
                                      </div>
                                    ) : (
                                      <>
                                        <div style={{
                                          display: 'grid', gridTemplateColumns: '1fr 1fr 120px 36px',
                                          gap: 8, padding: '6px 10px',
                                          fontSize: 10, fontWeight: 600, color: '#64748b', background: '#f0f9ff'
                                        }}>
                                          <span>SL từ</span>
                                          <span>SL đến (để trống = không giới hạn)</span>
                                          <span>Giá bán/proxy</span>
                                          <span></span>
                                        </div>
                                        {tiers
                                          .map((tier, origIdx) => ({ tier, origIdx }))
                                          .sort((a, b) => (parseInt(a.tier.min) || 0) - (parseInt(b.tier.min) || 0))
                                          .map(({ tier, origIdx }) => {
                                            const tMin = parseInt(tier.min) || 0
                                            const tMax = tier.max ? parseInt(tier.max) : 0
                                            const tPrice = parseInt(tier.price) || 0
                                            const costAtMin = tMin > 0 ? lookupParentCost(tMin) : 0
                                            const costAtMax = tMax > 0 ? lookupParentCost(tMax) : 0
                                            const profitPerProxyMin = tPrice > 0 && costAtMin > 0 ? tPrice - costAtMin : 0
                                            const profitPerProxyMax = tPrice > 0 && costAtMax > 0 ? tPrice - costAtMax : 0
                                            const isLoss = tPrice > 0 && ((costAtMin > 0 && profitPerProxyMin < 0) || (costAtMax > 0 && profitPerProxyMax < 0))
                                            const totalRevMin = tMin * tPrice
                                            const totalCostMin = tMin * costAtMin
                                            const totalProfitMin = totalRevMin - totalCostMin
                                            const profitPctMin = totalCostMin > 0 ? Math.round((totalProfitMin / totalCostMin) * 100) : 0
                                            const totalRevMax = tMax * tPrice
                                            const totalCostMax = tMax * costAtMax
                                            const totalProfitMax = totalRevMax - totalCostMax
                                            const profitPctMax = totalCostMax > 0 ? Math.round((totalProfitMax / totalCostMax) * 100) : 0

                                            const fmtVN = (n: number) => n.toLocaleString('vi-VN')

                                            const PreviewBlock = ({ label, qty, rev, cost, profit, pct }: { label: string; qty: number; rev: number; cost: number; profit: number; pct: number }) => (
                                              <div style={{ marginTop: 4, padding: '4px 6px', background: '#f8fafc', borderRadius: 4, fontSize: 10, lineHeight: 1.5 }}>
                                                <div style={{ color: '#64748b', fontWeight: 600 }}>{label} {qty}:</div>
                                                <div>Khách trả: <strong>{fmtVN(rev)}đ</strong></div>
                                                <div style={{ color: '#94a3b8' }}>Vốn: {fmtVN(cost)}đ</div>
                                                <div style={{ color: profit >= 0 ? '#15803d' : '#dc2626', fontWeight: 700 }}>
                                                  Lãi: {profit >= 0 ? '+' : ''}{fmtVN(profit)}đ {cost > 0 ? `(${profit >= 0 ? '+' : ''}${pct}%)` : ''}
                                                </div>
                                              </div>
                                            )

                                            return (
                                              <div key={origIdx} style={{
                                                display: 'grid', gridTemplateColumns: '1fr 1fr 120px 36px',
                                                gap: 8, alignItems: 'start', padding: '8px 10px',
                                                borderTop: '1px solid #e0f2fe',
                                                background: isLoss ? '#fef2f2' : '#fff'
                                              }}>
                                                <div>
                                                  <TextField
                                                    size='small'
                                                    type='number'
                                                    value={tier.min}
                                                    onChange={e => updateTier(origIdx, { min: e.target.value })}
                                                    placeholder='Từ SL'
                                                    fullWidth
                                                    sx={{ '& input': { fontSize: '12px', padding: '6px 8px' } }}
                                                  />
                                                  {tMin > 0 && tPrice > 0 && (
                                                    <PreviewBlock label='Tại' qty={tMin} rev={totalRevMin} cost={totalCostMin} profit={totalProfitMin} pct={profitPctMin} />
                                                  )}
                                                </div>
                                                <div>
                                                  <TextField
                                                    size='small'
                                                    type='number'
                                                    value={tier.max}
                                                    onChange={e => updateTier(origIdx, { max: e.target.value })}
                                                    placeholder='Đến SL'
                                                    fullWidth
                                                    sx={{ '& input': { fontSize: '12px', padding: '6px 8px' } }}
                                                  />
                                                  {tMax > 0 && tPrice > 0 && (
                                                    <PreviewBlock label='Tại' qty={tMax} rev={totalRevMax} cost={totalCostMax} profit={totalProfitMax} pct={profitPctMax} />
                                                  )}
                                                </div>
                                                <div>
                                                  <TextField
                                                    size='small'
                                                    type='number'
                                                    value={tier.price}
                                                    onChange={e => updateTier(origIdx, { price: e.target.value })}
                                                    placeholder='Giá/proxy'
                                                    error={isLoss}
                                                    fullWidth
                                                    sx={{ '& input': { fontSize: '12px', padding: '6px 8px', fontWeight: 600 } }}
                                                  />
                                                  {tPrice > 0 && costAtMin > 0 && (
                                                    <div style={{ marginTop: 4, padding: '4px 6px', background: '#f8fafc', borderRadius: 4, fontSize: 10, lineHeight: 1.5 }}>
                                                      <div style={{ color: '#94a3b8' }}>Vốn/proxy: {fmtVN(costAtMin)}đ</div>
                                                      <div style={{ color: profitPerProxyMin >= 0 ? '#15803d' : '#dc2626', fontWeight: 700 }}>
                                                        Lãi/proxy: {profitPerProxyMin >= 0 ? '+' : ''}{fmtVN(profitPerProxyMin)}đ
                                                      </div>
                                                    </div>
                                                  )}
                                                </div>
                                                <IconButton size='small' color='error' onClick={() => removeTier(origIdx)} sx={{ p: '2px', alignSelf: 'start', mt: '4px' }}>
                                                  <X size={14} />
                                                </IconButton>
                                              </div>
                                            )
                                          })}
                                      </>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )}

                          {/* Thêm/xóa mốc — chỉ khi mẹ per_unit (con tự tạo mốc), mẹ fixed thì khóa */}
                          {parentIsPerUnit && (
                            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                              <button
                                type='button'
                                onClick={() => setPriceFields(prev => [...prev, { key: '', value: '', cost: '' }])}
                                style={{
                                  fontSize: '12px',
                                  padding: '4px 10px',
                                  borderRadius: 6,
                                  border: '1px solid #e2e8f0',
                                  background: '#fff',
                                  cursor: 'pointer',
                                  color: '#475569'
                                }}
                              >
                                + Thêm mốc
                              </button>
                              {priceFields.length > 1 && (
                                <button
                                  type='button'
                                  onClick={() => setPriceFields(prev => prev.slice(0, -1))}
                                  style={{
                                    fontSize: '12px',
                                    padding: '4px 10px',
                                    borderRadius: 6,
                                    border: '1px solid #fecaca',
                                    background: '#fff',
                                    cursor: 'pointer',
                                    color: '#ef4444'
                                  }}
                                >
                                  − Xóa mốc cuối
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })()}

                  {/* Thông tin SP */}
                  <Grid2 container spacing={1.5}>
                    <Grid2 size={{ xs: 4 }}>
                      <Controller
                        name='type'
                        control={control}
                        render={({ field }) => (
                          <CustomTextField {...field} fullWidth select label='Loại' disabled={!!(selectedProduct || checkedProduct)}>
                            <MenuItem value='0'>Static</MenuItem>
                            <MenuItem value='1'>Rotating</MenuItem>
                          </CustomTextField>
                        )}
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 4 }}>
                      <Controller
                        name='ip_version'
                        control={control}
                        render={({ field }) => (
                          <CustomTextField {...field} fullWidth select label='IP Version' disabled={!!(selectedProduct || checkedProduct)}>
                            <MenuItem value='ipv4'>IPv4</MenuItem>
                            <MenuItem value='ipv6'>IPv6</MenuItem>
                          </CustomTextField>
                        )}
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 4 }}>
                      <Controller
                        name='proxy_type'
                        control={control}
                        render={({ field }) => (
                          <CustomTextField {...field} fullWidth select label='Loại proxy' disabled={!!(selectedProduct || checkedProduct)}>
                            <MenuItem value='residential'>Residential</MenuItem>
                            <MenuItem value='datacenter'>Datacenter</MenuItem>
                          </CustomTextField>
                        )}
                      />
                    </Grid2>
                  </Grid2>

                  {/* Country — multi-select giống site mẹ */}
                  <Controller
                    name='country'
                    control={control}
                    render={({ field }) => {
                      const values: string[] = (Array.isArray(field.value) ? field.value
                        : (field.value ? String(field.value).split(',').map((c: string) => c.trim().toLowerCase()) : [])
                      ).filter((c: string) => c.length >= 2)

                      return (
                        <CustomTextField
                          select fullWidth label='Quốc gia'
                          value={values}
                          onChange={(e: any) => field.onChange(e.target.value)}
                          disabled={!!(selectedProduct || checkedProduct)}
                          error={!!errors.country}
                          helperText={errors.country?.message as string}
                          slotProps={{
                            select: {
                              multiple: true,
                              renderValue: (selected: any) => {
                                const vals = selected as string[]

                                if (!vals?.length) return <em>— Chọn —</em>

                                return (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                                    {vals.map(code => (
                                      <span key={code} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#f1f5f9', borderRadius: 4, padding: '1px 6px', fontSize: '11px' }}>
                                        <img src={`https://flagcdn.com/w20/${code}.png`} style={{ width: 14, height: 10 }} alt='' />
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
                              <img
                                src={`https://flagcdn.com/w20/${c.code.toLowerCase()}.png`}
                                style={{ width: 20, height: 15, marginRight: 8, verticalAlign: 'middle' }}
                              />
                              {c.name}
                            </MenuItem>
                          ))}
                        </CustomTextField>
                      )
                    }}
                  />

                  {/* Proxy attribute fields */}
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: 8 }}>
                      Thuộc tính proxy
                    </div>
                    <Grid2 container spacing={1.5}>
                      <Grid2 size={{ xs: 6 }}>
                        <Controller
                          name='auth_type'
                          control={control}
                          render={({ field }) => (
                            <CustomTextField
                              {...field}
                              fullWidth
                              select
                              label='Xác thực'
                              helperText={(() => {
                                const parentAuth = checkedProduct?.auth_type
                                if (!parentAuth)
                                  return field.value === 'ip_whitelist'
                                    ? 'Khách hàng bắt buộc nhập IP trước khi mua'
                                    : field.value === 'both'
                                      ? 'Khách chọn User:Pass hoặc IP Whitelist'
                                      : undefined
                                const parentLabel =
                                  parentAuth === 'ip_whitelist'
                                    ? 'Bắt buộc nhập IP Whitelist'
                                    : parentAuth === 'both'
                                      ? 'User:Pass hoặc IP Whitelist'
                                      : 'User:Pass'
                                if (parentAuth !== field.value)
                                  return `⚠ Site mẹ yêu cầu: ${parentLabel} — bạn đang chọn khác!`
                                return `✓ Khớp site mẹ: ${parentLabel}`
                              })()}
                              sx={(() => {
                                const parentAuth = checkedProduct?.auth_type
                                if (parentAuth && parentAuth !== field.value)
                                  return { '& .MuiFormHelperText-root': { color: '#dc2626', fontWeight: 600 } } as any
                                if (parentAuth && parentAuth === field.value)
                                  return { '& .MuiFormHelperText-root': { color: '#16a34a' } } as any
                                if (field.value === 'ip_whitelist')
                                  return { '& .MuiFormHelperText-root': { color: '#6366f1' } } as any
                                return {} as any
                              })()}
                            >
                              <MenuItem value=''>
                                <em>— Không chọn —</em>
                              </MenuItem>
                              <MenuItem value='userpass'>User:Pass</MenuItem>
                              <MenuItem value='ip_whitelist'>IP Whitelist</MenuItem>
                              <MenuItem value='both'>Cả hai</MenuItem>
                            </CustomTextField>
                          )}
                        />
                      </Grid2>

                      {/* User:Pass mode — cho admin chọn */}
                      {(watchAll.auth_type === 'userpass' || watchAll.auth_type === 'both') && (
                        <Grid2 size={{ xs: 12 }}>
                          <div
                            style={{
                              border: '1px solid #e2e8f0',
                              borderRadius: 10,
                              padding: '10px 14px',
                              background: '#fafbfc'
                            }}
                          >
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#1e293b', marginBottom: 6 }}>
                              User:Pass cho khách hàng
                            </div>
                            <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                              <button
                                type='button'
                                onClick={() => setAllowCustomAuth(false)}
                                style={{
                                  padding: '5px 12px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  borderRadius: 7,
                                  border: '1.5px solid',
                                  cursor: 'pointer',
                                  background: !allowCustomAuth ? '#1e293b' : '#fff',
                                  color: !allowCustomAuth ? '#fff' : '#64748b',
                                  borderColor: !allowCustomAuth ? '#1e293b' : '#e2e8f0'
                                }}
                              >
                                Random tự động
                              </button>
                              <button
                                type='button'
                                onClick={() => setAllowCustomAuth(true)}
                                style={{
                                  padding: '5px 12px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  borderRadius: 7,
                                  border: '1.5px solid',
                                  cursor: 'pointer',
                                  background: allowCustomAuth ? '#1e293b' : '#fff',
                                  color: allowCustomAuth ? '#fff' : '#64748b',
                                  borderColor: allowCustomAuth ? '#1e293b' : '#e2e8f0'
                                }}
                              >
                                Khách tự nhập
                              </button>
                            </div>
                            <div
                              style={{
                                padding: '6px 10px',
                                borderRadius: 8,
                                fontSize: '11.5px',
                                border: '1px solid',
                                background: allowCustomAuth ? '#eff6ff' : '#f0fdf4',
                                borderColor: allowCustomAuth ? '#bfdbfe' : '#bbf7d0'
                              }}
                            >
                              {allowCustomAuth ? (
                                <>
                                  <strong style={{ color: '#1e40af' }}>Khách sẽ thấy:</strong> 2 ô nhập Username +
                                  Password
                                </>
                              ) : (
                                <>
                                  <strong style={{ color: '#166534' }}>Khách sẽ thấy:</strong> 🔑 User:Pass tạo tự động
                                  sau khi mua
                                </>
                              )}
                            </div>
                          </div>
                        </Grid2>
                      )}

                      <Grid2 size={{ xs: 6 }}>
                        <Controller
                          name='bandwidth'
                          control={control}
                          render={({ field }) => (
                            <CustomTextField {...field} fullWidth label='Băng thông' placeholder='VD: unlimited, 1GB' />
                          )}
                        />
                      </Grid2>
                      <Grid2 size={{ xs: 6 }}>
                        <Controller
                          name='request_limit'
                          control={control}
                          render={({ field }) => (
                            <CustomTextField
                              {...field}
                              fullWidth
                              label='Giới hạn request'
                              placeholder='VD: unlimited'
                            />
                          )}
                        />
                      </Grid2>
                      <Grid2 size={{ xs: 6 }}>
                        <Controller
                          name='concurrent_connections'
                          control={control}
                          render={({ field }) => (
                            <CustomTextField
                              {...field}
                              fullWidth
                              type='number'
                              label='Kết nối đồng thời'
                              placeholder='VD: 100'
                            />
                          )}
                        />
                      </Grid2>
                      <Grid2 size={{ xs: 4 }}>
                        <Controller
                          name='rotation_mode'
                          control={control}
                          render={({ field }) => (
                            <CustomTextField {...field} fullWidth select label='Chế độ xoay' value={field.value || ''}>
                              <MenuItem value=''><em>— Mặc định (logic cũ)</em></MenuItem>
                              {Object.entries(ROTATION_MODE_LABELS).map(([value, label]) => (
                                <MenuItem key={value} value={value}>{label}</MenuItem>
                              ))}
                            </CustomTextField>
                          )}
                        />
                      </Grid2>
                      {/* Rotating-only fields */}
                      {watchAll.type === '1' && (
                        <>
                          <Grid2 size={{ xs: 4 }}>
                            <Controller
                              name='rotation_type'
                              control={control}
                              render={({ field }) => (
                                <CustomTextField {...field} fullWidth select label='Kiểu xoay'>
                                  <MenuItem value=''>
                                    <em>— Chưa chọn —</em>
                                  </MenuItem>
                                  <MenuItem value='per_request'>Đổi IP mỗi request</MenuItem>
                                  <MenuItem value='sticky'>Giữ IP cố định (Sticky)</MenuItem>
                                  <MenuItem value='time_based'>Đổi IP theo thời gian</MenuItem>
                                </CustomTextField>
                              )}
                            />
                          </Grid2>
                          <Grid2 size={{ xs: 4 }}>
                            <Controller
                              name='rotation_interval'
                              control={control}
                              render={({ field: { value, onChange, ...field } }) => {
                                const presets = ['', '30', '60', '120', '300', '600', '1800', '3600']
                                const strVal = String(value || '')
                                const isCustom = strVal && !presets.includes(strVal)
                                const formatSeconds = (s: number) =>
                                  !s || isNaN(s)
                                    ? 'Tùy chỉnh'
                                    : s >= 3600
                                      ? Math.floor(s / 3600) + ' giờ'
                                      : s >= 60
                                        ? Math.floor(s / 60) + ' phút'
                                        : s + ' giây'

                                return (
                                  <CustomTextField
                                    {...field}
                                    value={strVal}
                                    onChange={(e: any) => onChange(e.target.value === '' ? '' : e.target.value)}
                                    fullWidth
                                    select
                                    label='Tự động xoay IP'
                                  >
                                    <MenuItem value=''>
                                      <em>Tắt</em>
                                    </MenuItem>
                                    <MenuItem value='30'>30 giây</MenuItem>
                                    <MenuItem value='60'>1 phút</MenuItem>
                                    <MenuItem value='120'>2 phút</MenuItem>
                                    <MenuItem value='300'>5 phút</MenuItem>
                                    <MenuItem value='600'>10 phút</MenuItem>
                                    <MenuItem value='1800'>30 phút</MenuItem>
                                    <MenuItem value='3600'>1 giờ</MenuItem>
                                    {isCustom && <MenuItem value={strVal}>{formatSeconds(Number(strVal))}</MenuItem>}
                                  </CustomTextField>
                                )
                              }}
                            />
                          </Grid2>
                          <Grid2 size={{ xs: 4 }}>
                            <Controller
                              name='pool_size'
                              control={control}
                              render={({ field }) => (
                                <CustomTextField {...field} fullWidth label='Pool size' placeholder='VD: 10,000+' />
                              )}
                            />
                          </Grid2>
                        </>
                      )}
                    </Grid2>
                  </div>

                  {/* Tuỳ chọn mua hàng — Custom fields */}
                  <CollapsibleSection
                    title='Tuỳ chọn mua hàng'
                    icon={ShoppingCart}
                    iconColor='#7c3aed'
                    iconBg='#f5f3ff'
                    border='1px solid #e2e8f0'
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>Tuỳ chọn mua hàng (từ NCC)</span>
                    </div>

                    {purchaseOptions.length === 0 && (
                      <p style={{ color: '#94a3b8', fontSize: 12, textAlign: 'center', padding: '8px 0' }}>
                        {'Chưa có tuỳ chọn. Bấm "Đồng bộ giá & cấu hình" để cập nhật từ nhà cung cấp.'}
                      </p>
                    )}

                    {purchaseOptions.map((opt, optIdx) => (
                      <div
                        key={optIdx}
                        style={{
                          background: '#f8fafc',
                          borderRadius: 8,
                          padding: 10,
                          marginBottom: 10,
                          position: 'relative'
                        }}
                      >
                        <Grid2 container spacing={1} sx={{ mb: 1 }}>
                          <Grid2 size={{ xs: 3 }}>
                            <TextField size='small' fullWidth label='Key' value={opt.key} disabled />
                          </Grid2>
                          <Grid2 size={{ xs: 4 }}>
                            <TextField size='small' fullWidth label='Label hiển thị' value={opt.label} disabled />
                          </Grid2>
                          <Grid2 size={{ xs: 2 }}>
                            <TextField size='small' fullWidth label='Loại' value={opt.type || 'select'} disabled />
                          </Grid2>
                          <Grid2 size={{ xs: 2 }}>
                            <TextField size='small' fullWidth label='Bắt buộc' value={opt.required ? 'Có' : 'Không'} disabled />
                          </Grid2>
                        </Grid2>

                        {/* Ô bán theo GB: giá nhập 1 đơn vị (site mẹ tính cho mình) + giá bán = giá mốc thời hạn (chỉ xem) */}
                        {opt.type === 'number' && (opt as any).__raw?.price_driver && (() => {
                          const raw = (opt as any).__raw || {}
                          const unit = raw.unit || 'đơn vị'
                          const giaNhap = Number(raw.unit_cost ?? raw.unit_price) || 0
                          const giaBan = parseInt(priceFields.find(p => parseInt(p.value) > 0)?.value || '0') || 0

                          return (
                            <div style={{ fontSize: 12.5, color: '#475569', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 10px' }}>
                              Khách nhập số {unit} ({raw.min ?? 1}–{raw.max ?? '∞'}), trả tiền = số {unit} × giá bán.
                              {' '}Giá nhập / 1 {unit}: <strong>{giaNhap ? giaNhap.toLocaleString('vi-VN') : '—'}</strong>
                              {' '}· Giá bán / 1 {unit}: <strong style={{ color: giaBan && giaNhap && giaBan < giaNhap ? '#dc2626' : undefined }}>{giaBan ? giaBan.toLocaleString('vi-VN') : '—'}</strong>
                              {' '}(= giá bán mốc thời hạn ở phần Giá)
                            </div>
                          )
                        })()}

                        {/* Options — read-only, đồng bộ từ site mẹ */}
                        {(opt.type || 'select') === 'select' && opt.options.length > 0 && (
                          <div style={{ background: '#f8fafc', borderRadius: 8, padding: '8px 10px' }}>
                            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>
                              {opt.display_type === 'country_flag' ? 'Quốc gia (từ NCC):' : 'Giá trị (từ NCC):'}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {opt.options.filter(o => (o as any).provider_value || o.key || o.label).map((option, valIdx) => (
                                <div
                                  key={valIdx}
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 4,
                                    padding: '3px 8px', borderRadius: 6,
                                    background: '#fff', border: '1px solid #e2e8f0',
                                    fontSize: 12
                                  }}
                                >
                                  {opt.display_type === 'country_flag' && option.flag && (
                                    <img
                                      src={`https://flagcdn.com/w20/${option.flag}.png`}
                                      alt=''
                                      style={{ width: 18, height: 13, objectFit: 'cover', borderRadius: 2 }}
                                    />
                                  )}
                                  <span style={{ fontWeight: 500, color: '#334155' }}>
                                    {option.label || (option as any).provider_value || option.key || '—'}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>
                              {'Bấm "Đồng bộ giá & cấu hình" để cập nhật danh sách từ nhà cung cấp'}
                            </div>
                          </div>
                        )}

                        {/* Default cho text/number */}
                        {(opt.type === 'text' || opt.type === 'number') && (
                          <TextField
                            size='small'
                            fullWidth
                            label='Giá trị mặc định'
                            placeholder={opt.type === 'number' ? '300' : 'VD: giá trị mặc định'}
                            type={opt.type}
                            value={opt.default}
                            onChange={e =>
                              setPurchaseOptions(prev =>
                                prev.map((o, i) => (i === optIdx ? { ...o, default: e.target.value } : o))
                              )
                            }
                            sx={{ mt: 1 }}
                          />
                        )}
                      </div>
                    ))}
                  </CollapsibleSection>

                  {/* Gia hạn */}
                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      padding: '12px 14px',
                      background: '#fafafa'
                    }}
                  >
                    {/* Header + toggle */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 7,
                            background: renewable ? '#ecfdf5' : '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <RefreshCw size={14} color={renewable ? '#10b981' : '#94a3b8'} />
                        </div>
                        <span style={{ fontWeight: 600, fontSize: 13, color: '#1e293b' }}>Cho phép gia hạn</span>
                      </div>
                      <Switch
                        size='small'
                        checked={renewable}
                        disabled={!parentRenewable && parentRenewable !== null}
                        onChange={e => setRenewable(e.target.checked)}
                      />
                    </div>

                    {/* Diễn giải cấu hình gia hạn */}
                    {parentRenewable !== null && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: '10px 12px',
                          borderRadius: 8,
                          background: parentRenewable ? '#f0fdf4' : '#fef2f2',
                          border: `1px solid ${parentRenewable ? '#bbf7d0' : '#fecaca'}`,
                          fontSize: '12px',
                          lineHeight: 1.6,
                          color: '#334155'
                        }}
                      >
                        {!parentRenewable ? (
                          <span style={{ color: '#991b1b' }}>
                            Nhà cung cấp <strong>không hỗ trợ</strong> gia hạn cho sản phẩm này.
                          </span>
                        ) : (
                          <>
                            <div style={{ marginBottom: 4 }}>
                              Nhà cung cấp <strong style={{ color: '#059669' }}>cho phép gia hạn</strong> sản phẩm này.
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 8, borderLeft: '2px solid #86efac' }}>
                              <span>
                                {renewalDuration === 'original'
                                  ? 'Khi gia hạn, thời hạn sẽ tự động theo lần mua đầu (khách không cần chọn).'
                                  : 'Khi gia hạn, khách hàng được nhập số ngày mong muốn.'}
                              </span>
                              <span>
                                {allowExpiredRenew
                                  ? 'Proxy hết hạn vẫn được gia hạn.'
                                  : 'Chỉ gia hạn được khi proxy còn hạn sử dụng.'}
                              </span>
                              <span>Giá gia hạn tính theo giá bán sản phẩm đã cấu hình ở trên.</span>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Chưa sync */}
                    {parentRenewable === null && (
                      <div
                        style={{
                          marginTop: 8,
                          padding: '8px 12px',
                          borderRadius: 7,
                          fontSize: '12px',
                          background: '#fffbeb',
                          border: '1px solid #fde68a',
                          color: '#92400e'
                        }}
                      >
                        {'Nhấn "Đồng bộ giá & cấu hình" để cập nhật thông tin gia hạn từ nhà cung cấp.'}
                      </div>
                    )}
                  </div>

                  {/* Tag — chọn từ preset có màu */}
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                      Tag sản phẩm
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {PREDEFINED_TAGS.map(preset => {
                        const tags = watchTag ? watchTag.split(',').map((t: string) => t.trim()) : []
                        const isActive = tags.includes(preset)
                        const style = getTagStyle(preset)

                        return (
                          <div
                            key={preset}
                            onClick={() => toggleTag(preset)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: '4px 12px',
                              borderRadius: 6,
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: 600,
                              transition: 'all 0.15s ease',
                              background: isActive ? style.gradient || style.bgColor : '#f8fafc',
                              color: isActive ? style.textColor : '#64748b',
                              border: isActive ? `1px solid ${style.borderColor}` : '1px solid #e2e8f0',
                              transform: isActive ? 'scale(1.05)' : 'scale(1)'
                            }}
                          >
                            {style.icon && <span style={{ fontSize: '11px' }}>{style.icon}</span>}
                            {preset}
                          </div>
                        )
                      })}
                    </div>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: 4 }}>
                      Nhấn để chọn/bỏ chọn. Có thể chọn nhiều tag.
                    </div>
                  </div>

                  {/* Cho phép mua + Min/Max */}
                  <Grid2 container spacing={1.5} alignItems='center'>
                    <Grid2 size={{ xs: 4 }}>
                      <Controller
                        name='status'
                        control={control}
                        render={({ field }) => (
                          <FormControlLabel
                            control={
                              <Switch
                                checked={field.value === 'active'}
                                onChange={e => field.onChange(e.target.checked ? 'active' : 'inactive')}
                                color='success'
                              />
                            }
                            label='Trạng thái'
                          />
                        )}
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 4 }}>
                      <Controller
                        name='is_purchasable'
                        control={control}
                        render={({ field }) => (
                          <FormControlLabel
                            control={
                              <Switch
                                checked={field.value}
                                onChange={e => field.onChange(e.target.checked)}
                                color='success'
                              />
                            }
                            label='Cho phép mua'
                          />
                        )}
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 4 }}>
                      <Controller
                        name='min_quantity'
                        control={control}
                        render={({ field }) => (
                          <CustomTextField
                            {...field}
                            value={field.value ?? 1}
                            onChange={e => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                            fullWidth
                            type='number'
                            label='SL tối thiểu'
                            slotProps={{ input: { inputProps: { min: 1 } } }}
                          />
                        )}
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 4 }}>
                      <Controller
                        name='max_quantity'
                        control={control}
                        render={({ field }) => (
                          <CustomTextField
                            {...field}
                            value={field.value ?? 100}
                            onChange={e => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
                            fullWidth
                            type='number'
                            label='SL tối đa'
                            slotProps={{ input: { inputProps: { min: 1 } } }}
                            // IM LẶNG khi hợp lệ — chỉ lên tiếng khi gõ VƯỢT trần site mẹ. Không có
                            // cảnh báo này thì đây là ô CHẾT: admin gõ 500, hệ thống vẫn chỉ cho 100
                            // (bị kẹp theo mẹ) mà không báo gì. Nhắc lại con số khi hai bên bằng nhau
                            // thì chỉ tổ thêm chữ, không thêm thông tin.
                            error={tranMe.max != null && Number(field.value ?? 0) > tranMe.max}
                            helperText={
                              tranMe.max != null && Number(field.value ?? 0) > tranMe.max
                                ? `Site mẹ chỉ cho tối đa ${tranMe.max} — gõ cao hơn không có tác dụng, khách vẫn chỉ mua được ${tranMe.max}`
                                : undefined
                            }
                          />
                        )}
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 12 }}>
                      {/* Nguồn hiển thị quốc gia trên thẻ. Trước đây cắm cứng "có ô chọn thì ô chọn
                          thắng" — nên khi ô chọn hỏng, thẻ âm thầm rơi về cột Quốc gia và hiện SAI
                          nước mà admin không biết vì sao. Cho chọn được thì lỗi lộ ra ngay. */}
                      <CustomTextField
                        select
                        fullWidth
                        size='small'
                        label='Thẻ sản phẩm hiện quốc gia theo'
                        value={countryDisplay}
                        onChange={(e: any) => setCountryDisplay(e.target.value as NguonQuocGia)}
                        helperText={NHAN_NGUON_QUOC_GIA.find(n => n.value === countryDisplay)?.mota}
                      >
                        {NHAN_NGUON_QUOC_GIA.map(n => (
                          <MenuItem key={n.value} value={n.value}>{n.label}</MenuItem>
                        ))}
                      </CustomTextField>
                    </Grid2>
                  </Grid2>

                  <Controller
                    name='note'
                    control={control}
                    render={({ field }) => (
                      <CustomTextField
                        {...field}
                        fullWidth
                        label='Mô tả sản phẩm'
                        placeholder='Mô tả ngắn hiển thị trên card sản phẩm...'
                        multiline
                        minRows={2}
                        maxRows={4}
                      />
                    )}
                  />

                  {/* Submit */}
                  <ProductTranslationFields value={productTranslations} onChange={setProductTranslations} />
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: 8,
                      paddingTop: 8,
                      borderTop: '1px solid #f1f5f9'
                    }}
                  >
                    <Button onClick={onClose} variant='outlined' color='secondary' disabled={isPending}>
                      Hủy
                    </Button>
                    <Button
                      type='submit'
                      variant='contained'
                      disabled={isPending || (!isEditMode && !selectedSupplierId)}
                      startIcon={isPending ? <Loader2 size={16} className='animate-spin' /> : <Save size={16} />}
                      sx={{
                        background: 'var(--primary-gradient, linear-gradient(45deg, #FC4336, #F88A4B))',
                        color: 'var(--primary-contrast, #fff)',
                        '&:hover': { opacity: 0.9 }
                      }}
                    >
                      {isPending ? 'Đang lưu...' : isEditMode ? 'Cập nhật' : 'Thêm sản phẩm'}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Right: Preview */}
              <div style={{ flex: 2, position: 'sticky', top: 0, alignSelf: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                    Xem trước sản phẩm
                  </span>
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
                  <ProxyCard provider={previewProvider} previewMode />
                </div>
                <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '11px', color: '#94a3b8' }}>
                  Khách hàng sẽ thấy card này ({previewColumns} cột/hàng)
                </div>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>

    {/* Confirm ghi đè ghi chú */}
    <Dialog open={!!pendingNote} onClose={() => setPendingNote(null)} maxWidth='xs' fullWidth>
      <Box sx={{ p: 3 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 15, mb: 1 }}>Ghi đè ghi chú?</Typography>
        <Typography sx={{ fontSize: 13, color: '#64748b', mb: 2 }}>
          Sản phẩm đã có ghi chú. Bạn muốn thay bằng ghi chú từ site mẹ?
        </Typography>
        <Box sx={{ p: 1.5, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 1.5, mb: 2, maxHeight: 120, overflow: 'auto' }}>
          <Typography sx={{ fontSize: 12, color: '#475569', whiteSpace: 'pre-wrap' }}>
            {pendingNote}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
          <Button size='small' onClick={() => setPendingNote(null)} sx={{ fontSize: 12 }}>
            Giữ nguyên
          </Button>
          <Button size='small' variant='contained' onClick={() => { setValue('note', pendingNote!); setPendingNote(null) }} sx={{ fontSize: 12 }}>
            Ghi đè
          </Button>
        </Box>
      </Box>
    </Dialog>
    </>
  )
}
