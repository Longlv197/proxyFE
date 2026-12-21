'use client'

import React, { useState, useMemo } from 'react'

import '@/app/[lang]/(private)/(client)/components/proxy-card/styles.css'

import { ShoppingCart } from 'lucide-react'

import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { purchaseText } from '@/utils/purchaseI18n'
import { localizedProductCopy } from '@/utils/productTranslations'
import { useTranslation } from 'react-i18next'

import { PRICE_QUANTITY_MODE } from '@/constants/proxyConfig'

import CheckoutModal from '@/components/checkout-modal/CheckoutModal'
import type { PriceOption } from '@/components/checkout-modal/CheckoutModal'
import { getTagStyle, shouldHideByTag } from '@/configs/tagConfig'
import { getVisibleFields, renderFeatureRow } from './productFieldsHelper'
import { useBranding } from '@/app/contexts/BrandingContext'
import { useTienTe } from '@/app/contexts/TienTeContext'
import { protocols as defaultProtocols } from '@/utils/protocolProxy'

import { useModalContext } from '@/app/contexts/ModalContext'

interface ProxyCardProps {
  provider: any
  isFirstCard?: boolean
  onPurchaseSuccess?: () => void
  countries?: any[]
  previewMode?: boolean
}

const ProxyCard: React.FC<ProxyCardProps> = ({ provider, isFirstCard = false, countries = [], previewMode = false }) => {
  const session = useSession()
  const { openAuthModal } = useModalContext()
  const { t } = useTranslation()

  // Ngôn ngữ lấy từ URL [lang] — GIỐNG CheckoutModal:197-198. KHÔNG dùng i18n.language vì
  // nó không chắc bám theo đoạn [lang] của URL (localStorage i18nextLng đang rỗng).
  const routeParams = useParams<{ lang?: string }>()
  const locale = (routeParams?.lang as string) || 'vi'
  const tr = (text: string) => purchaseText(locale, text)
  const copy = localizedProductCopy(provider || {}, locale)
  const { show_product_code, product_fields } = useBranding()
  const { hien } = useTienTe()
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const isAvailable = provider?.is_purchasable !== false
  const hasPriceByDuration = provider?.price_by_duration && provider.price_by_duration.length > 0

  const visibleTags = useMemo(() => {
    if (!provider?.tag) return []

    const tagStr = Array.isArray(provider.tag) ? provider.tag.join(',') : (provider.tag || '')

    return tagStr.split(',').filter((t: string) => {
      const tagDef = getTagStyle(t)

      return !(tagDef && 'hidden' in tagDef && tagDef.hidden)
    })
  }, [provider?.tag])

  function convertAuthType(type: string) {
    switch (type) {
      case 'userpass':
        return 'User:Pass'
      case 'ip_whitelist':
        return 'IP Whitelist'
      case 'both':
        return 'User:Pass + IP'
      default:
        return type || ''
    }
  }

  function convertIpVersion(version: string) {
    switch (version?.toLowerCase()) {
      case 'ipv4':
        return 'V4'
      case 'ipv6':
        return 'V6'
      default:
        return version || ''
    }
  }

  function getCountryName() {
    if (!countries || countries.length === 0) return null
    const countryCode = (provider?.country || provider?.country_code)?.trim()?.toUpperCase()

    if (!countryCode) return null
    const country = countries.find((c: any) => c.code?.toUpperCase() === countryCode)

    return country?.name || null
  }

  function getDurationLabel(duration: string) {
    if (provider.time_unit === 'month') {
      if (duration === '1') return tr('Tháng')
      if (duration === '12') return tr('Năm')

      return `${duration} ${tr('tháng')}`
    }

    switch (duration) {
      case '1':
        return tr('Ngày')
      case '7':
        return tr('Tuần')
      case '30':
        return tr('Tháng')
      case '365':
        return tr('Năm')
      default:
        return `${duration} ${tr('ngày')}`
    }
  }

  // Build price options cho CheckoutModal
  // Nếu sản phẩm có child_quantity_tiers (site con override) cho mốc nào → dùng thay tier mẹ
  const priceOptions: PriceOption[] = useMemo(() => {
    if (hasPriceByDuration) {
      const childTiersMap = provider.metadata?.child_quantity_tiers || {}

      return provider.price_by_duration.map((item: any) => {
        const childTiers = childTiersMap[item.key]
        const effectiveTiers = Array.isArray(childTiers) && childTiers.length > 0
          ? childTiers
          : (item.quantity_tiers || [])

        return {
          key: item.key,
          label: getDurationLabel(item.key),
          price: parseInt(item.value, 10) || 0,
          unit: item.unit || undefined,    // Phase 2: pass through cho CheckoutModal hiển thị "3 tháng"
          qty: item.qty != null ? Number(item.qty) : undefined,
          quantity_tiers: effectiveTiers
        }
      })
    }

    return [{ key: '1', label: tr('Ngày'), price: parseInt(provider.price, 10) || 0 }]
  }, [provider.price_by_duration, provider.price, hasPriceByDuration, provider.metadata, locale])

  // Protocols cho CheckoutModal
  const protocolList: string[] = useMemo(() => {
    if (provider.protocols && Array.isArray(provider.protocols)) return provider.protocols

    return defaultProtocols.map(p => p.id)
  }, [provider.protocols])

  if (shouldHideByTag(provider?.tag)) return null

  // Giá hiển thị ở header — giá thấp nhất / đơn vị thời gian (gồm quantity_tiers)
  const isPerUnit = provider.pricing_mode === 'per_unit'
  const sellUnit: 'day' | 'month' = provider.time_unit === 'month' ? 'month' : 'day'
  const displayUnit: 'day' | 'month' = provider.price_display_unit === 'day' || provider.price_display_unit === 'month'
    ? provider.price_display_unit
    : sellUnit
  const unitFactor = { day: 1, month: 30 }
  const displayRatio = unitFactor[displayUnit] / unitFactor[sellUnit]
  const perSuffix = displayUnit === 'month' ? t('staticProxy.perMonth') : t('staticProxy.perDay')

  const minPricePerUnit = useMemo(() => {
    if (isPerUnit) {
      // Per_unit: check quantity_tiers trong metadata (áp trực tiếp lên giá/đơn vị)
      const base = provider.price_per_unit || 0
      const qtyTiers = provider.metadata?.quantity_tiers || []
      let min = base

      qtyTiers.forEach((t: any) => {
        const tierPrice = t.price ? parseInt(t.price) : (t.discount ? Math.round(base * (1 - parseFloat(t.discount) / 100)) : 0)

        if (tierPrice > 0 && tierPrice < min) min = tierPrice
      })

      return min
    }

    // Fixed: tính price/day cho từng mốc thời gian, gồm quantity_tiers
    let min = Infinity

    priceOptions.forEach((opt: any) => {
      const days = parseInt(opt.key) || 1
      const basePrice = opt.price || 0
      const basePricePerDay = basePrice / days

      if (basePricePerDay > 0 && basePricePerDay < min) min = basePricePerDay

      const qtyTiers = opt.quantity_tiers || []

      qtyTiers.forEach((t: any) => {
        const tierPrice = t.price ? parseInt(t.price) : (t.discount ? Math.round(basePrice * (1 - parseFloat(t.discount) / 100)) : 0)
        const pricePerDay = tierPrice > 0 ? tierPrice / days : 0

        if (pricePerDay > 0 && pricePerDay < min) min = pricePerDay
      })
    })

    return min === Infinity ? 0 : Math.round(min)
  }, [isPerUnit, provider.price_per_unit, provider.metadata, priceOptions])

  const rawHeaderPrice = minPricePerUnit || (isPerUnit ? (provider.price_per_unit || 0) : priceOptions[0]?.price || parseInt(provider?.price, 10) || 0)
  const headerPrice = Math.round(rawHeaderPrice * displayRatio)
  const headerPriceSuffix = perSuffix

  // Tính % tiết kiệm tối đa
  const maxDiscount = useMemo(() => {
    let max = 0

    // Per_unit: max discount từ discount_tiers (thời gian)
    if (isPerUnit) {
      const tiers = provider.metadata?.discount_tiers || []

      tiers.forEach((t: any) => {
        const d = parseInt(t.discount) || 0

        if (d > max) max = d
      })
    } else {
      // Fixed: so sánh price/ngày giữa các mốc
      if (priceOptions.length > 1) {
        const sorted = [...priceOptions].sort((a, b) => parseInt(a.key) - parseInt(b.key))
        const base = sorted[0]
        const baseDays = parseInt(base.key) || 1

        sorted.slice(1).forEach(opt => {
          const days = parseInt(opt.key) || 0
          const origPrice = (base.price / baseDays) * days

          if (opt.price < origPrice) {
            const pct = Math.round((1 - opt.price / origPrice) * 100)

            if (pct > max) max = pct
          }
        })
      }
    }

    // Quantity tiers: max discount từ tất cả mốc thời gian
    const qtyTiers = isPerUnit
      ? (provider.metadata?.quantity_tiers || [])
      : priceOptions.flatMap((opt: any) => opt.quantity_tiers || [])

    qtyTiers.forEach((t: any) => {
      const d = parseInt(t.discount) || 0

      if (d > max) max = d

      // Nếu chỉ có price (không có discount %), tính % so với giá gốc
      if (!d && t.price) {
        const basePrice = isPerUnit ? (provider.price_per_unit || 0) : (priceOptions[0]?.price || 0)

        if (basePrice > 0) {
          const pct = Math.round((1 - parseInt(t.price) / basePrice) * 100)

          if (pct > max) max = pct
        }
      }
    })

    return max
  }, [priceOptions, isPerUnit, provider.metadata])

  const handleBuy = () => {
    if (previewMode) return

    if (session.status !== 'authenticated') {
      openAuthModal('login')

      return
    }

    setCheckoutOpen(true)
  }

  return (
    <>
      <div
        className={`proxy-card-column${checkoutOpen ? ' active' : ''}${previewMode ? ' preview-mode' : ''}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          position: 'relative',
          ...(!isAvailable ? { opacity: 0.7 } : {})
        }}
      >
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Header: title + tags (max 3, còn lại +N) */}
          <div className='card-header-column'>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 className='provider-title-column' style={{ marginBottom: 1 }}>
                  {copy.name}
                </h3>
                {show_product_code !== '0' && (
                  <span
                    style={{
                      fontFamily: 'monospace',
                      fontSize: '10.5px',
                      fontWeight: 500,
                      color: '#b0b8c4',
                      lineHeight: 1,
                      display: 'block'
                    }}
                  >
                    {provider?.id}#{provider?.code || ''}
                  </span>
                )}
              </div>
              {visibleTags.length > 0 && (
                <div style={{ display: 'flex', gap: '4px', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: '60%' }}>
                  {visibleTags.slice(0, 3).map((tag: string, i: number) => {
                    const tagDef = getTagStyle(tag)

                    return (
                      <span
                        key={i}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '3px 10px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          borderRadius: '6px',
                          background: tagDef.gradient || tagDef.bgColor,
                          color: tagDef.textColor,
                          letterSpacing: '0.3px',
                          lineHeight: 1.3,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {tagDef.icon && <span style={{ fontSize: '11px' }}>{tagDef.icon}</span>}
                        {tr(tag.trim())}
                      </span>
                    )
                  })}
                  {visibleTags.length > 3 && (
                    <span className='tag-more-wrapper'>
                      <span className='tag-more-badge'>
                        +{visibleTags.length - 3}
                      </span>
                      <span className='tag-more-tooltip'>
                        {visibleTags.slice(3).map((tag: string, i: number) => {
                          const tagDef = getTagStyle(tag)

                          return (
                            <span
                              key={i}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                padding: '3px 10px',
                                fontSize: '10.5px',
                                fontWeight: 700,
                                borderRadius: '6px',
                                background: tagDef.gradient || tagDef.bgColor,
                                color: tagDef.textColor,
                                letterSpacing: '0.3px',
                                lineHeight: 1.3,
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {tagDef.icon && <span style={{ fontSize: '11px' }}>{tagDef.icon}</span>}
                              {tr(tag.trim())}
                            </span>
                          )
                        })}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Note — hiện full HTML */}
          {copy.note &&
            copy.note !== '<p></p>' &&
            (() => {
              const text = copy.note.replace(/<[^>]+>/g, '').trim()

              if (!text) return null

              return (
                <div
                  className='proxy-note-content'
                  style={{ fontSize: '12px', color: '#64748b', margin: '0 0 8px', lineHeight: 1.5 }}
                  dangerouslySetInnerHTML={{ __html: copy.note }}
                />
              )
            })()}

          {/* Product info as feature rows — rendered by product_fields config */}
          <div style={{ marginBottom: '8px' }}>
            {getVisibleFields(product_fields).map(f => {
              const row = renderFeatureRow(f.key, provider, protocolList, convertIpVersion, convertAuthType, getCountryName, locale)

              return row ? <React.Fragment key={f.key}>{row}</React.Fragment> : null
            })}
          </div>
        </div>

        {/* Footer: giá (trái) + button (phải) — cùng 1 hàng */}
        <div className='card-footer'>
          <div>
            <div className='price-amount'>
              <span style={{ fontSize: '12px', fontWeight: 500, color: '#94a3b8', marginRight: '2px' }}>{t('staticProxy.onlyFrom')} </span>
              {hien(headerPrice)}{headerPriceSuffix}
            </div>
            {maxDiscount > 0 && (
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 3,
                padding: '2px 8px', marginTop: 4,
                background: 'linear-gradient(90deg, #16a34a, #22c55e)',
                borderRadius: 4, fontSize: '10.5px', fontWeight: 700, color: '#fff',
                boxShadow: '0 1px 2px rgba(22,163,74,0.3)'
              }}>
                {locale === 'vi' ? 'Giảm đến' : 'Save up to'} {maxDiscount}%
              </div>
            )}
          </div>
          {isAvailable ? (
            <button type='button' className='buy-button' onClick={handleBuy} style={{ padding: '8px 18px' }}>
              <ShoppingCart size={14} className='mr-1' />
              {tr("Mua ngay")}
            </button>
          ) : (
            <div
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                backgroundColor: '#f1f5f9',
                border: '1px solid #e2e8f0',
                color: '#64748b',
                fontSize: '13px',
                fontWeight: 600
              }}
            >
              {tr("Tạm ngừng")}
            </div>
          )}
        </div>
      </div>

      {!previewMode && (
        <CheckoutModal
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          productName={copy.name}
          // productType derive: kind=residential → rotating (residential always rotates),
          // else dùng product_type column, fallback 'static' nếu legacy NULL.
          productType={
            provider?.metadata?.kind === 'residential' || provider?.product_type === 'rotating'
              ? 'rotating'
              : 'static'
          }
          kind={provider?.metadata?.kind || undefined}
          serviceTypeId={provider.id}
          priceOptions={priceOptions}
          protocols={protocolList}
          ipVersion={provider.ip_version}
          proxyType={provider.proxy_type}
          country={provider.country || provider.country_name || provider.country_code}
          authType={provider.auth_type || null}
          pricingMode={provider.pricing_mode || 'fixed'}
          timeUnit={provider.time_unit || 'day'}
          pricePerUnit={provider.price_per_unit || 0}
          allowCustomAuth={!!provider.metadata?.allow_custom_auth}
          discountTiers={provider.metadata?.discount_tiers || []}
          quantityTiers={provider.metadata?.quantity_tiers || []}
          customFields={provider.metadata?.custom_fields || undefined}
          maxIps={provider.metadata?.max_ips || 1}
          minQuantity={provider.min_quantity ?? 1}
          // 100 = mặc định BE (QuantityLimitService::DEFAULT_MAX). Trước để 9999 → SP không khai
          // trần thì khách gõ được 9999 rồi mới ăn 422 "Số lượng tối đa là 100".
          maxQuantity={provider.max_quantity ?? 100}
          priceQuantityMode={provider.metadata?.price_quantity_mode === PRICE_QUANTITY_MODE.PACKAGE ? PRICE_QUANTITY_MODE.PACKAGE : PRICE_QUANTITY_MODE.MULTIPLY}
        />
      )}
    </>
  )
}

export default ProxyCard
