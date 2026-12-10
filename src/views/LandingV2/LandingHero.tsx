import { useState } from 'react'

import { ArrowDown, Globe2, Layers3, RefreshCw, Server } from 'lucide-react'

import type { ProductKey } from './data'
import type { LandingDict } from './i18n'

type LandingHeroProps = {
  t: LandingDict['hero']
  products: readonly { key: ProductKey; label: string; summary: string; price?: string }[]
  onSelectProduct: (key: ProductKey) => void
}

const PRODUCT_ICONS = { static: Server, rotate: RefreshCw, 'res-ip': Globe2, 'res-gb': Layers3 }

// RFC 5737 addresses used only to illustrate the behavior of each product.
const DEMO_ADDRESSES = {
  static: ['192.0.2.24'],
  rotate: ['198.51.100.8', '198.51.100.62', '198.51.100.109'],
  'res-ip': ['203.0.113.24'],
  'res-gb': ['203.0.113.42', '203.0.113.76', '203.0.113.151']
} satisfies Record<ProductKey, string[]>

export default function LandingHero({ t, products, onSelectProduct }: LandingHeroProps) {
  const [demo, setDemo] = useState<{ key: ProductKey; attempts: number }>({ key: 'static', attempts: 0 })
  const active = products.find(product => product.key === demo.key) ?? products[0]
  const attempts = demo.key === active.key ? demo.attempts : 0
  const addresses = DEMO_ADDRESSES[active.key]
  const canRotate = addresses.length > 1
  const ip = addresses[attempts % addresses.length]

  return (
    <section className='lp-hero' aria-labelledby='lp-hero-title'>
      <div className='lp-wrap lp-hero-in'>
        <div className='lp-hero-copy'>
          <p className='lp-hero-protocols'>{t.protocols}</p>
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
        </div>

        <section className='lp-network' aria-label={t.demo.title}>
          <div className='lp-network-stage'>
            <div className='lp-network-art' aria-hidden>
              <div className='lp-network-orbits' />
            </div>
            <ul>
              {products.map(({ key, label }) => {
                const Icon = PRODUCT_ICONS[key]

                return (
                  <li key={key} className={`lp-network-node lp-network-${key}`}>
                    <button
                      type='button'
                      aria-pressed={active.key === key}
                      onClick={() => setDemo(previous => (previous.key === key ? previous : { key, attempts: 0 }))}
                    >
                      <Icon aria-hidden size={18} />
                      <span>{label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className='lp-network-core'>
              <div className='lp-network-output' role='status' aria-atomic='true'>
                <small>{t.demo.sampleIp}</small>
                <code key={`${active.key}-${attempts}`}>{ip}</code>
                {attempts > 0 && <small>{canRotate ? t.demo.rotated : t.demo.retained}</small>}
              </div>
              <button
                type='button'
                className='lp-network-try'
                onClick={() =>
                  setDemo(previous => ({
                    key: active.key,
                    attempts: previous.key === active.key ? previous.attempts + 1 : 1
                  }))
                }
              >
                {canRotate ? t.demo.rotate : t.demo.reconnect}
              </button>
            </div>
          </div>
          <div className='lp-network-plan'>
            <div>
              <strong>{active.label}</strong>
              <p>{active.summary}</p>
              {active.price && <small>{active.price}</small>}
            </div>
            <a href='#products' className='lp-btn lp-btn-glass' onClick={() => onSelectProduct(active.key)}>
              {t.demo.viewPlan} <ArrowDown aria-hidden size={16} />
            </a>
          </div>
        </section>
      </div>
      {t.stats.length > 0 && (
        <div className='lp-wrap'>
          <dl className='lp-hero-stats' aria-label={t.statsLabel}>
            {t.stats.slice(0, 4).map(([value, label]) => (
              <div key={`${value}-${label}`}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}
