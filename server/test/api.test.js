const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { PGlite } = require('@electric-sql/pglite')
const db = require('../src/config/db')
process.env.JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex')
process.env.GEOCODE = 'off'
const engine = new PGlite()
db.query = (sql, args) => engine.query(sql, args, { parsers: { 1082: (v) => v } })
db.transaction = (fn) =>
  engine.transaction((tx) =>
    fn({ query: (sql, args) => tx.query(sql, args, { parsers: { 1082: (v) => v } }) }),
  )
const app = require('../src')
test('Pinstory API', async (t) => {
  const schema = readFileSync('db/schema.sql', 'utf8')
  await engine.exec(schema)
  await engine.exec(schema)
  const server = app.listen(0, '127.0.0.1')
  t.after(async () => {
    server.close()
    await engine.close()
  })
  await require('node:events').once(server, 'listening')
  async function call(token, method, path, status = 200, body) {
    const r = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
      method,
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    const raw = await r.text()
    assert.equal(r.status, status, method + ' ' + path + ' ' + r.status + ' ' + raw)
    if (raw.startsWith('{') || raw.startsWith('[')) return JSON.parse(raw)
  }
  const user = {
    username: 'deniz',
    password: 'justForTesting',
    email: 'deniz@example.org',
    role: 'admin',
  }
  const { token: a, user: account } = await call(null, 'POST', 'auth/register', 201, user)
  const { token: b } = await call(null, 'POST', 'auth/register', 201, {
    ...user,
    username: 'burcu',
    email: 'b@example.org',
  })
  const pin = {
    title: 'Kordon',
    lat: 38,
    lng: 27,
    date: '2026-03-04',
    people: ['Can', 'Can'],
    privacy: 'friends',
  }
  await t.test('an older database gets the new columns when the server starts', async () => {
    const updateSchema = require('../src/config/updateSchema')
    await engine.exec(
      'ALTER TABLE memories DROP COLUMN recipient_id, DROP COLUMN owner_opened, DROP COLUMN recipient_opened',
    )
    await call(a, 'GET', 'memories', 500)
    await updateSchema()
    await updateSchema() // every start runs it again
    assert.deepEqual(await call(a, 'GET', 'memories'), [])
  })
  await t.test('authentication and roles', async () => {
    assert.equal(account.role, 'user')
    await call(null, 'GET', 'memories', 401)
    await call(null, 'POST', 'auth/login', 200, user)
    const taken = async (change) =>
      (await call(null, 'POST', 'auth/register', 409, { ...user, ...change })).field
    assert.equal(await taken({ email: 'new@example.org', username: 'DENIZ' }), 'username')
    assert.equal(await taken({ username: 'someone', email: 'Deniz@example.org' }), 'email')
    await call(a, 'GET', 'admin/users', 403)
    await call(a, 'PATCH', 'profile', 200, { bio: 'Hello', name: 'Kuzey' })
    assert.equal((await call(b, 'GET', 'users/1')).bio, 'Hello')
    assert.equal((await call(b, 'GET', 'users?q=kuzey'))[0].name, 'Kuzey')
  })
  await t.test('name and bio can be sent while signing up', async () => {
    const ada = { ...user, username: 'ada', email: 'ada@example.org', name: ' Ada Yılmaz ', bio: 'Merhaba' }
    await call(null, 'POST', 'auth/register', 400, { ...ada, name: 'x'.repeat(41) })
    const { token } = await call(null, 'POST', 'auth/register', 201, ada)
    const profile = await call(token, 'GET', 'profile')
    assert.deepEqual([profile.username, profile.name, profile.bio], ['ada', 'Ada Yılmaz', 'Merhaba'])
    // without a name the username is shown
    assert.equal((await call(b, 'GET', 'profile')).name, 'burcu')
  })
  await t.test('friend approval and map privacy', async () => {
    const memory = await call(a, 'POST', 'memories', 201, pin)
    assert.deepEqual(memory.people, ['Can'])
    assert.equal(memory.date, pin.date)
    await call(b, 'POST', 'friends/1', 201)
    await call(b, 'PATCH', 'friends/1', 404)
    await call(a, 'PATCH', 'friends/2', 204)
    await call(b, 'GET', 'memories/1', 404)
    await call(a, 'PATCH', 'maps/1', 200, { privacy: 'friends' })
    await call(b, 'GET', 'memories/1')
    await call(b, 'DELETE', 'memories/1', 404)
    await call(b, 'PATCH', 'memories/1', 404, { title: 'oops' })
    await call(a, 'PATCH', 'memories/1', 200, { privacy: 'private' })
    assert.deepEqual(await call(b, 'GET', 'memories?ownerId=1'), [])
    await call(a, 'PATCH', 'memories/1', 200, { privacy: 'friends' })
  })
  await t.test('hidden photo URLs and upload ownership', async () => {
    const photos = require('../src/services/photos')
    const sign = photos.sign
    photos.sign = async (path) => (path ? 'signed' : null)
    try {
      const photoKey = '1/' + require('node:crypto').randomUUID() + '.jpg'
      await call(a, 'PATCH', 'memories/1', 400, { photoKey: '2/' + photoKey.slice(2) })
      await call(a, 'PATCH', 'memories/1', 200, { photoKey, hidePhoto: true })
      const other = await call(b, 'GET', 'memories/1')
      assert.equal(other.photoUrl, null)
      assert.equal(other.photoKey, undefined)
      assert.equal((await call(a, 'GET', 'memories/1')).photoUrl, 'signed')
      await call(a, 'PATCH', 'memories/1', 200, { photoKey: null })
    } finally {
      photos.sign = sign
    }
  })
  await t.test('sharing requires approval and respects revocation', async () => {
    for (const kind of ['shared', 'there']) {
      const path = 'memories/1/participation/' + kind
      await call(b, 'POST', path, 201)
      if (kind === 'shared') await call(b, 'PUT', path + '/me', 404, { note: 'Hello' })
      await call(a, 'PATCH', path + '/2', 204)
    }
    await call(b, 'PUT', 'memories/1/participation/shared/me', 204, { note: 'Hello' })
    const incoming = await call(a, 'GET', 'memories/participation')
    assert.deepEqual(
      incoming.map((x) => x.kind),
      ['shared'],
    )
    await call(a, 'PUT', 'memories/1/participation/shared/me', 204, { note: 'Owner' })
    assert.deepEqual(
      (await call(b, 'GET', 'memories/participation'))
        .filter((x) => x.kind === 'shared')
        .map((x) => x.note)
        .sort(),
      ['Hello', 'Owner'],
    )
    await call(b, 'DELETE', 'friends/1', 204)
    assert.deepEqual(await call(b, 'GET', 'memories/participation'), [])
  })
  await t.test('capsules excluded from reviews and protected from edits', async () => {
    const capsule = await call(a, 'POST', 'memories', 201, {
      ...pin,
      opensOn: '2099-01-01',
      title: 'Secret',
    })
    assert.equal(capsule.title, undefined)
    await call(a, 'PATCH', 'memories/2', 423, { opensOn: null })
    const review = await call(a, 'GET', 'year-review/2026')
    assert.deepEqual(
      review.scenes.filter((s) => s.memory).map((s) => s.memory.title),
      ['Kordon'],
    )
    assert.deepEqual(
      review.scenes.at(-1).memories.map((m) => m.title),
      ['Kordon'],
    )
    // the closed capsule is not counted either
    assert.deepEqual(await call(a, 'GET', 'year-review'), [{ year: 2026, count: 1 }])
    assert.deepEqual(await call(b, 'GET', 'year-review'), [])
    await call(null, 'GET', 'year-review', 401)
    await call(a, 'DELETE', 'memories/1', 204)
  })
  await t.test('capsules for yourself and for a friend', async () => {
    const titles = async (token) => (await call(token, 'GET', 'memories')).map((m) => m.title)
    const today = require('../src/utils').today()
    const secret = { ...pin, title: 'For you', note: 'Hidden', musicUrl: 'https://example.org/s' }
    const gift = { ...secret, privacy: 'private', opensOn: '2099-01-01', recipientId: 2 }
    await call(a, 'POST', 'memories', 400, { ...pin, opensOn: '2020-01-01' })
    await call(a, 'POST', 'memories', 403, gift) // not friends any more
    await call(b, 'POST', 'friends/1', 201)
    await call(a, 'PATCH', 'friends/2', 204)
    await call(a, 'POST', 'memories', 400, { ...gift, opensOn: null })

    // closed: both see the envelope, nobody sees what is inside
    const sent = await call(a, 'POST', 'memories', 201, gift)
    const path = 'memories/' + sent.id
    for (const token of [a, b]) {
      const closed = await call(token, 'GET', path)
      assert.deepEqual(Object.keys(closed).sort(), [
        'daysLeft', 'id', 'locked', 'opensOn', 'ownerId', 'ownerName', 'recipientId', 'recipientName',
      ])
      assert.ok(closed.daysLeft > 1000)
      assert.equal(closed.recipientName, 'burcu')
      await call(token, 'POST', path + '/open', 423)
    }
    assert.deepEqual(await titles(b), [undefined])
    // it is on the friend's own map, not a second time on the sender's
    assert.deepEqual(await call(b, 'GET', 'memories?ownerId=1'), [])
    await call(b, 'POST', path + '/participation/there', 423)

    // the day has come: still closed until each of them breaks the seal
    await db.query('UPDATE memories SET opens_on=$2 WHERE id=$1', [sent.id, today])
    const waiting = await call(b, 'GET', path)
    assert.equal(waiting.locked, true)
    assert.equal(waiting.daysLeft, 0)
    assert.equal(waiting.title, undefined)
    const opened = await call(b, 'POST', path + '/open')
    assert.equal(opened.note, 'Hidden')
    assert.deepEqual(await titles(b), ['For you'])
    assert.equal((await call(a, 'GET', path)).locked, true)
    await call(b, 'PATCH', path, 404, { title: 'oops' })
    const inReview = async () =>
      (await call(a, 'GET', 'year-review/2026')).scenes.filter((s) => s.memory).length
    assert.equal(await inReview(), 0)
    assert.equal((await call(a, 'POST', path + '/open')).title, 'For you')
    assert.equal(await inReview(), 1)
    // an edit does not close it again
    assert.equal((await call(a, 'PATCH', path, 200, { title: 'New' })).locked, false)

    // the friend takes it off their map, the sender keeps it
    await call(b, 'DELETE', path, 204)
    await call(b, 'GET', path, 404)
    assert.equal((await call(a, 'GET', path)).recipientId, null)

    // nobody else can open a public capsule before its owner does
    const own = await call(a, 'POST', 'memories', 201, { ...pin, privacy: 'public', opensOn: today })
    assert.equal(own.daysLeft, 0)
    await call(b, 'POST', 'memories/' + own.id + '/open', 404)
    await call(a, 'POST', 'memories/' + own.id + '/open')
    assert.equal((await call(b, 'GET', 'memories/' + own.id)).title, 'Kordon')
  })
  await t.test('admin removal invalidates login', async () => {
    await db.query("UPDATE users SET role='admin' WHERE id=1")
    await call(a, 'DELETE', 'admin/users/2', 204)
    await call(b, 'GET', 'profile', 401)
  })
})
