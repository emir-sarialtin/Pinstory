// time capsules open at midnight in Turkey, the servers run on UTC
const ZONE = 'Europe/Istanbul'
const TODAY = `(now() AT TIME ZONE '${ZONE}')::date`
// the moment a capsule opens: its day, and its hour if it has one (otherwise midnight). needs the memories table as "m".
// to_jsonb: the hour column was added later, so the queries also work on a database that does not have it yet
const OPENS_AT = `(m.opens_on + COALESCE((to_jsonb(m)->>'opens_time')::time, time '00:00'))`
// that moment has come
const DUE = `(${OPENS_AT} <= now() AT TIME ZONE '${ZONE}')`
// same day as TODAY, as YYYY-MM-DD. days: that many days later
function today(days = 0) {
  return new Date(Date.now() + days * 86400000).toLocaleDateString('sv-SE', { timeZone: ZONE })
}
const NOTE_MAX = 500 // letters in the text of a memory, more does not fit on the card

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
// a map (and the profile with it) is either open to everyone or only to friends
function mapPrivacy(value) {
  check(['public', 'friends'].includes(value))
  return value
}
// letters, numbers and _ . - , 3 to 40 long
function username(value) {
  const name = str(value, 40, true)
  check(/^[\p{L}\p{N}_.-]{3,40}$/u.test(name))
  return name
}
// bcrypt only reads the first 72 bytes of a password
function password(value) {
  check(typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72)
  return value
}
function found(row) {
  check(row, 404, 'Not found')
  return row
}
module.exports = { NOTE_MAX, today, TODAY, DUE, check, id, str, privacy, mapPrivacy, username, password, found }
