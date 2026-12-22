// time capsules open at midnight in Turkey, the servers run on UTC
const ZONE = 'Europe/Istanbul'
const TODAY = `(now() AT TIME ZONE '${ZONE}')::date`
// same day as TODAY, as YYYY-MM-DD
function today() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: ZONE })
}
function check(ok, status = 400, message = 'Invalid input') {
  if (!ok) throw Object.assign(new Error(message), { status })
}
function id(value) {
  const n = Number(value)
  check(Number.isInteger(n) && n > 0 && n <= 2147483647)
  return n
}
function str(value, max, required = false) {
  check(value == null || typeof value === 'string')
  const s = value?.trim() || null
  check((!required || s) && (!s || (s.length <= max && !s.includes('\0'))))
  return s
}
function privacy(value) {
  check(['public', 'private', 'friends'].includes(value))
  return value
}
function found(row) {
  check(row, 404, 'Not found')
  return row
}
module.exports = { today, TODAY, check, id, str, privacy, found }
