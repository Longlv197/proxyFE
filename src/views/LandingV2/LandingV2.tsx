'use client'

// Landing page v2 (bản 9proxy-style, port từ landing-page-v3.html).
// Đứng riêng: KHÔNG dùng Header/Footer của landing cũ. CSS scoped dưới .lp2 (landing-v2.css).
// Tên/logo lấy từ useBranding(), màu brand lấy từ CSS var --primary-color.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import Link from 'next/link'

import { useSession } from 'next-auth/react'

import { useBranding } from '@/app/contexts/BrandingContext'
import { useModalContext } from '@/app/contexts/ModalContext'
import AuthModal from '@/components/modals/AuthModal'
import { useTienTe } from '@/app/contexts/TienTeContext'
import { useProxyRotatingPlans, useProxyStaticPlans } from '@/hooks/apis/useProxyPlans'

import { BUY_PATH, COMPARE, FAQ, PRICE_UNIT, PRODUCTS, TOOLS, USE_CASES, type ProductKey } from './data'
import {
  authLabel,
  countriesLabel,
  daysLabel,
  kindsLabel,
  protocolsLabel,
  summarize,
  type GroupSummary
} from './pricing'
import WorldMap from './WorldMap'

import './landing-v2.css'

// Font tải lúc chạy qua <link> (React 19 tự đưa lên <head>), KHÔNG dùng next/font/google:
// next/font tải font lúc build/dev — mạng chặn fonts.gstatic.com là Turbopack báo lỗi
// "NextFontGoogleFontFileReplacer ... failed" và page không lên. Mất mạng thì chỉ rơi về font hệ thống.
const FONT_CSS =
  'https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap'

/* ---------- Icons ---------- */
const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true
}

const IconArrow = () => (
  <svg {...svgProps} strokeWidth={2.2}>
    <path d='M5 12h14M13 6l6 6-6 6' />
  </svg>
)

const IconCheck = () => (
  <svg viewBox='0 0 24 24' aria-hidden>
    <circle cx='12' cy='12' r='10' fill='currentColor' opacity='.14' />
    <path
      d='M8 12.5l2.5 2.5L16 9.5'
      fill='none'
      stroke='currentColor'
      strokeWidth='2.2'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
)

const PRODUCT_ICONS: Record<string, ReactNode> = {
  server: (
    <svg {...svgProps}>
      <rect x='3' y='4' width='18' height='7' rx='2' />
      <rect x='3' y='13' width='18' height='7' rx='2' />
      <path d='M7 7.5h.01M7 16.5h.01' />
    </svg>
  ),
  rotate: (
    <svg {...svgProps}>
      <path d='M21 12a9 9 0 1 1-2.6-6.4' />
      <path d='M21 3v6h-6' />
    </svg>
  ),
  home: (
    <svg {...svgProps}>
      <path d='M3 10.5L12 4l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z' />
      <path d='M9 21v-6h6v6' />
    </svg>
  ),
  db: (
    <svg {...svgProps}>
      <ellipse cx='12' cy='5' rx='8' ry='3' />
      <path d='M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5' />
      <path d='M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3' />
    </svg>
  )
}

// Logo giống landing cũ (MainHeader): máy tính (≥1200px) hiện logo đầy đủ, nhỏ hơn hiện logo icon.
// Không có icon → logo đầy đủ thu nhỏ. Không có logo nào → ký hiệu mặc định + tên site.
// Logo đặt trên nền sáng (.lp-logo) vì logo đầy đủ có chữ tối, nav/footer landing này nền tối.
const BrandLogo = ({ logo, logoIcon, name }: { logo: string; logoIcon: string; name: string }) => {
  if (!logo && !logoIcon) {
    return (
      <>
        <span className='lp-brand-mark' aria-hidden>
          <svg
            viewBox='0 0 24 24'
            fill='none'
            stroke='#fff'
            strokeWidth='2.4'
            strokeLinecap='round'
            strokeLinejoin='round'
          >
            <circle cx='12' cy='12' r='3' />
            <path d='M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1' />
          </svg>
        </span>
        {name}
      </>
    )
  }

  return (
    <>
      {/* eslint-disable @next/next/no-img-element */}
      {logoIcon && <img className={`lp-logo-icon${logo ? '' : ' lp-always'}`} src={logoIcon} alt={name} />}
      {logo && <img className={`lp-logo-full${logoIcon ? '' : ' lp-always'}`} src={logo} alt={name} />}
      {/* eslint-enable @next/next/no-img-element */}
    </>
  )
}

/* ---------- Tabs (ARIA, phím mũi tên) ---------- */
function useTabKeys<T extends string>(keys: T[], setActive: (k: T) => void, prefix: string) {
  return (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const d = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key]

    if (!d) return
    e.preventDefault()
    const next = keys[(i + d + keys.length) % keys.length]

    setActive(next)
    document.getElementById(`${prefix}-${next}`)?.focus()
  }
}

const FEATURES = [
  { key: 'dash', title: 'Dashboard quản lý', sub: 'Xem trạng thái và hạn của từng proxy' },
  { key: 'api', title: 'API mua & xoay', sub: 'Tích hợp vào tool bằng API key', badge: 'API' },
  { key: 'rotate', title: 'Xoay IP tự động', sub: 'Đặt chu kỳ, hệ thống tự đổi IP' },
  { key: 'renew', title: 'Gia hạn & hoàn tiền', sub: 'Gia hạn hàng loạt, hoàn tiền tự động' }
] as const

type FeatureKey = (typeof FEATURES)[number]['key']

const NAV = [
  { href: '#products', label: 'Proxy tĩnh' },
  { href: '#products', label: 'Residential', tab: 'res-ip' as ProductKey },
  { href: '#how', label: 'Cách mua' },
  { href: '#locations', label: 'Vị trí' },
  { href: '#features', label: 'API' },
  { href: '#reseller', label: 'Đại lý', parentOnly: true },
  { href: '#faq', label: 'Hỏi đáp' }
]

export default function LandingV2({ lang }: { lang: string }) {
  const { name, logo, logoIcon, isChild } = useBranding()
  const { openAuthModal } = useModalContext()
  const { status } = useSession()
  const authed = status === 'authenticated'

  const [prod, setProd] = useState<ProductKey>('static')
  const [feat, setFeat] = useState<FeatureKey>('dash')
  const [navOpen, setNavOpen] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [rot, setRot] = useState({ ip: '171.244.62.9:3128', n: 146, fade: false })

  const navToggleRef = useRef<HTMLButtonElement>(null)

  const p = (path: string) => `/${lang}${path}`
  const brandName = name || 'Proxy'
  const navItems = NAV.filter(n => !(n.parentOnly && isChild))

  // Giá thật: cùng API + cache với trang mua (/proxy-tinh, /proxy-xoay)
  const { hien } = useTienTe()
  const staticQ = useProxyStaticPlans()
  const rotateQ = useProxyRotatingPlans()
  const priceReady = staticQ.isSuccess && rotateQ.isSuccess
  const priceFailed = staticQ.isError || rotateQ.isError

  const summary = useMemo(
    () => (priceReady ? summarize([...(staticQ.data ?? []), ...(rotateQ.data ?? [])]) : {}),
    [priceReady, staticQ.data, rotateQ.data]
  )

  // Nhóm không có gói nào đang bán (vd site con không bán GB) → ẩn tab + cột so sánh.
  // API trả rỗng hết (chưa cấu hình sản phẩm) → vẫn hiện đủ 4 nhóm, giá ghi "Xem giá trong trang mua".
  const available = PRODUCTS.filter(x => summary[x.key])
  const noPrices = priceFailed || (priceReady && available.length === 0)
  const products = priceReady && available.length ? available : PRODUCTS
  const cur = products.some(x => x.key === prod) ? prod : (products[0]?.key ?? 'static')
  const dash = noPrices ? '—' : '…'

  /** "từ 2.000 đ / IP / ngày" — đang tải thì "Đang tải giá…", lỗi thì gợi ý xem trang mua. */
  const fromText = (key: ProductKey) => {
    const g = summary[key]

    if (g) return `từ ${hien(g.min)} ${PRICE_UNIT[key]}`

    return noPrices ? 'Xem giá trong trang mua' : 'Đang tải giá…'
  }

  const specsOf = (key: ProductKey, g?: GroupSummary): [string, string][] =>
    g
      ? [
          ['Giao thức', protocolsLabel(g)],
          ['Xác thực', authLabel(g)],
          [key === 'res-gb' ? 'Hạn dùng' : 'Thời hạn', daysLabel(g)],
          ['Vị trí', countriesLabel(g)]
        ]
      : []

  const onProdKey = useTabKeys(
    products.map(x => x.key),
    setProd,
    'lp-prt'
  )

  const onFeatKey = useTabKeys(FEATURES.map(x => x.key) as FeatureKey[], setFeat, 'lp-ft')

  const start = useCallback(() => openAuthModal('register'), [openAuthModal])

  // Scroll-to-top
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600)

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Esc đóng menu mobile
  useEffect(() => {
    if (!navOpen) return

    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNavOpen(false)
        navToggleRef.current?.focus()
      }
    }

    document.addEventListener('keydown', onKey)

    return () => document.removeEventListener('keydown', onKey)
  }, [navOpen])

  // Dòng IP xoay minh hoạ ở hero
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let t: ReturnType<typeof setTimeout>

    const id = setInterval(() => {
      setRot(r => ({ ...r, fade: true }))
      t = setTimeout(() => {
        setRot(r => ({
          ip: `171.244.${10 + Math.floor(Math.random() * 90)}.${2 + Math.floor(Math.random() * 250)}:3128`,
          n: r.n + 1,
          fade: false
        }))
      }, 220)
    }, 3500)

    return () => {
      clearInterval(id)
      clearTimeout(t)
    }
  }, [])

  const scrollTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  const accountBtn = authed ? (
    <Link href={p('/home')} className='lp-btn lp-btn-blue'>
      Vào trang quản lý
    </Link>
  ) : (
    <button type='button' className='lp-btn lp-btn-blue' onClick={start}>
      Bắt đầu
    </button>
  )

  const navLink = (n: (typeof NAV)[number], onClick?: () => void) => (
    <a
      href={n.href}
      onClick={() => {
        if (n.tab) setProd(n.tab)
        onClick?.()
      }}
    >
      {n.label}
    </a>
  )

  return (
    <div className='lp2'>
      <link rel='preconnect' href='https://fonts.googleapis.com' />
      <link rel='preconnect' href='https://fonts.gstatic.com' crossOrigin='' />
      <link rel='stylesheet' href={FONT_CSS} precedence='default' />
      {/* Landing cần cuộn tự nhiên — globals.css giới hạn html/body = viewport (giống layout landing cũ) */}
      <style
        dangerouslySetInnerHTML={{
          __html: `html, html body { height: auto !important; block-size: auto !important; min-block-size: auto !important; overflow-y: auto !important; }
html body { flex: none !important; display: block !important; }
html body .main { background: none !important; display: block !important; height: auto !important; block-size: auto !important; flex: none !important; }`
        }}
      />

      {/* NAV */}
      <header className='lp-nav'>
        <div className='lp-wrap lp-nav-in'>
          <Link href={p('/landing-v2')} className='lp-brand' aria-label={`${brandName} trang chủ`}>
            <BrandLogo logo={logo} logoIcon={logoIcon} name={brandName} />
          </Link>
          <ul className='lp-menu'>
            {navItems.map(n => (
              <li key={n.label}>{navLink(n)}</li>
            ))}
          </ul>
          <div className='lp-nav-right'>
            {!authed && (
              <button type='button' className='lp-btn lp-btn-glass lp-nav-login' onClick={() => openAuthModal('login')}>
                Đăng nhập
              </button>
            )}
            {accountBtn}
            <button
              ref={navToggleRef}
              type='button'
              className='lp-nav-toggle'
              aria-expanded={navOpen}
              aria-controls='lp-mnav'
              aria-label={navOpen ? 'Đóng menu' : 'Mở menu'}
              onClick={() => setNavOpen(v => !v)}
            >
              <svg
                className='lp-bars'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                aria-hidden
              >
                <path d='M4 7h16M4 12h16M4 17h16' />
              </svg>
              <svg
                className='lp-x'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                aria-hidden
              >
                <path d='M6 6l12 12M18 6L6 18' />
              </svg>
            </button>
          </div>
        </div>
        <nav className='lp-mnav lp-wrap' id='lp-mnav' aria-label='Menu di động' hidden={!navOpen}>
          <ul>
            {navItems.map(n => (
              <li key={n.label}>{navLink(n, () => setNavOpen(false))}</li>
            ))}
          </ul>
          <div className='lp-btns'>
            {authed ? (
              <Link href={p('/home')} className='lp-btn lp-btn-blue' style={{ gridColumn: 'span 2' }}>
                Vào trang quản lý
              </Link>
            ) : (
              <>
                <button
                  type='button'
                  className='lp-btn lp-btn-glass'
                  onClick={() => {
                    setNavOpen(false)
                    openAuthModal('login')
                  }}
                >
                  Đăng nhập
                </button>
                <button
                  type='button'
                  className='lp-btn lp-btn-blue'
                  onClick={() => {
                    setNavOpen(false)
                    start()
                  }}
                >
                  Bắt đầu
                </button>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        {/* HERO */}
        <section className='lp-hero'>
          <div className='lp-wrap'>
            <div className='lp-hero-in'>
              <div>
                <span className='lp-tag'>
                  <i>MỚI</i> Xoay IP tự động theo lịch cho mọi đơn hàng
                </span>
                <h1>
                  Proxy tĩnh &amp; proxy xoay <em>cho người làm MMO</em>
                </h1>
                <p className='lp-hero-sub'>
                  IPv4, IPv6 và Residential tại Việt Nam và nhiều quốc gia khác. Nạp tiền tự động, nhận proxy ngay, gia
                  hạn giữ nguyên IP.
                </p>
                <div className='lp-hero-cta'>
                  <Link href={p(BUY_PATH.static)} className='lp-btn lp-btn-blue lp-btn-lg'>
                    Mua proxy ngay <IconArrow />
                  </Link>
                  <a href='#products' className='lp-btn lp-btn-glass lp-btn-lg'>
                    Xem sản phẩm
                  </a>
                </div>
                <div className='lp-from'>
                  <svg {...svgProps}>
                    <path d='M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21 8H6' />
                    <circle cx='10' cy='20' r='1' />
                    <circle cx='18' cy='20' r='1' />
                  </svg>
                  <span>
                    {summary.static || summary['res-gb'] ? (
                      <>
                        {summary.static && (
                          <>
                            Proxy tĩnh từ <b>{hien(summary.static.min)}</b> {PRICE_UNIT.static}
                          </>
                        )}
                        {summary.static && summary['res-gb'] && ' · '}
                        {summary['res-gb'] && (
                          <>
                            Residential từ <b>{hien(summary['res-gb'].min)}</b> {PRICE_UNIT['res-gb']}
                          </>
                        )}
                      </>
                    ) : (
                      'Nạp tiền tự động, proxy giao ngay sau khi thanh toán'
                    )}
                  </span>
                </div>
              </div>

              <div className='lp-mock' aria-label='Minh hoạ bảng quản lý proxy'>
                <div className='lp-mock-head'>
                  <div>
                    <b>Proxy của tôi</b>
                    <br />
                    <small>Dashboard · 4 proxy đang chạy</small>
                  </div>
                  <span className='lp-live'>
                    <span className='lp-dot' aria-hidden />
                    Hoạt động
                  </span>
                </div>
                <div className='lp-mock-scroll'>
                  <table className='lp-mock-table'>
                    <thead>
                      <tr>
                        <th>IP:Port</th>
                        <th>Loại</th>
                        <th>Vị trí</th>
                        <th>Hết hạn</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className='lp-ip'>103.82.24.117:8080</td>
                        <td>
                          <span className='lp-pill lp-s'>Tĩnh</span>
                        </td>
                        <td>Hà Nội</td>
                        <td>31/12</td>
                      </tr>
                      <tr>
                        <td className='lp-ip' style={{ opacity: rot.fade ? 0 : 1, transition: 'opacity .22s' }}>
                          {rot.ip}
                        </td>
                        <td>
                          <span className='lp-pill lp-r'>Xoay 10p</span>
                        </td>
                        <td>TP.HCM</td>
                        <td>05/01</td>
                      </tr>
                      <tr>
                        <td className='lp-ip'>2405:4802:1a::7f:1080</td>
                        <td>
                          <span className='lp-pill lp-s'>IPv6</span>
                        </td>
                        <td>Việt Nam</td>
                        <td>20/12</td>
                      </tr>
                      <tr>
                        <td className='lp-ip'>45.119.84.201:8080</td>
                        <td>
                          <span className='lp-pill lp-s'>Tĩnh</span>
                        </td>
                        <td>Singapore</td>
                        <td>28/12</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className='lp-mock-foot'>
                  <div>
                    <small>Số dư</small>
                    <b>1.250.000đ</b>
                  </div>
                  <div>
                    <small>Lần xoay hôm nay</small>
                    <b>{rot.n}</b>
                  </div>
                  <div>
                    <small>Trạng thái</small>
                    <b className='lp-ok'>OK</b>
                  </div>
                </div>
              </div>
            </div>

            {/* TODO: số liệu mẫu — thay bằng số thật */}
            <div className='lp-stats'>
              <div className='lp-stat'>
                <b>50.000+</b>
                <span>Proxy đã cấp phát</span>
              </div>
              <div className='lp-stat'>
                <b>99,8%</b>
                <span>Uptime trung bình</span>
              </div>
              <div className='lp-stat'>
                <b>30+</b>
                <span>Quốc gia có IP</span>
              </div>
              <div className='lp-stat'>
                <b>24/7</b>
                <span>Hỗ trợ qua ticket</span>
              </div>
            </div>
          </div>
        </section>

        {/* PRODUCTS */}
        <section className='lp-sec' id='products'>
          <div className='lp-wrap'>
            <div className='lp-head'>
              <span className='lp-kicker'>Sản phẩm</span>
              <h2>Bốn loại proxy, chọn theo cách bạn dùng</h2>
              <p>
                Proxy tĩnh giữ một IP cố định. Proxy xoay và Residential đổi IP liên tục. Không chắc nên chọn loại nào?
                Xem bảng so sánh bên dưới.
              </p>
            </div>

            <div className='lp-prt' role='tablist' aria-label='Loại proxy'>
              {products.map((x, i) => (
                <button
                  key={x.key}
                  type='button'
                  className='lp-prt-tab'
                  role='tab'
                  id={`lp-prt-${x.key}`}
                  aria-controls={`lp-prp-${x.key}`}
                  aria-selected={cur === x.key}
                  tabIndex={cur === x.key ? 0 : -1}
                  onClick={() => setProd(x.key)}
                  onKeyDown={e => onProdKey(e, i)}
                >
                  <span className='lp-prt-ico'>{PRODUCT_ICONS[x.icon]}</span>
                  <span className='lp-prt-txt'>
                    <b>
                      {x.name} {x.badge && <em className={`lp-${x.badge.kind}`}>{x.badge.text}</em>}
                    </b>
                    <small>{fromText(x.key)}</small>
                  </span>
                </button>
              ))}
            </div>

            {products.map(x => {
              const g = summary[x.key]
              const checks = g?.unlimited && x.key !== 'res-gb' ? [...x.checks, 'Băng thông không giới hạn'] : x.checks
              const types = g ? [...kindsLabel(g), ...g.ipVersions.map(v => (v === 'ipv6' ? 'IPv6' : 'IPv4'))] : []

              return (
                <div
                  key={x.key}
                  className='lp-prp'
                  role='tabpanel'
                  id={`lp-prp-${x.key}`}
                  aria-labelledby={`lp-prt-${x.key}`}
                  hidden={cur !== x.key}
                >
                  <div className='lp-prp-main'>
                    <div className='lp-types'>
                      {types.map(t => (
                        <span key={t}>{t}</span>
                      ))}
                    </div>
                    <h3>{x.name}</h3>
                    <p>{x.desc}</p>
                    <ul className='lp-checks'>
                      {checks.map(c => (
                        <li key={c}>
                          <IconCheck />
                          {c}
                        </li>
                      ))}
                    </ul>
                    <div className='lp-uses'>
                      <b>Phù hợp:</b> {x.uses}
                    </div>
                  </div>
                  <aside className='lp-prp-side'>
                    <small>Chỉ từ</small>
                    <div className='lp-prp-price'>
                      {g ? hien(g.min) : dash} <span>{PRICE_UNIT[x.key]}</span>
                    </div>
                    <dl className='lp-specs'>
                      {specsOf(x.key, g).map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <Link href={p(BUY_PATH[x.key])} className='lp-btn lp-btn-blue'>
                      {x.cta} <IconArrow />
                    </Link>
                  </aside>
                </div>
              )
            })}

            <div className='lp-cmp-head'>
              <h3>So sánh nhanh</h3>
              <p>Cột được tô là loại phù hợp với phần lớn khách hàng.</p>
            </div>
            <div className='lp-cmp-scroll'>
              <table className='lp-cmp'>
                <thead>
                  <tr>
                    <th scope='col'>
                      <span className='lp-sr'>Tiêu chí</span>
                    </th>
                    {products.map(x => (
                      <th key={x.key} scope='col' className={x.key === 'static' ? 'lp-hl' : undefined}>
                        {x.key === 'static' && <span className='lp-rec'>Khuyên dùng</span>}
                        {x.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map(row => (
                    <tr key={row.label} className={row.auto === 'price' ? 'lp-price-row' : undefined}>
                      <th scope='row'>{row.label}</th>
                      {products.map(x => {
                        const g = summary[x.key]
                        const idx = PRODUCTS.findIndex(pp => pp.key === x.key)
                        let c = row.cells?.[idx] ?? '—'

                        if (row.auto === 'price') c = g ? `${hien(g.min)} ${PRICE_UNIT[x.key]}` : dash
                        if (row.auto === 'source') c = g ? kindsLabel(g).join(' · ') : dash
                        if (row.auto === 'bandwidth')
                          c =
                            x.key === 'res-gb'
                              ? 'Theo GB đã mua'
                              : g
                                ? g.unlimited
                                  ? { t: 'Không giới hạn', y: true }
                                  : 'Tuỳ gói'
                                : dash

                        return (
                          <td key={x.key} className={x.key === 'static' ? 'lp-hl' : undefined}>
                            {typeof c === 'string' ? c : <span className={c.y ? 'lp-y' : 'lp-n'}>{c.t}</span>}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className='lp-sec lp-feat-sec' id='features'>
          <div className='lp-wrap'>
            <div className='lp-head'>
              <span className='lp-kicker'>Tính năng</span>
              <h2>Quản lý proxy không cần nhắn admin</h2>
              <p>Mọi việc từ mua, xoay, gia hạn đến hoàn tiền đều tự động.</p>
            </div>
            <div className='lp-tabs'>
              <div className='lp-tab-list' role='tablist' aria-label='Tính năng'>
                {FEATURES.map((f, i) => (
                  <button
                    key={f.key}
                    type='button'
                    className='lp-tab'
                    role='tab'
                    id={`lp-ft-${f.key}`}
                    aria-controls={`lp-fp-${f.key}`}
                    aria-selected={feat === f.key}
                    tabIndex={feat === f.key ? 0 : -1}
                    onClick={() => setFeat(f.key)}
                    onKeyDown={e => onFeatKey(e, i)}
                  >
                    <b>
                      {f.title} {'badge' in f && <span className='lp-new'>{f.badge}</span>}
                    </b>
                    <span>{f.sub}</span>
                  </button>
                ))}
              </div>

              <div>
                <div
                  className='lp-panel'
                  role='tabpanel'
                  id='lp-fp-dash'
                  aria-labelledby='lp-ft-dash'
                  hidden={feat !== 'dash'}
                >
                  <h3>Toàn bộ proxy trong một bảng</h3>
                  <p>
                    Lọc theo loại, vị trí, trạng thái. Copy hàng loạt theo định dạng ip:port:user:pass, xem lịch sử đơn
                    và giao dịch.
                  </p>
                  <div className='lp-mini'>
                    <div>
                      <svg {...svgProps}>
                        <rect x='3' y='3' width='18' height='18' rx='2' />
                        <path d='M3 9h18M9 21V9' />
                      </svg>
                      Lọc &amp; tìm kiếm
                    </div>
                    <div>
                      <svg {...svgProps}>
                        <rect x='9' y='9' width='12' height='12' rx='2' />
                        <path d='M5 15V5a2 2 0 0 1 2-2h10' />
                      </svg>
                      Copy hàng loạt
                    </div>
                    <div>
                      <svg {...svgProps}>
                        <path d='M12 8v4l3 2' />
                        <circle cx='12' cy='12' r='9' />
                      </svg>
                      Lịch sử đơn
                    </div>
                    <div>
                      <svg {...svgProps}>
                        <path d='M4 4h16v12H5l-1 4z' />
                      </svg>
                      Ticket hỗ trợ
                    </div>
                  </div>
                </div>
                <div
                  className='lp-panel'
                  role='tabpanel'
                  id='lp-fp-api'
                  aria-labelledby='lp-ft-api'
                  hidden={feat !== 'api'}
                >
                  <h3>Mua và xoay proxy bằng API</h3>
                  <p>
                    Tạo API key trong dashboard rồi gọi từ tool của bạn. Phù hợp với tool tự viết và hệ thống chạy số
                    lượng lớn.{' '}
                    <Link href={p('/docs-api')} style={{ color: 'var(--blue)', fontWeight: 600 }}>
                      Xem tài liệu API
                    </Link>
                  </p>
                  {/* Ví dụ minh hoạ — endpoint thật xem ở /docs-api */}
                  <div className='lp-code'>
                    <span className='lp-c'># Ví dụ: xoay IP cho một proxy</span>
                    {'\n'}
                    <span className='lp-k'>curl</span> -X POST https://your-domain/api/proxy/
                    <span className='lp-n'>24817</span>/rotate \{'\n'}
                    {'  '}-H <span className='lp-s'>&quot;Authorization: Bearer YOUR_API_KEY&quot;</span>
                    {'\n\n'}
                    <span className='lp-c'># Kết quả</span>
                    {'\n'}
                    {'{ '}
                    <span className='lp-s'>&quot;ip&quot;</span>:{' '}
                    <span className='lp-s'>&quot;171.244.62.35&quot;</span>,{' '}
                    <span className='lp-s'>&quot;port&quot;</span>: <span className='lp-n'>3128</span>,{' '}
                    <span className='lp-s'>&quot;status&quot;</span>: <span className='lp-s'>&quot;active&quot;</span>
                    {' }'}
                  </div>
                </div>
                <div
                  className='lp-panel'
                  role='tabpanel'
                  id='lp-fp-rotate'
                  aria-labelledby='lp-ft-rotate'
                  hidden={feat !== 'rotate'}
                >
                  <h3>Đặt chu kỳ một lần, IP tự đổi</h3>
                  <p>
                    Chọn chu kỳ xoay cho từng đơn. Hệ thống quét liên tục và đổi IP đúng hạn, port và tài khoản giữ
                    nguyên nên tool không cần cấu hình lại.
                  </p>
                  <div className='lp-mini'>
                    <div>
                      <b className='lp-mono'>5 phút</b>Chạy nhiều luồng
                    </div>
                    <div>
                      <b className='lp-mono'>10 phút</b>Scraping
                    </div>
                    <div>
                      <b className='lp-mono'>30 phút</b>Tạo tài khoản
                    </div>
                    <div>
                      <b className='lp-mono'>Thủ công</b>Bấm xoay khi cần
                    </div>
                  </div>
                </div>
                <div
                  className='lp-panel'
                  role='tabpanel'
                  id='lp-fp-renew'
                  aria-labelledby='lp-ft-renew'
                  hidden={feat !== 'renew'}
                >
                  <h3>Gia hạn hàng loạt, hoàn tiền tự động</h3>
                  <p>
                    Gia hạn nhiều proxy cùng lúc theo gói ngày. Nếu cấp proxy thất bại, hệ thống tự hoàn tiền về số dư
                    và ghi lại lịch sử để bạn đối chiếu.
                  </p>
                  <div className='lp-mini'>
                    <div>
                      <b className='lp-mono'>1 ngày</b>Dùng thử
                    </div>
                    <div>
                      <b className='lp-mono'>7 ngày</b>Ngắn hạn
                    </div>
                    <div>
                      <b className='lp-mono'>30 ngày</b>Tiết kiệm nhất
                    </div>
                    <div>
                      <b className='lp-mono'>Hoàn tiền</b>Về số dư
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* USE CASES */}
        <div className='lp-uc lp-wrap'>
          <div className='lp-uc-title'>Dùng cho các công việc</div>
          <div className='lp-uc-row'>
            {USE_CASES.map(u => (
              <span key={u}>{u}</span>
            ))}
          </div>
        </div>

        {/* INTEGRATIONS */}
        <section className='lp-intg-sec' aria-labelledby='lp-intg-title'>
          <div className='lp-wrap'>
            <div className='lp-uc-title' id='lp-intg-title'>
              Dùng được ngay với trình duyệt và phần mềm bạn đang dùng
            </div>
            {/* Slider chạy vô hạn: lặp danh sách 2 lần, dịch -50% rồi quay vòng. Bản lặp ẩn với trình đọc màn hình. */}
            <div className='lp-marquee'>
              <div className='lp-marquee-track'>
                {[0, 1].map(copy =>
                  TOOLS.map(([t, sub, logo]) => (
                    <div key={`${copy}-${t}`} className='lp-intg' aria-hidden={copy === 1 || undefined}>
                      <i aria-hidden>
                        <img src={logo} alt='' loading='lazy' width={36} height={36} />
                      </i>
                      <div>
                        <b>{t}</b>
                        <small>{sub}</small>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className='lp-intg-foot'>
              <span>
                Định dạng <code>ip:port:user:pass</code> · HTTP / SOCKS5
              </span>
            </div>
          </div>
        </section>

        {/* LOCATIONS */}
        <section className='lp-sec lp-loc-sec' id='locations' style={{ paddingTop: 40 }}>
          <div className='lp-wrap'>
            <div className='lp-head lp-c'>
              <span className='lp-kicker'>Vị trí</span>
              <h2>Vị trí proxy phổ biến</h2>
              <p>Ưu tiên IP Việt Nam với nhiều nhà mạng, kèm các quốc gia hay dùng cho chạy quảng cáo quốc tế.</p>
            </div>
            <WorldMap />
          </div>
        </section>

        {/* HOW TO BUY */}
        <section className='lp-sec lp-steps-sec' id='how'>
          <div className='lp-wrap'>
            <div className='lp-head lp-c'>
              <span className='lp-kicker'>Cách mua</span>
              <h2>Có proxy trong 3 bước</h2>
              <p>Không cần nhắn admin, không chờ duyệt. Tiền vào là proxy có ngay.</p>
            </div>
            <ol className='lp-steps'>
              <li className='lp-step'>
                <h3>Đăng ký tài khoản</h3>
                <p>Chỉ cần email. Nhập mã voucher nếu có để được giảm giá đơn đầu.</p>
                <div className='lp-meta'>
                  <span>Miễn phí</span>
                  <span>30 giây</span>
                </div>
              </li>
              <li className='lp-step'>
                <h3>Nạp tiền tự động</h3>
                <p>
                  Chuyển khoản theo nội dung có sẵn, hệ thống tự cộng tiền vào số dư. Có thể nạp bằng USDT qua Binance.
                </p>
                <div className='lp-meta'>
                  <span>Ngân hàng</span>
                  <span>USDT</span>
                </div>
              </li>
              <li className='lp-step'>
                <h3>Chọn proxy và dùng ngay</h3>
                <p>Chọn loại, quốc gia, số lượng. Proxy hiện trong Dashboard, sao chép hoặc lấy qua API.</p>
                <div className='lp-meta'>
                  <span>Giao ngay</span>
                  <span>Có API</span>
                </div>
              </li>
            </ol>
            <div className='lp-steps-cta'>
              {authed ? (
                <Link href={p('/recharge')} className='lp-btn lp-btn-blue lp-btn-lg'>
                  Nạp tiền <IconArrow />
                </Link>
              ) : (
                <button type='button' className='lp-btn lp-btn-blue lp-btn-lg' onClick={start}>
                  Tạo tài khoản <IconArrow />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* PROMISES */}
        <section className='lp-sec lp-promise-sec'>
          <div className='lp-wrap'>
            <div className='lp-head lp-c'>
              <span className='lp-kicker'>Cam kết</span>
              <h2>Mua proxy không lo mất tiền oan</h2>
            </div>
            <div className='lp-promise-grid'>
              <div className='lp-promise'>
                <div className='lp-ico'>
                  <svg {...svgProps}>
                    <path d='M3 12a9 9 0 1 0 3-6.7L3 8' />
                    <path d='M3 3v5h5' />
                  </svg>
                </div>
                <h3>Hoàn tiền tự động</h3>
                <p>Đơn mua hoặc gia hạn thất bại được hoàn về số dư, không cần mở ticket.</p>
              </div>
              <div className='lp-promise'>
                <div className='lp-ico'>
                  <svg {...svgProps}>
                    <path d='M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z' />
                    <path d='M9 12l2 2 4-4' />
                  </svg>
                </div>
                <h3>Gia hạn giữ nguyên IP</h3>
                <p>Gia hạn trước khi hết hạn thì IP, port và tài khoản đăng nhập không đổi.</p>
              </div>
              <div className='lp-promise'>
                <div className='lp-ico'>
                  <svg {...svgProps}>
                    <path d='M4 4h16v12H5l-1 4z' />
                    <path d='M8 9h8M8 12h5' />
                  </svg>
                </div>
                <h3>Hỗ trợ có lịch sử</h3>
                <p>Mọi yêu cầu đi qua ticket nên bạn theo dõi được tiến độ và không bị quên.</p>
              </div>
            </div>
          </div>
        </section>

        {/* RESELLER — chỉ site mẹ */}
        {!isChild && (
          <section className='lp-wrap' id='reseller'>
            <div className='lp-resell'>
              <div>
                <span className='lp-kicker'>Đại lý</span>
                <h2>Mở web bán proxy mang thương hiệu của bạn</h2>
                <p>
                  Có ngay một website con với tên miền, logo và màu riêng. Proxy lấy từ hệ thống của chúng tôi, bạn tự
                  đặt giá bán.
                </p>
                <Link href={p('/cooperate')} className='lp-btn lp-btn-blue lp-btn-lg'>
                  Đăng ký làm đại lý <IconArrow />
                </Link>
              </div>
              <div className='lp-resell-list'>
                <div>
                  <svg {...svgProps}>
                    <circle cx='12' cy='12' r='9' />
                    <path d='M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18' />
                  </svg>
                  <div>
                    <b>Tên miền &amp; giao diện riêng</b>
                    <span>Logo, màu sắc, thông tin liên hệ của bạn</span>
                  </div>
                </div>
                <div>
                  <svg {...svgProps}>
                    <path d='M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6' />
                  </svg>
                  <div>
                    <b>Giá nhập riêng</b>
                    <span>Tự đặt giá bán, lời trên mỗi đơn</span>
                  </div>
                </div>
                <div>
                  <svg {...svgProps}>
                    <path d='M13 2L3 14h9l-1 8 10-12h-9l1-8z' />
                  </svg>
                  <div>
                    <b>Tự động hoàn toàn</b>
                    <span>Khách mua trên web bạn, proxy cấp phát ngay</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* FAQ */}
        <section className='lp-sec' id='faq'>
          <div className='lp-wrap lp-faq-wrap'>
            <div className='lp-head' style={{ marginBottom: 0 }}>
              <span className='lp-kicker'>Hỏi đáp</span>
              <h2>Câu hỏi thường gặp</h2>
              <p>Chưa thấy câu trả lời? Mở ticket trong dashboard, đội hỗ trợ trả lời 24/7.</p>
            </div>
            <div className='lp-faq'>
              {FAQ.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* PAYMENT */}
        <section className='lp-wrap' aria-label='Phương thức thanh toán'>
          <div className='lp-head lp-c' style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: '1.5rem' }}>Phương thức thanh toán</h2>
          </div>
          <div className='lp-pay'>
            <div className='lp-pay-item'>
              <img className='lp-pay-logo' src='/images/landing/pay/vietqr.png' alt='VietQR' />
              <div>
                <b>Chuyển khoản ngân hàng</b>
                <small>Cộng tiền tự động</small>
              </div>
            </div>
            <div className='lp-pay-item'>
              <img className='lp-pay-logo' src='/images/landing/pay/usdt.png' alt='USDT' />
              <div>
                <b>USDT qua Binance</b>
                <small className='lp-bonus'>Thanh toán quốc tế</small>
              </div>
            </div>
            <div className='lp-pay-item'>
              <svg {...svgProps}>
                <path d='M20 12v8H4v-8M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z' />
              </svg>
              <div>
                <b>Mã voucher</b>
                <small>Ưu đãi theo chiến dịch</small>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className='lp-wrap'>
          <div className='lp-foot'>
            <div>
              <Link href={p('/landing-v2')} className='lp-brand'>
                <BrandLogo logo={logo} logoIcon={logoIcon} name={brandName} />
              </Link>
              <p>Proxy tĩnh và proxy xoay IPv4, IPv6, Residential cho marketer và người làm MMO tại Việt Nam.</p>
            </div>
            <div>
              <h4>Sản phẩm</h4>
              <ul>
                <li>
                  <Link href={p('/proxy-tinh')}>Proxy tĩnh</Link>
                </li>
                <li>
                  <Link href={p('/proxy-xoay')}>Proxy xoay</Link>
                </li>
                <li>
                  <a href='#products' onClick={() => setProd('res-ip')}>
                    Residential
                  </a>
                </li>
                <li>
                  <Link href={p('/check-proxy')}>Check proxy</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4>Tài nguyên</h4>
              <ul>
                <li>
                  <Link href={p('/docs-api')}>Tài liệu API</Link>
                </li>
                <li>
                  <a href='#locations'>Vị trí</a>
                </li>
                <li>
                  <a href='#faq'>Hỏi đáp</a>
                </li>
              </ul>
            </div>
            <div>
              <h4>Hỗ trợ</h4>
              <ul>
                <li>
                  <Link href={p('/support-tickets')}>Ticket hỗ trợ</Link>
                </li>
                <li>
                  <Link href={p('/contact')}>Liên hệ</Link>
                </li>
                {!isChild && (
                  <li>
                    <Link href={p('/cooperate')}>Đại lý</Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
          <div className='lp-foot-bot'>
            <span>
              &copy; {new Date().getFullYear()} {brandName}. Bảo lưu mọi quyền.
            </span>
            <span>Hỗ trợ 24/7 qua ticket</span>
          </div>
        </div>
      </footer>

      {/* Nút lên đầu trang (nút liên hệ nổi đã có sẵn toàn site: FloatingContact) */}
      <div className='lp-fab'>
        <button
          type='button'
          className={`lp-to-top${showTop ? ' lp-show' : ''}`}
          aria-label='Lên đầu trang'
          tabIndex={showTop ? 0 : -1}
          onClick={scrollTop}
        >
          <svg {...svgProps} strokeWidth={2.2}>
            <path d='M12 19V5M6 11l6-6 6 6' />
          </svg>
        </button>
      </div>

      <AuthModal />
    </div>
  )
}
