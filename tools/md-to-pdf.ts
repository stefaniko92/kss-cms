/**
 * Markdown dokument iz docs/ u PDF (A4), sa slikama, preko instaliranog Google Chrome-a.
 * Podržava ono što koristimo u dokumentima: naslove, pasuse, liste, tabele, slike, blokove koda, **podebljano**, `kod`, linkove.
 *
 *   npx tsx tools/md-to-pdf.ts docs/uloge-i-dozvole.md            → docs/uloge-i-dozvole.pdf
 */
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'

const input = resolve(process.argv[2] ?? 'docs/uloge-i-dozvole.md')
const output = resolve(process.argv[3] ?? input.replace(/\.md$/, '.pdf'))
const md = readFileSync(input, 'utf8')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const inline = (s: string) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')

const lines = md.split('\n')
const html: string[] = []
let i = 0
while (i < lines.length) {
  const line = lines[i]
  if (line.trim() === '<!-- pagebreak -->') {
    // nova strana u PDF-u (na GitHub-u se ne vidi)
    html.push('<div style="break-before: page"></div>')
    i++
  } else if (line.startsWith('```')) {
    const code: string[] = []
    for (i++; i < lines.length && !lines[i].startsWith('```'); i++) code.push(lines[i])
    html.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`)
    i++
  } else if (/^#{1,4} /.test(line)) {
    const level = line.match(/^#+/)![0].length
    html.push(`<h${level}>${inline(line.slice(level + 1))}</h${level}>`)
    i++
  } else if (/^---+$/.test(line.trim())) {
    html.push('<hr>')
    i++
  } else if (line.startsWith('|')) {
    const rows: string[][] = []
    for (; i < lines.length && lines[i].startsWith('|'); i++) rows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
    const [head, , ...body] = rows
    html.push(`<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`)
  } else if (/^!\[/.test(line)) {
    const m = line.match(/^!\[([^\]]*)\]\(([^)]+)\)/)!
    // slika ugrađena u dokument (Chrome ne učitava lokalne fajlove u PDF režimu)
    const data = readFileSync(resolve(dirname(input), m[2])).toString('base64')
    const mime = extname(m[2]).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg'
    html.push(`<figure><img src="data:${mime};base64,${data}" alt="${esc(m[1])}"><figcaption>${esc(m[1])}</figcaption></figure>`)
    i++
  } else if (/^(\d+\.|-) /.test(line)) {
    const ordered = /^\d+\./.test(line)
    const items: string[] = []
    for (; i < lines.length && /^(\d+\.|-) /.test(lines[i]); i++) items.push(`<li>${inline(lines[i].replace(/^(\d+\.|-) /, ''))}</li>`)
    html.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`)
  } else if (line.trim()) {
    const para: string[] = []
    for (; i < lines.length && lines[i].trim() && !/^(#|\||!\[|```|(\d+\.|-) )/.test(lines[i]); i++) para.push(lines[i])
    html.push(`<p>${inline(para.join(' '))}</p>`)
  } else i++
}

const page = `<!doctype html><html lang="sr"><head><meta charset="utf-8">
<style>
  @page { size: A4; margin: 18mm 16mm 20mm; }
  body { font-family: -apple-system, "Helvetica Neue", Arial, sans-serif; font-size: 10.5pt; line-height: 1.5; color: #1a1a1a; }
  h1 { font-size: 20pt; color: #002047; border-bottom: 3px solid #bb1b2b; padding-bottom: 6px; margin: 0 0 12px; }
  h2 { font-size: 14pt; color: #002047; margin: 22px 0 8px; break-after: avoid; }
  h3 { font-size: 12pt; color: #002047; margin: 18px 0 6px; break-after: avoid; }
  hr { border: 0; border-top: 1px solid #ddd; margin: 16px 0; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 14px; font-size: 9pt; break-inside: auto; }
  th, td { border: 1px solid #d0d5dd; padding: 4px 6px; text-align: left; vertical-align: top; }
  th { background: #002047; color: #fff; font-weight: 600; }
  tr:nth-child(even) td { background: #f5f6f8; }
  tr { break-inside: avoid; }
  code { font-family: Menlo, monospace; font-size: 8.5pt; background: #f1f2f4; padding: 1px 4px; border-radius: 3px; }
  pre { background: #f1f2f4; padding: 8px 10px; border-radius: 4px; white-space: pre-wrap; }
  pre code { background: none; padding: 0; }
  figure { margin: 10px 0 16px; break-inside: avoid; }
  figure img { display: block; max-width: 100%; max-height: 80mm; margin: 0 auto; border: 1px solid #d0d5dd; border-radius: 4px; }
  figcaption { text-align: center; }
  h3 + p { break-after: avoid; }
  figcaption { font-size: 8.5pt; color: #667085; margin-top: 3px; }
  a { color: #002047; }
</style></head><body>${html.join('\n')}</body></html>`

const browser = await chromium.launch({ channel: 'chrome' })
const tab = await browser.newPage()
await tab.setContent(page, { waitUntil: 'load' })
await tab.pdf({
  path: output,
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: '<span></span>',
  footerTemplate: '<div style="font-size:8px;color:#667085;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>Košarkaški savez Srbije · CMS</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
})
await browser.close()
console.log(`PDF: ${output}`)
