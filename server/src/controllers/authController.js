const bcrypt = require('bcryptjs')
const auth = require('../middleware/auth')
const users = require('../models/userModel')
const mail = require('../services/mail')
const { check, id: validId, str, username: validName, password: validPassword } = require('../utils')

// POST /api/auth/register { username, email, password, name, bio }
async function register(req, res) {
  const { username, email, password, name, bio } = req.body || {}
  validName(username)
  check(/^\S+@[^@\s]+\.[^@\s]+$/.test(str(email, 120, true)))
  validPassword(password)

  // the password itself is never saved, only its hash
  const passwordHash = await bcrypt.hash(password, 12)
  const user = await users
    .createUser({
      username: username.trim(),
      email: email.trim(),
      passwordHash,
      name: str(name, 40),
      bio: str(bio, 500),
    })
    .catch((err) => {
      // tell the form which one is taken
      if (err.code === '23505') err.field = /email/.test(err.constraint) ? 'email' : 'username'
      throw err
    })
  res.status(201).json({ user, token: auth.sign(user.id) })
}

// POST /api/auth/login { email, password }
async function login(req, res) {
  const { email, password } = req.body || {}
  check(typeof password === 'string' && Buffer.byteLength(password) <= 72)
  const row = await users.getUserByEmail(str(email, 120, true))
  // same answer for a wrong email and a wrong password
  check(row && (await bcrypt.compare(password, row.password_hash)), 401, 'Invalid credentials')
  const user = { id: row.id, username: row.username, role: row.role }
  res.json({ user, token: auth.sign(user.id) })
}

// POST /api/auth/forgot { email } -> sends a link to set a new password
async function forgotPassword(req, res) {
  const email = str(req.body?.email, 120, true)
  check(mail.ready(), 503, 'Mail is not configured')
  const row = await users.getUserByEmail(email)
  if (row) {
    const token = auth.signReset(row.id, row.password_hash)
    const site = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '')
    const link = site + '/reset-password?token=' + token
    // we do not wait for the mail, so the answer takes the same time with or without an account
    mail
      .send({ to: row.email, ...mail.resetMail(row.name, link, auth.RESET_MINUTES) })
      .catch((err) => console.error('reset mail failed:', err.message))
  }
  // same answer when there is no such account, so nobody can find out who is a member
  res.sendStatus(204)
}

// POST /api/auth/reset { token, password } -> the link from the mail sets the new password
async function resetPassword(req, res) {
  const { token, password } = req.body || {}
  validPassword(password)
  const userId = auth.resetUserId(token)
  const oldHash = Number.isInteger(userId) && (await users.getPasswordHash(validId(userId)))
  check(oldHash && auth.checkReset(token, oldHash), 400, 'Invalid or expired link')
  await users.setPasswordHash(userId, await bcrypt.hash(password, 12))
  res.sendStatus(204)
}

module.exports = { register, login, forgotPassword, resetPassword }
