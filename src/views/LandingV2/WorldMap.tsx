'use client'

import { useState } from 'react'

import { LOCATIONS } from './data'
import { MAP_H, MAP_LAT0, MAP_W, WORLD_DOTS } from './worldDots'

// Bản đồ chấm + điểm vị trí. Rê chuột / focus vào điểm hoặc chip bên dưới để xem chi tiết.
// Việt Nam (phần tử đầu) luôn hiện nhãn.
const pos = (lat: number, lon: number) => ({
  left: `${((lon + 180) / 360) * 100}%`,
  top: `${((((MAP_LAT0 - lat) / 360) * MAP_W) / MAP_H) * 100}%`
})

export default function WorldMap() {
  const [active, setActive] = useState<string | null>(null)

  return (
    <div className='lp-map-card'>
      <div className='lp-map'>
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className='lp-map-dots' aria-hidden>
          <path d={WORLD_DOTS} />
        </svg>
        {LOCATIONS.map((l, i) => {
          const on = active === l.name

          return (
            <button
              key={l.name}
              type='button'
              className={`lp-pin${i === 0 ? ' lp-pin-main' : ''}${on ? ' lp-on' : ''}`}
              style={pos(l.lat, l.lon)}
              aria-label={`${l.name}: ${l.sub}`}
              onMouseEnter={() => setActive(l.name)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(l.name)}
              onBlur={() => setActive(null)}
            >
              <span className='lp-pin-dot' />
              <span className='lp-pin-tip' role='tooltip'>
                <b>{l.name}</b>
                <small>{l.sub}</small>
              </span>
            </button>
          )
        })}
      </div>
      <ul className='lp-map-chips'>
        {LOCATIONS.map(l => (
          <li
            key={l.name}
            className={active === l.name ? 'lp-on' : undefined}
            onMouseEnter={() => setActive(l.name)}
            onMouseLeave={() => setActive(null)}
          >
            <svg className='lp-flag' viewBox='0 0 30 20' aria-hidden dangerouslySetInnerHTML={{ __html: l.flag }} />
            {l.name}
          </li>
        ))}
      </ul>
    </div>
  )
}
