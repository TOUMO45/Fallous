import { useEffect } from 'react'

// Confirmations shown inside the sale form before it can be saved:
// medicine withdrawal still running (Task 16) and a weight far from the
// estimate (Task 14). Calls onGate({ ok, withdrawalAcknowledged }).
// Until those tasks add their checks, nothing blocks the sale.
export function SaleChecks({ onGate }) {
  useEffect(() => { onGate({ ok: true }) }, [onGate])
  return null
}
