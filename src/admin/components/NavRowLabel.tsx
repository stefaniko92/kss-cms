'use client'
import { useRowLabel } from '@payloadcms/ui'
import React from 'react'

const KIND: Record<string, string> = { feature: 'veliki meni', columns: 'kolone', leagues: 'automatski' }

/** Naslov reda u meniju: naziv stavke i vrsta, umesto „Stavka 01" */
export const NavRowLabel = () => {
  const { data, rowNumber } = useRowLabel<{ label?: string; kind?: string; hidden?: boolean }>()
  const extra = [KIND[data?.kind ?? ''], data?.hidden ? 'sakriveno' : ''].filter(Boolean).join(', ')
  return (
    <span>
      {data?.label || `Stavka ${String((rowNumber ?? 0) + 1).padStart(2, '0')}`}
      {extra && <span style={{ opacity: 0.6 }}> ({extra})</span>}
    </span>
  )
}
