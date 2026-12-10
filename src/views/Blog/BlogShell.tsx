'use client'

// Khung trang Blog: navbar + footer cùng giao diện Landing v2 (class .lp2 / lp-* từ landing-v2.css).
// Nội dung trang (server render) truyền vào qua children.

import { useEffect, useRef, useState, type ReactNode } from 'react'

import Link from 'next/link'

import { useSession } from 'next-auth/react'

import { useBranding } from '@/app/contexts/BrandingContext'
import { useModalContext } from '@/app/contexts/ModalContext'
import AuthModal from '@/components/modals/AuthModal'
import type { BlogLang } from '@/libs/blog'
import { BrandLogo, PageChrome } from '@/views/LandingV2/shared'

import { BLOG_DICT } from './i18n'

import '@/views/LandingV2/landing-v2.css'
import './blog.css'

type Props = {

  /** Ngôn ngữ trên URL (vi, en, cn...) — dùng ghép link */
  lang: string
  blogLang: BlogLang

  /** Link đổi ngôn ngữ: bản dịch của bài nếu có, không thì trang danh sách ngôn ngữ kia */
  altHref: string
  children: ReactNode
}

export default function BlogShell({ lang, blogLang, altHref, children }: Props) {
  const t = BLOG_DICT[blogLang]
  const { name, logo, logoIcon } = useBranding()
  const { openAuthModal } = useModalContext()
  const { status } = useSession()
  const authed = status === 'authenticated'
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const brandName = name || 'Proxy'
  const p = (path: string) => `/${lang}${path}`

  const links = [
    { href: p(''), label: t.nav.home },
    { href: p('/proxy-tinh'), label: t.nav.static },
    { href: p('/proxy-xoay'), label: t.nav.rotate },
    { href: p('/check-proxy'), label: t.nav.check },
    { href: p('/blog'), label: t.nav.blog }
  ]

  useEffect(() => {
    if (!open) return

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }

    document.addEventListener('keydown', onKey)

    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className='lp2 lpb'>
      <a className='lp-skip' href='#lpb-main'>
        {t.nav.skip}
      </a>
      <PageChrome />

      <header className='lp-nav'>
        <div className='lp-wrap lp-nav-in'>
          <Link href={p('')} className='lp-brand' aria-label={brandName}>
            <BrandLogo logo={logo} logoIcon={logoIcon} name={brandName} />
          </Link>
          <ul className='lp-menu'>
            {links.map(l => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
          <div className='lp-nav-right'>
            <Link href={altHref} className='lp-lang' hrefLang={blogLang === 'vi' ? 'en' : 'vi'}>
              {t.nav.switchLang}
            </Link>
            {authed ? (
              <Link href={p('/home')} className='lp-btn lp-btn-primary'>
                {t.nav.dashboard}
              </Link>
            ) : (
              <>
                <button type='button' className='lp-btn lp-btn-glass lp-nav-login' onClick={() => openAuthModal('login')}>
                  {t.nav.login}
                </button>
                <button type='button' className='lp-btn lp-btn-primary' onClick={() => openAuthModal('register')}>
                  {t.nav.start}
                </button>
              </>
            )}
            <button
              ref={toggleRef}
              type='button'
              className='lp-nav-toggle'
              aria-expanded={open}
              aria-controls='lpb-mnav'
              aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
              onClick={() => setOpen(v => !v)}
            >
              <svg className='lp-bars' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' aria-hidden>
                <path d='M4 7h16M4 12h16M4 17h16' />
              </svg>
              <svg className='lp-x' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' aria-hidden>
                <path d='M6 6l12 12M18 6L6 18' />
              </svg>
            </button>
          </div>
        </div>
        <nav className='lp-mnav lp-wrap' id='lpb-mnav' hidden={!open}>
          <ul>
            {links.map(l => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)}>
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href={altHref} onClick={() => setOpen(false)}>
                {t.nav.switchLang}
              </Link>
            </li>
          </ul>
          {!authed && (
            <div className='lp-btns'>
              <button
                type='button'
                className='lp-btn lp-btn-glass'
                onClick={() => {
                  setOpen(false)
                  openAuthModal('login')
                }}
              >
                {t.nav.login}
              </button>
              <button
                type='button'
                className='lp-btn lp-btn-primary'
                onClick={() => {
                  setOpen(false)
                  openAuthModal('register')
                }}
              >
                {t.nav.start}
              </button>
            </div>
          )}
        </nav>
      </header>

      <main id='lpb-main' tabIndex={-1}>
        {children}
      </main>

      <footer>
        <div className='lp-wrap'>
          <div className='lp-foot lpb-foot'>
            <div>
              <Link href={p('')} className='lp-brand'>
                <BrandLogo logo={logo} logoIcon={logoIcon} name={brandName} />
              </Link>
              <p>{t.footer.about}</p>
            </div>
            <ul>
              {links.map(l => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className='lp-foot-bot'>
            <span>{t.footer.rights(new Date().getFullYear(), brandName)}</span>
          </div>
        </div>
      </footer>

      <AuthModal />
    </div>
  )
}
