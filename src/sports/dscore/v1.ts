/**
 * DScore partnerski API (`/api/v1`, Bearer ključ). Za razliku od javnih adresa, ovaj API radi i sa servera
 * (javne adrese iza Cloudflare provere blokiraju adrese hosting provajdera).
 *
 * Ograničenja: obuhvata samo lige dodeljene ključu (≈ 12), vraća rezultate po četvrtinama i halu,
 * ali ne i sudije, logotipe klubova, link prenosa, tabelu ni statistiku — to se dopunjuje iz prethodnog keša / računa kod nas.
 */
import { cached } from '../cache'
import type { League, Match, TeamRef } from '../types'
import { dscoreGet } from './client'
import { deriveStatus } from './normalize'

type Raw = Record<string, unknown>
type Page = { data: Raw[]; meta?: { last_page?: number } }
export type ScheduleData = { league: League; matches: Match[]; teams: TeamRef[] }

const PER_PAGE = 100
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0)
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

async function allPages(path: string): Promise<Raw[]> {
  const sep = path.includes('?') ? '&' : '?'
  const first = await dscoreGet<Page>(`${path}${sep}per_page=${PER_PAGE}&page=1`, { lane: 'live' })
  const last = first.meta?.last_page ?? 1
  const rest: Raw[][] = []
  for (let p = 2; p <= last; p++) rest.push((await dscoreGet<Page>(`${path}${sep}per_page=${PER_PAGE}&page=${p}`, { lane: 'live' })).data)
  return [...first.data, ...rest.flat()]
}

/** ID-jevi liga koje partnerski API dozvoljava ovom ključu */
export async function v1LeagueIds(): Promise<Set<number>> {
  try {
    const { data } = await cached<number[]>({
      key: 'v1:leagues',
      kind: 'leagues',
      ttl: 6 * 3600,
      fetcher: async () => (await allPages('api/v1/leagues')).map((l) => num(l.ID)).filter(Boolean),
    })
    return new Set(data)
  } catch {
    return new Set()
  }
}

export const fetchV1Results = (leagueId: number) => allPages(`api/v1/leagues/${leagueId}/fixtures/results`)

/** Rezultati iz `/fixtures/results` → naš model; ono što v1 ne daje (logotipi, sudije, prenos) preuzima se iz prethodnog keša. */
export function normalizeV1(leagueId: number, rows: Raw[], prev?: ScheduleData | null, now = new Date()): ScheduleData {
  const prevMatch = new Map((prev?.matches ?? []).map((m) => [m.id, m]))
  // logotipi stižu uz utakmice (lista timova ih nema), pa se uzimaju sa njih
  const prevTeam = new Map<number, TeamRef>((prev?.teams ?? []).map((t) => [t.id, t]))
  for (const m of prev?.matches ?? []) for (const t of [m.home, m.away]) if (t.logo && !prevTeam.get(t.id)?.logo) prevTeam.set(t.id, { id: t.id, name: t.name, logo: t.logo, clubId: t.clubId, city: t.city })
  const team = (id: number, name: string): TeamRef => {
    const p = prevTeam.get(id)
    return { id, name, logo: p?.logo ?? null, clubId: p?.clubId ?? null, city: p?.city ?? null }
  }

  const matches: Match[] = rows.map((r) => {
    const id = num(r.FixtureId)
    const old = prevMatch.get(id)
    const startsAt = `${String(r.Time ?? '').replace(/Z$/, '')}.000000Z`
    const side = (s: 'A' | 'B') => [1, 2, 3, 4].map((i) => num(r[`${['First', 'Second', 'Third', 'Fourth'][i - 1]}QuarterResultTeam${s}`]))
    const finalA = num(r.FinalResultTeamA)
    const finalB = num(r.FinalResultTeamB)
    const hasScore = finalA + finalB > 0
    const start = new Date(startsAt).getTime()
    // v1 ne kaže da li je utakmica gotova: rezultat stariji od 3 h smatramo završenim, noviji uživo
    const status = deriveStatus({ winner: hasScore && Number.isFinite(start) && now.getTime() > start + 3 * 3600_000, hasScore, startsAt, forfeit: false, now })
    const show = status !== 'scheduled'
    return {
      id,
      leagueId,
      round: r.Round == null ? null : num(r.Round),
      roundLabel: old?.roundLabel ?? null,
      startsAt,
      status,
      forfeit: old?.forfeit ?? false,
      home: { ...team(num(r.FirstTeamId), String(r.FirstTeam ?? '')), score: show ? finalA : null },
      away: { ...team(num(r.SecondTeamId), String(r.SecondTeam ?? '')), score: show ? finalB : null },
      periods: show ? { home: side('A'), away: side('B'), overtimeHome: num(r.ExtraTimeResultTeamA), overtimeAway: num(r.ExtraTimeResultTeamB) } : null,
      venue: str(r.Arena) ? { name: str(r.Arena)!, city: old?.venue?.city ?? null, lat: old?.venue?.lat ?? null, lng: old?.venue?.lng ?? null } : (old?.venue ?? null),
      officials: old?.officials ?? { referees: [], delegate: null },
      links: old?.links ?? { video: null },
    }
  })
  matches.sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id - b.id)

  const seen = new Map<number, TeamRef>()
  for (const m of matches) for (const t of [m.home, m.away]) if (!seen.has(t.id)) seen.set(t.id, { id: t.id, name: t.name, logo: t.logo, clubId: t.clubId, city: t.city })
  const name = str(rows[0]?.League) ?? prev?.league.name ?? `Liga ${leagueId}`
  const league: League = prev?.league ?? { id: leagueId, name, startDate: null, visible: true, teamsCount: null, categoryId: null, categoryLabel: null, kssLiveSlug: null, statsEnabled: false }
  return { league: { ...league, teamsCount: seen.size || league.teamsCount }, matches, teams: [...seen.values()] }
}
