const express = require('express');
const router = express.Router();
const playerController = require('../controllers/playercontroller');

// Mount point in server.js is `/players`
router.get('/search', playerController.getPlayers);
router.get('/:id', playerController.getPlayerById);
router.get('/:id/career', playerController.getPlayerCareer);
router.post('/', playerController.addPlayer);
router.put('/:id', playerController.updatePlayer);
router.delete('/:id', playerController.deletePlayer);

module.exports = router;
