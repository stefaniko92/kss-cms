/**
 * Izvrši SQL fajl nad bazom iz DATABASE_URL (za server, gde psql možda ne postoji) i ispiše rezultat poslednjeg upita.
 *   node tools/run-sql.mjs docs/sql/003-ocisti-dev-oznaku-i-uskladi-migracije.sql
 */
import { readFileSync } from 'node:fs'
import pg from 'pg'

const file = process.argv[2]
if (!file) throw new Error('Navedi SQL fajl')
const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL nije postavljen')
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url)

const client = new pg.Client({ connectionString: url, ssl: local || process.env.DATABASE_SSL === 'false' ? undefined : true })
await client.connect()
try {
  const res = await client.query(readFileSync(file, 'utf8'))
  const last = Array.isArray(res) ? res[res.length - 1] : res
  if (last?.rows?.length) console.table(last.rows)
  console.log('Gotovo.')
} finally {
  await client.end()
}
