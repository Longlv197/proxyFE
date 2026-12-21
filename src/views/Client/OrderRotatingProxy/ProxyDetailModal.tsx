'use client'

import React, { useState, useEffect, useCallback } from 'react'

import {
  Dialog,
  DialogContent,
  Button,
  Typography,
  Box,
  Switch,
  TextField,
  MenuItem,
  CircularProgress,
  Divider
} from '@mui/material'

import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { Copy, RefreshCw, Zap } from 'lucide-react'

import { extractProxyValue, extractProtocol } from '@/utils/protocolProxy'
import { useCopy } from '@/app/hooks/useCopy'
import useAxiosAuth from '@/hocs/useAxiosAuth'

interface RotationState {
  auto_rotate: boolean
  auto_rotate_interval: number
  allow_manual: boolean
  allow_auto: boolean
  min_interval: number
  second: number
  // Sản phẩm tự đổi IP: không có API xoay để gọi. BE ép allow_manual/allow_auto = false
  // nên nút xoay tay và khối tự động tự ẩn theo điều kiện sẵn có — chỗ này chỉ cần dòng chữ.
  self_rotating?: boolean
  // Nhịp đổi IP của CHÍNH đơn này (khách chọn lúc mua). Đơn cũ chưa có ô chọn → null.
  rotation_note?: string | null
}

interface ProxyDetailModalProps {
  open: boolean
  onClose: () => void
  proxy: any
  orderKey?: string | null
  onProxyChange?: (data: any) => void
}

const INTERVAL_OPTIONS = [60, 120, 300, 600, 1800, 3600]

const intervalLabel = (t: TFunction, s: number) =>
  s === 3600 ? t('proxyDetailModal.hour') : t('proxyDetailModal.minutes', { count: s / 60 })

const fmtInterval = (t: TFunction, s: number) => (INTERVAL_OPTIONS.includes(s) ? intervalLabel(t, s) : `${s}s`)
const fmtCountdown = (t: TFunction, s: number) => {
  const m = Math.floor(s / 60), sec = s % 60
  return m > 0 ? t('proxyDetailModal.countdown', { m, s: sec.toString().padStart(2, '0') }) : `${sec}s`
}

const ProxyDetailModal: React.FC<ProxyDetailModalProps> = ({ open, onClose, proxy, orderKey, onProxyChange }) => {
  const { t } = useTranslation()
  const [, copy] = useCopy()
  const axiosAuth = useAxiosAuth()

  const [localProxy, setLocalProxy] = useState<any>(proxy)
  const [rot, setRot] = useState<RotationState | null>(null)
  const [loadingRot, setLoadingRot] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [savingMode, setSavingMode] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [pingedIp, setPingedIp] = useState<string>('')
  const [prevIp, setPrevIp] = useState<string>('') // IP ngay TRƯỚC lần đổi gần nhất → hiện "vừa đổi: X → Y"
  const [pinging, setPinging] = useState(false)

  // Đồng bộ proxy từ prop khi mở/đổi
  useEffect(() => { setLocalProxy(proxy) }, [proxy])

  // Lấy trạng thái chế độ xoay khi mở modal
  const fetchMode = useCallback(async () => {
    if (!orderKey) return
    setLoadingRot(true)
    try {
      const res = await axiosAuth.get('/proxies/rotation-mode', { params: { key: orderKey } })
      if (res.data?.success) {
        setRot(res.data)
        setCountdown(Number(res.data.second) || 0)
      }
    } catch {
      // im lặng — không có cấu hình thì ẩn panel
    } finally {
      setLoadingRot(false)
    }
  }, [orderKey, axiosAuth])

  useEffect(() => {
    if (open && orderKey) fetchMode()
  }, [open, orderKey, fetchMode])

  // Đếm ngược: manual = cooldown; auto = tới lần NCC tự đổi IP (lặp lại theo chu kỳ).
  useEffect(() => {
    if (countdown <= 0) {
      // Auto hết 1 chu kỳ → IP vừa tự đổi → lưu IP cũ, nạp lại đếm ngược + lấy IP mới
      if (rot?.auto_rotate && (rot.auto_rotate_interval || 0) > 0) {
        setPrevIp(pingedIp)
        setCountdown(rot.auto_rotate_interval)
        pingIp()
      }
      return
    }
    const timer = setInterval(() => setCountdown(c => (c <= 1 ? 0 : c - 1)), 1000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, rot?.auto_rotate, rot?.auto_rotate_interval])

  // Ping proxy lấy IP THẬT hiện tại (exit). Cần vì ở chế độ auto, NCC tự đổi IP phía họ,
  // mình không gọi sang nên IP lưu bị cũ — ping qua chính proxy để lấy IP đang dùng thật.
  const pingIp = useCallback(async () => {
    const proxyStr = extractProxyValue(localProxy)
    if (!proxyStr || proxyStr === '-' || pinging) return
    setPinging(true)
    try {
      const res = await axiosAuth.post('/proxy/ping', { proxy_string: proxyStr })
      setPingedIp(res.data?.data?.origin_ip || '')
    } catch {
      // ping lỗi → giữ IP cũ
    } finally {
      setPinging(false)
    }
  }, [localProxy, axiosAuth, pinging])

  // Tự ping lấy IP hiện tại khi mở modal (nếu đã có proxy)
  useEffect(() => {
    if (open && localProxy) {
      const s = extractProxyValue(localProxy)
      if (s && s !== '-') pingIp()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, orderKey])

  // Xoay IP / Lấy proxy lần đầu (gọi NCC)
  const handleRotate = async () => {
    if (!orderKey || rotating) return
    setRotating(true)
    try {
      const res = await axiosAuth.post('/proxies/rotate-ip', { key: orderKey })
      if (res.data?.success) {
        const data = res.data.data
        setPrevIp(pingedIp || localProxy?.real_ip || '') // IP trước khi xoay
        setLocalProxy(data)
        onProxyChange?.(data)
        setPingedIp(data?.real_ip || '') // IP exit mới ngay sau xoay (BE trả kèm)
        setCountdown(Number(res.data.second) || 0)
        toast.info(res.data.message || t('proxyDetailModal.rotated'))
      } else {
        toast.error(res.data?.message || t('proxyDetailModal.rotateFailed'))
      }
    } catch (e: any) {
      const d = e?.response?.data
      // Đang cooldown → BE trả seconds; cập nhật đếm ngược
      if (d?.seconds) setCountdown(Number(d.seconds))
      toast.error(d?.message || t('proxyDetailModal.rotateFailed'))
    } finally {
      setRotating(false)
    }
  }

  // Bật/tắt tự động xoay (+ chọn chu kỳ)
  const saveMode = async (auto: boolean, interval?: number) => {
    if (!orderKey || savingMode) return
    setSavingMode(true)
    try {
      const res = await axiosAuth.post('/proxies/rotation-mode', {
        key: orderKey,
        auto_rotate: auto,
        interval: interval ?? rot?.auto_rotate_interval
      })
      if (res.data?.success) {
        setRot(r => r ? { ...r, auto_rotate: auto, auto_rotate_interval: interval ?? r.auto_rotate_interval } : r)
        if (typeof res.data.second === 'number') setCountdown(res.data.second)
        toast.info(res.data.message || (auto ? t('proxyDetailModal.autoOn') : t('proxyDetailModal.autoOff')))
      } else {
        toast.error(res.data?.message || t('proxyDetailModal.saveFailed'))
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.message || t('proxyDetailModal.saveFailed'))
    } finally {
      setSavingMode(false)
    }
  }

  const proxys = localProxy?.proxys || localProxy
  const proxyValue = localProxy ? extractProxyValue(proxys) : null
  const protocol = (localProxy && (extractProtocol(proxys) || localProxy.protocol?.toUpperCase())) || 'HTTP'
  const intervalOptions = INTERVAL_OPTIONS.filter(v => v >= (rot?.min_interval || 60))

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'
      PaperProps={{ sx: { borderRadius: 3, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' } }}>
      <DialogContent dividers sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 17 }}>{t('proxyDetailModal.title')}</Typography>
          <Button onClick={onClose} disableRipple sx={{ minWidth: 0, color: '#94a3b8' }}><i className='tabler-x' /></Button>
        </Box>

        {/* Proxy value */}
        {proxyValue ? (
          <Box sx={{ mb: 2 }}>
            <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>{protocol} Proxy:</Typography>
            <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'grey.300' }}>
              <div className='flex items-center gap-2'>
                <Typography variant='body1' sx={{ flex: 1, fontFamily: 'monospace', wordBreak: 'break-all', fontSize: '0.9rem' }}>
                  {proxyValue}
                </Typography>
                <Button variant='outlined' size='small' startIcon={<Copy size={14} />}
                  onClick={() => copy(proxyValue, t('proxyDetailModal.copiedProxy', { protocol }))}>{t('proxyDetailModal.copy')}</Button>
              </div>
            </Box>
          </Box>
        ) : (
          <Box sx={{ p: 2.5, mb: 2, bgcolor: '#fffbeb', borderRadius: 2, border: '1px solid #fde68a', textAlign: 'center' }}>
            <Typography variant='body2' sx={{ color: '#92400e' }}>
              {/* SP tự xoay KHÔNG có nút "Lấy proxy" (đã ẩn cùng nút xoay) → không được bảo khách đi bấm
                  một cái nút không tồn tại. Loại này proxy do hệ thống tự giao, khách chỉ cần đợi. */}
              {rot?.self_rotating
                ? <>{t('proxyDetailModal.preparing')}</>
                : <>{t('proxyDetailModal.noProxyBefore')}<strong>"{t('proxyDetailModal.getProxy')}"</strong>{t('proxyDetailModal.noProxyAfter')}</>}
            </Typography>
          </Box>
        )}

        {/* IP thật ra internet (exit) — đổi mỗi lần xoay; proxy kết nối là cổng cố định.
            Ping trực tiếp qua proxy để lấy IP đang dùng THẬT (kể cả khi tự xoay định kỳ). */}
        {/* Với SP tự xoay, IP hiện tại là thứ DUY NHẤT khách còn xem được (nút xoay đã ẩn) →
            phải hiện khối này cả khi ping lỗi, nếu không nút ↻ nằm bên trong sẽ biến mất luôn
            và khách hết đường thử lại. SP thường giữ nguyên: chỉ hiện khi đã có IP. */}
        {(pingedIp || localProxy?.real_ip || rot?.self_rotating) && (
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant='body2' color='text.secondary'>{t('proxyDetailModal.currentIp')}</Typography>
              <Typography sx={{ fontFamily: 'monospace', fontWeight: 600, color: (pingedIp || localProxy?.real_ip) ? '#059669' : '#94a3b8', fontSize: '0.9rem' }}>
                {pinging ? t('proxyDetailModal.fetching') : (pingedIp || localProxy?.real_ip || t('proxyDetailModal.notFetched'))}
              </Typography>
              <Button variant='text' size='small' sx={{ minWidth: 0, px: 0.5 }} disabled={pinging}
                onClick={() => pingIp()} title={t('proxyDetailModal.refreshIp')}>
                <RefreshCw size={13} />
              </Button>
              {(pingedIp || localProxy?.real_ip) && (
                <Button variant='text' size='small' startIcon={<Copy size={13} />} sx={{ minWidth: 0 }}
                  onClick={() => copy(pingedIp || localProxy?.real_ip, t('proxyDetailModal.copiedIp'))} />
              )}
            </Box>
            {prevIp && (pingedIp || localProxy?.real_ip) && prevIp !== (pingedIp || localProxy?.real_ip) && (
              <Typography sx={{ fontSize: 11, color: '#94a3b8', mt: 0.25, fontFamily: 'monospace' }}>
                {t('proxyDetailModal.justChanged')} <span style={{ textDecoration: 'line-through' }}>{prevIp}</span> → <span style={{ color: '#059669', fontWeight: 700 }}>{pingedIp || localProxy?.real_ip}</span>
              </Typography>
            )}
          </Box>
        )}

        {/* Panel chế độ xoay — hiện khi có orderKey. Nút xoay tay hiện KỂ CẢ khi chưa load được cấu hình (BE lỗi/chưa deploy). */}
        {orderKey && (
          <>
            <Divider sx={{ my: 2 }} />

            {/* Nút xoay tay — ẩn khi auto bật (auto tự đổi, hiện đếm ngược riêng bên dưới); ẩn khi SP tắt allow_manual */}
            {(!rot || (rot.allow_manual && !rot.auto_rotate)) && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.5 }}>
                <Button variant='contained' color='primary' disableElevation
                  startIcon={rotating ? <CircularProgress size={16} color='inherit' /> : <RefreshCw size={16} />}
                  disabled={rotating || countdown > 0}
                  onClick={handleRotate}
                  sx={{ px: 3.5, py: 1, fontWeight: 700, fontSize: 14, borderRadius: 2, textTransform: 'none', minWidth: 190 }}>
                  {rotating ? t('proxyDetailModal.rotating')
                    : countdown > 0 ? t('proxyDetailModal.canRotateIn', { seconds: countdown })
                    : proxyValue ? t('proxyDetailModal.rotateNow') : t('proxyDetailModal.getProxy')}
                </Button>
              </Box>
            )}

            {/* Sản phẩm tự đổi IP: nút xoay tay + khối tự động đã tự ẩn (allow_manual/allow_auto=false),
                thay bằng ĐÚNG MỘT DÒNG nói IP đổi thế nào — mỗi đơn một khác vì khách tự chọn nhịp lúc mua.
                Luôn hiện, kể cả khi chưa đọc được nhịp, để chỗ này không trống trơn sau khi 2 nút biến mất. */}
            {rot?.self_rotating && (
              <Box sx={{ p: 1.25, bgcolor: '#f8fafc', borderRadius: 1.5, border: '1px solid #e2e8f0', textAlign: 'center' }}>
                <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#059669' }}>
                  {rot.rotation_note || t('proxyDetailModal.noOnDemandRotate')}
                </Typography>
              </Box>
            )}

            {/* Đang tải cấu hình tự động (chưa biết allow_auto/min) */}
            {loadingRot && !rot && (
              <Typography sx={{ fontSize: 11, color: '#94a3b8', textAlign: 'center' }}>{t('proxyDetailModal.loadingConfig')}</Typography>
            )}

            {/* Toggle tự động xoay — chỉ hiện khi đã load được cấu hình SP (cần min/interval) */}
            {rot?.allow_auto && (
              <Box sx={{ p: 1.5, bgcolor: '#f8fafc', borderRadius: 1.5, border: '1px solid #e2e8f0' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Zap size={15} color='#f59e0b' />
                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{t('proxyDetailModal.autoRotate')}</Typography>
                  </Box>
                  <Switch size='small' color='warning' checked={rot.auto_rotate} disabled={savingMode}
                    onChange={e => saveMode(e.target.checked)} />
                </Box>
                {rot.auto_rotate && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                    <Typography sx={{ fontSize: 12, color: '#64748b' }}>{t('proxyDetailModal.cycle')}</Typography>
                    <TextField select size='small' value={rot.auto_rotate_interval} disabled={savingMode}
                      onChange={e => saveMode(true, Number(e.target.value))} sx={{ minWidth: 120 }}>
                      {intervalOptions.map(v => <MenuItem key={v} value={v}>{intervalLabel(t, v)}</MenuItem>)}
                    </TextField>
                  </Box>
                )}
                {rot.auto_rotate ? (
                  <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                    <RefreshCw size={13} color='#059669' />
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#059669' }}>
                      {countdown > 0 ? t('proxyDetailModal.nextIpIn', { time: fmtCountdown(t, countdown) }) : t('proxyDetailModal.changingIp')}
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: '#94a3b8' }}>{t('proxyDetailModal.autoEvery', { interval: fmtInterval(t, rot.auto_rotate_interval) })}</Typography>
                  </Box>
                ) : (
                  <Typography sx={{ fontSize: 11, color: '#94a3b8', mt: 0.75 }}>
                    {t('proxyDetailModal.enableHint', { interval: fmtInterval(t, rot.min_interval) })}
                  </Typography>
                )}
              </Box>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default ProxyDetailModal
