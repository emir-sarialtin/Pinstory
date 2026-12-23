const { randomUUID } = require('node:crypto')
const { createClient } = require('@supabase/supabase-js')
const { check } = require('../utils')

// a memory has a photo OR a short video. the video file is in its own private bucket,
// and a still picture of it is saved under the same name in the photos bucket.
// the key of the video ("5/<uuid>.mp4") is kept in memories.photo_url, so no new column is needed,
// and every page that only shows a photo gets the still picture (see sign in photos.js)
const MAX_BYTES = 25 * 1024 * 1024
const MAX_PER_USER = 10 // the free storage is 1 GB for everyone together
const LINK_SECONDS = 6 * 3600 // the card can be opened long after the map was loaded
const TYPES = { mp4: 'video/mp4', webm: 'video/webm' }

let client
function supabase() {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  check(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY, 503, 'Storage unavailable')
  client ??= createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage
  return client
}

function isVideo(value) {
  return typeof value === 'string' && /\.(mp4|webm)$/.test(value)
}

// the still picture of a video, in the photos bucket
function posterOf(videoKey) {
  return videoKey.replace(/\.(mp4|webm)$/, '.jpg')
}

// only a video that this user uploaded can be put on their memory
function key(value, owner) {
  check(
    typeof value === 'string' &&
      value.startsWith(owner + '/') &&
      /^\d+\/[a-f0-9-]{36}\.(mp4|webm)$/.test(value),
  )
  return value
}

// a link to the video file, or null if this is a photo (or nothing)
async function sign(path) {
  if (!isVideo(path)) return null
  const { data, error } = await supabase().from('videos').createSignedUrl(path, LINK_SECONDS)
  check(!error, 502, 'Video unavailable')
  return data.signedUrl
}

// mp4 and mov files have "ftyp" after the first 4 bytes, webm starts with 1A 45 DF A3
function kindOf(buffer) {
  if (buffer.toString('ascii', 4, 8) === 'ftyp') return 'mp4'
  if (buffer.subarray(0, 4).toString('hex') === '1a45dfa3') return 'webm'
  return null
}

// the bucket is made the first time somebody uploads a video
async function getBucket() {
  const storage = supabase()
  let { data } = await storage.getBucket('videos')
  if (!data) {
    await storage.createBucket('videos', {
      public: false,
      fileSizeLimit: MAX_BYTES,
      allowedMimeTypes: Object.values(TYPES),
    })
    data = (await storage.getBucket('videos')).data
  }
  check(data?.public === false, 503, 'Private bucket required')
  return storage.from('videos')
}

// POST /api/videos (form data: video, poster) -> { photoKey }
// poster is a JPEG frame of the video that the browser made
async function upload(req, res) {
  const video = req.files?.video?.[0]?.buffer
  const poster = req.files?.poster?.[0]?.buffer
  check(video && poster, 400, 'Missing video')
  const ext = kindOf(video)
  check(ext, 415, 'Expected MP4, MOV or WebM')
  check(poster.subarray(0, 3).toString('hex') === 'ffd8ff', 415, 'Expected a JPEG poster')

  const videoKey = req.user.id + '/' + randomUUID() + '.' + ext
  const bucket = await getBucket()
  const savedPoster = await supabase()
    .from('photos')
    .upload(posterOf(videoKey), poster, { contentType: 'image/jpeg' })
  check(!savedPoster.error, 502, 'Upload failed')
  const saved = await bucket.upload(videoKey, video, { contentType: TYPES[ext] })
  check(!saved.error, 502, 'Upload failed')
  res.status(201).json({ photoKey: videoKey })
}

// the memory was deleted or got another photo: the file would only fill the storage.
// a problem with the storage must not fail the request
async function remove(videoKey) {
  if (!isVideo(videoKey)) return
  try {
    await supabase().from('videos').remove([videoKey])
    await supabase().from('photos').remove([posterOf(videoKey)])
  } catch (err) {
    console.error('could not delete the video ' + videoKey + ':', err.message)
  }
}

// shared memories ended (rows from shareModel). a side that was kept as a memory still needs its video,
// the video of a request that never became a side is not used any more
async function removeUnused(rows) {
  for (const row of rows) if (!row.kept) await remove(row.photo_url)
}

// when an account is deleted its videos go too (photos.removeAll takes the still pictures)
async function removeAll(userId) {
  try {
    const bucket = supabase().from('videos')
    const { data } = await bucket.list(String(userId), { limit: 1000 })
    if (data?.length) await bucket.remove(data.map((file) => userId + '/' + file.name))
  } catch (err) {
    console.error('could not delete the videos of user ' + userId + ':', err.message)
  }
}

module.exports = { MAX_BYTES, MAX_PER_USER, isVideo, posterOf, key, sign, upload, remove, removeUnused, removeAll }
