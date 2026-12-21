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
  await t.test('authentication and roles', async () => {
    assert.equal(account.role, 'user')
    await call(null, 'GET', 'memories', 401)
    await call(null, 'POST', 'auth/login', 200, user)
    await call(null, 'POST', 'auth/register', 409, user)
    await call(a, 'GET', 'admin/users', 403)
    await call(a, 'PATCH', 'profile', 200, { bio: 'Hello', name: 'Kuzey' })
    assert.equal((await call(b, 'GET', 'users/1')).bio, 'Hello')
    assert.equal((await call(b, 'GET', 'users?q=kuzey'))[0].name, 'Kuzey')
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
    await call(a, 'DELETE', 'memories/1', 204)
  })
  await t.test('admin removal invalidates login', async () => {
    await db.query("UPDATE users SET role='admin' WHERE id=1")
    await call(a, 'DELETE', 'admin/users/2', 204)
    await call(b, 'GET', 'profile', 401)
  })
})
