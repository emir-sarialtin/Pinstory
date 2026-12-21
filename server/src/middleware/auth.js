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
requireAuth.admin = (req, res, next) => {
  check(req.user.role === 'admin', 403, 'Admin only')
  next()
}
module.exports = requireAuth
