// Farm members (owner only): invite a worker or a viewer with a code valid
// 7 days, change a role, remove someone. Firestore only (not in the demo).
import { getDb } from './firebase.js'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O, 1/I
export function newInviteCode(len = 8) {
  const bytes = new Uint8Array(len)
  crypto.getRandomValues(bytes)
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('')
}

export async function createInvite({ farmId, uid, role }) {
  const fs = await import('firebase/firestore')
  const code = newInviteCode()
  await fs.setDoc(fs.doc(getDb(), 'invites', code), {
    farmId, role, createdBy: uid, expiresAt: fs.Timestamp.fromMillis(Date.now() + 7 * 86400000),
  })
  return code
}

export async function setMemberRole({ farmId, memberUid, role }) {
  const fs = await import('firebase/firestore')
  await fs.updateDoc(fs.doc(getDb(), 'farms', farmId, 'members', memberUid), { role })
}

export async function removeMember({ farmId, memberUid }) {
  const fs = await import('firebase/firestore')
  await fs.deleteDoc(fs.doc(getDb(), 'farms', farmId, 'members', memberUid))
}
