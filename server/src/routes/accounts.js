const express = require('express')
const multer = require('multer')
const { rateLimit } = require('express-rate-limit')
const requireAuth = require('../middleware/auth')
const photos = require('../services/photos')
const videos = require('../services/videos')
const { register, login, forgotPassword, resetPassword } = require('../controllers/authController')
const users = require('../controllers/userController')
const friends = require('../controllers/friendController')
const maps = require('../controllers/mapController')
const { videoLimit } = require('../controllers/memoryController')

const router = express.Router()

// no login needed. at most 25 tries in 15 minutes, against password guessing
router.use('/auth', rateLimit({ windowMs: 900000, limit: 25 }))
router.post('/auth/register', register)
router.post('/auth/login', login)
// every request sends a mail, so only 5 of them in 15 minutes
router.post('/auth/forgot', rateLimit({ windowMs: 900000, limit: 5 }), forgotPassword)
router.post('/auth/reset', resetPassword)

// everything below needs a logged in user
router.use(requireAuth)

// one photo, 5 MB at most
const onePhoto = multer({ limits: { fileSize: 5242880, files: 1, parts: 3 } }).single('photo')
router.post('/photos', onePhoto, photos.upload)
// one short video and a still picture of it
const oneVideo = multer({ limits: { fileSize: videos.MAX_BYTES, files: 2, parts: 4 } }).fields([
  { name: 'video', maxCount: 1 },
  { name: 'poster', maxCount: 1 },
])
router.post('/videos', videoLimit, oneVideo, videos.upload)

router.get('/profile', users.getProfile)
router.patch('/profile', users.updateProfile)
// both ask for the current password, so they get a limit against guessing too
const fewTries = rateLimit({ windowMs: 900000, limit: 15 })
router.put('/profile/password', fewTries, users.changePassword)
router.delete('/profile', fewTries, users.deleteAccount)
router.get('/users', users.findUsers)
router.get('/users/:id', users.getUser)

router.get('/friends', friends.getFriends)
router.post('/friends/:id', friends.addFriend)
router.patch('/friends/:id', friends.acceptFriend)
router.delete('/friends/:id', friends.removeFriend)

router.get('/maps', maps.getMaps)
router.patch('/maps/:id', maps.updateMap)

// only for admins
router.use('/admin', requireAuth.admin)
router.get('/admin/stats', users.getAdminStats)
router.get('/admin/users', users.getAllUsers)
router.delete('/admin/users/:id', users.deleteUser)

module.exports = router
