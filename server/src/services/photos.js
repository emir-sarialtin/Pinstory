const { randomUUID } = require('node:crypto')
const { createClient } = require('@supabase/supabase-js')
const { check } = require('../utils')
let client
function storage() {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  check(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY, 503, 'Storage unavailable')
  client ??= createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage
  return client.from('photos')
}
function key(value, owner) {
  if (!value) return null
  check(
    typeof value === 'string' &&
      value.startsWith(owner + '/') &&
      /^\d+\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(value),
  )
  return value
}
// a memory with a video keeps the key of the video here (see videos.js).
// its still picture has the same name in this bucket, so every page that shows a photo just works
async function sign(path) {
  if (!path) return null
  path = path.replace(/\.(mp4|webm)$/, '.jpg')
  const { data, error } = await storage().createSignedUrl(path, 300)
  check(!error, 502, 'Photo unavailable')
  return data.signedUrl
}
async function upload(req, res) {
  const b = req.file?.buffer
  check(b, 400, 'Missing photo')
  const ext =
    b.subarray(0, 3).toString('hex') === 'ffd8ff'
      ? 'jpg'
      : b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
        ? 'png'
        : b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'
          ? 'webp'
          : null
  check(ext, 415, 'Expected JPEG, PNG or WebP')
  const photoKey = req.user.id + '/' + randomUUID() + '.' + ext
  const bucket = storage()
  let { data } = await client.getBucket('photos')
  if (!data) {
    await client.createBucket('photos', {
      public: false,
      fileSizeLimit: 5242880,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    })
    data = (await client.getBucket('photos')).data
  }
  check(data?.public === false, 503, 'Private bucket required')
  const { error } = await bucket.upload(photoKey, b, {
    contentType: ext === 'jpg' ? 'image/jpeg' : 'image/' + ext,
  })
  check(!error, 502, 'Upload failed')
  res.status(201).json({ photoKey, photoUrl: await sign(photoKey) })
}
// when an account is deleted its photos go too. the account is already gone here,
// so a problem with the storage must not fail the request
async function removeAll(userId) {
  try {
    const bucket = storage()
    const { data } = await bucket.list(String(userId), { limit: 1000 })
    if (data?.length) await bucket.remove(data.map((file) => userId + '/' + file.name))
  } catch (err) {
    console.error('could not delete the photos of user ' + userId + ':', err.message)
  }
}
module.exports = { sign, upload, key, removeAll }
