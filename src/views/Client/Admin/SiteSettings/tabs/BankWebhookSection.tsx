'use client'

import React from 'react'

import { Alert, Button, TextField } from '@mui/material'
import { Copy, RefreshCw } from 'lucide-react'
import { toast } from 'react-toastify'

import { sectionDescSx, sectionTitleSx } from './shared'

interface Props {
  token: string
  setToken: (v: string) => void
}

/** Mẫu thân app chuyển tiếp phải gửi — biến {{...}} do app tự thay. */
const MAU_BODY = `{
  "Reference": "{{sothamchieu}}",
  "Amount": "{{sotienghico}}",
  "Description": "{{mota}}",
  "TransactionDate": "{{ngaygiaodich}}"
}`

const taoToken = () => {
  const bytes = new Uint8Array(24)

  crypto.getRandomValues(bytes)

  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

const chep = (text: string) => {
  navigator.clipboard
    .writeText(text)
    .then(() => toast.success('Đã chép'))
    .catch(() => toast.error('Không chép được — bôi đen rồi chép tay'))
}

/**
 * Webhook ngân hàng dạng mẫu (`POST /api/webhook/bank/{token}`): app chuyển tiếp biến động số dư gửi
 * {Reference, Amount, Description, TransactionDate} → hệ thống cộng tiền như Pay2s.
 * Token nằm ở cuối URL nên URL chính là mật khẩu — không chia sẻ. Lưu cùng nút "Lưu cấu hình" trên cùng.
 */
const BankWebhookSection = ({ token, setToken }: Props) => {
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '')
  const url = token ? `${apiUrl}/webhook/bank/${token}` : ''

  return (
    <>
      <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 20 }}>
        <h6 style={sectionTitleSx}>Webhook ngân hàng (app chuyển tiếp)</h6>
        <p style={sectionDescSx}>
          Cho app/dịch vụ chuyển tiếp biến động số dư gửi giao dịch về hệ thống — khớp nội dung chuyển khoản + số tiền
          với lệnh nạp đang chờ thì tự cộng tiền như Pay2s. Giao dịch không khớp vẫn lưu ở &quot;Giao dịch ngân
          hàng&quot; để gán tay. Chỉ cộng tiền khi ở mục &quot;Nhận giao dịch chuyển khoản từ&quot; phía trên chọn{' '}
          <strong>Auto bank</strong>.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <TextField
          size='small'
          label='Webhook Token'
          value={token}
          onChange={e => setToken(e.target.value.trim())}
          placeholder='bấm "Tạo token" hoặc tự nhập (tối thiểu 16 ký tự)'
          fullWidth
          error={token.length > 0 && token.length < 16}
          helperText={token.length > 0 && token.length < 16 ? 'Tối thiểu 16 ký tự' : 'Chưa có token = webhook đóng (từ chối mọi yêu cầu)'}
        />
        <Button
          size='small'
          variant='outlined'
          onClick={() => setToken(taoToken())}
          startIcon={<RefreshCw size={14} />}
          sx={{ textTransform: 'none', fontSize: '13px', whiteSpace: 'nowrap', height: 40 }}
        >
          Tạo token
        </Button>
      </div>

      {url && (
        <>
          <TextField
            size='small'
            label='URL webhook (dán vào app chuyển tiếp, phương thức POST, JSON)'
            value={url}
            fullWidth
            InputProps={{
              readOnly: true,
              endAdornment: (
                <Button size='small' onClick={() => chep(url)} startIcon={<Copy size={14} />} sx={{ textTransform: 'none' }}>
                  Chép
                </Button>
              )
            }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: '#64748b' }}>Mẫu nội dung gửi (Body)</span>
              <Button size='small' onClick={() => chep(MAU_BODY)} startIcon={<Copy size={14} />} sx={{ textTransform: 'none' }}>
                Chép mẫu
              </Button>
            </div>
            <pre
              style={{
                margin: 0,
                padding: '8px 10px',
                fontSize: 12,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 6,
                overflowX: 'auto'
              }}
            >
              {MAU_BODY}
            </pre>
          </div>
          <Alert severity='warning' sx={{ fontSize: 13 }}>
            URL chứa token — ai có URL là gửi được giao dịch giả. Đổi token xong nhớ bấm &quot;Lưu cấu hình&quot; và
            cập nhật lại URL trong app.
          </Alert>
        </>
      )}
    </>
  )
}

export default BankWebhookSection
