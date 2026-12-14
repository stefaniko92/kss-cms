import type { League, LeagueGroup, Match, MatchDetail, PlayerLine, TeamBox, TeamRef } from '../types'
import { kssLiveGet } from './client'

/** Lige koje postoje samo u kss-live-u (DScore ih ne vodi). ID-jevi su naši, van opsega DScore ID-jeva. */
export const KSS_LIVE_LEAGUES = [{ id: 9001, slug: 'ukkls', name: 'Meridianbet KLS', categoryId: 9000, categoryLabel: 'Prva liga' }] as const

export const kssLiveLeague = (leagueId: number) => KSS_LIVE_LEAGUES.find((l) => l.id === leagueId)
export const isKssLiveLeague = (leagueId: number) => Boolean(kssLiveLeague(leagueId))

/** Grupe za meni: kss-live lige idu u svoju grupu (npr. „Prva liga") */
export const kssLiveGroups = (): LeagueGroup[] => [
  { id: 9000, label: 'Prva liga', leagues: KSS_LIVE_LEAGUES.map((l) => ({ id: l.id, name: l.name })) },
]

/** ID utakmice u našem modelu: ID lige × 10000 + redni broj utakmice u kss-live-u (npr. 90010064) */
export const matchIdOf = (leagueId: number, utId: number) => leagueId * 10_000 + utId
export const isKssLiveMatch = (matchId: number) => matchId >= 90_000_000
export const splitMatchId = (matchId: number) => ({ leagueId: Math.floor(matchId / 10_000), utId: matchId % 10_000 })

type Raw = Record<string, string | undefined>
const num = (v: unknown) => Number(v) || 0
/** "METALAC", "DYNAMIC BALKAN BET" → "Metalac", "Dynamic Balkan Bet" */
const nice = (s: string | undefined) =>
  (s ?? '')
    .toLowerCase()
    .replace(/(^|[\s\-(])(\p{L})/gu, (_, p: string, c: string) => p + c.toUpperCase())
    .replace(/\bKk\b/g, 'KK')

const ref = (id: string | undefined, name: string | undefined): TeamRef => ({ id: num(id), name: nice(name), logo: null, clubId: null, city: null })

/** utakmice.php → raspored; `termin` je lokalno vreme (isti princip kao DScore, pa dobija oznaku Z) */
export async function fetchKssLiveSchedule(leagueId: number): Promise<{ league: League; matches: Match[]; teams: TeamRef[] }> {
  const def = kssLiveLeague(leagueId)
  if (!def) throw new Error('Nepoznata kss-live liga')
  const { utakmice } = await kssLiveGet<{ utakmice: Raw[] }>(`utakmice.php?liga=${def.slug}`)
  const matches: Match[] = utakmice.map((u) => {
    const finished = u.status === 'F'
    // neodređen termin kss-live šalje kao „0000-00-00 00:00:00“
    const startsAt = u.termin && !u.termin.startsWith('0000') ? `${u.termin.replace(' ', 'T')}.000000Z` : ''
    return {
      id: matchIdOf(leagueId, num(u.ut_id)),
      leagueId,
      round: num(u.kolo) || null,
      roundLabel: null,
      startsAt,
      status: finished ? 'finished' : 'scheduled',
      forfeit: false,
      home: { ...ref(u.d_id, u.d_naziv), score: finished ? num(u.d_rez) : null },
      away: { ...ref(u.g_id, u.g_naziv), score: finished ? num(u.g_rez) : null },
      periods: null,
      venue: null,
      officials: { referees: [], delegate: null },
      links: { video: null },
    }
  })
  matches.sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id - b.id)
  const teams = new Map<number, TeamRef>()
  for (const m of matches) for (const t of [m.home, m.away]) if (!teams.has(t.id)) teams.set(t.id, { id: t.id, name: t.name, logo: null, clubId: null, city: null })
  const league: League = { id: leagueId, name: def.name, startDate: matches.find((m) => m.startsAt)?.startsAt.slice(0, 10) ?? null, visible: true, teamsCount: teams.size, categoryId: def.categoryId, categoryLabel: def.categoryLabel, kssLiveSlug: def.slug, statsEnabled: true }
  return { league, matches, teams: [...teams.values()] }
}

// ------------------------------------------------------------------ box score
const toSeconds = (v: unknown) => {
  const m = String(v ?? '').match(/^(\d+):(\d{1,2})$/)
  return m ? Number(m[1]) * 60 + Number(m[2]) : num(v) * 60 // kss-live daje minute
}

const stats = (r: Raw) => ({
  seconds: toSeconds(r.min),
  points: num(r.po),
  ftm: num(r['1pu']),
  fta: num(r['1pp']),
  fg2m: num(r['2pu']),
  fg2a: num(r['2pp']),
  fg3m: num(r['3pu']),
  fg3a: num(r['3pp']),
  fgm: num(r['23pu']),
  fga: num(r['23pp']),
  offReb: num(r.skn),
  defReb: num(r.sko),
  reb: num(r.skn) + num(r.sko),
  assists: num(r.as),
  steals: num(r.os),
  turnovers: num(r.iz),
  blocks: num(r.bl),
  blocksAgainst: num(r.bln),
  fouls: num(r.lg),
  foulsDrawn: num(r.lgn),
  index: num(r.ind),
})

const player = (r: Raw): PlayerLine => ({ playerId: r.igrac_id ?? null, name: nice(r.igrac_ime), number: r.dres ?? null, starter: Boolean(r.starter), ...stats(r) })

export async function fetchKssLiveMatch(matchId: number): Promise<MatchDetail> {
  const { leagueId, utId } = splitMatchId(matchId)
  const def = kssLiveLeague(leagueId)
  if (!def) throw new Error('Nepoznata kss-live liga')
  const j = await kssLiveGet<Raw & { d_igraci: Raw[]; g_igraci: Raw[]; d_ukupno: Raw; g_ukupno: Raw }>(`utakmica.php?liga=${def.slug}&id=${utId}`)
  const side = (p: 'd' | 'g'): TeamBox & { logo: string | null } => {
    const periods = [1, 2, 3, 4].map((i) => num(j[`${p}_${i}c`]))
    const totals = stats((p === 'd' ? j.d_ukupno : j.g_ukupno) ?? {})
    return { name: nice(j[`${p}_naziv`]), score: num(j[`${p}_rez`]), periods, overtime: num(j[`${p}_pr`]), players: (p === 'd' ? j.d_igraci : j.g_igraci).map(player), totals, logo: null }
  }
  return {
    id: matchId,
    leagueId,
    leagueName: def.name,
    round: null,
    startsAt: '',
    status: j.status === 'F' ? 'finished' : 'scheduled',
    attendance: j.gledalaca ? num(j.gledalaca) : null,
    officials: { referees: [j.sudija1, j.sudija2, j.sudija3].filter((x): x is string => Boolean(x)).map(nice), delegate: j.delegat ? nice(j.delegat) : null },
    home: side('d'),
    away: side('g'),
    playByPlay: [],
  }
}
