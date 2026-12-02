// Backup: the whole farm as one JSON file the owner keeps; restore it into a
// farm that has no batches yet (a new phone, a new account). Nothing is merged
// into an existing farm, so no record is ever counted twice.
export const BACKUP_VERSION = 1
const COLS = ['batches', 'ops', 'money', 'schedule', 'breeds', 'audit']
const META = new Set(['id', 'pending', 'createdBy', 'createdAt', 'seq'])

const fail = (key) => { throw Object.assign(new Error(key), { key }) }

export function exportFarm({ farm, data }) {
  return {
    app: 'fallous',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    farm: { name: farm?.name, ownerName: farm?.ownerName, settings: farm?.settings || {} },
    // in the order they were made, so a restore keeps the same-day order
    collections: Object.fromEntries(COLS.map((c) => [c, [...(data[c] || [])].sort((a, b) => (a.seq || 0) - (b.seq || 0)).map((r) => ({ ...r }))])),
  }
}

export async function importFarm(store, json, { existingBatches }) {
  if (!json || json.app !== 'fallous' || json.version !== BACKUP_VERSION || !json.collections) fail('backup.err.format')
  if (existingBatches > 0) fail('backup.err.notEmpty')
  const counts = {}
  for (const col of COLS) {
    const list = json.collections[col] || []
    counts[col] = list.length
    // Firestore allows 500 writes per batch; keep well below
    for (let i = 0; i < list.length; i += 300) {
      const writes = list.slice(i, i + 300).map((r) => ({
        col, id: r.id, data: { ...Object.fromEntries(Object.entries(r).filter(([k]) => !META.has(k))), seq: r.seq ?? null },
      }))
      if (writes.length) await store.commit(writes, { summaryKey: 'backup.restored' })
    }
  }
  if (json.farm?.settings && store.setFarm) await store.setFarm({ settings: json.farm.settings })
  return counts
}
