const express = require('express')
const { getDemoMemories } = require('../controllers/memoryController')

const router = express.Router()

// the real CRUD endpoints (GET /, POST /, PUT /:id, DELETE /:id) come with issue #8
router.get('/demo', getDemoMemories)

module.exports = router
