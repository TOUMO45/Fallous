import { describe, it, expect, beforeEach } from 'vitest'
import { exportFarm, importFarm, BACKUP_VERSION } from '../../src/data/backup.js'
import { createDemoStore } from '../../src/data/demoStore.js'
import { computeFarm } from '../../src/engine/index.js'
import { fixture } from '../reports/fixture.js'

const strip = (r) => JSON.parse(JSON.stringify(r, (k, v) => (v instanceof Map ? [...v] : v)))

describe('backup (requirements §19)', () => {
  beforeEach(() => localStorage.clear())

  it('export then import into an empty farm gives the same results', async () => {
    const f = fixture()
    const json = exportFarm({ farm: f.farm, data: f.data })
    expect(json.version).toBe(BACKUP_VERSION)
    const store = createDemoStore({ uid: 'u2', key: 'restore.test' })
    const counts = await importFarm(store, json, { existingBatches: 0 })
    expect(counts.batches).toBe(1)
    const data = Object.fromEntries(['batches', 'ops', 'money', 'schedule', 'breeds', 'audit', 'members'].map((c) => [c, store.snapshot(c)]))
    const a = computeFarm(f.data, { asOf: '2026-12-12', settings: f.settings, withMoney: true })
    const b = computeFarm(data, { asOf: '2026-12-12', settings: f.settings, withMoney: true })
    expect(strip(b.batches)).toEqual(strip(a.batches))
  })

  it('refuses to restore into a farm that already has batches', async () => {
    const f = fixture()
    const store = createDemoStore({ uid: 'u2', key: 'restore.test2' })
    await expect(importFarm(store, exportFarm({ farm: f.farm, data: f.data }), { existingBatches: 1 })).rejects.toThrow('backup.err.notEmpty')
  })

  it('refuses a file that is not a Fallous backup', async () => {
    const store = createDemoStore({ uid: 'u2', key: 'restore.test3' })
    await expect(importFarm(store, { hello: 1 }, { existingBatches: 0 })).rejects.toThrow('backup.err.format')
  })
})
