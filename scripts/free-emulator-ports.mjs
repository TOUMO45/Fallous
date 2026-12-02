// On Windows `firebase emulators:exec` sometimes leaves the Firestore emulator
// (a java process) running, and the next run fails with "port taken".
// This stops only processes whose command line runs the Firestore emulator jar.
import { execSync } from 'node:child_process'

if (process.platform !== 'win32') process.exit(0)

const ps = `Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object { $_.CommandLine -like '*cloud-firestore-emulator*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; $_.ProcessId }`
try {
  const out = execSync(`powershell -NoProfile -Command "${ps.replace(/"/g, '\\"')}"`, { encoding: 'utf8' }).trim()
  if (out) console.log(`Stopped leftover Firestore emulator: ${out.split(/\s+/).join(', ')}`)
} catch { /* nothing to stop */ }
