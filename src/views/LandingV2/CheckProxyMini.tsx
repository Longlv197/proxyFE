'use client'

import { useState, type FormEvent } from 'react'

import Link from 'next/link'

import { useProxyCheck, type ProxyCheckResult } from '@/hooks/apis/useProxyCheck'

import type { LandingDict, LandingLang } from './i18n'

// Kiểm tra 1 proxy ngay trên landing. Dùng chung API với trang /check-proxy (POST /proxy/check-batch).
// ⚠️ API đó nằm trong nhóm auth:api (BE) → khách chưa đăng nhập bấm "Kiểm tra" thì mở hộp đăng nhập,
// proxy đã dán vẫn giữ trong ô (component không bị tháo khi mở modal).
type Props = {
  t: LandingDict['check']
  lang: LandingLang
  authed: boolean
  onNeedLogin: () => void
  bulkHref: string
}

export default function CheckProxyMini({ t, lang, authed, onNeedLogin, bulkHref }: Props) {
  const { checkAll } = useProxyCheck()
  const [proxy, setProxy] = useState('')
  const [protocol, setProtocol] = useState<'http' | 'socks5'>('http')
  const [loading, setLoading] = useState(false)
  const [res, setRes] = useState<ProxyCheckResult | null>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const value = proxy.trim()

    if (!value || loading) return

    if (!authed) {
      onNeedLogin()

      return
    }

    setLoading(true)
    setRes(null)

    try {
      const [r] = await checkAll([{ id: 0, proxy: value, protocol }])

      setRes(r ?? null)
    } finally {
      setLoading(false)
    }
  }

  const ok = res?.status === 'success'

  // Thông báo lỗi từ BE là tiếng Việt → bản en dùng câu chung.
  const failMsg = lang === 'vi' ? res?.message || t.failGeneric : t.failGeneric

  return (
    <form className='lp-chk' onSubmit={onSubmit}>
      <label className='lp-chk-label' htmlFor='lp-chk-input'>
        {t.label}
      </label>
      <div className='lp-chk-row'>
        <input
          id='lp-chk-input'
          className='lp-chk-input lp-mono'
          value={proxy}
          onChange={e => setProxy(e.target.value)}
          placeholder={t.placeholder}
          autoComplete='off'
          spellCheck={false}
          inputMode='url'
        />
        <div className='lp-chk-seg' role='radiogroup' aria-label={t.protocol}>
          {(['http', 'socks5'] as const).map(v => (
            <button
              key={v}
              type='button'
              role='radio'
              aria-checked={protocol === v}
              className={protocol === v ? 'lp-on' : undefined}
              onClick={() => setProtocol(v)}
            >
              {v === 'http' ? 'HTTP' : 'SOCKS5'}
            </button>
          ))}
        </div>
      </div>

      <button type='submit' className='lp-btn lp-btn-primary lp-chk-btn' disabled={loading || !proxy.trim()}>
        {loading ? t.checking : authed ? t.btn : t.loginBtn}
      </button>
      {!authed && <p className='lp-chk-hint'>{t.loginHint}</p>}

      <div className='lp-chk-out' aria-live='polite'>
        {res && (
          <div className={`lp-chk-res ${ok ? 'lp-ok' : 'lp-bad'}`}>
            <b className='lp-chk-status'>
              <i aria-hidden />
              {ok ? t.ok : t.fail}
            </b>
            {ok ? (
              <dl>
                <div>
                  <dt>{t.exitIp}</dt>
                  <dd className='lp-mono'>{res.exit_ip || '—'}</dd>
                </div>
                <div>
                  <dt>{t.latency}</dt>
                  <dd className='lp-mono'>{res.latency_ms} ms</dd>
                </div>
                {res.format && (
                  <div>
                    <dt>{t.format}</dt>
                    <dd className='lp-mono'>{res.format}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p>{failMsg}</p>
            )}
          </div>
        )}
      </div>

      <Link href={bulkHref} className='lp-chk-bulk'>
        {t.bulk} →
      </Link>
    </form>
  )
}
