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

import { BUY_PATH, PRODUCTS, TOOLS, type ProductKey } from './data'
import { getDict, toLandingLang } from './i18n'
import {
  authLabel,
  countriesLabel,
  daysLabel,
  kindsLabel,
  protocolsLabel,
  summarize,
  type GroupSummary
} from './pricing'
import CheckProxyMini from './CheckProxyMini'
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

const FEATURES = [{ key: 'dash' }, { key: 'api', badge: 'API' }, { key: 'rotate' }, { key: 'renew' }] as const

type FeatureKey = (typeof FEATURES)[number]['key']

// label = khoá trong t.nav
const NAV: {
  href: string
  label: 'static' | 'residential' | 'how' | 'locations' | 'api' | 'reseller' | 'faq'
  tab?: ProductKey
  parentOnly?: boolean
}[] = [
  { href: '#products', label: 'static' },
  { href: '#products', label: 'residential', tab: 'res-ip' },
  { href: '#how', label: 'how' },
  { href: '#locations', label: 'locations' },
  { href: '#features', label: 'api' },
  { href: '#reseller', label: 'reseller', parentOnly: true },
  { href: '#faq', label: 'faq' }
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
  const [showBar, setShowBar] = useState(false)
  const [rot, setRot] = useState({ ip: '171.244.62.9:3128', n: 146, fade: false })

  const navToggleRef = useRef<HTMLButtonElement>(null)

  const p = (path: string) => `/${lang}${path}`
  const t = getDict(lang)
  const L = toLandingLang(lang)
  const otherLang = L === 'vi' ? 'en' : 'vi'
  const units = t.products.unit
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

    if (g) return t.products.from(hien(g.min), units[key])

    return noPrices ? t.products.noPrice : t.products.loading
  }

  const specsOf = (key: ProductKey, g?: GroupSummary): [string, string][] =>
    g
      ? [
          [t.products.spec.protocol, protocolsLabel(g)],
          [t.products.spec.auth, authLabel(g)],
          [key === 'res-gb' ? t.products.spec.validity : t.products.spec.term, daysLabel(g, t.pricing)],
          [t.products.spec.location, countriesLabel(g, t.pricing)]
        ]
      : []

  const onProdKey = useTabKeys(
    products.map(x => x.key),
    setProd,
    'lp-prt'
  )

  const onFeatKey = useTabKeys(FEATURES.map(x => x.key) as FeatureKey[], setFeat, 'lp-ft')

  const start = useCallback(() => openAuthModal('register'), [openAuthModal])

  // Nút lên đầu trang + thanh mua nhanh mobile (hiện khi đã qua hero, ẩn khi tới footer để không che footer)
  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 600)
      const hero = document.querySelector<HTMLElement>('.lp2 .lp-hero')
      const foot = document.querySelector<HTMLElement>('.lp2 .lp-foot')
      const pastHero = hero ? window.scrollY > hero.offsetTop + hero.offsetHeight - 80 : false
      const atFoot = foot ? foot.getBoundingClientRect().top < window.innerHeight : false

      setShowBar(pastHero && !atFoot)
    }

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

  // Hiện dần khi cuộn tới: chỉ gắn cho khối đang nằm DƯỚI màn hình lúc tải (khối đã thấy thì để yên, không nháy).
  // Máy bật giảm chuyển động hoặc không có IntersectionObserver → bỏ qua, nội dung hiện bình thường.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return

    const els = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.lp2 main > section:not(.lp-hero) .lp-wrap > *, .lp2 main > section.lp-wrap > *'
      )
    ).filter(el => el.getBoundingClientRect().top > window.innerHeight)

    const io = new IntersectionObserver(
      entries => {
        entries.forEach(en => {
          if (!en.isIntersecting) return
          en.target.classList.add('lp-in')
          io.unobserve(en.target)
        })
      },
      { rootMargin: '0px 0px -8% 0px' }
    )

    els.forEach(el => {
      const idx = Array.prototype.indexOf.call(el.parentElement?.children ?? [], el)

      el.style.transitionDelay = `${Math.min(idx, 4) * 70}ms`
      el.classList.add('lp-reveal')
      io.observe(el)
    })

    return () => {
      io.disconnect()
      els.forEach(el => {
        el.classList.remove('lp-reveal', 'lp-in')
        el.style.transitionDelay = ''
      })
    }
  }, [])

  const scrollTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  const accountBtn = authed ? (
    <Link href={p('/home')} className='lp-btn lp-btn-blue'>
      {t.nav.dashboard}
    </Link>
  ) : (
    <button type='button' className='lp-btn lp-btn-blue' onClick={start}>
      {t.nav.start}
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
      {t.nav[n.label]}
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
          <Link href={p('/landing-v2')} className='lp-brand' aria-label={t.nav.home(brandName)}>
            <BrandLogo logo={logo} logoIcon={logoIcon} name={brandName} />
          </Link>
          <ul className='lp-menu'>
            {navItems.map(n => (
              <li key={n.label}>{navLink(n)}</li>
            ))}
          </ul>
          <div className='lp-nav-right'>
            <Link
              href={`/${otherLang}/landing-v2`}
              className='lp-lang'
              hrefLang={otherLang}
              aria-label={t.nav.switchLang}
            >
              <svg {...svgProps} width={16} height={16}>
                <circle cx='12' cy='12' r='9' />
                <path d='M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18' />
              </svg>
              {otherLang.toUpperCase()}
            </Link>
            {!authed && (
              <button type='button' className='lp-btn lp-btn-glass lp-nav-login' onClick={() => openAuthModal('login')}>
                {t.nav.login}
              </button>
            )}
            {accountBtn}
            <button
              ref={navToggleRef}
              type='button'
              className='lp-nav-toggle'
              aria-expanded={navOpen}
              aria-controls='lp-mnav'
              aria-label={navOpen ? t.nav.closeMenu : t.nav.openMenu}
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
        <nav className='lp-mnav lp-wrap' id='lp-mnav' aria-label={t.nav.mobileMenu} hidden={!navOpen}>
          <ul>
            {navItems.map(n => (
              <li key={n.label}>{navLink(n, () => setNavOpen(false))}</li>
            ))}
            <li>
              <Link href={`/${otherLang}/landing-v2`} hrefLang={otherLang} onClick={() => setNavOpen(false)}>
                {t.nav.switchLang}
              </Link>
            </li>
          </ul>
          <div className='lp-btns'>
            {authed ? (
              <Link href={p('/home')} className='lp-btn lp-btn-blue' style={{ gridColumn: 'span 2' }}>
                {t.nav.dashboard}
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
                  {t.nav.login}
                </button>
                <button
                  type='button'
                  className='lp-btn lp-btn-blue'
                  onClick={() => {
                    setNavOpen(false)
                    start()
                  }}
                >
                  {t.nav.start}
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
                  <i>{t.hero.tagNew}</i> {t.hero.tag}
                </span>
                <h1>
                  {t.hero.h1} <em>{t.hero.h1Em}</em>
                </h1>
                <p className='lp-hero-sub'>{t.hero.sub}</p>
                <div className='lp-hero-cta'>
                  <Link href={p(BUY_PATH.static)} className='lp-btn lp-btn-blue lp-btn-lg'>
                    {t.hero.buy} <IconArrow />
                  </Link>
                  <a href='#products' className='lp-btn lp-btn-glass lp-btn-lg'>
                    {t.hero.see}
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
                            {t.hero.fromStatic} <b>{hien(summary.static.min)}</b> {units.static}
                          </>
                        )}
                        {summary.static && summary['res-gb'] && ' · '}
                        {summary['res-gb'] && (
                          <>
                            {t.hero.fromRes} <b>{hien(summary['res-gb'].min)}</b> {units['res-gb']}
                          </>
                        )}
                      </>
                    ) : (
                      t.hero.fromFallback
                    )}
                  </span>
                </div>
              </div>

              <div className='lp-mock' aria-label={t.hero.mock.aria}>
                <div className='lp-mock-head'>
                  <div>
                    <b>{t.hero.mock.title}</b>
                    <br />
                    <small>{t.hero.mock.sub}</small>
                  </div>
                  <span className='lp-live'>
                    <span className='lp-dot' aria-hidden />
                    {t.hero.mock.live}
                  </span>
                </div>
                <div className='lp-mock-scroll'>
                  <table className='lp-mock-table'>
                    <thead>
                      <tr>
                        {t.hero.mock.cols.map(c => (
                          <th key={c}>{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className='lp-ip'>103.82.24.117:8080</td>
                        <td>
                          <span className='lp-pill lp-s'>{t.hero.mock.static}</span>
                        </td>
                        <td>{t.hero.mock.places[0]}</td>
                        <td>31/12</td>
                      </tr>
                      <tr>
                        <td className='lp-ip' style={{ opacity: rot.fade ? 0 : 1, transition: 'opacity .22s' }}>
                          {rot.ip}
                        </td>
                        <td>
                          <span className='lp-pill lp-r'>{t.hero.mock.rotate}</span>
                        </td>
                        <td>{t.hero.mock.places[1]}</td>
                        <td>05/01</td>
                      </tr>
                      <tr>
                        <td className='lp-ip'>2405:4802:1a::7f:1080</td>
                        <td>
                          <span className='lp-pill lp-s'>IPv6</span>
                        </td>
                        <td>{t.hero.mock.places[2]}</td>
                        <td>20/12</td>
                      </tr>
                      <tr>
                        <td className='lp-ip'>45.119.84.201:8080</td>
                        <td>
                          <span className='lp-pill lp-s'>{t.hero.mock.static}</span>
                        </td>
                        <td>{t.hero.mock.places[3]}</td>
                        <td>28/12</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className='lp-mock-foot'>
                  <div>
                    <small>{t.hero.mock.balance}</small>
                    <b>{hien(1250000)}</b>
                  </div>
                  <div>
                    <small>{t.hero.mock.rotations}</small>
                    <b>{rot.n}</b>
                  </div>
                  <div>
                    <small>{t.hero.mock.status}</small>
                    <b className='lp-ok'>OK</b>
                  </div>
                </div>
              </div>
            </div>

            {/* Gợi ý cuộn: hero cao đủ 1 màn (desktop) nên cần dấu hiệu còn nội dung bên dưới */}
            <a href='#products' className='lp-cue'>
              <span>{t.hero.scroll}</span>
              <svg {...svgProps} strokeWidth={2.2} aria-hidden>
                <path d='M6 9l6 6 6-6' />
              </svg>
            </a>

            {/* TODO: số liệu mẫu — thay bằng số thật */}
            <div className='lp-stats'>
              {t.hero.stats.map(([v, label]) => (
                <div key={label} className='lp-stat'>
                  <b>{v}</b>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PRODUCTS */}
        <section className='lp-sec' id='products'>
          <div className='lp-wrap'>
            <div className='lp-head'>
              <span className='lp-kicker'>{t.products.kicker}</span>
              <h2>{t.products.h2}</h2>
              <p>{t.products.p}</p>
            </div>

            <div className='lp-prt' role='tablist' aria-label={t.products.tablist}>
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
                      {t.products.items[x.key].name}{' '}
                      {x.badge && <em className={`lp-${x.badge}`}>{t.products.items[x.key].badge}</em>}
                    </b>
                    <small>{fromText(x.key)}</small>
                  </span>
                </button>
              ))}
            </div>

            {products.map(x => {
              const g = summary[x.key]
              const c = t.products.items[x.key]
              const checks = g?.unlimited && x.key !== 'res-gb' ? [...c.checks, t.products.unlimitedCheck] : c.checks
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
                    <h3>{c.name}</h3>
                    <p>{c.desc}</p>
                    <ul className='lp-checks'>
                      {checks.map(c => (
                        <li key={c}>
                          <IconCheck />
                          {c}
                        </li>
                      ))}
                    </ul>
                    <div className='lp-uses'>
                      <b>{t.products.usesLabel}</b> {c.uses}
                    </div>
                  </div>
                  <aside className='lp-prp-side'>
                    <small>{t.products.fromLabel}</small>
                    <div className='lp-prp-price'>
                      {g ? hien(g.min) : dash} <span>{units[x.key]}</span>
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
                      {c.cta} <IconArrow />
                    </Link>
                  </aside>
                </div>
              )
            })}

            <div className='lp-cmp-head'>
              <h3>{t.products.cmpTitle}</h3>
              <p>{t.products.cmpSub}</p>
            </div>
            <div className='lp-cmp-scroll'>
              <table className='lp-cmp'>
                <thead>
                  <tr>
                    <th scope='col'>
                      <span className='lp-sr'>{t.products.cmpCriteria}</span>
                    </th>
                    {products.map(x => (
                      <th key={x.key} scope='col' className={x.key === 'static' ? 'lp-hl' : undefined}>
                        {x.key === 'static' && <span className='lp-rec'>{t.products.recommended}</span>}
                        {t.products.items[x.key].name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {t.products.compare.map(row => (
                    <tr key={row.label} className={row.auto === 'price' ? 'lp-price-row' : undefined}>
                      <th scope='row'>{row.label}</th>
                      {products.map(x => {
                        const g = summary[x.key]
                        const idx = PRODUCTS.findIndex(pp => pp.key === x.key)
                        let c = row.cells?.[idx] ?? '—'

                        if (row.auto === 'price') c = g ? `${hien(g.min)} ${units[x.key]}` : dash
                        if (row.auto === 'source') c = g ? kindsLabel(g).join(' · ') : dash
                        if (row.auto === 'bandwidth')
                          c =
                            x.key === 'res-gb'
                              ? t.products.bwGb
                              : g
                                ? g.unlimited
                                  ? { t: t.products.bwUnlimited, y: true }
                                  : t.products.bwVaries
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
              <span className='lp-kicker'>{t.features.kicker}</span>
              <h2>{t.features.h2}</h2>
              <p>{t.features.p}</p>
            </div>
            <div className='lp-tabs'>
              <div className='lp-tab-list' role='tablist' aria-label={t.features.tablist}>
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
                      {t.features.tabs[f.key].title} {'badge' in f && <span className='lp-new'>{f.badge}</span>}
                    </b>
                    <span>{t.features.tabs[f.key].sub}</span>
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
                  <h3>{t.features.dash.h3}</h3>
                  <p>{t.features.dash.p}</p>
                  <div className='lp-mini'>
                    <div>
                      <svg {...svgProps}>
                        <rect x='3' y='3' width='18' height='18' rx='2' />
                        <path d='M3 9h18M9 21V9' />
                      </svg>
                      {t.features.dash.minis[0]}
                    </div>
                    <div>
                      <svg {...svgProps}>
                        <rect x='9' y='9' width='12' height='12' rx='2' />
                        <path d='M5 15V5a2 2 0 0 1 2-2h10' />
                      </svg>
                      {t.features.dash.minis[1]}
                    </div>
                    <div>
                      <svg {...svgProps}>
                        <path d='M12 8v4l3 2' />
                        <circle cx='12' cy='12' r='9' />
                      </svg>
                      {t.features.dash.minis[2]}
                    </div>
                    <div>
                      <svg {...svgProps}>
                        <path d='M4 4h16v12H5l-1 4z' />
                      </svg>
                      {t.features.dash.minis[3]}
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
                  <h3>{t.features.api.h3}</h3>
                  <p>
                    {t.features.api.p}{' '}
                    <Link href={p('/docs-api')} style={{ color: 'var(--blue)', fontWeight: 600 }}>
                      {t.features.api.docs}
                    </Link>
                  </p>
                  {/* Ví dụ minh hoạ — endpoint thật xem ở /docs-api */}
                  <div className='lp-code'>
                    <span className='lp-c'>{t.features.api.cRotate}</span>
                    {'\n'}
                    <span className='lp-k'>curl</span> -X POST https://your-domain/api/proxy/
                    <span className='lp-n'>24817</span>/rotate \{'\n'}
                    {'  '}-H <span className='lp-s'>&quot;Authorization: Bearer YOUR_API_KEY&quot;</span>
                    {'\n\n'}
                    <span className='lp-c'>{t.features.api.cResult}</span>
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
                  <h3>{t.features.rotate.h3}</h3>
                  <p>{t.features.rotate.p}</p>
                  <div className='lp-mini'>
                    {t.features.rotate.minis.map(([k, v]) => (
                      <div key={k}>
                        <b className='lp-mono'>{k}</b>
                        {v}
                      </div>
                    ))}
                  </div>
                </div>
                <div
                  className='lp-panel'
                  role='tabpanel'
                  id='lp-fp-renew'
                  aria-labelledby='lp-ft-renew'
                  hidden={feat !== 'renew'}
                >
                  <h3>{t.features.renew.h3}</h3>
                  <p>{t.features.renew.p}</p>
                  <div className='lp-mini'>
                    {t.features.renew.minis.map(([k, v]) => (
                      <div key={k}>
                        <b className='lp-mono'>{k}</b>
                        {v}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* USE CASES */}
        <div className='lp-uc lp-wrap'>
          <div className='lp-uc-title'>{t.useCases.title}</div>
          <div className='lp-uc-row'>
            {t.useCases.list.map(u => (
              <span key={u}>{u}</span>
            ))}
          </div>
        </div>

        {/* INTEGRATIONS */}
        <section className='lp-intg-sec' aria-labelledby='lp-intg-title'>
          <div className='lp-wrap'>
            <div className='lp-uc-title' id='lp-intg-title'>
              {t.intg.title}
            </div>
            {/* Slider chạy vô hạn: lặp danh sách 2 lần, dịch -50% rồi quay vòng. Bản lặp ẩn với trình đọc màn hình. */}
            <div className='lp-marquee'>
              <div className='lp-marquee-track'>
                {[0, 1].map(copy =>
                  TOOLS.map(([tool, sub, logo]) => (
                    <div key={`${copy}-${tool}`} className='lp-intg' aria-hidden={copy === 1 || undefined}>
                      <i aria-hidden>
                        <img src={logo} alt='' loading='lazy' width={36} height={36} />
                      </i>
                      <div>
                        <b>{tool}</b>
                        <small>{t.intg.sub[sub]}</small>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className='lp-intg-foot'>
              <span>
                {t.intg.format} <code>ip:port:user:pass</code> · HTTP / SOCKS5
              </span>
            </div>
          </div>
        </section>

        {/* LOCATIONS */}
        <section className='lp-sec lp-loc-sec' id='locations' style={{ paddingTop: 40 }}>
          <div className='lp-wrap'>
            <div className='lp-head lp-c'>
              <span className='lp-kicker'>{t.locations.kicker}</span>
              <h2>{t.locations.h2}</h2>
              <p>{t.locations.p}</p>
            </div>
            <WorldMap names={t.locations.countries} />
          </div>
        </section>

        {/* CHECK PROXY (công cụ miễn phí) */}
        <section className='lp-sec lp-chk-sec' id='check' aria-labelledby='lp-chk-title'>
          <div className='lp-wrap'>
            <div className='lp-chk-grid'>
              <div className='lp-head'>
                <span className='lp-kicker'>{t.check.kicker}</span>
                <h2 id='lp-chk-title'>{t.check.h2}</h2>
                <p>{t.check.p}</p>
                <ul className='lp-checks lp-chk-points'>
                  {t.check.points.map(c => (
                    <li key={c}>
                      <IconCheck />
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <CheckProxyMini
                t={t.check}
                lang={L}
                authed={authed}
                onNeedLogin={() => openAuthModal('login')}
                bulkHref={p('/check-proxy')}
              />
            </div>
          </div>
        </section>

        {/* HOW TO BUY */}
        <section className='lp-sec lp-steps-sec' id='how'>
          <div className='lp-wrap'>
            <div className='lp-head lp-c'>
              <span className='lp-kicker'>{t.steps.kicker}</span>
              <h2>{t.steps.h2}</h2>
              <p>{t.steps.p}</p>
            </div>
            <ol className='lp-steps'>
              {t.steps.list.map(st => (
                <li key={st.h3} className='lp-step'>
                  <h3>{st.h3}</h3>
                  <p>{st.p}</p>
                  <div className='lp-meta'>
                    {st.meta.map(m => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
            <div className='lp-steps-cta'>
              {authed ? (
                <Link href={p('/recharge')} className='lp-btn lp-btn-blue lp-btn-lg'>
                  {t.steps.topup} <IconArrow />
                </Link>
              ) : (
                <button type='button' className='lp-btn lp-btn-blue lp-btn-lg' onClick={start}>
                  {t.steps.signup} <IconArrow />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* PROMISES */}
        <section className='lp-sec lp-promise-sec'>
          <div className='lp-wrap'>
            <div className='lp-head lp-c'>
              <span className='lp-kicker'>{t.promises.kicker}</span>
              <h2>{t.promises.h2}</h2>
            </div>
            <div className='lp-promise-grid'>
              <div className='lp-promise'>
                <div className='lp-ico'>
                  <svg {...svgProps}>
                    <path d='M3 12a9 9 0 1 0 3-6.7L3 8' />
                    <path d='M3 3v5h5' />
                  </svg>
                </div>
                <h3>{t.promises.list[0].h3}</h3>
                <p>{t.promises.list[0].p}</p>
              </div>
              <div className='lp-promise'>
                <div className='lp-ico'>
                  <svg {...svgProps}>
                    <path d='M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z' />
                    <path d='M9 12l2 2 4-4' />
                  </svg>
                </div>
                <h3>{t.promises.list[1].h3}</h3>
                <p>{t.promises.list[1].p}</p>
              </div>
              <div className='lp-promise'>
                <div className='lp-ico'>
                  <svg {...svgProps}>
                    <path d='M4 4h16v12H5l-1 4z' />
                    <path d='M8 9h8M8 12h5' />
                  </svg>
                </div>
                <h3>{t.promises.list[2].h3}</h3>
                <p>{t.promises.list[2].p}</p>
              </div>
            </div>
          </div>
        </section>

        {/* RESELLER — chỉ site mẹ */}
        {!isChild && (
          <section className='lp-wrap' id='reseller'>
            <div className='lp-resell'>
              <div>
                <span className='lp-kicker'>{t.reseller.kicker}</span>
                <h2>{t.reseller.h2}</h2>
                <p>{t.reseller.p}</p>
                <Link href={p('/cooperate')} className='lp-btn lp-btn-blue lp-btn-lg'>
                  {t.reseller.cta} <IconArrow />
                </Link>
              </div>
              <div className='lp-resell-list'>
                <div>
                  <svg {...svgProps}>
                    <circle cx='12' cy='12' r='9' />
                    <path d='M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18' />
                  </svg>
                  <div>
                    <b>{t.reseller.list[0][0]}</b>
                    <span>{t.reseller.list[0][1]}</span>
                  </div>
                </div>
                <div>
                  <svg {...svgProps}>
                    <path d='M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6' />
                  </svg>
                  <div>
                    <b>{t.reseller.list[1][0]}</b>
                    <span>{t.reseller.list[1][1]}</span>
                  </div>
                </div>
                <div>
                  <svg {...svgProps}>
                    <path d='M13 2L3 14h9l-1 8 10-12h-9l1-8z' />
                  </svg>
                  <div>
                    <b>{t.reseller.list[2][0]}</b>
                    <span>{t.reseller.list[2][1]}</span>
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
              <span className='lp-kicker'>{t.faq.kicker}</span>
              <h2>{t.faq.h2}</h2>
              <p>{t.faq.p}</p>
            </div>
            <div className='lp-faq'>
              {t.faq.list.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* PAYMENT */}
        <section className='lp-wrap' aria-label={t.pay.title}>
          <div className='lp-head lp-c' style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: '1.5rem' }}>{t.pay.title}</h2>
          </div>
          <div className='lp-pay'>
            <div className='lp-pay-item'>
              <img className='lp-pay-logo' src='/images/landing/pay/vietqr.png' alt='VietQR' />
              <div>
                <b>{t.pay.bank[0]}</b>
                <small>{t.pay.bank[1]}</small>
              </div>
            </div>
            <div className='lp-pay-item'>
              <img className='lp-pay-logo' src='/images/landing/pay/usdt.png' alt='USDT' />
              <div>
                <b>{t.pay.usdt[0]}</b>
                <small className='lp-bonus'>{t.pay.usdt[1]}</small>
              </div>
            </div>
            <div className='lp-pay-item'>
              <svg {...svgProps}>
                <path d='M20 12v8H4v-8M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z' />
              </svg>
              <div>
                <b>{t.pay.voucher[0]}</b>
                <small>{t.pay.voucher[1]}</small>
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
              <p>{t.footer.about}</p>
            </div>
            <div>
              <h4>{t.footer.products}</h4>
              <ul>
                <li>
                  <Link href={p('/proxy-tinh')}>{t.footer.links.static}</Link>
                </li>
                <li>
                  <Link href={p('/proxy-xoay')}>{t.footer.links.rotate}</Link>
                </li>
                <li>
                  <a href='#products' onClick={() => setProd('res-ip')}>
                    {t.footer.links.residential}
                  </a>
                </li>
                <li>
                  <Link href={p('/check-proxy')}>{t.footer.links.check}</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4>{t.footer.resources}</h4>
              <ul>
                <li>
                  <Link href={p('/docs-api')}>{t.footer.links.docs}</Link>
                </li>
                <li>
                  <a href='#locations'>{t.footer.links.locations}</a>
                </li>
                <li>
                  <a href='#faq'>{t.footer.links.faq}</a>
                </li>
              </ul>
            </div>
            <div>
              <h4>{t.footer.support}</h4>
              <ul>
                <li>
                  <Link href={p('/support-tickets')}>{t.footer.links.ticket}</Link>
                </li>
                <li>
                  <Link href={p('/contact')}>{t.footer.links.contact}</Link>
                </li>
                {!isChild && (
                  <li>
                    <Link href={p('/cooperate')}>{t.footer.links.reseller}</Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
          <div className='lp-foot-bot'>
            <span>{t.footer.rights(new Date().getFullYear(), brandName)}</span>
            <span>{t.footer.support247}</span>
          </div>
        </div>
      </footer>

      {/* Nút lên đầu trang (nút liên hệ nổi đã có sẵn toàn site: FloatingContact) */}
      <div className='lp-fab'>
        <button
          type='button'
          className={`lp-to-top${showTop ? ' lp-show' : ''}`}
          aria-label={t.toTop}
          tabIndex={showTop ? 0 : -1}
          onClick={scrollTop}
        >
          <svg {...svgProps} strokeWidth={2.2}>
            <path d='M12 19V5M6 11l6-6 6 6' />
          </svg>
        </button>
      </div>

      {/* Thanh mua nhanh (≤980px): hiện khi đã cuộn qua hero */}
      <div className={`lp-mbar${showBar ? ' lp-show' : ''}`} aria-hidden={!showBar || undefined}>
        <div className='lp-mbar-txt'>
          {summary.static ? (
            <>
              <small>{t.mbar.from}</small>
              <b>
                {hien(summary.static.min)} <span>{units.static}</span>
              </b>
            </>
          ) : (
            <small>{t.mbar.fallback}</small>
          )}
        </div>
        <Link href={p(BUY_PATH.static)} className='lp-btn lp-btn-blue' tabIndex={showBar ? 0 : -1}>
          {t.mbar.buy} <IconArrow />
        </Link>
      </div>

      <AuthModal />
    </div>
  )
}
