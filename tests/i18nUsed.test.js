// @vitest-environment node
// Every translation key the code asks for exists in Arabic and French, so the
// farmer never sees a raw key like «kind.feedPurchase».
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import ar from '../src/i18n/ar.js'
import fr from '../src/i18n/fr.js'

const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f)
  return statSync(p).isDirectory() ? (f === 'i18n' ? [] : files(p)) : /\.(js|jsx)$/.test(f) ? [p] : []
})
const has = (dict, key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), dict) !== undefined

// literal keys: t('a.b'), summaryKey: 'a.b', key: 'a.b'
const used = new Set()
for (const f of files('src')) {
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z][\w]*(?:\.[\w]+)+)'/g)) used.add(m[1])
  for (const m of src.matchAll(/\b(?:summaryKey|key):\s*'([a-zA-Z][\w]*(?:\.[\w]+)+)'/g)) used.add(m[1])
}
// keys built from record types: kind.<type> for every type the builders write
const types = new Set()
for (const f of ['src/data/records.js', 'src/engine/closing.js']) {
  for (const m of readFileSync(f, 'utf8').matchAll(/type:\s*'(\w+)'/g)) types.add(m[1])
}
for (const ty of types) used.add(`kind.${ty}`)
used.delete('fallous.demo') // a storage name, not a text

describe('translation keys used by the code', () => {
  it('found a meaningful number of keys', () => { expect(used.size).toBeGreaterThan(200) })
  it('all exist in Arabic', () => { expect([...used].filter((k) => !has(ar, k))).toEqual([]) })
  it('all exist in French', () => { expect([...used].filter((k) => !has(fr, k))).toEqual([]) })
})
