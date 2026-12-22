const jwt = require('jsonwebtoken')
const db = require('../config/db')
const { check } = require('../utils')
function secret() {
  const key = process.env.JWT_SECRET
  check(key?.length >= 32, 503, 'Authentication is not configured')
  return key
}
async function requireAuth(req, res, next) {
  const key = secret()
  let payload
  try {
    payload = jwt.verify(/^Bearer (\S+)$/.exec(req.headers.authorization)?.[1], key, {
      algorithms: ['HS256'],
    })
  } catch {
    return res.status(401).json({ message: 'Sign in required' })
  }
  req.user = (
    await db.query(
      'SELECT id,username,email,role,bio,avatar_url AS "avatarKey" FROM users WHERE id=$1',
      [payload.id],
    )
  ).rows[0]
  check(req.user, 401, 'Account unavailable')
  next()
}
requireAuth.sign = (id) => jwt.sign({ id }, secret(), { expiresIn: '12h' })
// the link in the "forgot password" mail. the old password hash is part of the key,
// so the link stops working by itself as soon as the password is changed (one use only)
const RESET_MINUTES = 30
requireAuth.RESET_MINUTES = RESET_MINUTES
requireAuth.signReset = (id, passwordHash) =>
  jwt.sign({ id }, secret() + passwordHash, { expiresIn: RESET_MINUTES + 'm' })
// whose link is it? the answer is not trusted yet, checkReset does that
requireAuth.resetUserId = (token) => (typeof token === 'string' ? jwt.decode(token)?.id : undefined)
requireAuth.checkReset = (token, passwordHash) => {
  try {
    jwt.verify(token, secret() + passwordHash, { algorithms: ['HS256'] })
    return true
  } catch {
    return false
  }
}
requireAuth.admin = (req, res, next) => {
  check(req.user.role === 'admin', 403, 'Admin only')
  next()
}
module.exports = requireAuth
