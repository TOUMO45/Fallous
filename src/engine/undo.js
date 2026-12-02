// «تراجع»: the person who saved a record may take it back for a few minutes
// (settings.undoMinutes). It is a void with reason «تراجع فوري», kept in the audit.
export function undoable(record, uid, now = Date.now(), minutes = 5) {
  if (!record || record.voided || record.createdBy !== uid) return false
  if (record.createdAt == null) return true // still on the phone, just made
  return now - record.createdAt < minutes * 60000
}
