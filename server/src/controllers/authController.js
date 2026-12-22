const bcrypt = require('bcryptjs')
const auth = require('../middleware/auth')
const users = require('../models/userModel')
const { check, str } = require('../utils')

// POST /api/auth/register { username, email, password, name, bio }
async function register(req, res) {
  const { username, email, password, name, bio } = req.body || {}
  check(
    /^[\p{L}\p{N}_.-]{3,40}$/u.test(str(username, 40, true)) &&
      /^\S+@[^@\s]+\.[^@\s]+$/.test(str(email, 120, true)),
  )
  // bcrypt only reads the first 72 bytes of a password
  check(typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72)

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
  const { password_hash, ...user } = row
  res.json({ user, token: auth.sign(user.id) })
}

module.exports = { register, login }
