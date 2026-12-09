import { ArrowDown, ArrowUpRight, Globe2, Layers3, RadioTower, RefreshCw, Server } from 'lucide-react'

import type { ProductKey } from './data'
import type { LandingDict } from './i18n'

type LandingHeroProps = {
  t: LandingDict['hero']
  products: readonly { key: ProductKey; label: string }[]
  onSelectProduct: (key: ProductKey) => void
  staticPrice?: string
  residentialPrice?: string
}

const PRODUCT_ICONS = { static: Server, rotate: RefreshCw, 'res-ip': Globe2, 'res-gb': Layers3 }

export default function LandingHero({ t, products, onSelectProduct, staticPrice, residentialPrice }: LandingHeroProps) {
  return (
    <section className='lp-hero' aria-labelledby='lp-hero-title'>
      <div className='lp-wrap lp-hero-in'>
        <div className='lp-hero-copy'>
          <p className='lp-hero-protocols'>
            IPv4 / IPv6 <span aria-hidden>·</span> HTTP / SOCKS5
          </p>
          <h1 id='lp-hero-title'>
            {t.h1} <em>{t.h1Em}</em>
          </h1>
          <p className='lp-hero-sub'>{t.sub}</p>
          <div className='lp-hero-cta'>
            <a href='#products' className='lp-btn lp-btn-primary lp-btn-lg'>
              {t.see} <ArrowDown aria-hidden size={18} />
            </a>
            <a href='#check' className='lp-btn lp-btn-glass lp-btn-lg'>
              {t.check}
            </a>
          </div>
          {(staticPrice || residentialPrice) && (
            <ul className='lp-from'>
              {staticPrice && (
                <li>
                  {t.staticLabel} · {staticPrice}
                </li>
              )}
              {residentialPrice && <li>Residential · {residentialPrice}</li>}
            </ul>
          )}
        </div>

        <nav className='lp-network' aria-label={t.see}>
          <div className='lp-network-art' aria-hidden>
            <div className='lp-network-orbits' />
            <div className='lp-network-core'>
              <RadioTower size={42} strokeWidth={1.4} />
            </div>
          </div>
          <ul>
            {products.map(({ key, label }) => {
              const Icon = PRODUCT_ICONS[key]

              return (
                <li key={key} className={`lp-network-node lp-network-${key}`}>
                  <a href='#products' onClick={() => onSelectProduct(key)}>
                    <Icon aria-hidden size={18} />
                    <span>{label}</span>
                    <ArrowUpRight aria-hidden size={14} />
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </section>
  )
}
