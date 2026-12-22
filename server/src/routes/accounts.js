const router = require('express').Router()
const bcrypt = require('bcryptjs')
const { rateLimit } = require('express-rate-limit')
const auth = require('../middleware/auth')
const db = require('../config/db')
const { check, id, str, privacy, found } = require('../utils')
const photos = require('../services/photos')
const multer = require('multer')
const profile = 'id,username,COALESCE(display_name,username) AS name,bio,avatar_url AS "avatarKey"'
async function present({ avatarKey, ...user }) {
  return { ...user, avatarUrl: await photos.sign(avatarKey) }
}
router.use('/auth', rateLimit({ windowMs: 900000, limit: 25 }))
router.post('/auth/register', async (req, res) => {
  const { username, email, password, name, bio } = req.body || {}
  check(
    /^[\p{L}\p{N}_.-]{3,40}$/u.test(str(username, 40, true)) &&
      /^\S+@[^@\s]+\.[^@\s]+$/.test(str(email, 120, true)),
  )
  check(typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72)
  const hash = await bcrypt.hash(password, 12)
  const newUser = [username.trim(), email.trim(), hash, str(name, 40), str(bio, 500)]
  const result = await db.transaction(async (c) => {
    const {
      rows: [user],
    } = await c.query(
      'INSERT INTO users(username,email,password_hash,display_name,bio) VALUES($1,lower($2),$3,$4,$5) RETURNING id,username,role',
      newUser,
    )
    await c.query("INSERT INTO maps(owner_id,title) VALUES($1,'Anılarım')", [user.id])
    return { user, token: auth.sign(user.id) }
  }).catch((err) => {
    // tell the form which one is taken
    if (err.code === '23505') err.field = /email/.test(err.constraint) ? 'email' : 'username'
    throw err
  })
  res.status(201).json(result)
})
router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {}
  check(typeof password === 'string' && Buffer.byteLength(password) <= 72)
  const row = (
    await db.query('SELECT id,username,role,password_hash FROM users WHERE lower(email)=lower($1)', [
      str(email, 120, true),
    ])
  ).rows[0]
  check(row && (await bcrypt.compare(password, row.password_hash)), 401, 'Invalid credentials')
  const { password_hash, ...user } = row
  res.json({ user, token: auth.sign(user.id) })
})
router.use(auth)
router.post(
  '/photos',
  multer({ limits: { fileSize: 5242880, files: 1, parts: 3 } }).single('photo'),
  photos.upload,
)
router.get('/profile', async (req, res) =>
  res.json(
    await present({
      ...req.user,
      ...found((await db.query('SELECT ' + profile + ' FROM users WHERE id=$1', [req.user.id])).rows[0]),
    }),
  ),
)
router.patch('/profile', async (req, res) => {
  const { bio = req.user.bio, avatarKey = req.user.avatarKey } = req.body || {}
  res.json(
    await present(
      (
        await db.query(
          'UPDATE users SET bio=$2,avatar_url=$3,display_name=COALESCE($4,display_name) WHERE id=$1 RETURNING ' +
            profile,
          [
            req.user.id,
            str(bio, 500),
            photos.key(avatarKey, req.user.id),
            req.body?.name === undefined ? null : str(req.body.name, 40, true),
          ],
        )
      ).rows[0],
    ),
  )
})
router.get('/users', async (req, res) => {
  const q = str(req.query.q, 40, true)
  const { rows } = await db.query(
    'SELECT ' +
      profile +
      ' FROM users WHERE id<>$1 AND (strpos(lower(username),lower($2))>0 OR strpos(lower(display_name),lower($2))>0) ORDER BY username LIMIT 30',
    [req.user.id, q],
  )
  res.json(await Promise.all(rows.map(present)))
})
router.get('/users/:id', async (req, res) =>
  res.json(
    await present(
      found(
        (
          await db.query(
            'SELECT ' +
              profile +
              ',(SELECT privacy FROM maps WHERE owner_id=users.id ORDER BY id LIMIT 1) AS "mapPrivacy" FROM users WHERE id=$1',
            [id(req.params.id)],
          )
        ).rows[0],
      ),
    ),
  ),
)
router.get('/friends', async (req, res) => {
  const { rows } = await db.query(
    'SELECT ' +
      profile +
      ',accepted,sender=$1 AS outgoing FROM friendships JOIN users ON id IN(sender,recipient) WHERE $1 IN(sender,recipient) AND id<>$1',
    [req.user.id],
  )
  res.json(await Promise.all(rows.map(present)))
})
router.post('/friends/:id', async (req, res) => {
  check(req.user.id !== id(req.params.id))
  await db.query('INSERT INTO friendships(sender,recipient) VALUES($1,$2)', [
    req.user.id,
    id(req.params.id),
  ])
  res.sendStatus(201)
})
router.patch('/friends/:id', async (req, res) => {
  found(
    (
      await db.query(
        'UPDATE friendships SET accepted=true WHERE recipient=$1 AND sender=$2 RETURNING sender',
        [req.user.id, id(req.params.id)],
      )
    ).rows[0],
  )
  res.sendStatus(204)
})
router.delete('/friends/:id', async (req, res) => {
  await db.query(
    'DELETE FROM friendships WHERE (sender=$1 AND recipient=$2) OR (sender=$2 AND recipient=$1)',
    [req.user.id, id(req.params.id)],
  )
  res.sendStatus(204)
})
router.get('/maps', async (req, res) =>
  res.json(
    (await db.query('SELECT id,title,privacy FROM maps WHERE owner_id=$1 ORDER BY id', [req.user.id]))
      .rows,
  ),
)
router.patch('/maps/:id', async (req, res) =>
  res.json(
    found(
      (
        await db.query(
          'UPDATE maps SET privacy=$3 WHERE owner_id=$1 AND id=$2 RETURNING id,title,privacy',
          [req.user.id, id(req.params.id), privacy(req.body?.privacy)],
        )
      ).rows[0],
    ),
  ),
)
router.use('/admin', auth.admin)
router.get('/admin/users', async (req, res) =>
  res.json((await db.query('SELECT id,username,email,role FROM users ORDER BY id')).rows),
)
router.delete('/admin/users/:id', async (req, res) => {
  found(
    (await db.query("DELETE FROM users WHERE id=$1 AND role='user' RETURNING id", [id(req.params.id)]))
      .rows[0],
  )
  res.sendStatus(204)
})
module.exports = router
