/**
 * Prebacuje fajlove iz lokalnog /media foldera u S3 bucket (isti nazivi fajlova, uključujući webp veličine).
 * Zapisi u bazi se ne menjaju: URL se računa iz adaptera.
 *
 * Potrebno u okruženju: S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY (+ S3_REGION, S3_ENDPOINT za MinIO/R2).
 * npm run media:to-s3            # prebaci sve koje nema u bucket-u
 * npm run media:to-s3 -- dry
 */
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'

import { parseArgs } from './lib/wp'

const DRY = parseArgs().dry === 'true'
const bucket = process.env.S3_BUCKET
if (!bucket) throw new Error('S3_BUCKET nije podešen')

const client = new S3Client({
  region: process.env.S3_REGION || 'eu-central-1',
  endpoint: process.env.S3_ENDPOINT || undefined,
  forcePathStyle: Boolean(process.env.S3_ENDPOINT),
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID || '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '' },
})

const TYPES: Record<string, string> = {
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.zip': 'application/zip', '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}

const dir = 'media'
const files = readdirSync(dir).filter((f) => statSync(join(dir, f)).isFile())
const stats = { uploaded: 0, existed: 0, failed: 0 }

async function exists(Key: string) {
  try {
    await client.send(new HeadObjectCommand({ Bucket: bucket, Key }))
    return true
  } catch {
    return false
  }
}

let next = 0
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next < files.length) {
      const f = files[next++]
      try {
        if (await exists(f)) { stats.existed++; continue }
        if (!DRY) {
          await client.send(new PutObjectCommand({ Bucket: bucket, Key: f, Body: readFileSync(join(dir, f)), ContentType: TYPES[extname(f).toLowerCase()] || 'application/octet-stream', CacheControl: 'public, max-age=31536000, immutable' }))
        }
        stats.uploaded++
      } catch (e) {
        stats.failed++
        console.error(f, (e as Error).message)
      }
    }
  }),
)
console.log({ files: files.length, dry: DRY, ...stats })
