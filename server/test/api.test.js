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
      'ALTER TABLE memories DROP COLUMN recipient_id, DROP COLUMN owner_opened, DROP COLUMN recipient_opened; DROP TABLE notifications',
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
    // a private profile only shows its name to people who are not friends
    const closed = await call(b, 'GET', 'users/1')
    assert.deepEqual([closed.name, closed.locked, closed.bio], ['Kuzey', true, undefined])
    assert.equal((await call(b, 'GET', 'users?q=kuzey'))[0].bio, null)
    await call(a, 'PATCH', 'maps/1', 200, { privacy: 'public' })
    assert.equal((await call(b, 'GET', 'users/1')).bio, 'Hello')
    assert.equal((await call(b, 'GET', 'users?q=kuzey'))[0].bio, 'Hello')
    await call(a, 'PATCH', 'maps/1', 200, { privacy: 'friends' })
    assert.equal((await call(b, 'GET', 'users?q=kuzey'))[0].name, 'Kuzey')
  })
  await t.test('a forgotten password is set again with the link from the mail', async () => {
    const mail = require('../src/services/mail')
    const sent = []
    mail.ready = () => true
    mail.send = async (message) => sent.push(message)
    const forgetful = { ...user, username: 'unutkan', email: 'unutkan@example.org', name: 'Ece <b>' }
    await call(null, 'POST', 'auth/register', 201, forgetful)
    // an unknown address gets the same answer, but no mail
    await call(null, 'POST', 'auth/forgot', 204, { email: 'nobody@example.org' })
    assert.equal(sent.length, 0)
    await call(null, 'POST', 'auth/forgot', 204, { email: 'Unutkan@example.org' })
    assert.equal(sent.length, 1)
    assert.equal(sent[0].to, forgetful.email)
    assert.ok(sent[0].html.includes('Ece &lt;b&gt;'))
    const token = new URL(/http\S+/.exec(sent[0].text)[0]).searchParams.get('token')
    assert.ok(sent[0].html.includes(token))

    // only a few calls here: the /auth routes allow 25 requests for the whole test file
    const password = 'aBrandNewOne'
    await call(null, 'POST', 'auth/reset', 400, { token: token + 'x', password })
    // a login token is not a reset link
    await call(null, 'POST', 'auth/reset', 400, { token: a, password })
    await call(null, 'POST', 'auth/reset', 204, { token, password })
    const { token: fresh } = await call(null, 'POST', 'auth/login', 200, { ...forgetful, password })
    // the link works only once, and it is not a login token
    await call(null, 'POST', 'auth/reset', 400, { token, password: 'anotherOne1' })
    await call(token, 'GET', 'profile', 401)
    await call(fresh, 'DELETE', 'profile', 204, { password })

    // without a mail account the form is told so
    mail.ready = () => false
    await call(null, 'POST', 'auth/forgot', 503, { email: forgetful.email })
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
    await call(b, 'GET', 'memories/1', 404) // not accepted yet
    await call(a, 'PATCH', 'friends/2', 204)
    await call(b, 'GET', 'memories/1') // a new map is open to friends
    // a map can not be closed to friends any more, only single memories can
    await call(a, 'PATCH', 'maps/1', 400, { privacy: 'private' })
    assert.equal((await call(b, 'GET', 'users/1')).isFriend, true)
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
  await t.test('a video instead of a photo', async () => {
    const photos = require('../src/services/photos')
    const videos = require('../src/services/videos')
    const real = [photos.sign, videos.sign, videos.remove]
    const removed = []
    photos.sign = async (path) => (path ? 'photo:' + path.replace(/\.(mp4|webm)$/, '.jpg') : null)
    videos.sign = async (path) => (videos.isVideo(path) ? 'video:' + path : null)
    videos.remove = async (path) => videos.isVideo(path) && removed.push(path)
    try {
      const uuid = require('node:crypto').randomUUID()
      const photoKey = '1/' + uuid + '.mp4'
      // only the user's own video, and no other kind of file
      await call(a, 'PATCH', 'memories/1', 400, { photoKey: '2/' + uuid + '.mp4' })
      await call(a, 'PATCH', 'memories/1', 400, { photoKey: '1/' + uuid + '.exe' })
      const saved = await call(a, 'PATCH', 'memories/1', 200, { photoKey, hidePhoto: true })
      // the photo is a still picture with the same name
      assert.equal(saved.photoUrl, 'photo:1/' + uuid + '.jpg')
      assert.equal(saved.videoUrl, 'video:' + photoKey)
      // "only me" hides the video from a friend, like a photo
      const other = await call(b, 'GET', 'memories/1')
      assert.deepEqual([other.photoUrl, other.videoUrl], [null, null])
      await call(a, 'PATCH', 'memories/1', 200, { hidePhoto: false })
      assert.equal((await call(b, 'GET', 'memories/1')).videoUrl, 'video:' + photoKey)
      // changing something else keeps the file, taking the video off deletes it
      assert.deepEqual(removed, [])
      const empty = await call(a, 'PATCH', 'memories/1', 200, { photoKey: null })
      assert.deepEqual([empty.photoUrl, empty.videoUrl], [null, null])
      assert.deepEqual(removed, [photoKey])
    } finally {
      ;[photos.sign, videos.sign, videos.remove] = real
    }
  })
  await t.test('a shared memory ends with the friendship', async () => {
    await call(b, 'POST', 'memories/1/share', 201)
    await call(a, 'PATCH', 'memories/1/share/2', 204)
    assert.equal((await call(b, 'GET', 'memories'))[0].shared.partnerId, 2)
    await call(b, 'DELETE', 'friends/1', 204)
    assert.deepEqual(await call(b, 'GET', 'memories'), [])
    assert.equal((await call(a, 'GET', 'memories/1')).shared, null)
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
        'daysLeft', 'id', 'locked', 'opensOn', 'opensTime', 'ownerId', 'ownerName', 'ready', 'recipientId', 'recipientName',
      ])
      assert.equal(closed.ready, false)
      assert.ok(closed.daysLeft > 1000)
      assert.equal(closed.recipientName, 'burcu')
      await call(token, 'POST', path + '/open', 423)
    }
    assert.deepEqual(await titles(b), [undefined])
    // it is on the friend's own map, not a second time on the sender's
    assert.deepEqual(await call(b, 'GET', 'memories?ownerId=1'), [])
    await call(b, 'POST', path + '/share', 423)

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
  await t.test('hours, text length, date range and the capsule limit', async () => {
    const { today } = require('../src/utils')
    const add = (extra, status = 201) => call(a, 'POST', 'memories', status, { ...pin, privacy: 'private', ...extra })
    // a memory can have an hour, it does not need one
    const timed = await add({ time: '18:30' })
    assert.equal(timed.time, '18:30')
    assert.equal((await call(a, 'PATCH', 'memories/' + timed.id, 200, { title: 'Later' })).time, '18:30')
    assert.equal((await call(a, 'PATCH', 'memories/' + timed.id, 200, { time: null })).time, null)
    await add({ time: '25:00' }, 400)
    // not in the future, not older than 100 years
    await add({ date: today(3) }, 400)
    await add({ date: '1001-08-01' }, 400)
    // 500 letters at most, but a longer text from before can stay when something else changes
    await add({ note: 'a'.repeat(501) }, 400)
    await db.query('UPDATE memories SET note=$2 WHERE id=$1', [timed.id, 'a'.repeat(900)])
    await call(a, 'PATCH', 'memories/' + timed.id, 200, { title: 'Old text', note: 'a'.repeat(900) })
    await call(a, 'PATCH', 'memories/' + timed.id, 400, { note: 'a'.repeat(901) })
    await call(a, 'DELETE', 'memories/' + timed.id, 204)

    // a capsule that opens today at 23:59 is still closed, at 00:00 it can be opened
    const late = await add({ opensOn: today(), opensTime: '23:59' })
    assert.deepEqual([late.daysLeft, late.ready, late.opensTime], [0, false, '23:59'])
    await call(a, 'POST', 'memories/' + late.id + '/open', 423)
    await db.query("UPDATE memories SET opens_time='00:00' WHERE id=$1", [late.id])
    assert.equal((await call(a, 'GET', 'memories/' + late.id)).ready, true)
    await call(a, 'POST', 'memories/' + late.id + '/open')
    await call(a, 'DELETE', 'memories/' + late.id, 204)

    // 20 closed capsules at most. deleting one makes room again
    const before = (await call(a, 'GET', 'memories')).filter((m) => m.locked && m.ownerId === 1).length
    let last
    for (let i = before; i < 20; i++) last = await add({ opensOn: '2099-01-01' })
    await add({ opensOn: '2099-01-01' }, 409)
    await add({}) // a normal memory is still fine
    await call(a, 'DELETE', 'memories/' + last.id, 204)
    last = await add({ opensOn: '2099-01-01' })
    for (const m of await call(a, 'GET', 'memories'))
      if (m.locked || m.title === 'Kordon') await call(a, 'DELETE', 'memories/' + m.id, 204)
  })
  await t.test('user search ignores case and Turkish letters', async () => {
    await call(a, 'PATCH', 'profile', 200, { name: 'Işıl İnci' })
    for (const q of ['ışıl', 'isil', 'IŞIL', 'inci', 'DENİZ'])
      assert.equal((await call(b, 'GET', 'users?q=' + encodeURIComponent(q)))[0]?.id, 1, q)
    assert.deepEqual(await call(a, 'GET', 'users?q=deniz'), []) // never yourself
    await call(b, 'GET', 'users?q=', 400)
  })
  await t.test('notifications: friend requests and new memories', async () => {
    const box = (token) => call(token, 'GET', 'notifications')
    const titles = async () => (await box(b)).memories.map((n) => n.title)
    const add = (fields) => call(a, 'POST', 'memories', 201, { ...pin, ...fields })
    await call(null, 'GET', 'notifications', 401)
    const { token: c, user: can } = await call(null, 'POST', 'auth/register', 201, {
      ...user,
      username: 'can',
      email: 'c@example.org',
    })

    // a request waits in the box until it is answered
    await call(c, 'POST', 'friends/2', 201)
    assert.deepEqual((await box(b)).requests.map((u) => u.username), ['can'])
    assert.deepEqual((await box(c)).requests, [])
    await call(b, 'DELETE', 'friends/' + can.id, 204)
    assert.deepEqual((await box(b)).requests, [])

    // earlier tests already shared a few memories
    await db.query('DELETE FROM notifications')
    const memory = await add({ title: 'Shared' })
    await add({ title: 'Hidden', privacy: 'private' })
    await add({ title: 'Capsule', opensOn: '2099-01-01' })
    assert.deepEqual(await titles(), ['Shared'])
    assert.deepEqual((await box(a)).memories, []) // not for the owner
    assert.deepEqual((await box(c)).memories, []) // not for strangers
    const [news] = (await box(b)).memories
    assert.equal(news.owner.id, 1)
    assert.equal(news.seen, false)

    // a capsule is announced when its owner opens it
    const capsule = await add({ title: 'Opened capsule', opensOn: require('../src/utils').today() })
    assert.deepEqual(await titles(), ['Shared'])
    await call(a, 'POST', 'memories/' + capsule.id + '/open')
    assert.deepEqual(await titles(), ['Opened capsule', 'Shared'])
    await call(a, 'DELETE', 'memories/' + capsule.id, 204)

    // seen only up to the newest one the user saw
    const later = await add({ title: 'Later' })
    await call(b, 'PATCH', 'notifications/seen', 400, {})
    await call(b, 'PATCH', 'notifications/seen', 204, { lastId: news.id })
    assert.deepEqual((await box(b)).memories.map((n) => n.seen), [false, true])
    await call(a, 'DELETE', 'memories/' + later.id, 204)

    // hiding takes it out of the box, an edit does not announce it again
    const path = 'memories/' + memory.id
    await call(a, 'PATCH', path, 200, { privacy: 'private' })
    assert.deepEqual(await titles(), [])
    await call(a, 'PATCH', path, 200, { privacy: 'friends', title: 'Edited' })
    assert.deepEqual((await box(b)).memories.map((n) => [n.title, n.seen]), [['Edited', true]])
    assert.deepEqual(await titles(), ['Edited'])
    await call(b, 'DELETE', 'friends/1', 204)
    assert.deepEqual(await titles(), [])
  })
  await t.test('profile settings and deleting the own account', async () => {
    const join = async (username) =>
      (await call(null, 'POST', 'auth/register', 201, { ...user, username, email: username + '@example.org' })).token
    const [c, d] = [await join('cem'), await join('derya')]
    const cem = await call(c, 'GET', 'profile')
    const derya = await call(d, 'GET', 'profile')
    assert.deepEqual(
      [cem.mapPrivacy, cem.color, cem.memoryCount, cem.cityCount, cem.topEmotions, cem.friendCount],
      ['friends', null, 0, 0, [], 0],
    )

    // the numbers: closed capsules do not count
    await call(d, 'POST', 'friends/' + cem.id, 201)
    await call(c, 'PATCH', 'friends/' + derya.id, 204)
    await call(c, 'POST', 'memories', 201, { ...pin, emotion: 'huzur' })
    await call(c, 'POST', 'memories', 201, { ...pin, emotion: 'ask' })
    // two emotions with the same count are both the most felt
    assert.deepEqual((await call(c, 'GET', 'profile')).topEmotions, ['ask', 'huzur'])
    await call(c, 'POST', 'memories', 201, { ...pin, emotion: 'huzur' })
    const fromCem = await call(c, 'POST', 'memories', 201, { ...pin, opensOn: '2099-01-01', recipientId: derya.id })
    const fromDerya = await call(d, 'POST', 'memories', 201, { ...pin, opensOn: '2099-01-01', recipientId: cem.id })
    const stats = await call(d, 'GET', 'users/' + cem.id)
    assert.deepEqual([stats.memoryCount, stats.topEmotions, stats.friendCount], [3, ['huzur'], 1])

    // username and colour
    const taken = await call(c, 'PATCH', 'profile', 409, { username: 'Derya' })
    assert.equal(taken.field, 'username')
    await call(c, 'PATCH', 'profile', 400, { username: 'a b' })
    await call(c, 'PATCH', 'profile', 400, { color: 'red' })
    const changed = await call(c, 'PATCH', 'profile', 200, { username: 'cem2', color: 'deniz' })
    assert.deepEqual([changed.username, changed.color], ['cem2', 'deniz'])
    assert.equal((await call(c, 'PATCH', 'profile', 200, { bio: 'x' })).color, 'deniz') // not sent = stays

    // the password only changes with the old one
    const passwords = { oldPassword: 'wrongPassword', newPassword: 'aNewPassword' }
    await call(c, 'PUT', 'profile/password', 403, passwords)
    await call(c, 'PUT', 'profile/password', 400, { oldPassword: user.password, newPassword: 'short' })
    await call(c, 'PUT', 'profile/password', 204, { ...passwords, oldPassword: user.password })
    await call(null, 'POST', 'auth/login', 401, { email: 'cem@example.org', password: user.password })
    await call(null, 'POST', 'auth/login', 200, { email: 'cem@example.org', password: 'aNewPassword' })

    // deleting asks for the password. what cem wrote goes away, derya's capsule comes back to her
    await call(c, 'DELETE', 'profile', 403, { password: user.password })
    await call(c, 'DELETE', 'profile', 204, { password: 'aNewPassword' })
    await call(c, 'GET', 'profile', 401)
    await call(d, 'GET', 'users/' + cem.id, 404)
    const left = await call(d, 'GET', 'memories')
    assert.deepEqual(left.map((m) => [m.id, m.recipientId]), [[fromDerya.id, null]])
    assert.equal(fromCem.locked, true)
    assert.equal((await call(d, 'GET', 'profile')).friendCount, 0)

    // a map that was closed before this version stays closed until its owner picks one of the two
    await engine.query("UPDATE maps SET privacy='private' WHERE owner_id=$1", [derya.id])
    await require('../src/config/updateSchema')()
    assert.equal((await call(d, 'GET', 'profile')).mapPrivacy, 'private')
    const [deryaMap] = await call(d, 'GET', 'maps')
    await call(d, 'PATCH', 'maps/' + deryaMap.id, 200, { privacy: 'friends' })
    assert.equal((await call(d, 'GET', 'profile')).mapPrivacy, 'friends')
  })
  await t.test('own settings stay with the own account: colour, e-mail, username', async () => {
    // deniz and burcu again: signing up is limited, also here
    const deniz = await call(a, 'GET', 'profile')
    const burcu = await call(b, 'GET', 'profile')
    await call(b, 'POST', 'friends/' + deniz.id, 201)
    await call(a, 'PATCH', 'friends/' + burcu.id, 204)

    // the colour of one account never reaches another one, not even a friend
    await call(a, 'PATCH', 'profile', 200, { color: 'murdum' })
    assert.equal((await call(a, 'GET', 'profile')).color, 'murdum')
    assert.equal((await call(b, 'GET', 'profile')).color, null)
    assert.equal('color' in (await call(b, 'GET', 'users/' + deniz.id)), false)
    assert.equal((await call(b, 'GET', 'friends')).some((u) => 'color' in u), false)

    // the e-mail is only in the own profile
    assert.equal(deniz.email, 'deniz@example.org')
    assert.equal('email' in (await call(b, 'GET', 'users/' + deniz.id)), false)
    assert.equal((await call(b, 'GET', 'users?q=deniz')).some((u) => 'email' in u), false)

    // two people can have the same name, but not the same username. capital letters do not make it another one
    await call(a, 'PATCH', 'profile', 200, { name: 'Aynı İsim' })
    assert.equal((await call(b, 'PATCH', 'profile', 200, { name: 'Aynı İsim' })).name, 'Aynı İsim')
    assert.equal((await call(b, 'PATCH', 'profile', 409, { username: 'Deniz' })).field, 'username')
    await call(b, 'PATCH', 'profile', 200, { username: 'Burcu' }) // the own username in other letters is fine
    await call(b, 'PATCH', 'profile', 200, { username: 'burcu', name: 'burcu' })
  })
  await t.test('a capsule for a friend: notification, and switching capsules off', async () => {
    // deniz and burcu are friends since the test above
    const deniz = await call(a, 'GET', 'profile')
    const burcu = await call(b, 'GET', 'profile')
    const gift = { ...pin, title: 'Secret', privacy: 'private', opensOn: '2099-01-01', recipientId: burcu.id }
    const capsules = async (token) => (await call(token, 'GET', 'notifications')).capsules

    // the friend hears who sent it and when it opens, nothing about what is inside
    const sent = await call(a, 'POST', 'memories', 201, gift)
    const [news] = await capsules(b)
    assert.deepEqual(Object.keys(news).sort(), ['createdAt', 'id', 'memoryId', 'opensOn', 'seen', 'sender'])
    assert.deepEqual([news.memoryId, news.opensOn, news.seen, news.sender.id], [sent.id, '2099-01-01', false, deniz.id])
    assert.deepEqual(await capsules(a), []) // not for the sender
    // it is not also listed as a new memory
    assert.equal((await call(b, 'GET', 'notifications')).memories.some((n) => n.memoryId === sent.id), false)
    await call(b, 'PATCH', 'notifications/seen', 204, { lastId: news.id })
    assert.equal((await capsules(b))[0].seen, true)
    // a capsule for yourself tells nobody
    await call(a, 'POST', 'memories', 201, { ...gift, recipientId: undefined })
    assert.equal((await capsules(b)).length, 1)
    // taken off the map: the notification goes with it
    await call(b, 'DELETE', 'memories/' + sent.id, 204)
    assert.deepEqual(await capsules(b), [])

    // switched off: friends can not send one any more, and their form knows it
    assert.equal(burcu.allowCapsules, true)
    await call(b, 'PATCH', 'profile', 400, { allowCapsules: 'no' })
    assert.equal((await call(b, 'PATCH', 'profile', 200, { allowCapsules: false })).allowCapsules, false)
    assert.equal((await call(b, 'PATCH', 'profile', 200, { bio: 'x' })).allowCapsules, false) // not sent = stays
    assert.equal((await call(a, 'GET', 'friends'))[0].takesCapsules, false)
    await call(a, 'POST', 'memories', 403, gift)
    assert.deepEqual(await capsules(b), [])
    // burcu can still send one himself, and switch it on again
    await call(b, 'POST', 'memories', 201, { ...gift, recipientId: deniz.id })
    assert.equal((await capsules(a)).length, 1)
    await call(b, 'PATCH', 'profile', 200, { allowCapsules: true })
    await call(a, 'POST', 'memories', 201, gift)
    assert.equal((await capsules(b)).length, 1)
    // friendship over: the capsule is not shown to the friend any more, so the notification is not either
    await call(a, 'DELETE', 'friends/' + burcu.id, 204)
    assert.deepEqual(await capsules(b), [])
  })
  await t.test('shared memories: request, approval, own views, more partners, privacy and leaving', async () => {
    const photos = require('../src/services/photos')
    const sign = photos.sign
    photos.sign = async (path) => (path ? 'signed' : null)
    t.after(() => (photos.sign = sign))
    const join = async (username) => {
      const { token, user: u } = await call(null, 'POST', 'auth/register', 201, {
        ...user,
        username,
        email: username + '@example.org',
      })
      return [token, u.id]
    }
    const [[ali, aliId], [ayse, ayseId], [zeynep, zeynepId]] = [await join('ali'), await join('ayse'), await join('zeynep')]
    const friends = async (from, to, toId, fromId) => {
      await call(from, 'POST', 'friends/' + toId, 201)
      await call(to, 'PATCH', 'friends/' + fromId, 204)
    }
    const box = (token) => call(token, 'GET', 'notifications')
    await friends(ayse, ali, aliId, ayseId)
    const memory = await call(ali, 'POST', 'memories', 201, { ...pin, note: 'Ali wrote this', emotion: 'mutluluk' })
    const path = 'memories/' + memory.id
    const share = path + '/share'
    const get = (token) => call(token, 'GET', path)

    // nobody can join the own memory, a stranger's memory or with the setting switched off
    assert.deepEqual([memory.canJoin, memory.shared], [false, null])
    await call(ali, 'POST', share, 404)
    await call(zeynep, 'POST', share, 404)
    assert.equal((await get(ayse)).canJoin, true)
    assert.equal((await call(ali, 'PATCH', 'profile', 200, { allowSharing: false })).allowSharing, false)
    assert.equal((await get(ayse)).canJoin, false)
    await call(ayse, 'POST', share, 403)
    await call(ali, 'PATCH', 'profile', 400, { allowSharing: 'yes' })
    await call(ali, 'PATCH', 'profile', 200, { bio: 'x' }) // not sent = stays off
    assert.equal((await call(ali, 'GET', 'profile')).allowSharing, false)
    await call(ali, 'PATCH', 'profile', 200, { allowSharing: true })

    // the request waits in the owner's box, only the owner can approve it
    await call(ayse, 'POST', share, 201)
    const asked = await get(ayse)
    assert.deepEqual([asked.canJoin, asked.joinStatus, asked.shared], [false, 'pending', null])
    assert.deepEqual(
      (await box(ali)).shareRequests.map((r) => [r.memoryId, r.title, r.ownView, r.user.username]),
      [[memory.id, 'Kordon', false, 'ayse']],
    )
    assert.deepEqual(await call(ayse, 'GET', 'memories'), []) // not on her map yet
    await call(ayse, 'PATCH', share + '/' + ayseId, 404)
    await call(zeynep, 'DELETE', share + '/' + ayseId, 404)
    await call(ali, 'PATCH', share + '/' + ayseId, 204)
    assert.deepEqual((await box(ali)).shareRequests, [])
    assert.deepEqual((await box(ayse)).shareAnswers.map((r) => [r.title, r.seen, r.user.username]), [['Kordon', false, 'ali']])
    await call(ayse, 'PATCH', 'notifications/shares-seen', 204)
    assert.equal((await box(ayse)).shareAnswers[0].seen, true)

    // same view: one memory on both maps, only the owner can change it
    for (const token of [ali, ayse]) {
      const [m] = await call(token, 'GET', 'memories')
      assert.deepEqual([m.id, m.note, m.shared.partnerName, m.shared.ownView, m.shared.views], [memory.id, 'Ali wrote this', 'ayse', false, null])
      assert.deepEqual(m.shared.partners, [{ id: ayseId, name: 'ayse', ownView: false }])
    }
    await call(ayse, 'PATCH', path, 404, { title: 'oops' })
    await call(ayse, 'DELETE', path, 404)
    await call(ali, 'PATCH', path, 400, { opensOn: '2099-01-01' }) // can not become a capsule
    assert.equal((await call(ayse, 'GET', 'year-review/2026')).scenes.find((s) => s.memory).memory.note, 'Ali wrote this')
    // a second friend joins the same memory, the first one stays
    await friends(zeynep, ali, aliId, zeynepId)
    assert.equal((await get(zeynep)).canJoin, true)
    await call(zeynep, 'POST', share, 201)
    await call(ali, 'PATCH', share + '/' + zeynepId, 204)
    await call(zeynep, 'POST', share, 403) // she is in it already
    for (const token of [ali, ayse, zeynep])
      assert.deepEqual((await get(token)).shared.partners.map((p) => p.name), ['ayse', 'zeynep'])
    assert.deepEqual((await call(zeynep, 'GET', 'memories')).map((m) => m.id), [memory.id])

    // two views: the partner tells it in her own words
    await call(ayse, 'PUT', share, 400, {})
    await call(ayse, 'PUT', share, 400, { note: 'x', photoKey: aliId + '/' + require('node:crypto').randomUUID() + '.jpg' })
    const photoKey = ayseId + '/' + require('node:crypto').randomUUID() + '.jpg'
    await call(ayse, 'PUT', share, 204, { note: 'Ayse remembers', emotion: 'huzur', photoKey, musicUrl: 'https://example.org/song' })
    const two = await get(ali)
    assert.equal(two.note, 'Ali wrote this')
    assert.deepEqual(
      two.shared.views.map((v) => [v.userId, v.name, v.note, v.emotion, v.photoUrl, v.musicUrl]),
      [
        [aliId, 'ali', 'Ali wrote this', 'mutluluk', null, null],
        [ayseId, 'ayse', 'Ayse remembers', 'huzur', 'signed', 'https://example.org/song'],
      ],
    )
    assert.equal(two.shared.myPhotoKey, undefined)
    assert.equal((await get(ayse)).shared.myPhotoKey, photoKey)
    // a short video instead of the photo on the own side: the still picture is the photo, like on a memory
    {
      const videos = require('../src/services/videos')
      const real = [videos.sign, videos.remove]
      const removed = []
      videos.sign = async (path) => (videos.isVideo(path) ? 'video:' + path : null)
      videos.remove = async (path) => videos.isVideo(path) && removed.push(path)
      try {
        const videoKey = ayseId + '/' + require('node:crypto').randomUUID() + '.mp4'
        await call(ayse, 'PUT', share, 400, { note: 'x', photoKey: aliId + videoKey.slice(String(ayseId).length) })
        await call(ayse, 'PUT', share, 204, { note: 'Ayse remembers', emotion: 'huzur', musicUrl: 'https://example.org/song', photoKey: videoKey })
        const side = (await get(ali)).shared.views[1]
        assert.deepEqual([side.photoUrl, side.videoUrl], ['signed', 'video:' + videoKey])
        assert.equal((await get(ayse)).shared.myPhotoKey, videoKey)
        // back to the photo: the video file is not needed any more
        await call(ayse, 'PUT', share, 204, { note: 'Ayse remembers', emotion: 'huzur', musicUrl: 'https://example.org/song', photoKey })
        assert.deepEqual(removed, [videoKey])
        assert.equal((await get(ali)).shared.views[1].videoUrl, null)
      } finally {
        ;[videos.sign, videos.remove] = real
      }
    }
    // the third person tells it too: three sides, in the order they joined. then she leaves and keeps her side
    assert.equal((await get(zeynep)).shared.myPhotoKey, undefined)
    await call(zeynep, 'PUT', share, 204, { note: 'Zeynep too', emotion: 'ask' })
    const three = await get(ayse)
    assert.deepEqual(three.shared.views.map((v) => [v.name, v.note]), [['ali', 'Ali wrote this'], ['ayse', 'Ayse remembers'], ['zeynep', 'Zeynep too']])
    assert.deepEqual(three.shared.partners.map((p) => p.ownView), [true, true])
    await call(ayse, 'DELETE', share + '/' + zeynepId, 404) // a partner can not send another partner away
    await call(zeynep, 'DELETE', share + '/' + zeynepId, 204)
    assert.deepEqual((await get(ali)).shared.views.map((v) => v.name), ['ali', 'ayse'])
    assert.deepEqual((await call(zeynep, 'GET', 'memories')).map((m) => [m.title, m.note, m.ownerId, m.shared]), [['Kordon', 'Zeynep too', zeynepId, null]])
    const review = (await call(ayse, 'GET', 'year-review/2026')).scenes.find((s) => s.memory).memory
    assert.deepEqual([review.note, review.emotion], ['Ayse remembers', 'huzur'])
    assert.deepEqual(await call(ayse, 'GET', 'year-review'), [{ year: 2026, count: 1 }])

    // on the partner's map others see it only if the owner's settings let them
    const onAyseMap = async (token) => (await call(token, 'GET', 'memories?ownerId=' + ayseId)).map((m) => m.id)
    assert.deepEqual(await onAyseMap(ali), [memory.id])
    assert.deepEqual(await onAyseMap(zeynep), []) // friend of ali, but may not see ayse's map
    await friends(zeynep, ayse, ayseId, zeynepId)
    assert.deepEqual(await onAyseMap(zeynep), [memory.id])
    await call(ali, 'PATCH', path, 200, { privacy: 'private' })
    assert.deepEqual(await onAyseMap(zeynep), [])
    assert.equal((await get(ayse)).title, 'Kordon') // the partner still sees it
    await call(ali, 'PATCH', path, 200, { privacy: 'friends' })

    // the owner deletes the memory: her side stays with her as a normal memory, only for her
    await call(ali, 'DELETE', path, 204)
    const [kept] = await call(ayse, 'GET', 'memories')
    assert.deepEqual(
      [kept.ownerId, kept.title, kept.note, kept.emotion, kept.date, kept.privacy, kept.photoKey, kept.shared],
      [ayseId, 'Kordon', 'Ayse remembers', 'huzur', pin.date, 'private', photoKey, null],
    )
    assert.deepEqual(await call(ali, 'GET', 'memories'), [])

    // a request with an own view, declined, sent again, approved, and then she leaves
    const second = await call(ali, 'POST', 'memories', 201, { ...pin, title: 'Second' })
    const share2 = 'memories/' + second.id + '/share'
    await call(ayse, 'POST', share2, 400, { ownView: true })
    await call(ayse, 'POST', share2, 201, { ownView: true, note: 'Mine' })
    assert.equal((await box(ali)).shareRequests[0].ownView, true)
    await call(ali, 'DELETE', share2 + '/' + ayseId, 204)
    assert.equal((await call(ayse, 'GET', 'memories')).length, 1) // a declined request leaves nothing behind
    await call(ayse, 'POST', share2, 201, { ownView: true, note: 'Mine' })
    await call(zeynep, 'POST', share2, 201)
    await call(ali, 'PATCH', share2 + '/' + ayseId, 204)
    // her request still waits, there is room for more than one partner. the owner declines it
    assert.equal((await call(zeynep, 'GET', 'memories/' + second.id)).joinStatus, 'pending')
    await call(ali, 'DELETE', share2 + '/' + zeynepId, 204)
    assert.equal((await call(zeynep, 'GET', 'memories/' + second.id)).joinStatus, null)
    await call(ayse, 'DELETE', share2 + '/' + ayseId, 204)
    assert.deepEqual((await call(ayse, 'GET', 'memories')).map((m) => [m.title, m.note]).sort(), [['Kordon', 'Ayse remembers'], ['Second', 'Mine']])
    const alone = await call(ali, 'GET', 'memories/' + second.id)
    assert.deepEqual([alone.shared, alone.title], [null, 'Second'])

    // a memory is full with five partners
    const { rows: crowd } = await db.query(
      "INSERT INTO users(username,email,password_hash) SELECT 'crowd'||g,'crowd'||g||'@example.org','x' FROM generate_series(1,5) g RETURNING id",
    )
    for (const row of crowd)
      await db.query("INSERT INTO participation(memory_id,user_id,kind,approved) VALUES($1,$2,'shared',$3)", [second.id, row.id, row !== crowd[4]])
    assert.equal((await call(zeynep, 'GET', 'memories/' + second.id)).canJoin, true)
    await call(zeynep, 'POST', share2, 201)
    await call(ali, 'PATCH', share2 + '/' + crowd[4].id, 204)
    await call(ali, 'PATCH', share2 + '/' + zeynepId, 404)
    assert.equal((await call(ali, 'GET', 'memories/' + second.id)).shared.partners.length, 5)
    // the request that still waited went away when the memory got full
    assert.deepEqual((await box(ali)).shareRequests, [])
    await call(zeynep, 'DELETE', share2 + '/' + zeynepId, 404)
    const full = await call(zeynep, 'GET', 'memories/' + second.id)
    assert.deepEqual([full.canJoin, full.joinStatus], [false, null])
    await call(zeynep, 'POST', share2, 403)
    await db.query('DELETE FROM users WHERE id = ANY($1)', [crowd.map((row) => row.id)])

    // deleting the owner's account keeps the partner's side too
    await call(zeynep, 'POST', share2, 201)
    await call(ali, 'PATCH', share2 + '/' + zeynepId, 204)
    // the own side has the same text limit as a memory
    await call(zeynep, 'PUT', share2, 400, { note: 'x'.repeat(501) })
    await call(zeynep, 'PUT', share2, 204, { note: 'x'.repeat(500) })
    await call(zeynep, 'PUT', share2, 204, { note: 'Zeynep was there' })
    await call(ali, 'DELETE', 'profile', 204, { password: user.password })
    assert.deepEqual((await call(zeynep, 'GET', 'memories')).map((m) => [m.title, m.note, m.ownerId]).sort(), [['Kordon', 'Zeynep too', zeynepId], ['Second', 'Zeynep was there', zeynepId]])
  })
  await t.test('admin removal invalidates login', async () => {
    await call(b, 'GET', 'admin/stats', 403)
    await db.query("UPDATE users SET role='admin' WHERE id=1")
    // the admin sees numbers and accounts, but nothing that is written in a memory
    const stats = await call(a, 'GET', 'admin/stats')
    const list = await call(a, 'GET', 'admin/users')
    assert.equal(stats.userCount, list.length)
    assert.equal(
      stats.memoryCount,
      list.reduce((sum, u) => sum + u.memoryCount, 0),
    )
    assert.deepEqual(Object.keys(list[0]).sort(), [
      'avatarUrl',
      'createdAt',
      'email',
      'id',
      'memoryCount',
      'name',
      'role',
      'username',
    ])
    await call(a, 'DELETE', 'admin/users/2', 204)
    await call(b, 'GET', 'profile', 401)
  })
})
