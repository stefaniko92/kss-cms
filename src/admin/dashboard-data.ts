import { getTenantFromCookie } from '@payloadcms/plugin-multi-tenant/utilities'
import type { PayloadRequest, Where } from 'payload'

import type { Match } from '../sports/types'
import { toLatin } from './latin'
import { getAdminTenants, type AdminTenant } from './tenants'

type Perm = (collection: string, action: 'create' | 'read') => boolean

export type ActivityItem = {
  id: number
  type: string
  collection: string
  title: string
  tenant?: AdminTenant
  updatedAt: string
  draft: boolean
}

export type TodoItem = { label: string; hint: string; count: number; href: string }
export type KpiItem = { label: string; value: number; hint: string; icon: 'article' | 'edit' | 'check' | 'doc' | 'people' | 'trophy'; tone?: 'amber' | 'green' | 'violet'; href?: string }

export type DashboardData = {
  tenants: AdminTenant[]
  scope: AdminTenant | null
  /** kartice sa brojkama: samo za ono što korisnik uređuje (najviše 4) */
  kpis: KpiItem[]
  /** rečenica ispod pozdrava */
  summary: string
  /** grafikon objava i struktura sadržaja: samo za one koji pišu vesti */
  showCharts: boolean
  months: { key: string; label: string; news: number; reports: number }[]
  mix: { label: string; value: number; color: string }[]
  activity: ActivityItem[]
  todo: TodoItem[]
  matches: { live: MatchRow[]; last: MatchRow[]; next: MatchRow[]; cachedAt: string | null } | null
}

export type MatchRow = Match & { leagueName: string }

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec']

export async function loadDashboard(req: PayloadRequest, can: Perm, adminPath: string): Promise<DashboardData> {
  const { payload, user } = req
  const u = user as unknown as { roles?: string[]; tenants?: { tenant: number | { id: number } }[] }
  const isSuper = Boolean(u.roles?.includes('super-admin'))
  const mine = new Set((u.tenants ?? []).map((t) => (typeof t.tenant === 'object' ? t.tenant.id : t.tenant)))
  const allTenants = (await getAdminTenants(payload)).filter((t) => isSuper || mine.has(t.id))

  const selectedId = getTenantFromCookie(req.headers, payload.db.defaultIDType)
  const scope = allTenants.find((t) => String(t.id) === String(selectedId)) ?? null
  const tenantById = new Map(allTenants.map((t) => [t.id, t]))

  const scoped = (...extra: Where[]): Where => ({ and: [...(scope ? [{ tenant: { equals: scope.id } }] : []), ...extra] })

  const count = async (collection: string, where: Where) => {
    if (!can(collection, 'read')) return 0
    try {
      return (await payload.count({ collection: collection as 'articles', where, user, overrideAccess: false })).totalDocs
    } catch {
      return 0
    }
  }

  const now = new Date()
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const prevStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))
  const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1))
  const published = { _status: { equals: 'published' } } as Where
  const draft = { _status: { equals: 'draft' } } as Where

  // šta korisnik uređuje: tabla prikazuje samo to (urednik dokumenata ne vidi brojke o vestima i sl.)
  const writes = {
    articles: can('articles', 'create'),
    documents: can('documents', 'create'),
    pages: can('pages', 'create'),
    teams: can('team-seasons', 'create'),
    people: can('people', 'create'),
    organs: can('organ-members', 'create'),
    competitions: can('competitions', 'create'),
  }
  const ifW = (on: boolean, p: () => Promise<number>) => (on ? p() : Promise.resolve(0))
  const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 6, now.getUTCDate())).toISOString()

  const [pubNow, pubPrev, draftA, draftD, draftP, articles, documents, news, reports, pages, teamSeasons, people, organs, competitions] = await Promise.all([
    ifW(writes.articles, () => count('articles', scoped(published, { publishedAt: { greater_than_equal: monthStart.toISOString() } }))),
    ifW(writes.articles, () => count('articles', scoped(published, { publishedAt: { greater_than_equal: prevStart.toISOString() } }, { publishedAt: { less_than: monthStart.toISOString() } }))),
    ifW(writes.articles, () => count('articles', scoped(draft))),
    ifW(writes.documents, () => count('documents', scoped(draft))),
    ifW(writes.pages, () => count('pages', scoped(draft))),
    ifW(writes.articles, () => count('articles', scoped())),
    ifW(writes.documents, () => count('documents', scoped())),
    ifW(writes.articles, () => count('articles', scoped({ kind: { equals: 'news' } }))),
    ifW(writes.articles, () => count('articles', scoped({ kind: { equals: 'match-report' } }))),
    ifW(writes.pages, () => count('pages', scoped())),
    ifW(writes.teams, () => count('team-seasons', scoped())),
    ifW(writes.people, () => count('people', scoped())),
    ifW(writes.organs, () => count('organ-members', scoped())),
    ifW(writes.competitions, () => count('competitions', scoped())),
  ])

  // objave po mesecima (poslednjih 12): jedan upit, grupisanje u memoriji
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(chartStart.getUTCFullYear(), chartStart.getUTCMonth() + i, 1))
    return { key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`, label: MONTHS[d.getUTCMonth()], news: 0, reports: 0 }
  })
  if (writes.articles) {
    const rows = await payload.find({
      collection: 'articles',
      where: scoped(published, { publishedAt: { greater_than_equal: chartStart.toISOString() } }),
      select: { publishedAt: true, kind: true },
      limit: 20000,
      pagination: false,
      depth: 0,
      user,
      overrideAccess: false,
    })
    for (const r of rows.docs) {
      if (!r.publishedAt) continue
      const d = new Date(r.publishedAt)
      const m = months.find((x) => x.key === `${d.getUTCFullYear()}-${d.getUTCMonth()}`)
      if (m) r.kind === 'match-report' ? m.reports++ : m.news++
    }
  }

  // poslednje izmene: samo ono što korisnik uređuje; naslovi latinicom (deo sadržaja je ćirilicom)
  const feed = async (on: boolean, collection: string, type: string, titleOf: string | ((doc: Record<string, unknown>) => string), drafts = false): Promise<ActivityItem[]> => {
    if (!on) return []
    const res = await payload.find({
      collection: collection as 'articles',
      where: scoped(),
      sort: '-updatedAt',
      limit: 6,
      depth: typeof titleOf === 'string' ? 0 : 1,
      ...(drafts ? { draft: true } : {}),
      user,
      overrideAccess: false,
    })
    return res.docs.map((d) => {
      const doc = d as unknown as Record<string, unknown>
      return {
        id: d.id,
        type,
        collection,
        title: toLatin(String((typeof titleOf === 'string' ? doc[titleOf] : titleOf(doc)) || '(bez naslova)')),
        tenant: tenantById.get((typeof doc.tenant === 'object' && doc.tenant ? (doc.tenant as { id: number }).id : doc.tenant) as number),
        updatedAt: d.updatedAt,
        draft: doc._status === 'draft',
      }
    })
  }
  const activity = (
    await Promise.all([
      feed(writes.articles, 'articles', 'Članak', 'title', true),
      feed(writes.documents, 'documents', 'Dokument', 'title', true),
      feed(writes.pages, 'pages', 'Stranica', 'title', true),
      feed(writes.teams, 'team-seasons', 'Selekcija', 'title'),
      feed(writes.people, 'people', 'Osoba', 'fullName'),
      // član organa: „Ime Prezime – funkcija"
      feed(writes.organs, 'organ-members', 'Organ saveza', (d) => [(d.person as { fullName?: string } | null)?.fullName, d.role].filter(Boolean).join(' – ')),
    ])
  )
    .flat()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8)

  // za doradu
  const tenantQs = scope ? `&where[and][1][tenant][equals]=${scope.id}` : ''
  const link = (collection: string, field: string, op: string, value: string) => `${adminPath}/collections/${collection}?where[and][0][${field}][${op}]=${value}${tenantQs}`
  // „bez naslovne slike": samo vesti iz poslednjih 6 meseci (stare uvezene vesti bez slike su očekivane)
  const [noHero, noPhoto, noFile] = await Promise.all([
    ifW(writes.articles, () => count('articles', scoped({ heroImage: { exists: false } }, { publishedAt: { greater_than_equal: sixMonthsAgo } }))),
    ifW(writes.people, () => count('people', scoped({ photo: { exists: false } }))),
    ifW(writes.documents, () => count('documents', scoped({ file: { exists: false } }))),
  ])
  const drafts = draftA + draftD + draftP
  const todo: TodoItem[] = [
    { label: 'Nacrti koji čekaju objavu', hint: [writes.articles && 'članci', writes.documents && 'dokumenta', writes.pages && 'stranice'].filter(Boolean).join(', '), count: drafts, href: link(draftA ? 'articles' : draftD ? 'documents' : 'pages', '_status', 'equals', 'draft') },
    { label: 'Nove vesti bez naslovne slike', hint: 'Objavljene u poslednjih 6 meseci', count: noHero, href: `${link('articles', 'heroImage', 'exists', 'false')}&where[and][2][publishedAt][greater_than_equal]=${sixMonthsAgo}` },
    { label: 'Dokumenta bez priloženog fajla', hint: 'Nema PDF-a uz odluku', count: noFile, href: link('documents', 'file', 'exists', 'false') },
    { label: 'Osobe bez fotografije', hint: 'Igrači i treneri reprezentacija', count: noPhoto, href: link('people', 'photo', 'exists', 'false') },
  ].filter((t) => t.count > 0)

  // utakmice iz keša (bez novih poziva ka DScore-u)
  let matches: DashboardData['matches'] = null
  if (writes.competitions) {
    const cache = await payload.find({ collection: 'sports-cache', where: { kind: { equals: 'schedule' } }, limit: 80, depth: 0, overrideAccess: true })
    const all: MatchRow[] = []
    let cachedAt: string | null = null
    for (const doc of cache.docs) {
      const d = doc.data as { league?: { name?: string }; matches?: Match[] }
      for (const m of d.matches ?? []) all.push({ ...m, leagueName: d.league?.name ?? '' })
      if (!cachedAt || doc.fetchedAt > cachedAt) cachedAt = doc.fetchedAt
    }
    const t = now.getTime()
    const day = 86_400_000
    const live = all.filter((m) => m.status === 'live')
    const last = all.filter((m) => m.status === 'finished' && t - new Date(m.startsAt).getTime() < 21 * day).sort((a, b) => b.startsAt.localeCompare(a.startsAt)).slice(0, 5)
    const next = all.filter((m) => m.status === 'scheduled' && new Date(m.startsAt).getTime() >= t - 3 * 3600_000 && new Date(m.startsAt).getTime() - t < 21 * day).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 5)
    matches = { live, last, next, cachedAt }
  }

  const mix = [
    { label: 'Vesti', value: news - 0, color: 'var(--kss-primary)' },
    { label: 'Izveštaji', value: reports, color: 'var(--kss-accent)' },
    { label: 'Dokumenta', value: documents, color: '#f59e0b' },
    { label: 'Stranice', value: pages, color: '#10b981' },
    { label: 'Selekcije', value: teamSeasons, color: '#8b5cf6' },
  ].filter((m) => m.value > 0)

  const fmt = (n: number) => n.toLocaleString('sr-Latn-RS')
  const listHref = (collection: string, extra = '') => `${adminPath}/collections/${collection}${extra || (scope ? `?where[and][0][tenant][equals]=${scope.id}` : '')}`
  const kpis: KpiItem[] = [
    ...(writes.articles
      ? [
          { label: 'Objavljeno ovog meseca', value: pubNow, hint: `prošli mesec: ${fmt(pubPrev)}`, icon: 'article' as const },
          { label: 'Nacrti', value: draftA, hint: 'čekaju objavu', icon: 'edit' as const, tone: 'amber' as const, href: link('articles', '_status', 'equals', 'draft') },
          { label: 'Ukupno članaka', value: articles, hint: 'u arhivi', icon: 'check' as const, tone: 'green' as const, href: listHref('articles') },
        ]
      : []),
    ...(writes.documents ? [{ label: 'Dokumenta', value: documents, hint: noFile ? `bez PDF-a: ${fmt(noFile)}` : 'odluke i saopštenja', icon: 'doc' as const, tone: 'violet' as const, href: listHref('documents') }] : []),
    ...(writes.teams ? [{ label: 'Selekcije', value: teamSeasons, hint: 'reprezentacije po sezonama', icon: 'trophy' as const, tone: 'green' as const, href: listHref('team-seasons') }] : []),
    ...(writes.people ? [{ label: 'Igrači i treneri', value: people, hint: noPhoto ? `bez fotografije: ${fmt(noPhoto)}` : 'sa fotografijama', icon: 'people' as const, href: listHref('people') }] : []),
    ...(writes.organs ? [{ label: 'Organi saveza', value: organs, hint: 'članovi i funkcije', icon: 'people' as const, tone: 'violet' as const, href: listHref('organ-members') }] : []),
    ...(writes.competitions ? [{ label: 'Takmičenja', value: competitions, hint: 'lige i kupovi', icon: 'trophy' as const, tone: 'amber' as const, href: listHref('competitions') }] : []),
  ].slice(0, 4)

  // rečenica ispod pozdrava: o onome što korisnik radi
  const summary = writes.articles
    ? `${pubNow > 0 ? `Ovog meseca objavljeno je ${fmt(pubNow)} ${pubNow === 1 ? 'članak' : 'članaka'}` : 'Ovog meseca još nema objavljenih članaka'}${drafts > 0 ? `, a ${fmt(drafts)} čeka objavu.` : '.'}`
    : writes.documents
      ? `U arhivi je ${fmt(documents)} dokumenata${noFile ? `, od toga ${fmt(noFile)} bez priloženog PDF-a` : ''}.`
      : writes.teams || writes.people
        ? `${fmt(teamSeasons)} selekcija i ${fmt(people)} igrača i trenera${noPhoto ? `; ${fmt(noPhoto)} još nema fotografiju` : ''}.`
        : writes.organs
          ? `Organi saveza: ${fmt(organs)} članova i funkcija.`
          : ''

  return {
    tenants: allTenants,
    scope,
    kpis,
    summary,
    showCharts: writes.articles,
    months,
    mix,
    activity,
    todo,
    matches,
  }
}
