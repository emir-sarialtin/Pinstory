const express = require('express')
const requireAuth = require('../middleware/auth')
const memories = require('../controllers/memoryController')
const shares = require('../controllers/shareController')

const router = express.Router()

router.get('/demo', memories.getDemoMemories)

// everything below needs a logged in user
router.use(requireAuth)

router.get('/', memories.getMemories)
router.post('/', memories.saveMemory)
router.put('/:id', memories.saveMemory)
router.patch('/:id', memories.saveMemory)
router.post('/:id/open', memories.openMemory)
router.delete('/:id', memories.deleteMemory)

router.get('/:id', memories.getMemory)

// shared memories ("ortak anı"): a friend asks, the owner approves, both can end it
router.post('/:id/share', shares.requestShare)
router.put('/:id/share', shares.saveMyView)
router.patch('/:id/share/:userId', shares.approveShare)
router.delete('/:id/share/:userId', shares.endShare)

module.exports = router
