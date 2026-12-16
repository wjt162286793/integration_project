// Run after all five builds. Numbers include all matching lazy assets, once per file.
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'

const apps = ['main', 'exchange', 'admin', 'bigdata', 'aisystem']
const results = []
for (const app of apps) {
  const dir = new URL('../' + app + '/dist/', import.meta.url)
  const entries = await readdir(dir, { recursive: true })
  const files = entries.filter(p => /\.(?:js|html|svg|json|css)$/i.test(p))
  assert(files.includes('index.html'), app + ' missing index.html')
  const row = { app, raw: 0, gzip: 0, brotli: 0, largestJS: 0, compressed: 0 }
  for (const file of files) {
    const url = new URL(file.replaceAll('\\', '/'), dir)
    const raw = await readFile(url)
    row.raw += raw.length
    if (file.endsWith('.js')) row.largestJS = Math.max(row.largestJS, raw.length)
    if (raw.length < 1024) {
      row.gzip += raw.length
      row.brotli += raw.length
      continue
    }
    const [gz, br] = await Promise.all([
      readFile(new URL(url.href + '.gz')), readFile(new URL(url.href + '.br')),
    ])
    assert(gunzipSync(gz).equals(raw), 'Invalid gzip for ' + file)
    assert(brotliDecompressSync(br).equals(raw), 'Invalid Brotli for ' + file)
    row.gzip += gz.length
    row.brotli += br.length
    row.compressed++
  }
  results.push(row)
}
console.table(results)
