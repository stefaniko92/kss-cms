/**
 * kss-live.com API (KSS-ova sopstvena statistika). Basic auth, samo čitanje.
 * Javlja se samo za lige koje DScore ne vodi (Meridianbet KLS); ostale lige imaju DScore kao izvor rasporeda.
 */
const BASE = 'https://kss-live.com/api-v1'

export class KssLiveError extends Error {}

export async function kssLiveGet<T = unknown>(path: string, timeoutMs = 30_000): Promise<T> {
  const user = process.env.KSSLIVE_USERNAME
  const pass = process.env.KSSLIVE_PASSWORD
  if (!user || !pass) throw new KssLiveError('KSSLIVE_USERNAME / KSSLIVE_PASSWORD nisu podešeni')
  const res = await fetch(`${BASE}/${path}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new KssLiveError(`kss-live ${res.status} za ${path}`)
  const json = (await res.json()) as { poruka?: string } & T
  if (json.poruka && json.poruka !== 'OK') throw new KssLiveError(`kss-live: ${json.poruka}`)
  return json
}
