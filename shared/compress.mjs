// Produce sidecars for static servers. Keep originals for clients without compression.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'

const encodeBr = promisify(brotliCompress)
const encodeGzip = promisify(gzip)
const files = (await readdir('dist', { recursive: true }))
  .filter(file => /\.(?:html|js|css|svg|json)$/i.test(file))
let raw = 0, br = 0, gz = 0
for (const file of files) {
  const path = join('dist', file)
  const input = await readFile(path)
  raw += input.length
  if (input.length < 1024) {
    gz += input.length
    br += input.length
    continue
  }
  const [brotli, zipped] = await Promise.all([
    encodeBr(input, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }),
    encodeGzip(input, { level: 9 }),
  ])
  await Promise.all([writeFile(path + '.br', brotli), writeFile(path + '.gz', zipped)])
  br += brotli.length
  gz += zipped.length
}
console.log('Static bytes including lazy routes', { raw, br, gz })
