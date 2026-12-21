'use client'

import React, { useMemo, useState, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'

import {
  Dialog,
  DialogContent,
  Typography,
  Box,
  Chip,
  Pagination,
  CircularProgress,
  Tabs,
  Tab
} from '@mui/material'

import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  getPaginationRowModel
} from '@tanstack/react-table'

import Checkbox from '@mui/material/Checkbox'

import {
  Copy,
  Clock,
  FileDown,
  X,
  ShoppingCart,
  Package,
  DollarSign,
  Clock3,
  Loader2,
  CheckCircle
} from 'lucide-react'

import { RefreshCw, Loader, AlertTriangle, ChevronDown, ChevronRight, Undo2 } from 'lucide-react'

import { extractProxyValue, getProxyString as getProxyStringUtil } from '@/utils/protocolProxy'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'

import { setBalance } from '@/store/userSlice'
import type { AppDispatch, RootState } from '@/store'
import { formatDateTimeLocal } from '@/utils/formatDate'
import { useCopy } from '@/app/hooks/useCopy'
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/constants/orderStatus'
import { useApiKeys } from '@/hooks/apis/useOrders'
import { useRenewOrder, useRenewInfo, useRenewalRefund, useRenewalConfirm, useOrderHistoryLogs } from '@/hooks/apis/useRenewal'
import { useRole } from '@/hooks/useRole'
import { useBranding } from '@/app/contexts/BrandingContext'
import { useOrderHistories, type OrderHistoryItem } from '@/hooks/apis/useOrderHistories'
import { useOrderItemLogs, type OrderItemLog } from '@/hooks/apis/useOrderItemLogs'
import { useUnlockRotate, useUpdateOrderItem } from '@/hooks/apis/useOrderItems'
import { usePingProxy } from '@/hooks/apis/usePingProxy'
import { useProxyCheck } from '@/hooks/apis/useProxyCheck'
import { ROTATION_MODE, ROTATION_MODE_LABELS } from '@/constants/rotationMode'
import '@/components/checkout-modal/styles.css'
import PurchaseAttributes from '@/components/PurchaseAttributes'
import PackageUsage from '@/components/PackageUsage'
import ResidentialPackageBox from './ResidentialPackageBox'
import { useTienTe } from '@/app/contexts/TienTeContext'
import ProxyDetailModal from '@/views/Client/OrderRotatingProxy/ProxyDetailModal'


interface OrderDetailProps {
  open: boolean
  onClose: () => void
  order: {
    id: number
    order_code: string
    total_amount: number
    price_per_unit: number
    quantity: number
    delivered_quantity?: number
    status: string
    order_type?: number
    buy_at: string
    expired_at: string
    proxy_type?: string
    service_name?: string
    service_type?: string
    ip_version?: string
    proxies?: any[]
    /** Thuộc tính khách chọn lúc mua — BE dịch sẵn sang nhãn (OrderAttributeResolver) */
    purchase_attributes?: Array<{ label: string; value: string; flag?: string | null }>
  } | null
}

const OrderDetail: React.FC<OrderDetailProps> = ({ open, onClose, order }) => {
  const { t, i18n } = useTranslation()
  const { hien: formatVND } = useTienTe()
  const [rowSelection, setRowSelection] = useState({})
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })
  const [, copy] = useCopy()
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [renewOpen, setRenewOpen] = useState(false)
  // Modal xoay IP / cài tự xoay cho 1 proxy (đơn xoay) — tái dùng ProxyDetailModal
  const [rotateRow, setRotateRow] = useState<{ key: string; proxy: any } | null>(null)
  const [detailTab, setDetailTab] = useState(0)
  const [viewLogId, setViewLogId] = useState<number | null>(null)
  const [viewItemKey, setViewItemKey] = useState<string | null>(null)
  const { isAdmin } = useRole()
  const { isChild } = useBranding()
  // Log xoay CHỈ xem ở khu ADMIN (Admin → Danh sách proxy / Chi tiết đơn của admin).
  // Màn này là màn KHÁCH — kể cả người đang xem là admin cũng KHÔNG hiện, vì log chứa
  // địa chỉ API và dữ liệu thô của nhà cung cấp. Trước đây mở cho admin ngay tại đây, tức
  // chỉ cần một lần nhầm tài khoản là lộ thông tin đối tác ra màn hình khách.
  const canViewRotateLog = false
  const updateItemMutation = useUpdateOrderItem()
  const { data: apiKeysData = [], isLoading: isLoadingKeys } = useApiKeys(order?.id, open)

  // Residential giờ chạy config-driven (proxy rotating-shaped, mỗi proxy 1 dòng) → render NHƯ rotating,
  // KHÔNG dùng package box. Giữ biến = false để code dưới không vỡ; ResidentialPackageBox là dead code (xoá sau).
  const isResidential = false
  const residentialMeta = null
  // Dung lượng/hạn gói còn lại (gói GB) — command sync:package-usage cập nhật. Null nếu không phải gói.
  const packageUsage = (apiKeysData as any)?._packageUsage || null
  const { data: histories = [] } = useOrderHistories(order?.id ?? null, open)
  const pingProxy = usePingProxy()
  const { checkAll } = useProxyCheck()
  const [pingResults, setPingResults] = useState<Record<string, string>>({})

  // Tự lấy IP gốc cho proxy loại tự xoay khi mở đơn.
  //
  // TRƯỚC: vòng lặp `for … await` từng con một, mỗi con tới 10 giây → đơn 100 proxy phải
  // chờ tới 16 phút, mà lại chạy TỰ ĐỘNG ngay khi mở đơn.
  // NAY: chia lô, mỗi lô máy chủ chạy song song → điền dần theo từng lô, khách thấy kết quả
  // nhỏ giọt ngay thay vì ngồi nhìn "Đang lấy IP gốc..." hàng loạt.
  useEffect(() => {
    if (!apiKeysData?.length) return

    // Chỉ lấy cho các proxy ĐANG HIỆN trên trang — đơn residential giao trọn 1000 proxy, mở đơn mà
    // tự kiểm cả 1000 là 100 lượt gọi máy chủ. Lật trang nào lấy trang đó; con đã có IP thì bỏ qua.
    const { pageIndex, pageSize } = pagination
    const items = apiKeysData
      .slice(pageIndex * pageSize, (pageIndex + 1) * pageSize)
      .filter((item: any) => {
        if (item.rotation_mode !== ROTATION_MODE.ROTATE_AUTO) return false
        const proxyStr = extractProxyValue(item.proxy || item.proxys || {})
        const itemKey = item.key || item.api_key

        return proxyStr && proxyStr !== '-' && itemKey && !pingResults[itemKey]
      })
      .map((item: any) => ({
        id: String(item.key || item.api_key),
        proxy: extractProxyValue(item.proxy || item.proxys || {})
      }))

    if (!items.length) return

    setPingResults(prev => {
      const next = { ...prev }

      items.forEach((i: any) => { next[i.id] = 'loading' })

      return next
    })

    // Đóng đơn giữa chừng thì dừng vòng lặp, khỏi ghi trạng thái vào component đã tháo.
    const cancel = { cancelled: false }

    checkAll(items, batch => {
      setPingResults(prev => {
        const next = { ...prev }

        batch.forEach(r => {
          next[String(r.id)] = r.status === 'success' ? (r.exit_ip || 'N/A') : (r.message || t('historyOrder.detail.connectionError'))
        })

        return next
      })
    }, cancel)

    return () => {
      cancel.cancelled = true

      // Lật trang giữa chừng: con còn "đang lấy" thì bỏ dấu, quay lại trang đó sẽ lấy lại (không treo mãi).
      setPingResults(prev => {
        const next = { ...prev }

        items.forEach((i: any) => { if (next[i.id] === 'loading') delete next[i.id] })

        return next
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKeysData, pagination.pageIndex, pagination.pageSize])
  const renewals = useMemo(() => histories.filter(h => h.type === 'renewal'), [histories])

  const copyWithFeedback = (text: string, field: string, msg?: string) => {
    copy(text, msg)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  // Tính thời gian còn lại
  const getTimeRemaining = () => {
    if (!order?.expired_at) return null
    const s = String(order.status)

    if (s !== '2' && s !== '3') return null

    const diff = new Date(order.expired_at).getTime() - Date.now()

    if (diff <= 0) return null

    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

    return days > 0 ? `${days}d ${hours}h` : `${hours}h`
  }

  const columns = useMemo(
    () => [
      {
        id: 'select',
        header: ({ table }: { table: any }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            indeterminate={table.getIsSomeRowsSelected()}
            onChange={table.getToggleAllRowsSelectedHandler()}
            size='small'
          />
        ),
        cell: ({ row }: { row: any }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
            size='small'
          />
        ),
        size: 40
      },
      {
        header: t('historyOrder.detail.colProxyKey'),
        cell: ({ row }: { row: any }) => {
          const isCopied = (field: string) => copiedField === field
          const defaultMode = order?.service_type === '0' ? ROTATION_MODE.STATIC : ROTATION_MODE.ROTATE_API
          const mode = row.original.rotation_mode || defaultMode

          const proxys = row.original.proxy || row.original.proxys || {}
          const proxyStr = extractProxyValue(proxys)
          const realIp = (proxys as any)?.real_ip || ''  // IP gốc NCC trả về (nếu cấu hình)
          const apiKey = row.original?.key || row.original?.api_key || ''
          const showProxy = !!proxyStr && proxyStr !== '-'
          // STATIC không cần key, các mode còn lại hiện key nếu có
          const showKey = !!apiKey && mode !== ROTATION_MODE.STATIC
          const isRotateAuto = mode === ROTATION_MODE.ROTATE_AUTO
          const pingedIp = pingResults[apiKey || row.id]

          const renderRow = (label: string, value: string, copyId: string, color: string) => (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', minWidth: 36 }}>{label}</span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color }}>{value}</span>
              <button
                onClick={() => copyWithFeedback(value, copyId, t('historyOrder.detail.copiedField', { field: label.toLowerCase() }))}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  padding: '2px 8px', borderRadius: 4, cursor: 'pointer',
                  fontSize: '10px', fontWeight: 600, fontFamily: 'inherit',
                  border: isCopied(copyId) ? '1px solid #16a34a' : '1px solid #cbd5e1',
                  background: isCopied(copyId) ? '#f0fdf4' : '#f8fafc',
                  color: isCopied(copyId) ? '#16a34a' : '#475569',
                  transition: 'all 0.15s',
                }}
              >
                {isCopied(copyId) ? <CheckCircle size={11} /> : <Copy size={11} />}
                {isCopied(copyId) ? t('historyOrder.detail.copied') : t('historyOrder.detail.copy')}
              </button>
            </div>
          )

          return (
            <div style={{ fontFamily: 'monospace', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {showProxy && renderRow(t('historyOrder.detail.labelProxy'), proxyStr, `proxy-${row.id}`, '#0f172a')}
              {showKey && renderRow(t('historyOrder.detail.labelKey'), apiKey, `key-${row.id}`, '#dc2626')}
              {realIp && renderRow(t('historyOrder.detail.labelRealIp'), realIp, `realip-${row.id}`, '#059669')}
              {!showProxy && !showKey && (
                <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '11px' }}>{t('historyOrder.detail.noData')}</span>
              )}
              {isRotateAuto && showProxy && (
                <div style={{ marginTop: 3, fontSize: '11px', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {pingedIp === 'loading' ? (
                    <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>{t('historyOrder.detail.fetchingRealIp')}</span>
                  ) : pingedIp && pingedIp !== 'loading' ? (
                    <>
                      <span style={{ color: '#059669', fontWeight: 600 }}>{t('historyOrder.detail.realIp', { ip: pingedIp })}</span>
                      <button
                        onClick={() => {
                          const k = apiKey || row.id
                          setPingResults(prev => ({ ...prev, [k]: 'loading' }))
                          pingProxy.mutate(proxyStr, {
                            onSuccess: (data) => setPingResults(prev => ({ ...prev, [k]: data?.origin_ip || 'N/A' })),
                            onError: () => setPingResults(prev => ({ ...prev, [k]: t('historyOrder.detail.error') })),
                          })
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 0, fontSize: '11px' }}
                        title={t('historyOrder.detail.refreshRealIp')}
                      >↻</button>
                    </>
                  ) : null}
                </div>
              )}
            </div>
          )
        },
        size: 320
      },
      {
        header: t('historyOrder.detail.colProtocol'),
        cell: ({ row }: { row: any }) => (
          <span style={{ fontSize: '12px', textTransform: 'uppercase' as const, fontWeight: 500 }}>
            {row.original.protocol || '-'}
          </span>
        ),
        size: 80
      },
      // Đơn xoay (service_type != 0): nút mở modal Xoay IP / cài tự xoay cho từng proxy
      ...(order?.service_type !== '0' ? [{
        header: t('historyOrder.detail.colRotate'),
        cell: ({ row }: { row: any }) => {
          const k = row.original?.key || row.original?.api_key || ''
          if (!k) return <span style={{ color: '#94a3b8', fontSize: 11 }}>-</span>
          return (
            <button type='button'
              onClick={() => setRotateRow({ key: k, proxy: row.original.proxy || row.original.proxys || null })}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px',
                borderRadius: 8, cursor: 'pointer', fontSize: 11.5, fontWeight: 600, fontFamily: 'inherit',
                border: 'none', background: 'var(--primary-color)', color: 'var(--primary-contrast, #fff)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.18)', transition: 'background .15s'
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--primary-hover)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--primary-color)' }}>
              <RefreshCw size={13} /> {t('historyOrder.detail.rotateSettings')}
            </button>
          )
        },
        size: 130
      }] : []),
      ...(isAdmin ? [{
        header: t('historyOrder.detail.colRotationMode'),
        cell: ({ row }: { row: any }) => {
          const mode = row.original.rotation_mode || ''
          return (
            <select
              value={mode}
              onChange={(e) => {
                const newMode = e.target.value
                updateItemMutation.mutate({ key: row.original.key || row.original.api_key, data: { rotation_mode: newMode || null } })
              }}
              style={{
                fontSize: '11px', padding: '3px 6px', borderRadius: 4,
                border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer',
              }}
            >
              <option value=''>{t('historyOrder.rotationMode.default')}</option>
              {Object.keys(ROTATION_MODE_LABELS).map(value => (
                <option key={value} value={value}>{t(`historyOrder.rotationMode.${value}`)}</option>
              ))}
            </select>
          )
        },
        size: 120
      }] : []),
      {
        header: t('historyOrder.detail.colExpired'),
        cell: ({ row }: { row: any }) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#64748b', fontSize: '12px' }}>
            <Clock size={12} />
            {formatDateTimeLocal(row.original.expired_at)}
          </div>
        ),
        size: 160
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [order, copiedField, copy, isAdmin, updateItemMutation, pingResults, pingProxy, i18n.language]
  )

  const table = useReactTable({
    data: apiKeysData,
    columns,
    state: { rowSelection, pagination },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  })

  const selectedCount = table.getFilteredSelectedRowModel().rows.length
  const totalRows = apiKeysData.length

  const handleCopySelected = () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows

    if (selectedRows.length === 0) return

    const texts = selectedRows.map((row: any) => {
      if (order?.service_type === '0') {
        const proxys = row.original.proxy || row.original.proxys || {}

return extractProxyValue(proxys)
      }


return row.original?.key || row.original?.api_key || ''
    }).filter(Boolean)

    copy(
      texts.join('\n'),
      t(order?.service_type === '0' ? 'historyOrder.detail.copiedProxies' : 'historyOrder.detail.copiedKeys', { count: texts.length })
    )
  }

  const [exportFormat, setExportFormat] = useState<'txt' | 'csv' | 'json'>('txt')
  const [exportProtocol, setExportProtocol] = useState<'http' | 'socks5'>('http')

  const getExportRows = () => {
    const selectedRows = table.getFilteredSelectedRowModel().rows
    return selectedRows.length > 0 ? selectedRows.map((r: any) => r.original) : apiKeysData
  }

  const getProxyString = (item: any, protocol: 'http' | 'socks5') => {
    return getProxyStringUtil(item, protocol)
  }

  const handleExport = () => {
    const rows = getExportRows()
    if (!rows.length) return

    const isProxy = order?.service_type === '0'
    let content: string
    let ext = exportFormat
    let mime: string

    if (exportFormat === 'json') {
      const data = rows.map((item: any) => {
        if (isProxy) {
          return { proxy: getProxyString(item, exportProtocol), expired_at: item.expired_at || null }
        }
        return { key: item.key || item.api_key || '', expired_at: item.expired_at || null }
      })
      content = JSON.stringify(data, null, 2)
      mime = 'application/json'
    } else if (exportFormat === 'csv') {
      const header = isProxy ? 'proxy,expired_at' : 'key,expired_at'
      const lines = rows.map((item: any) => {
        const val = isProxy ? getProxyString(item, exportProtocol) : (item.key || item.api_key || '')
        return `${val},${item.expired_at || ''}`
      })
      content = header + '\n' + lines.join('\n')
      mime = 'text/csv'
    } else {
      content = rows.map((item: any) => {
        if (isProxy) return getProxyString(item, exportProtocol)
        return item.key || item.api_key || ''
      }).filter(Boolean).join('\n')
      mime = 'text/plain'
    }

    const blob = new Blob([content], { type: `${mime};charset=utf-8` })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${order?.order_code || 'order'}_${isProxy ? exportProtocol : 'keys'}.${ext}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  const timeRemaining = getTimeRemaining()

  const statusLabel = ORDER_STATUS_LABELS[String(order?.status)]
    ? t(`historyOrder.status.${String(order?.status)}`)
    : t('historyOrder.status.unknown')

  const statusColor = (ORDER_STATUS_COLORS[String(order?.status)] || 'default') as any

  if (!open) return null

  return (
    <>
      <Dialog
        open={open}
        onClose={() => { setDetailTab(0); onClose() }}
        fullWidth
        maxWidth={viewItemKey ? 'lg' : 'md'}
        disableEnforceFocus={renewOpen}
        PaperProps={{
          sx: {
            borderRadius: '12px',
            maxHeight: '85vh',
            mt: '5vh',
            mb: 'auto',
          }
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '16px 20px', borderBottom: '1px solid #f1f5f9'
        }}>
          <div>
            <Typography sx={{ fontSize: '16px', fontWeight: 700, color: '#1e293b' }}>
              {t('historyOrder.detail.title')}
            </Typography>
            <Typography sx={{ fontSize: '13px', color: '#64748b', mt: 0.3 }}>
              #{order?.order_code}
            </Typography>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Nút gia hạn — header CTA */}
            {order && order.order_type !== 1 && ['2', '3'].includes(String(order.status)) && (
              <button
                onClick={() => setRenewOpen(true)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '7px 16px', borderRadius: 8, border: 'none', cursor: 'pointer',
                  background: 'var(--primary-gradient, linear-gradient(135deg, #3b82f6, #2563eb))',
                  color: 'var(--primary-contrast, #fff)', fontSize: 13, fontWeight: 600,
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
              >
                <RefreshCw size={14} />
                {selectedCount > 0 ? t('historyOrder.detail.renewSelected', { count: selectedCount }) : t('historyOrder.detail.renew')}
              </button>
            )}
            <button
              onClick={onClose}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: '#94a3b8', borderRadius: 8 }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <DialogContent sx={{ p: 0 }}>
          {order ? (
            <div style={{ display: 'flex' }}>
            {/* Left: Order detail */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {/* Order info cards */}
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', p: '16px 20px' }}>
                <InfoCard icon={<ShoppingCart size={16} />} label={t('historyOrder.detail.service')} value={order.service_name || '-'} />
                <InfoCard icon={<Package size={16} />} label={t('historyOrder.detail.quantity')} value={
                  order.delivered_quantity != null && order.delivered_quantity !== order.quantity
                    ? `${order.delivered_quantity}/${order.quantity}`
                    : String(order.quantity)
                } />
                <InfoCard icon={<DollarSign size={16} />} label={t('historyOrder.detail.total')} value={formatVND(order.total_amount)} highlight />
                <InfoCard
                  icon={<Clock size={16} />}
                  label={t('historyOrder.detail.duration')}
                  value={(order as any).metadata?.duration_label || t('historyOrder.detail.days', { count: (order as any).time ?? 0 })}
                />
                <InfoCard icon={<Clock3 size={16} />} label={t('historyOrder.detail.buyAt')} value={formatDateTimeLocal(order.buy_at)} />
                <Box sx={{
                  p: '10px 12px', borderRadius: '10px',
                  background: '#f8fafc', border: '1px solid #f1f5f9'
                }}>
                  <Typography sx={{ fontSize: '11px', color: '#94a3b8', mb: 0.5 }}>{t('historyOrder.detail.status')}</Typography>
                  <Chip label={statusLabel} size='small' color={statusColor} />
                  {timeRemaining && (
                    <Typography sx={{ fontSize: '11px', color: '#16a34a', fontWeight: 500, mt: 0.5 }}>
                      {t('historyOrder.detail.remaining', { time: timeRemaining })}
                    </Typography>
                  )}
                </Box>
                <InfoCard icon={<Clock size={16} />} label={t('historyOrder.detail.type')} value={order.order_type === 1 ? t('historyOrder.detail.typeRenew') : t('historyOrder.detail.typeNew')} />
              </Box>

              {/* Tuỳ chọn khách đã chọn lúc mua — trước đây không hiện ở đâu cả, khách mở đơn cũ ra
                  không biết mình đã đặt nhà mạng nào / vị trí nào. Để nguyên hàng riêng (không nhét
                  vào lưới thẻ) vì số lượng thuộc tính thay đổi theo sản phẩm. */}
              {!!order.purchase_attributes?.length && (
                <Box sx={{ px: '20px', pb: '12px' }}>
                  <Box sx={{ p: '10px 12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #f1f5f9' }}>
                    <Typography sx={{ fontSize: '11px', color: '#94a3b8', mb: 0.75 }}>{t('historyOrder.detail.purchaseOptions')}</Typography>
                    <PurchaseAttributes items={order.purchase_attributes} variant='row' />
                  </Box>
                </Box>
              )}

              {/* Tabs */}
              <Tabs
                value={detailTab}
                onChange={(_, v) => setDetailTab(v)}
                sx={{
                  borderBottom: '1px solid #f1f5f9', px: '20px',
                  '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '13px', minHeight: 42 }
                }}
              >
                <Tab label={t('historyOrder.detail.tabProxy', { count: totalRows })} />
                {renewals.length > 0 && <Tab label={t('historyOrder.detail.tabRenewals', { count: renewals.length })} />}
              </Tabs>

              {/* Tab: Proxy — Residential render box riêng (1 gói 1000 IP) */}
              {detailTab === 0 && isResidential && (
                <Box sx={{ p: '16px 20px' }}>
                  {isLoadingKeys ? (
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <CircularProgress size={28} />
                      <Typography sx={{ fontSize: '13px', color: '#64748b', mt: 1 }}>{t('historyOrder.detail.loadingPackage')}</Typography>
                    </Box>
                  ) : (
                    <ResidentialPackageBox
                      meta={residentialMeta || {}}
                      orderCode={order.order_code}
                      orderStatus={order.status}
                    />
                  )}
                </Box>
              )}

              {/* Tab: Proxy — Static/Rotating render table cũ */}
              {detailTab === 0 && !isResidential && <Box sx={{ display: 'flex', gap: 0 }}>
              <Box sx={{ flex: 1, minWidth: 0, p: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <Typography sx={{ fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>
                    {t('historyOrder.detail.proxyList', { count: totalRows })}
                  </Typography>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    {selectedCount > 0 && (
                      <>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>{t('historyOrder.detail.selected', { count: selectedCount })}</span>
                        <button
                          onClick={handleCopySelected}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 4,
                            padding: '5px 10px', fontSize: '12px', fontWeight: 500,
                            background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0',
                            borderRadius: 6, cursor: 'pointer'
                          }}
                        >
                          <Copy size={13} /> {t('historyOrder.detail.copy')}
                        </button>
                      </>
                    )}
                    {order?.service_type === '0' && (
                      <select
                        value={exportProtocol}
                        onChange={e => setExportProtocol(e.target.value as 'http' | 'socks5')}
                        style={{
                          padding: '4px 8px', fontSize: '12px', borderRadius: 6,
                          border: '1px solid #e2e8f0', background: '#fff', color: '#374151', cursor: 'pointer'
                        }}
                      >
                        <option value='http'>HTTP</option>
                        <option value='socks5'>SOCKS5</option>
                      </select>
                    )}
                    <select
                      value={exportFormat}
                      onChange={e => setExportFormat(e.target.value as 'txt' | 'csv' | 'json')}
                      style={{
                        padding: '4px 8px', fontSize: '12px', borderRadius: 6,
                        border: '1px solid #e2e8f0', background: '#fff', color: '#374151', cursor: 'pointer'
                      }}
                    >
                      <option value='txt'>TXT</option>
                      <option value='csv'>CSV</option>
                      <option value='json'>JSON</option>
                    </select>
                    <button
                      onClick={handleExport}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        padding: '5px 10px', fontSize: '12px', fontWeight: 500,
                        background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe',
                        borderRadius: 6, cursor: 'pointer'
                      }}
                    >
                      <FileDown size={13} /> {t('historyOrder.detail.export', { count: selectedCount > 0 ? selectedCount : totalRows })}
                    </button>
                  </div>
                </div>

                {/* Dùng chung component với danh sách đơn — sửa cách hiện thì sửa một chỗ.
                    Ưu tiên số của chi tiết đơn (mới hơn), thiếu thì lấy số đã có ở danh sách. */}
                <PackageUsage data={packageUsage || (order as any).package_usage} variant='box' />

                {isLoadingKeys ? (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <CircularProgress size={28} />
                    <Typography sx={{ fontSize: '13px', color: '#64748b', mt: 1 }}>{t('historyOrder.detail.loadingProxies')}</Typography>
                  </Box>
                ) : totalRows > 0 ? (
                  <>
                    <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          {table.getHeaderGroups().map(hg => (
                            <tr key={hg.id}>
                              {hg.headers.map(h => (
                                <th key={h.id} style={{
                                  width: h.getSize(), padding: '8px 10px', textAlign: 'left',
                                  background: '#f8fafc', borderBottom: '1px solid #e2e8f0',
                                  fontSize: '12px', fontWeight: 600, color: '#64748b'
                                }}>
                                  {flexRender(h.column.columnDef.header, h.getContext())}
                                </th>
                              ))}
                            </tr>
                          ))}
                        </thead>
                        <tbody>
                          {table.getRowModel().rows.map(row => {
                            const item = row.original as any
                            const itemKey = item.key || item.api_key
                            const isRotating = item.type === 'ROTATING'
                            const isViewing = viewItemKey === itemKey

                            return (
                            <tr key={row.id}
                              style={{
                                borderBottom: '1px solid #f1f5f9', cursor: isRotating && canViewRotateLog ? 'pointer' : undefined,
                                background: isViewing ? '#eff6ff' : undefined, transition: 'background 0.15s',
                              }}
                              onClick={() => { if (isRotating && canViewRotateLog && itemKey) setViewItemKey(viewItemKey === itemKey ? null : itemKey) }}
                              onMouseEnter={(e) => { if (isRotating && !isViewing) e.currentTarget.style.background = '#f8fafc' }}
                              onMouseLeave={(e) => { if (isRotating && !isViewing) e.currentTarget.style.background = '' }}
                            >
                              {row.getVisibleCells().map(cell => (
                                <td key={cell.id} style={{ padding: '8px 10px' }}>
                                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </td>
                              ))}
                            </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                    {table.getPageCount() > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                        <Typography sx={{ fontSize: '12px', color: '#94a3b8' }}>
                          {t('historyOrder.detail.pageInfo', {
                            page: table.getState().pagination.pageIndex + 1,
                            pages: table.getPageCount(),
                            total: totalRows
                          })}
                        </Typography>
                        <Pagination
                          count={table.getPageCount()}
                          page={table.getState().pagination.pageIndex + 1}
                          onChange={(_, p) => table.setPageIndex(p - 1)}
                          size='small'
                          shape='rounded'
                          variant='outlined'
                          color='primary'
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <Box sx={{
                    textAlign: 'center', py: 4, background: '#f8fafc',
                    borderRadius: '8px', border: '1px solid #f1f5f9'
                  }}>
                    <Loader2 size={20} color='#94a3b8' />
                    <Typography sx={{ fontSize: '13px', color: '#94a3b8', mt: 1 }}>
                      {t('historyOrder.detail.noProxyYet')}
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* Panel phải: log xoay proxy — chỉ admin site mẹ */}
              {canViewRotateLog && viewItemKey && (
                <Box sx={{
                  flex: '0 0 38%', borderLeft: '1px solid #e2e8f0',
                  overflowY: 'auto', maxHeight: '60vh', p: '12px 16px',
                  animation: 'slideInRight 0.2s ease-out',
                  '@keyframes slideInRight': { from: { opacity: 0, transform: 'translateX(20px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#374151' }}>{t('historyOrder.detail.rotateLog')}</div>
                    <button onClick={() => setViewItemKey(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 2 }}>
                      <X size={14} />
                    </button>
                  </div>
                  <div style={{ fontSize: '11px', color: '#6366f1', fontFamily: 'monospace', marginBottom: 8, wordBreak: 'break-all' }}>
                    {viewItemKey}
                  </div>
                  {canViewRotateLog && <UnlockRotateButton itemKey={viewItemKey} />}
                  <ClientItemLogPanel itemKey={viewItemKey} />
                </Box>
              )}
              </Box>}

              {/* Tab: Lịch sử gia hạn */}
              {detailTab === 1 && renewals.length > 0 && (
                <Box sx={{ display: 'flex', gap: 0 }}>
                  <Box sx={{ flex: viewLogId ? '0 0 55%' : '1 1 100%', p: '16px 20px', transition: 'flex 0.2s', minWidth: 0 }}>
                    <RenewalHistory renewals={renewals} viewLogId={viewLogId} onViewLog={id => setViewLogId(viewLogId === id ? null : id)} />
                  </Box>
                  {isAdmin && viewLogId && (
                    <Box sx={{ flex: '0 0 45%', borderLeft: '1px solid #e2e8f0', maxHeight: 400, overflowY: 'auto', p: '12px 16px' }}>
                      <HistoryLogPanel historyId={viewLogId} />
                    </Box>
                  )}
                </Box>
              )}
            </div>

            </div>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography sx={{ color: '#94a3b8' }}>{t('historyOrder.detail.noOrderData')}</Typography>
            </Box>
          )}
        </DialogContent>
      </Dialog>

      {/* Renewal modal — Portal để đè lên MUI Dialog */}
      {renewOpen && order && createPortal(
        <RenewalInlinePanel
          order={order}
          quantity={selectedCount > 0 ? selectedCount : order.quantity}
          selectedItemKeys={selectedCount > 0 ? table.getSelectedRowModel().rows.map((r: any) => r.original.key) : undefined}
          onClose={() => setRenewOpen(false)}
        />,
        document.body
      )}

      {/* Modal xoay IP / cài tự xoay cho 1 proxy của đơn */}
      {rotateRow && (
        <ProxyDetailModal
          open={!!rotateRow}
          onClose={() => setRotateRow(null)}
          proxy={rotateRow.proxy}
          orderKey={rotateRow.key}
        />
      )}
    </>
  )
}

// Nhãn trạng thái dịch qua i18n: historyOrder.renewalStatus.<status>
const RENEWAL_STATUS: Record<number, { color: string; bg: string; border: string }> = {
  0: { color: '#f59e0b', bg: '#fffbeb', border: '#fde68a' },
  1: { color: '#3b82f6', bg: '#eff6ff', border: '#bfdbfe' },
  2: { color: '#22c55e', bg: '#f0fdf4', border: '#bbf7d0' },
  3: { color: '#ef4444', bg: '#fef2f2', border: '#fecaca' },
  4: { color: '#22c55e', bg: '#f0fdf4', border: '#bbf7d0' },
  5: { color: '#94a3b8', bg: '#f8fafc', border: '#e2e8f0' },
  6: { color: '#f97316', bg: '#fff7ed', border: '#fed7aa' },
  7: { color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe' },
}

function RenewalHistory({ renewals, viewLogId, onViewLog }: {
  renewals: OrderHistoryItem[]
  viewLogId?: number | null
  onViewLog?: (id: number) => void
}) {
  const { t } = useTranslation()
  const { isAdmin } = useRole()
  const refundMutation = useRenewalRefund()
  const confirmMutation = useRenewalConfirm()
  const { hien: fmtVND } = useTienTe()

  if (!renewals.length) return null

  const canRefund = (status: number) => [3, 6].includes(status) // FAILED, PARTIAL
  const canConfirm = (status: number) => [3, 6].includes(status) // FAILED, PARTIAL — NCC đã xử lý OK

  const handleConfirmRenewal = async (h: OrderHistoryItem) => {
    if (!confirm(t('historyOrder.renewals.confirmPrompt', { id: h.id }))) return

    try {
      const res = await confirmMutation.mutateAsync({ historyId: h.id })
      toast.info(res?.message || t('historyOrder.renewals.confirmed'))
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('historyOrder.renewals.confirmError'))
    }
  }

  const handleRefund = async (h: OrderHistoryItem) => {
    // Hoàn tiền là tiền THẬT vào ví VNĐ → hỏi bằng VNĐ, không theo tiền tệ hiển thị.
    if (!confirm(t('historyOrder.renewals.refundPrompt', { amount: Number(h.amount).toLocaleString('vi-VN'), id: h.id }))) return

    try {
      const res = await refundMutation.mutateAsync({ historyId: h.id })
      toast.info(res?.message || t('historyOrder.renewals.refunded'))
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('historyOrder.renewals.refundError'))
    }
  }

  return (
    <div>

      {/* Table header */}
      <div style={{ display: 'grid', gridTemplateColumns: isAdmin ? '30px 50px 1fr 80px 90px 1fr 100px 70px' : '50px 1fr 100px 100px 1fr 90px', gap: 0, fontSize: '11px', fontWeight: 600, color: '#94a3b8', padding: '0 12px 6px', borderBottom: '1px solid #e2e8f0' }}>
        {isAdmin && <span></span>}
        <span>{t('historyOrder.renewals.colTimes')}</span>
        <span>{t('historyOrder.renewals.colDate')}</span>
        <span>{t('historyOrder.renewals.colDuration')}</span>
        <span>{t('historyOrder.renewals.colAmount')}</span>
        <span>{t('historyOrder.renewals.colExpired')}</span>
        <span>{t('historyOrder.renewals.colStatus')}</span>
        {isAdmin && <span></span>}
      </div>

      {/* Rows */}
      {renewals.map((h, i) => {
        const st = RENEWAL_STATUS[h.status] ?? { color: '#94a3b8', bg: '#f8fafc', border: '#e2e8f0' }
        const stLabel = RENEWAL_STATUS[h.status] ? t(`historyOrder.renewalStatus.${h.status}`) : '?'
        const isPending = h.status === 0 || h.status === 1
        const isFailed = h.status === 3
        const isRefunded = h.status === 7
        const isSuccess = h.status === 4 || h.status === 5
        const isViewingLog = viewLogId === h.id

        return (
          <div key={h.id}>
            <div style={{
              display: 'grid', gridTemplateColumns: isAdmin ? '30px 50px 1fr 80px 90px 1fr 100px 70px' : '50px 1fr 100px 100px 1fr 90px',
              gap: 0, padding: '10px 12px', alignItems: 'center',
              borderBottom: '1px solid #f1f5f9', fontSize: '12px',
              background: isViewingLog ? '#f0f9ff' : isFailed ? '#fef2f2' : isPending ? '#eff6ff' : isRefunded ? '#f5f3ff' : 'transparent',
            }}
            >
              {/* Log icon (admin) */}
              {isAdmin && (
                <span
                  style={{ color: isViewingLog ? '#2563eb' : '#94a3b8', cursor: 'pointer' }}
                  onClick={() => onViewLog?.(h.id)}
                  title={t('historyOrder.renewals.viewLog')}
                >
                  {isViewingLog ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </span>
              )}

              {/* Lần */}
              <span style={{ fontWeight: 600, color: '#374151' }}>#{renewals.length - i}</span>

              {/* Ngày */}
              <span style={{ color: '#64748b' }}>
                {h.created_at ? formatDateTimeLocal(h.created_at) : '—'}
              </span>

              {/* Thời hạn */}
              <span style={{ color: '#374151' }}>{t('historyOrder.renewals.days', { count: h.duration })}</span>

              {/* Số tiền */}
              <span style={{ fontWeight: 600, color: isRefunded ? '#8b5cf6' : '#374151', textDecoration: isRefunded ? 'line-through' : 'none' }}>
                {fmtVND(h.amount)}
              </span>

              {/* Hết hạn */}
              <div style={{ color: '#64748b', fontSize: '11px' }}>
                {h.old_expired_at && <div>{formatDateTimeLocal(h.old_expired_at)}</div>}
                {isSuccess && h.new_expired_at && (
                  <div style={{ color: '#16a34a', fontWeight: 500 }}>→ {formatDateTimeLocal(h.new_expired_at)}</div>
                )}
                {!h.old_expired_at && !h.new_expired_at && '—'}
              </div>

              {/* Trạng thái */}
              <span style={{
                fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                background: st.color + '18', color: st.color,
                display: 'inline-flex', alignItems: 'center', gap: 4, width: 'fit-content',
              }}>
                {isPending && <Loader size={11} style={{ animation: 'spin 1s linear infinite' }} />}
                {stLabel}
              </span>

              {/* Nút admin: xác nhận thành công / hoàn tiền */}
              {isAdmin && (
                <div onClick={e => e.stopPropagation()} style={{ display: 'flex', gap: 4 }}>
                  {canConfirm(h.status) && (
                    <button
                      disabled={confirmMutation.isPending}
                      onClick={() => handleConfirmRenewal(h)}
                      style={{
                        fontSize: '10px', padding: '2px 8px', borderRadius: 6,
                        border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#16a34a',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3,
                      }}
                    >
                      <CheckCircle size={10} /> OK
                    </button>
                  )}
                  {canRefund(h.status) && (
                    <button
                      disabled={refundMutation.isPending}
                      onClick={() => handleRefund(h)}
                      style={{
                        fontSize: '10px', padding: '2px 8px', borderRadius: 6,
                        border: '1px solid #ddd6fe', background: '#f5f3ff', color: '#7c3aed',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3,
                      }}
                    >
                      <Undo2 size={10} /> {t('historyOrder.renewals.refund')}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Ghi chú dưới row — chỉ khi pending hoặc failed */}
            {isPending && (
              <div style={{ padding: '4px 12px 8px', fontSize: '11px', color: '#1d4ed8' }}>
                {t('historyOrder.renewals.pendingNote')}
              </div>
            )}
            {isFailed && !isAdmin && (
              <div style={{ padding: '4px 12px 8px', fontSize: '11px', color: '#dc2626' }}>
                {t('historyOrder.renewals.failedNote')}
              </div>
            )}

            {/* Log panel giờ hiển thị bên phải — không expand dưới row nữa */}
          </div>
        )
      })}
    </div>
  )
}

/** Admin: log chi tiết per item per history — expandable row */
function HistoryLogPanel({ historyId }: { historyId: number }) {
  const { t } = useTranslation()
  const { data: logs, isLoading } = useOrderHistoryLogs(historyId)

  if (isLoading) return <div style={{ padding: '8px 12px', fontSize: '11px', color: '#94a3b8' }}>Loading logs...</div>
  if (!logs?.length) return <div style={{ padding: '8px 12px', fontSize: '11px', color: '#cbd5e1' }}>{t('historyOrder.renewals.noLogs')}</div>

  const ACTION_COLORS: Record<string, string> = {
    api_call_success: '#16a34a',
    api_call_error: '#dc2626',
    api_call_timeout: '#f59e0b',
    circuit_break: '#ea580c',
    summary: '#2563eb',
  }

  return (
    <div style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', padding: '6px 12px 8px', maxHeight: 280, overflowY: 'auto' }}>
      <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ color: '#94a3b8', fontWeight: 600, fontSize: '10px', textTransform: 'uppercase' as const }}>
            <th style={{ textAlign: 'left', padding: '3px 6px', width: 70 }}>Time</th>
            <th style={{ textAlign: 'left', padding: '3px 6px', width: 90 }}>Action</th>
            <th style={{ textAlign: 'left', padding: '3px 6px' }}>Message</th>
            <th style={{ textAlign: 'left', padding: '3px 6px', width: 50 }}>HTTP</th>
            <th style={{ textAlign: 'left', padding: '3px 6px', width: 50 }}>ms</th>
            <th style={{ textAlign: 'left', padding: '3px 6px', width: 100 }}>Item</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log, i) => (
            <tr key={i} style={{ borderTop: '1px solid #f1f5f9' }}>
              <td style={{ padding: '3px 6px', color: '#94a3b8', fontFamily: 'monospace' }}>
                {log.created_at ? new Date(log.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
              </td>
              <td style={{ padding: '3px 6px' }}>
                <span style={{
                  color: ACTION_COLORS[log.action] || '#64748b',
                  fontWeight: 500,
                }}>
                  {log.action === 'api_call_success' ? 'OK' : log.action === 'api_call_error' ? 'ERROR' : log.action === 'circuit_break' ? 'CB STOP' : log.action}
                </span>
              </td>
              <td style={{ padding: '3px 6px', color: log.action.includes('error') ? '#dc2626' : '#475569', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>
                {log.message}
              </td>
              <td style={{ padding: '3px 6px', color: '#94a3b8' }}>{log.status_code ?? ''}</td>
              <td style={{ padding: '3px 6px', color: '#94a3b8' }}>{log.duration_ms ?? ''}</td>
              <td style={{ padding: '3px 6px', color: '#94a3b8', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {log.item_key ?? ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RenewalInlinePanel({ order, quantity, selectedItemKeys, onClose }: {
  order: any
  quantity: number
  selectedItemKeys?: string[]
  onClose: () => void
}) {
  const { t } = useTranslation()
  const { data: renewInfo, isLoading: infoLoading } = useRenewInfo(order.id)
  const dispatch = useDispatch<AppDispatch>()
  const { sodu } = useSelector((state: RootState) => state.user)
  const { tienTe, hien } = useTienTe()
  const { mutate, isPending, isSuccess } = useRenewOrder()

  const isOriginal = renewInfo?.renewal_duration_mode === 'original'
  const originalDays = renewInfo?.original_duration || (order.time ?? 30)
  const prices = renewInfo?.prices ?? {}
  const perUnit = renewInfo?.per_unit

  const [customDuration, setCustomDuration] = useState(originalDays)

  const days = isOriginal ? originalDays : customDuration

  const unitPrice = useMemo(() => {
    // Nếu có per_unit info → tính từ per_unit + discount tiers
    if (perUnit) {
      const tier = perUnit.discount_tiers?.find(t => {
        const min = parseInt(t.min) || 0
        const max = parseInt(t.max) || Infinity
        return days >= min && days <= max
      })
      const discPct = parseInt(tier?.discount || '0') || 0
      const effective = discPct > 0
        ? Math.round(perUnit.price_per_unit * (1 - discPct / 100))
        : perUnit.price_per_unit
      return effective * days
    }
    // Fallback: lấy giá từ prices map
    return prices[String(days)] ?? (order.price_per_unit || 0)
  }, [perUnit, prices, days, order.price_per_unit])

  const total = unitPrice * quantity

  const handleRenew = () => {
    if (isPending || isSuccess) return
    if (sodu < total) { toast.error(t('historyOrder.renew.insufficientBalance')); return }
    mutate(
      { order_id: order.id, duration: days, item_keys: selectedItemKeys },
      {
        onSuccess: (data) => {
          if (data?.success === false) toast.error(data?.message || t('historyOrder.renew.renewError'))
          else { if (data?.new_balance != null) dispatch(setBalance(data.new_balance)); toast.success(data?.message || t('historyOrder.renew.created')) }
        },
        onError: (err: any) => toast.error(err.response?.data?.message || t('historyOrder.renew.unknownError')),
      }
    )
  }

  // Discount info
  const discount = useMemo(() => {
    if (!perUnit?.discount_tiers?.length) return null
    const tier = perUnit.discount_tiers.find(t => {
      const min = parseInt(t.min) || 0; const max = parseInt(t.max) || Infinity
      return customDuration >= min && customDuration <= max
    })
    const pct = parseInt(tier?.discount || '0') || 0
    if (pct <= 0) return null
    const full = perUnit.price_per_unit * customDuration
    return { pct, full, saved: full - unitPrice }
  }, [perUnit, customDuration, unitPrice])

  const unitLabel = perUnit?.time_unit === 'month' ? t('historyOrder.renew.unitMonth') : t('historyOrder.renew.unitDay')
  const fullPriceTotal = perUnit ? perUnit.price_per_unit * customDuration : 0

  return (
    <div className='checkout-overlay' onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className='checkout-modal'>
        {/* Header */}
        <div className='checkout-header'>
          <h2 className='checkout-title'><RefreshCw size={20} /> {t('historyOrder.renew.title')}</h2>
          <button className='checkout-close' onClick={onClose}><X size={20} /></button>
        </div>

        {/* Body */}
        <div className='checkout-body'>
          {/* Loading */}
          {infoLoading && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
              <CircularProgress size={28} />
            </div>
          )}

          {/* Can't renew */}
          {!infoLoading && renewInfo && !renewInfo.can_renew && (
            <div className='checkout-warning' style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b' }}>
              <AlertTriangle size={16} />
              {renewInfo.reason || t('historyOrder.renew.cannotRenew')}
            </div>
          )}

          {/* Main */}
          {!infoLoading && renewInfo?.can_renew && (
            <>
              {/* Product info */}
              <p className='checkout-product-name'>
                {selectedItemKeys
                  ? t('historyOrder.renew.selectedProxies', { count: quantity })
                  : t('historyOrder.renew.allProxies', { count: quantity })}
              </p>

              {/* Duration */}
              {isOriginal ? (
                <div className='checkout-section'>
                  <div style={{ padding: '10px 14px', background: '#eff6ff', borderRadius: 8, border: '1px solid #bfdbfe', fontSize: 14, color: '#1d4ed8', fontWeight: 600, textAlign: 'center' }}>
                    <Clock3 size={15} style={{ verticalAlign: -3, marginRight: 4 }} />
                    {t('historyOrder.renew.originalDuration', { count: originalDays, unit: unitLabel })}
                  </div>
                </div>
              ) : (
                <div className='checkout-section'>
                  <label className='checkout-section-label'>
                    <Clock3 size={16} />
                    {perUnit?.time_unit === 'month' ? t('historyOrder.renew.pickMonths') : t('historyOrder.renew.pickDays')}
                  </label>

                  {/* Mốc giảm giá */}
                  {perUnit?.discount_tiers && perUnit.discount_tiers.length > 0 && (
                    <div className='perunit-tiers'>
                      <button
                        type='button'
                        className={`perunit-tier ${customDuration === 1 ? 'active' : ''}`}
                        onClick={() => setCustomDuration(1)}
                      >
                        <span className='perunit-tier-top'>
                          <span className='perunit-tier-days'>1</span>
                          <span className='perunit-tier-unit'>{unitLabel}</span>
                        </span>
                        <span className='perunit-tier-price'>{hien(perUnit.price_per_unit)}</span>
                      </button>
                      {perUnit.discount_tiers.slice(0, 5).map((tier, i) => {
                        const minDays = parseInt(tier.min) || 1
                        const disc = parseInt(tier.discount) || 0
                        const tierPrice = Math.round(perUnit.price_per_unit * (1 - disc / 100))
                        return (
                          <button
                            type='button'
                            key={i}
                            className={`perunit-tier ${customDuration === minDays ? 'active' : ''}`}
                            onClick={() => setCustomDuration(minDays)}
                          >
                            {disc > 0 && <span className='perunit-tier-badge'>-{disc}%</span>}
                            <span className='perunit-tier-top'>
                              <span className='perunit-tier-days'>{minDays}</span>
                              <span className='perunit-tier-unit'>{unitLabel}</span>
                            </span>
                            <span className='perunit-tier-price'>{hien(tierPrice)}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* Input nhập tự do */}
                  <div className='perunit-input-row'>
                    <span className='perunit-input-label'>
                      {perUnit?.discount_tiers?.length
                        ? t('historyOrder.renew.orEnter')
                        : t('historyOrder.renew.enterUnit', { unit: unitLabel })}
                    </span>
                    <div className='perunit-input-wrap'>
                      <input
                        type='number'
                        className='perunit-input'
                        min={1} max={9999}
                        value={customDuration || ''}
                        onChange={e => {
                          const val = e.target.value
                          if (val === '') { setCustomDuration(0); return }
                          const num = parseInt(val)
                          if (!isNaN(num)) setCustomDuration(Math.max(num, 1))
                        }}
                        onBlur={() => { if (!customDuration || customDuration < 1) setCustomDuration(1) }}
                      />
                      <span className='perunit-input-unit'>{unitLabel}</span>
                    </div>
                    <span className='perunit-calc'>= <strong>{hien(unitPrice)}</strong></span>
                  </div>

                  {/* Discount info */}
                  {discount && (
                    <div className='perunit-saving'>
                      <span className='perunit-saving-pct'>-{discount.pct}%</span>
                      <span className='perunit-saving-detail'>
                        <s>{hien(fullPriceTotal)}</s> {t('historyOrder.renew.save')}{' '}
                        <strong>{hien(discount.saved)}</strong>
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Price table */}
              <div className='checkout-price-table'>
                <div className='price-table-header'>
                  <span>{t('historyOrder.renew.price')}</span>
                  <span>{t('historyOrder.renew.quantity')}</span>
                  <span>{t('historyOrder.renew.subtotal')}</span>
                </div>
                <div className='price-table-row'>
                  <span className='price-cell'>{hien(unitPrice)}</span>
                  <span className='price-cell'>{quantity}</span>
                  <span className='subtotal-cell'>{hien(total)}</span>
                </div>
              </div>

              {/* Balance warning */}
              {sodu < total && (
                <div className='checkout-warning'>
                  <AlertTriangle size={16} />
                  {t('historyOrder.renew.shortfall', { amount: hien(total - sodu) })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {!infoLoading && renewInfo?.can_renew && (
          <div className='checkout-footer'>
            <div className='checkout-total'>
              <span className='total-text'>{t('historyOrder.renew.total')}</span>
              <span className='total-amount'>
                {hien(total)}
                {tienTe !== 'VND' && (
                  <span style={{ display: 'block', fontSize: 12, fontWeight: 400, color: 'var(--mui-palette-text-secondary)' }}>
                    {t('historyOrder.renew.walletDeduct', { amount: total.toLocaleString('vi-VN') })}
                  </span>
                )}
              </span>
            </div>
            <button
              className='checkout-pay-btn'
              onClick={isSuccess ? onClose : handleRenew}
              disabled={isPending || sodu < total}
            >
              {isPending ? <><Loader size={16} className='animate-pulse' /> {t('historyOrder.renew.processing')}</>
                : isSuccess ? <><CheckCircle size={16} /> {t('historyOrder.renew.success')}</>
                : <><RefreshCw size={16} /> {t('historyOrder.renew.renewFor', { count: days, unit: unitLabel })}</>}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function InfoCard({ icon, label, value, highlight }: { icon: React.ReactNode; label: string; value: string; highlight?: boolean }) {
  return (
    <Box sx={{
      p: '10px 12px', borderRadius: '10px',
      background: '#f8fafc', border: '1px solid #f1f5f9'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
        <span style={{ color: '#94a3b8' }}>{icon}</span>
        <Typography sx={{ fontSize: '11px', color: '#94a3b8' }}>{label}</Typography>
      </div>
      <Typography sx={{ fontSize: '13px', fontWeight: highlight ? 700 : 600, color: highlight ? 'var(--primary-color)' : '#1e293b' }}>
        {value}
      </Typography>
    </Box>
  )
}

// ====== Client Item Log Panel ======

// labelKey = key i18n (ưu tiên hơn label cố định)
const ITEM_LOG_ACTION: Record<string, { label: string; labelKey?: string; color: string }> = {
  rotate_success: { label: 'OK', color: '#16a34a' },
  rotate_error: { label: 'Error', labelKey: 'historyOrder.itemLog.error', color: '#dc2626' },
  rotate_timeout: { label: 'Timeout', color: '#f59e0b' },
  no_provider: { label: 'No NCC', color: '#ea580c' },
  paused: { label: 'Paused', labelKey: 'historyOrder.itemLog.paused', color: '#7c3aed' },
}

function ClientItemLogPanel({ itemKey }: { itemKey: string }) {
  const { t } = useTranslation()
  const { data: logs, isLoading } = useOrderItemLogs(itemKey)

  if (isLoading) return <div style={{ fontSize: '11px', color: '#94a3b8' }}>{t('historyOrder.itemLog.loading')}</div>
  if (!logs?.length) return <div style={{ fontSize: '11px', color: '#cbd5e1', textAlign: 'center', padding: '20px 0' }}>{t('historyOrder.itemLog.empty')}</div>

  return (
    <div>
      {logs.map((log: OrderItemLog, i: number) => {
        const action = ITEM_LOG_ACTION[log.action] ?? { label: log.action, color: '#94a3b8' }
        const isError = log.action.includes('error') || log.action === 'rotate_timeout' || log.action === 'no_provider' || log.action === 'paused'

        return (
          <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: '11px' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ color: '#94a3b8', fontFamily: 'monospace', width: 55, flexShrink: 0 }}>
                {log.created_at ? new Date(log.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
              </span>
              <span style={{ color: action.color, fontWeight: 600, flexShrink: 0 }}>{action.labelKey ? t(action.labelKey) : action.label}</span>
              {/* duration_ms + provider_code ẩn khỏi user view */}
            </div>

            <div style={{
              color: isError ? '#dc2626' : '#64748b', marginTop: 2, wordBreak: 'break-all',
              ...(isError ? { background: '#fef2f2', padding: '3px 6px', borderRadius: 3 } : {})
            }}>
              {log.message}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function UnlockRotateButton({ itemKey }: { itemKey: string }) {
  const { t } = useTranslation()
  const unlock = useUnlockRotate()

  return (
    <button
      onClick={() => unlock.mutate(itemKey)}
      disabled={unlock.isPending}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '5px 12px', marginBottom: 8,
        fontSize: '11px', fontWeight: 600, borderRadius: 6,
        border: '1px solid #f59e0b', background: unlock.isSuccess ? '#dcfce7' : '#fffbeb',
        color: unlock.isSuccess ? '#16a34a' : '#b45309',
        cursor: unlock.isPending ? 'wait' : 'pointer',
      }}
    >
      <RefreshCw size={11} />
      {unlock.isPending
        ? t('historyOrder.itemLog.unlocking')
        : unlock.isSuccess
          ? t('historyOrder.itemLog.unlocked')
          : t('historyOrder.itemLog.unlock')}
    </button>
  )
}

export default OrderDetail
