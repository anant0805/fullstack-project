const express = require('express');
const router = express.Router();
const matchController = require('../controllers/matchcontroller');

// Mount point in server.js is `/matches`
router.get('/live', matchController.getLiveMatches);
router.get('/recent', matchController.getRecentMatches);
router.get('/upcoming', matchController.getUpcomingMatches);
router.get('/db', matchController.getMatchesFromDB);
router.get('/team/:teamName', matchController.getMatchesByTeam);
router.get('/filter/:gender/:category', matchController.getFilteredFixtures);

module.exports = router;
