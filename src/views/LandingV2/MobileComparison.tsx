import { useState } from 'react'

import type { ProductKey } from './data'
import type { LandingDict } from './i18n'

type ComparisonPlan = {
  key: ProductKey
  name: string
  values: string[]
}

type MobileComparisonProps = {
  plans: ComparisonPlan[]
  criteria: string[]
  t: LandingDict['products']
}

export default function MobileComparison({ plans, criteria, t }: MobileComparisonProps) {
  const [firstKey, setFirstKey] = useState<ProductKey>()
  const [secondKey, setSecondKey] = useState<ProductKey>()
  const first = plans.find(plan => plan.key === firstKey) ?? plans[0]
  const remaining = plans.filter(plan => plan.key !== first.key)
  const second = remaining.find(plan => plan.key === secondKey) ?? remaining[0]
  const columns = second ? [first, second] : [first]

  return (
    <div className='lp-mobile-compare'>
      {second && (
        <div className='lp-compare-selects'>
          <label>
            {t.cmpFirstPlan}
            <select value={first.key} onChange={event => setFirstKey(event.target.value as ProductKey)}>
              {plans.map(plan => (
                <option key={plan.key} value={plan.key}>
                  {plan.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.cmpSecondPlan}
            <select value={second.key} onChange={event => setSecondKey(event.target.value as ProductKey)}>
              {remaining.map(plan => (
                <option key={plan.key} value={plan.key}>
                  {plan.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <table className='lp-mobile-cmp-table' aria-label={t.cmpTitle}>
        <thead>
          <tr>
            <th scope='col'>{t.cmpCriteria}</th>
            {columns.map(plan => (
              <th scope='col' key={plan.key}>
                {plan.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {criteria.map((label, index) => (
            <tr key={label}>
              <th scope='row'>{label}</th>
              {columns.map(plan => (
                <td key={plan.key}>{plan.values[index]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
