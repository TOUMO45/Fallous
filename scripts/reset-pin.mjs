// Owner's tool: give a phone account a new 6-digit PIN after checking the
// person's identity (phone accounts cannot reset by e-mail).
//
//   GOOGLE_APPLICATION_CREDENTIALS=service-account.json node scripts/reset-pin.mjs 0550123456 482915
//
// The service-account file comes from Firebase console → Project settings →
// Service accounts. Keep it out of git (it is ignored).
import { initializeApp, applicationDefault } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { normalizePhone, phoneToEmail, isPinFormat, isWeakPin } from '../src/auth/phone.js'

const [phoneArg, pin] = process.argv.slice(2)
const digits = normalizePhone(phoneArg || '')
if (!digits) { console.error('Bad phone number.'); process.exit(1) }
if (!isPinFormat(pin || '') || isWeakPin(pin)) { console.error('The PIN must be 6 digits and not easy to guess.'); process.exit(1) }

initializeApp({ credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT_ID || 'fallous-ad59e' })
const auth = getAuth()
const user = await auth.getUserByEmail(phoneToEmail(digits))
await auth.updateUser(user.uid, { password: pin })
console.log(`PIN changed for ${phoneArg} (uid ${user.uid}).`)
