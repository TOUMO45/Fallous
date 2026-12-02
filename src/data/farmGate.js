// Which screen to show. farmId: undefined = not known yet, null = no farm.
// role: undefined = not known yet, null = the farm says «not a member»
// (removed by the owner): shown as such, never as an endless «loading».
export function farmGate({ farmId, role, farm }) {
  if (farmId === undefined) return 'loading'
  if (farmId === null) return 'none'
  if (role === null) return 'removed'
  if (role === undefined || !farm) return 'loading'
  return 'ready'
}
