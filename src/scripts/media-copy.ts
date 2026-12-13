/**
 * Kopira slike i dokumenta iz JAVNOG skladišta drugog okruženja u skladište ovog okruženja
 * (za test kopiju: baza je kopirana, a skladište je prazno). Izvor se samo čita.
 *
 *   npm run media:copy -- from=https://<javna-adresa-izvornog-skladista>
 *
 * Postojeći fajlovi se preskaču, pa je bezbedno ponoviti komandu.
 */
import config from '@payload-config'
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getPayload } from 'payload'

import { parseArgs } from './lib/wp'

const from = (parseArgs().from ?? '').replace(/\/$/, '')
if (!/^https:\/\//.test(from)) throw new Error('Navedi izvor: from=https://…')

const env = process.env
const bucket = env.S3_BUCKET || env.AWS_BUCKET
if (!bucket) throw new Error('Skladište nije podešeno (S3_BUCKET / AWS_BUCKET)')
const endpoint = env.S3_ENDPOINT || env.AWS_ENDPOINT_URL || undefined
const client = new S3Client({
  region: env.S3_REGION || env.AWS_REGION || 'eu-central-1',
  endpoint,
  forcePathStyle: Boolean(endpoint),
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID || env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: env.S3_SECRET_ACCESS_KEY || env.AWS_SECRET_ACCESS_KEY || '',
  },
})

const exists = async (Key: string) => {
  try {
    await client.send(new HeadObjectCommand({ Bucket: bucket, Key }))
    return true
  } catch {
    return false
  }
}

let copied = 0
let skipped = 0
const failed: string[] = []

async function copy(name: string) {
  try {
    if (await exists(name)) {
      skipped++
      return
    }
    const res = await fetch(`${from}/${encodeURIComponent(name)}`)
    if (!res.ok) throw new Error(String(res.status))
    await client.send(
      new PutObjectCommand({ Bucket: bucket, Key: name, Body: Buffer.from(await res.arrayBuffer()), ContentType: res.headers.get('content-type') ?? undefined }),
    )
    copied++
  } catch (e) {
    failed.push(`${name} (${e instanceof Error ? e.message : e})`)
  }
}

const payload = await getPayload({ config })
for (let page = 1; ; page++) {
  const res = await payload.find({ collection: 'media', page, limit: 100, depth: 0, pagination: true, overrideAccess: true })
  const names = res.docs.flatMap((m) =>
    [m.filename, ...Object.values((m.sizes ?? {}) as Record<string, { filename?: string | null }>).map((s) => s?.filename)].filter((n): n is string => Boolean(n)),
  )
  // po 4 odjednom, da mala instanca ne ostane bez memorije
  for (let i = 0; i < names.length; i += 4) await Promise.all(names.slice(i, i + 4).map(copy))
  console.log(`strana ${page}/${res.totalPages}: kopirano ${copied}, preskočeno ${skipped}, neuspelo ${failed.length}`)
  if (!res.hasNextPage) break
}
if (failed.length) console.log(failed.slice(0, 30).join('\n'))
process.exit(0)
