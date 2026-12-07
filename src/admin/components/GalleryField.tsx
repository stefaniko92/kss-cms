'use client'
import { FieldLabel, toast, useConfig, useField } from '@payloadcms/ui'
import type { UploadFieldClientProps } from 'payload'
import React, { useCallback, useEffect, useRef, useState } from 'react'

import { PHOTO_HINT } from '../../editor/imageHint'

type Id = number | string
type Thumb = { id: Id; url: string; alt: string }
type MediaDoc = { id: Id; url?: string; alt?: string; filename?: string; mimeType?: string; sizes?: Record<string, { url?: string }> }

const toThumb = (d: MediaDoc): Thumb => ({ id: d.id, url: d.sizes?.thumbnail?.url || d.url || '', alt: d.alt || d.filename || '' })

/** Biblioteka slika: mreža sličica, pretraga, klik označava, dugme dole potvrđuje izbor */
const Picker = ({ api, exclude, onDone, onClose }: { api: string; exclude: Id[]; onDone: (docs: Thumb[]) => void; onClose: () => void }) => {
  const [docs, setDocs] = useState<Thumb[]>([])
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState<Thumb[]>([])

  useEffect(() => {
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      setLoading(true)
      const q = new URLSearchParams({ limit: '40', page: String(page), depth: '0', sort: '-createdAt' })
      q.set('where[mimeType][like]', 'image')
      if (search.trim()) {
        q.set('where[or][0][alt][like]', search.trim())
        q.set('where[or][1][filename][like]', search.trim())
      }
      fetch(`${api}/media?${q}`, { credentials: 'include', signal: ctrl.signal })
        .then((r) => r.json())
        .then((res: { docs?: MediaDoc[]; hasNextPage?: boolean }) => {
          const list = (res.docs ?? []).map(toThumb)
          setDocs((d) => (page === 1 ? list : [...d, ...list]))
          setMore(Boolean(res.hasNextPage))
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }, 250)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [api, page, search])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const isPicked = (id: Id) => picked.some((p) => String(p.id) === String(id))
  const toggle = (d: Thumb) => setPicked((p) => (isPicked(d.id) ? p.filter((x) => String(x.id) !== String(d.id)) : [...p, d]))

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--theme-bg)', borderRadius: 10, width: 'min(1100px, 100%)', maxHeight: '100%', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '1px solid var(--theme-elevation-100)' }}>
          <strong style={{ fontSize: 18 }}>Izaberite fotografije</strong>
          <input
            autoFocus
            placeholder="Pretraga po nazivu ili opisu…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            style={{ flex: 1, padding: '8px 12px', borderRadius: 6, border: '1px solid var(--theme-elevation-150)', background: 'var(--theme-input-bg)', color: 'inherit' }}
          />
          <button type="button" onClick={onClose} aria-label="Zatvori" style={{ border: 0, background: 'none', fontSize: 24, cursor: 'pointer', color: 'inherit' }}>
            ×
          </button>
        </div>
        <div style={{ overflowY: 'auto', padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
          {docs.map((d) => {
            const on = isPicked(d.id)
            const already = exclude.some((x) => String(x) === String(d.id))
            return (
              <button
                key={String(d.id)}
                type="button"
                disabled={already}
                onClick={() => toggle(d)}
                title={already ? 'Već je u galeriji' : d.alt}
                style={{
                  position: 'relative',
                  aspectRatio: '4 / 3',
                  padding: 0,
                  border: 0,
                  borderRadius: 6,
                  overflow: 'hidden',
                  cursor: already ? 'default' : 'pointer',
                  opacity: already ? 0.35 : 1,
                  outline: on ? '3px solid var(--theme-success-500)' : '1px solid var(--theme-elevation-150)',
                  outlineOffset: on ? -3 : 0,
                  background: 'var(--theme-elevation-100)',
                }}
              >
                {d.url && <img src={d.url} alt={d.alt} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                {on && (
                  <span style={{ position: 'absolute', right: 6, top: 6, width: 24, height: 24, borderRadius: 12, background: 'var(--theme-success-500)', color: '#fff', fontSize: 13, fontWeight: 700, lineHeight: '24px' }}>
                    {picked.findIndex((p) => String(p.id) === String(d.id)) + 1}
                  </span>
                )}
              </button>
            )
          })}
          {!docs.length && !loading && <p style={{ gridColumn: '1 / -1', opacity: 0.7 }}>Nema slika.</p>}
          {more && (
            <button type="button" className="btn btn--style-secondary btn--size-small" style={{ gridColumn: '1 / -1', margin: '8px auto' }} disabled={loading} onClick={() => setPage((p) => p + 1)}>
              {loading ? 'Učitavanje…' : 'Učitaj još'}
            </button>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 20px', borderTop: '1px solid var(--theme-elevation-100)' }}>
          <span style={{ opacity: 0.75 }}>{picked.length ? `Izabrano: ${picked.length} (redosled kao što ste kliktali)` : 'Kliknite na fotografije koje želite da dodate.'}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn--style-secondary btn--size-medium" style={{ margin: 0 }} onClick={onClose}>
              Otkaži
            </button>
            <button type="button" className="btn btn--style-primary btn--size-medium" style={{ margin: 0 }} disabled={!picked.length} onClick={() => onDone(picked)}>
              {picked.length ? `Dodaj izabrane (${picked.length})` : 'Dodaj izabrane'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

const tenantFromCookie = () => {
  const m = document.cookie.match(/(?:^|;\s*)payload-tenant=([^;]+)/)
  return m ? decodeURIComponent(m[1]) : null
}

/**
 * Polje galerije: zona za prevlačenje fotografija (otpremanje više odjednom), izbor iz biblioteke sa potvrdom,
 * sličice sa promenom redosleda (prevlačenje) i brisanjem.
 */
export const GalleryField = ({ path, field }: UploadFieldClientProps) => {
  const { value, setValue } = useField<Id[]>({ path })
  const ids: Id[] = (Array.isArray(value) ? value : []).map((v) => (typeof v === 'object' && v ? (v as { id: Id }).id : v))
  const {
    config: { serverURL, routes },
  } = useConfig()
  const api = `${serverURL}${routes.api}`

  const [thumbs, setThumbs] = useState<Record<string, Thumb>>({})
  const [uploading, setUploading] = useState(0)
  const [over, setOver] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)

  // sličice za izabrane slike koje još nismo učitali
  const missing = ids.filter((id) => !thumbs[String(id)])
  useEffect(() => {
    if (!missing.length) return
    const q = new URLSearchParams({ limit: String(missing.length), depth: '0' })
    missing.forEach((id, i) => q.set(`where[id][in][${i}]`, String(id)))
    fetch(`${api}/media?${q}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((res: { docs?: MediaDoc[] }) => setThumbs((t) => ({ ...t, ...Object.fromEntries((res.docs ?? []).map((d) => [String(d.id), toThumb(d)])) })))
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missing.join(',')])

  const add = useCallback((newIds: Id[]) => setValue([...ids, ...newIds.filter((id) => !ids.some((x) => String(x) === String(id)))]), [ids, setValue])

  const upload = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'))
    if (!images.length) return
    setUploading((n) => n + images.length)
    const tenant = tenantFromCookie()
    const done: Id[] = []
    for (const file of images) {
      const body = new FormData()
      body.append('file', file)
      body.append('_payload', JSON.stringify({ alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), ...(tenant ? { tenant } : {}) }))
      try {
        const res = await fetch(`${api}/media`, { method: 'POST', body, credentials: 'include' })
        const json = await res.json()
        if (!res.ok) throw new Error(json?.errors?.[0]?.message || res.statusText)
        const d = json.doc
        setThumbs((t) => ({ ...t, [String(d.id)]: toThumb(d) }))
        done.push(d.id)
      } catch (e) {
        toast.error(`${file.name}: ${(e as Error).message}`)
      } finally {
        setUploading((n) => n - 1)
      }
    }
    if (done.length) {
      add(done)
      toast.success(done.length === 1 ? 'Fotografija je dodata' : `Dodato fotografija: ${done.length}`)
    }
  }

  const [picking, setPicking] = useState(false)

  const move = (from: number, to: number) => {
    if (from === to) return
    const next = [...ids]
    const [x] = next.splice(from, 1)
    next.splice(to, 0, x)
    setValue(next)
  }

  return (
    <div className="field-type kss-gallery" style={{ marginBottom: 24 }}>
      <FieldLabel label={field?.label || 'Fotografije'} path={path} />

      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
        onDragOver={(e) => {
          if (dragIndex !== null) return
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          if (dragIndex !== null) return
          e.preventDefault()
          setOver(false)
          void upload([...e.dataTransfer.files])
        }}
        style={{
          border: `2px dashed ${over ? 'var(--theme-success-500)' : 'var(--theme-elevation-250)'}`,
          background: over ? 'var(--theme-success-50)' : 'var(--theme-elevation-50)',
          borderRadius: 8,
          padding: '28px 16px',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all .15s',
        }}
      >
        <div style={{ fontSize: 28, lineHeight: 1, marginBottom: 8, opacity: 0.6 }}>⇪</div>
        <div style={{ fontWeight: 600 }}>{uploading ? `Otpremanje… (preostalo ${uploading})` : 'Prevucite fotografije ovde'}</div>
        <div style={{ fontSize: 13, opacity: 0.7, marginTop: 4 }}>ili kliknite da ih izaberete sa računara (može više odjednom)</div>
        <div style={{ fontSize: 12, opacity: 0.6, marginTop: 6 }}>{PHOTO_HINT}</div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void upload([...(e.target.files ?? [])])
            e.target.value = ''
          }}
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '10px 0' }}>
        <button type="button" className="btn btn--style-secondary btn--size-small" style={{ margin: 0 }} onClick={() => setPicking(true)}>
          Izaberi iz biblioteke
        </button>
        <span style={{ fontSize: 13, opacity: 0.7 }}>
          {ids.length ? `Izabrano: ${ids.length}. Redosled menjate prevlačenjem sličica.` : 'Još nema izabranih fotografija.'}
        </span>
      </div>

      {ids.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
          {ids.map((id, i) => {
            const t = thumbs[String(id)]
            return (
              <div
                key={String(id)}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragIndex !== null) move(dragIndex, i)
                  setDragIndex(null)
                }}
                onDragEnd={() => setDragIndex(null)}
                title={t?.alt}
                style={{
                  position: 'relative',
                  aspectRatio: '4 / 3',
                  borderRadius: 6,
                  overflow: 'hidden',
                  background: 'var(--theme-elevation-100)',
                  cursor: 'grab',
                  opacity: dragIndex === i ? 0.4 : 1,
                  outline: '1px solid var(--theme-elevation-150)',
                }}
              >
                {t?.url && <img src={t.url} alt={t.alt} style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />}
                <span style={{ position: 'absolute', left: 4, top: 4, background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: 11, borderRadius: 4, padding: '0 5px' }}>{i + 1}</span>
                <button
                  type="button"
                  aria-label="Ukloni iz galerije"
                  onClick={() => setValue(ids.filter((_, j) => j !== i))}
                  style={{ position: 'absolute', right: 4, top: 4, width: 22, height: 22, borderRadius: 11, border: 0, background: 'rgba(0,0,0,.65)', color: '#fff', cursor: 'pointer', lineHeight: '22px', padding: 0 }}
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
      )}

      {picking && (
        <Picker
          api={api}
          exclude={ids}
          onClose={() => setPicking(false)}
          onDone={(docs) => {
            setThumbs((t) => ({ ...t, ...Object.fromEntries(docs.map((d) => [String(d.id), d])) }))
            add(docs.map((d) => d.id))
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}
