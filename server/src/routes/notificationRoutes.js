const express = require('express')
const requireAuth = require('../middleware/auth')
const { getNotifications, seeNotifications } = require('../controllers/notificationController')

const router = express.Router()

router.use(requireAuth)
router.get('/', getNotifications)
router.patch('/seen', seeNotifications)

module.exports = router
