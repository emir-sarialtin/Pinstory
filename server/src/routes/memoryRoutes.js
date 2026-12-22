const express = require('express')
const requireAuth = require('../middleware/auth')
const memories = require('../controllers/memoryController')
const participation = require('../controllers/participationController')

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

// has to stay above '/:id', or "participation" would be read as an id
router.get('/participation', participation.getParticipation)
router.get('/:id', memories.getMemory)

router.param('kind', participation.checkKind)
router.post('/:id/participation/:kind', participation.joinMemory)
router.patch('/:id/participation/:kind/:userId', participation.approveParticipation)
router.put('/:id/participation/shared/me', participation.saveMyPart)
router.delete('/:id/participation/:kind/:userId', participation.removeParticipation)

module.exports = router
