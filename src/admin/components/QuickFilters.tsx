'use client'
import { useListQuery } from '@payloadcms/ui'
import type { Where } from 'payload'
import React from 'react'

import type { QuickFilter } from '../quickFilters'

const resolveValue = (v: QuickFilter['value']) => {
  if (typeof v !== 'string' || !v.startsWith('$')) return v
  const now = new Date()
  const y = now.getFullYear()
  switch (v) {
    case '$now':
      return now.toISOString()
    case '$weekAgo':
      return new Date(now.getTime() - 7 * 86_400_000).toISOString()
    case '$monthStart':
      return new Date(y, now.getMonth(), 1).toISOString()
    case '$yearStart':
      return new Date(y, 0, 1).toISOString()
    case '$year':
      return y
    case '$lastYear':
      return y - 1
    default:
      return v
  }
}

// isti oblik koji pravi i ugrađeni "Filteri": { and: [ { polje: { operator: vrednost } } ] }
const toWhere = (f: QuickFilter): Where => ({
  and: [f, ...(f.also ? [f.also] : [])].map((c) => ({ [c.field]: { [c.operator]: resolveValue(c.value) } })),
})

/** Dugmići sa gotovim filterima iznad tabele. Klik primenjuje filter, "Svi" ga poništava. */
export const QuickFilters = ({ filters }: { filters: QuickFilter[] }) => {
  const { query, handleWhereChange } = useListQuery()
  const current = query?.where as { and?: Record<string, Record<string, unknown>>[] } | undefined
  const hasFilter = Boolean(current && Object.keys(current).length)

  // Ugrađeni konstruktor filtera pokušava da prenese staru vrednost (npr. datum) u novo polje i ume da pukne
  // ("Invalid time value"); zato pri promeni prvo poništimo stari filter, pa primenimo novi.
  const apply = async (where: Where) => {
    if (hasFilter && Object.keys(where).length) await handleWhereChange?.({})
    await handleWhereChange?.(where)
  }

  const isActive = (f: QuickFilter) => {
    const first = current?.and?.[0]?.[f.field]
    if (!first || current?.and?.length !== (f.also ? 2 : 1)) return false
    if (f.also && !current.and[1]?.[f.also.field]) return false
    const [op, val] = Object.entries(first)[0] ?? []
    // dinamične vrednosti (datumi) porede se samo po polju i operatoru
    const dynamic = typeof f.value === 'string' && f.value.startsWith('$') && !['$year', '$lastYear'].includes(f.value)
    return op === f.operator && (dynamic || String(val) === String(resolveValue(f.value)))
  }

  return (
    <div className="kss-quick" role="group" aria-label="Gotovi filteri">
      <span className="kss-quick__label">Brzi filteri</span>
      <button type="button" className={`kss-quick__chip ${hasFilter ? '' : 'is-active'}`} onClick={() => void apply({})}>
        Svi
      </button>
      {filters.map((f) => {
        const active = isActive(f)
        return (
          <button key={f.label} type="button" className={`kss-quick__chip ${active ? 'is-active' : ''}`} aria-pressed={active} onClick={() => void apply(active ? {} : toWhere(f))}>
            {f.label}
          </button>
        )
      })}
    </div>
  )
}
