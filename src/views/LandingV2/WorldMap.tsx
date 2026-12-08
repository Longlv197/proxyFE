'use client'

import { useState } from 'react'

import { LOCATIONS, type CountryCode } from './data'
import { MAP_H, MAP_LAT0, MAP_W, WORLD_DOTS } from './worldDots'

// Bản đồ chấm + điểm vị trí. Rê chuột / focus vào điểm hoặc chip bên dưới để xem chi tiết.
// Việt Nam (phần tử đầu) luôn hiện nhãn.
const pos = (lat: number, lon: number) => ({
  left: `${((lon + 180) / 360) * 100}%`,
  top: `${((((MAP_LAT0 - lat) / 360) * MAP_W) / MAP_H) * 100}%`
})

export default function WorldMap({ names }: { names: Record<CountryCode, { name: string; sub: string }> }) {
  const [active, setActive] = useState<string | null>(null)

  return (
    <div className='lp-map-card'>
      <div className='lp-map'>
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className='lp-map-dots' aria-hidden>
          <path d={WORLD_DOTS} />
        </svg>
        {LOCATIONS.map((l, i) => {
          const c = names[l.code]
          const on = active === l.code

          return (
            <button
              key={l.code}
              type='button'
              className={`lp-pin${i === 0 ? ' lp-pin-main' : ''}${on ? ' lp-on' : ''}`}
              style={pos(l.lat, l.lon)}
              aria-label={`${c.name}: ${c.sub}`}
              onMouseEnter={() => setActive(l.code)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(l.code)}
              onBlur={() => setActive(null)}
            >
              <span className='lp-pin-dot' />
              <span className='lp-pin-tip' role='tooltip'>
                <b>{c.name}</b>
                <small>{c.sub}</small>
              </span>
            </button>
          )
        })}
      </div>
      <ul className='lp-map-chips'>
        {LOCATIONS.map(l => (
          <li
            key={l.code}
            className={active === l.code ? 'lp-on' : undefined}
            onMouseEnter={() => setActive(l.code)}
            onMouseLeave={() => setActive(null)}
          >
            <svg className='lp-flag' viewBox='0 0 30 20' aria-hidden dangerouslySetInnerHTML={{ __html: l.flag }} />
            {names[l.code].name}
          </li>
        ))}
      </ul>
    </div>
  )
}
