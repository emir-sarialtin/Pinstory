const express = require('express')
const requireAuth = require('../middleware/auth')
const { getYearReview, getDemoYearReview } = require('../controllers/yearReviewController')

const router = express.Router()

// demo must come first, otherwise "demo" is read as a year
router.get('/demo/:year', getDemoYearReview)
router.get('/:year', requireAuth, getYearReview)

module.exports = router
