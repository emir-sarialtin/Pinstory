const express = require('express')
const requireAuth = require('../middleware/auth')
const { getNotifications, seeNotifications, seeShareAnswers } = require('../controllers/notificationController')

const router = express.Router()

router.use(requireAuth)
router.get('/', getNotifications)
router.patch('/seen', seeNotifications)
router.patch('/shares-seen', seeShareAnswers)

module.exports = router
