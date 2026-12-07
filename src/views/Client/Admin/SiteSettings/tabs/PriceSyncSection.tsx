'use client'

import React, { useEffect, useState } from 'react'

import { Alert, FormControlLabel, Switch } from '@mui/material'
import { toast } from 'react-toastify'

import useAxiosAuth from '@/hocs/useAxiosAuth'

import { sectionDescSx, sectionTitleSx } from './shared'

type CauHinh = {
  is_child: boolean
  enabled: boolean
  rate: { rate: number; at: string | null } | null
  mapped: number | null
}

/**
 * Công tắc đồng bộ giá tự động — mặc định TẮT, cần thì bật. Mỗi site chỉ thấy công tắc của mình:
 *  - site mẹ: quy đổi giá vốn sản phẩm bán bằng USD theo tỷ giá Vietcombank (6 tiếng/lần)
 *  - site con: cập nhật giá nhập theo site mẹ (mỗi giờ)
 * Cả hai CHỈ sửa giá vốn/giá nhập, không đụng giá bán. Bật/tắt lưu ngay, không cần nút Lưu.
 */
const PriceSyncSection = () => {
  const axiosAuth = useAxiosAuth()

  const [cauHinh, setCauHinh] = useState<CauHinh | null>(null)
  const [dangLuu, setDangLuu] = useState(false)

  useEffect(() => {
    axiosAuth
      .get('/admin/price-sync-settings')
      .then(res => setCauHinh(res?.data?.data ?? null))
      .catch(() => toast.error('Không tải được cấu hình đồng bộ giá'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!cauHinh) return null

  const doi = async (bat: boolean) => {
    setDangLuu(true)

    try {
      const res = await axiosAuth.post('/admin/price-sync-settings', { enabled: bat })

      setCauHinh(prev => (prev ? { ...prev, enabled: bat } : prev))
      toast.success(res?.data?.message || 'Đã lưu')
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Lưu không thành công')
    } finally {
      setDangLuu(false)
    }
  }

  const tieuDe = cauHinh.is_child ? 'Đồng bộ giá nhập từ site mẹ' : 'Quy đổi giá vốn theo tỷ giá USD'

  const moTa = cauHinh.is_child
    ? 'Mỗi giờ lấy giá nhập mới từ site mẹ và cập nhật giá gốc của sản phẩm đã nhập. Giá bán giữ nguyên — giá nhập thay đổi hoặc vượt giá bán sẽ báo Telegram.'
    : 'Mỗi 6 tiếng lấy tỷ giá USD Vietcombank, tính lại giá vốn các sản phẩm nhà cung cấp bán bằng USD. Giá bán giữ nguyên — giá vốn thay đổi hoặc vượt giá bán sẽ báo Telegram.'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <h6 style={sectionTitleSx}>{tieuDe}</h6>
        <p style={sectionDescSx}>{moTa}</p>
      </div>

      <FormControlLabel
        control={<Switch checked={cauHinh.enabled} disabled={dangLuu} onChange={e => doi(e.target.checked)} />}
        label={<span style={{ fontSize: 13 }}>{cauHinh.enabled ? 'Đang bật' : 'Đang tắt'}</span>}
      />

      {!cauHinh.is_child && (
        <p style={{ ...sectionDescSx, margin: 0 }}>
          Áp dụng cho {cauHinh.mapped ?? 0} sản phẩm đã khai giá USD.
          {cauHinh.rate && (
            <>
              {' '}
              Tỷ giá lần gần nhất: <strong>{cauHinh.rate.rate.toLocaleString('vi-VN')}đ</strong>
              {cauHinh.rate.at ? ` (${cauHinh.rate.at})` : ''}.
            </>
          )}
        </p>
      )}

      {cauHinh.enabled && cauHinh.is_child && (
        <Alert severity='info' sx={{ fontSize: 13 }}>
          Giá bán không tự đổi — khi nhận báo &quot;đang lỗ&quot; thì vào sản phẩm sửa giá bán.
        </Alert>
      )}
    </div>
  )
}

export default PriceSyncSection
