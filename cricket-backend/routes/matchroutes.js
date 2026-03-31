const express = require("express");
const router = express.Router();

const { getLiveMatches, getMatchScorecard, getRecentMatches, getUpcomingMatches, getMatchesFromDB, getMatchesByTeam, getFilteredFixtures } = require("../controllers/matchcontroller");

router.get("/live", getLiveMatches);
router.get("/:id/scorecard",getMatchScorecard)
router.get("/recent",getRecentMatches)
router.get("/upcoming",getUpcomingMatches)
router.get("/db",getMatchesFromDB)
router.get("/team/:teamName",getMatchesByTeam)
router.get("/filter/:gender", getFilteredFixtures);





module.exports = router;