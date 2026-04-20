const axios = require("axios"); // HTTP requests karne ka tool
const Match = require("../models/match"); // Match ka database model

// ── Shared config ──────────────────────────────────────────────────────────────
const CRICBUZZ_BASE = "https://cricbuzz-cricket.p.rapidapi.com"; // API ka base URL
const CRICBUZZ_HOST = "cricbuzz-cricket.p.rapidapi.com"; // API ka host name

// API ke headers banata hai - key aur host ke saath
const apiHeaders = () => ({
    "Content-Type": "application/json", // JSON format mein data bhejna hai
    "x-rapidapi-key": process.env.RAPID_API_KEY, // API ki secret key environment se lena
    "x-rapidapi-host": CRICBUZZ_HOST // Kis host pe request bhejna hai
});

// ══════════════════════════════════════════════════════════════════════════════
//  NOTE ON CRICBUZZ API STRUCTURE
//
//  cricbuzz-cricket.p.rapidapi.com endpoints used:
//    GET /matches/v1/live               → live matches
//    GET /matches/v1/recent             → recent matches
//    GET /matches/v1/upcoming           → upcoming matches
//    GET /mcenter/v1/:matchId           → match detail
//    GET /mcenter/v1/:matchId/hscard    → scorecard
//    GET /mcenter/v1/:matchId/comm      → commentary
//    GET /mcenter/v1/:matchId/squads    → squads
//    GET /series/v1/:category           → series list
//    GET /schedule/v1/:category         → schedules
//
//  Each typeMatches item looks like:
//  {
//    matchType, seriesMatches: [
//      { seriesAdWrapper: { seriesId, seriesName, matches: [ { matchInfo, matchScore } ] } }
//    ]
//  }
// ══════════════════════════════════════════════════════════════════════════════


// ── Helper: flatten Cricbuzz typeMatches → array of { matchInfo, matchScore } ──
// Cricbuzz ka nested data seedha ek list mein convert karta hai
function flattenMatches(typeMatches = []) {
    const result = []; // Yahan sab matches store honge
    for (const typeGroup of typeMatches) { // Har match type group mein ghusna (Test, ODI, T20)
        for (const seriesWrapper of typeGroup.seriesMatches || []) { // Har series mein ghusna
            const seriesCard = seriesWrapper.seriesAdWrapper || seriesWrapper; // seriesAdWrapper nahi toh seedha wrapper lena
            for (const matchItem of seriesCard.matches || []) { // Har match ko nikalna
                result.push(matchItem); // Match ko list mein daalna
            }
        }
    }
    return result; // Saari matches ki flat list return karna
}

// ── Helper: classify match type ────────────────────────────────────────────────
// Match ka type pata karta hai - Women, International, League ya Domestic
function getMatchType(matchInfo = {}) {
    const series = (matchInfo.seriesName || "").toLowerCase(); // Series ka naam lowercase mein
    const fmt = (matchInfo.matchFormat || "").toLowerCase(); // Match format lowercase mein (test/odi/t20)
    if (series.includes("women")) return "Women"; // Naam mein "women" hai toh Women match hai
    if (matchInfo.isInternational || ["test", "odi", "t20i"].includes(fmt)) return "International"; // International format hai toh International
    const leagueKw = ["ipl", "premier league", "league", "bbl", "cpl", "psl", "sa20"]; // League ke keywords ki list
    if (leagueKw.some(kw => series.includes(kw))) return "League"; // Koi bhi league keyword mila toh League type
    return "Domestic"; // Baaki sab Domestic hai
}

// ── Helper: clean a single match for DB / frontend ────────────────────────────
// Match ka raw data saaf karke ek simple object banata hai
function cleanMatch(item) {
    const mi = item.matchInfo || {}; // matchInfo nikalna, nahi toh empty object
    const ms = item.matchScore || {}; // matchScore nikalna, nahi toh empty object
    return {
        matchId: mi.matchId, // Match ki unique ID
        seriesId: mi.seriesId, // Series ki ID
        seriesName: mi.seriesName || "", // Series ka naam
        matchDesc: mi.matchDesc || "", // Match ka description jaise "1st Test"
        matchFormat: mi.matchFormat || "", // Format - Test, ODI, T20
        state: mi.state || "", // Match ki state - live, complete etc.
        status: mi.status || "", // Match ka status message
        startDate: mi.startDate || "", // Match shuru hone ki date
        venueInfo: mi.venueInfo || {}, // Stadium ki jaankari
        teams: {
            team1: { teamId: mi.team1?.teamId, teamName: mi.team1?.teamName, teamSName: mi.team1?.teamSName }, // Team 1 ki info
            team2: { teamId: mi.team2?.teamId, teamName: mi.team2?.teamName, teamSName: mi.team2?.teamSName }  // Team 2 ki info
        },
        score: {
            team1: ms.team1Score?.inngs1 || ms.team1Score?.inngs2 || null, // Team 1 ka score, nahi toh null
            team2: ms.team2Score?.inngs1 || ms.team2Score?.inngs2 || null, // Team 2 ka score, nahi toh null
        },
        matchType: getMatchType(mi), // Match ka type pata karna
        // keep originals for downstream use
        matchInfo: mi, // Original matchInfo bhi rakhna
        matchScore: ms, // Original matchScore bhi rakhna
        lastUpdated: new Date() // Abhi ka time save karna
    };
}


// ── Live Matches ───────────────────────────────────────────────────────────────
// Live chal rahe matches fetch karta hai
const getLiveMatches = async (req, res) => {
    try {
        const response = await axios.get(`${CRICBUZZ_BASE}/matches/v1/live`, { // Live matches ka API call
            headers: apiHeaders() // Headers attach karna
        });

        const raw = response.data; // API se aaya hua raw data
        const flatList = flattenMatches(raw.typeMatches || []); // Nested data ko flat list mein banana
        const cleanMatches = flatList.map(cleanMatch); // Har match ko clean karna

        // Upsert to DB so recent tab has data
        await Promise.all( // Sab upserts ek saath chalana
            cleanMatches
                .filter(m => m.matchId) // Sirf woh matches jinka matchId hai
                .map(match =>
                    Match.findOneAndUpdate( // Database mein dhundhna
                        { matchId: match.matchId }, // Is matchId se dhundhna
                        match, // Naya data update karna
                        { upsert: true, new: true } // Nahi mila toh naya banana
                    )
                )
        );

        res.status(200).json({ // Success response bhejna
            success: true, // Kaam ho gaya
            count: cleanMatches.length, // Kitne matches mile
            matches: cleanMatches // Matches ka data
        });

    } catch (error) {
        console.error("LIVE MATCH ERROR:", error.response?.data || error.message); // Error print karna
        res.status(500).json({ message: "Error fetching live matches" }); // Error response bhejna
    }
};


// ── Recent Matches ─────────────────────────────────────────────────────────────
// Haal hi mein hue matches fetch karta hai
const getRecentMatches = async (req, res) => {
    try {
        const response = await axios.get(`${CRICBUZZ_BASE}/matches/v1/recent`, { // Recent matches ka API call
            headers: apiHeaders() // Headers attach karna
        });

        const raw = response.data; // API se aaya data
        const flatList = flattenMatches(raw.typeMatches || []); // Flat list banana
        const cleanMatches = flatList.map(cleanMatch); // Saaf karna

        res.status(200).json({ // Success response bhejna
            success: true,
            count: cleanMatches.length,
            matches: cleanMatches
        });

    } catch (error) {
        console.error("RECENT MATCH ERROR:", error.message); // Error log karna
        // Fall back to DB cache
        try {
            const matches = await Match.find().sort({ lastUpdated: -1 }).limit(30); // Database se last 30 matches lena
            res.json({ success: true, count: matches.length, matches: matches, fromCache: true }); // Cache se data bhejna
        } catch (dbErr) {
            res.status(500).json({ message: "Error fetching recent matches" }); // DB bhi fail hua
        }
    }
};


// ── Upcoming Matches ───────────────────────────────────────────────────────────
// Aane wale matches fetch karta hai
const getUpcomingMatches = async (req, res) => {
    try {
        const response = await axios.get(`${CRICBUZZ_BASE}/matches/v1/upcoming`, { // Upcoming matches ka API call
            headers: apiHeaders() // Headers attach karna
        });

        const raw = response.data; // API ka data
        const flatList = flattenMatches(raw.typeMatches || []); // Flat list banana
        const cleanMatches = flatList.map(cleanMatch); // Saaf karna

        res.status(200).json({ // Success response bhejna
            success: true,
            count: cleanMatches.length,
            matches: cleanMatches
        });

    } catch (error) {
        console.error("UPCOMING ERROR:", error.message); // Error log karna
        res.status(500).json({ message: "Error fetching upcoming matches" }); // Error response
    }
};


// ── Match Full Details + Scorecard ─────────────────────────────────────────────
// Kisi specific match ka scorecard fetch karta hai
const getMatchScorecard = async (req, res) => {
    try {
        const { match_id } = req.query; // URL se match_id lena
        if (!match_id) { // Agar match_id nahi diya
            return res.status(400).json({ message: "match_id is required as a query param" }); // Error bhejna
        }

        const response = await axios.get(`${CRICBUZZ_BASE}/mcenter/v1/${match_id}/hscard`, { // Scorecard API call
            headers: apiHeaders() // Headers attach karna
        });

        res.json({ success: true, data: response.data }); // Scorecard data bhejna

    } catch (error) {
        console.error("SCORECARD ERROR:", error.response?.data || error.message); // Error log karna
        res.status(500).json({ message: "Error fetching scorecard" }); // Error response
    }
};


// ── Matches from DB ────────────────────────────────────────────────────────────
// Database mein store saari matches return karta hai
const getMatchesFromDB = async (req, res) => {
    const matches = await Match.find(); // Database se saare matches dhundhna
    res.json(matches); // Matches bhejna
};


// ── Matches by Team ────────────────────────────────────────────────────────────
// Kisi team ke live aur recent matches dhundhta hai
const getMatchesByTeam = async (req, res) => {
    try {
        const team = req.params.teamName; // URL se team ka naam lena

        const liveResponse = await axios.get(`${CRICBUZZ_BASE}/matches/v1/live`, { // Live matches API call
            headers: apiHeaders() // Headers attach karna
        });

        const flatList = flattenMatches(liveResponse.data?.typeMatches || []); // Flat list banana
        const liveMatches = flatList.filter(item => { // Sirf us team ke matches filter karna
            const mi = item.matchInfo || {}; // matchInfo nikalna
            const t1 = (mi.team1?.teamName || "").toLowerCase(); // Team 1 ka naam lowercase
            const t2 = (mi.team2?.teamName || "").toLowerCase(); // Team 2 ka naam lowercase
            return t1.includes(team.toLowerCase()) || t2.includes(team.toLowerCase()); // Team naam match karna
        }).map(cleanMatch); // Filtered matches saaf karna

        const recentMatches = await Match.find({ // Database mein recent matches dhundhna
            $or: [ // Koi bhi team mein naam aaye
                { "teams.team1.teamName": new RegExp(team, "i") }, // Team 1 mein dhundhna
                { "teams.team2.teamName": new RegExp(team, "i") }  // Team 2 mein dhundhna
            ]
        }).sort({ lastUpdated: -1 }).limit(10); // Naye se purane, sirf 10 matches

        res.json({ // Response bhejna
            success: true,
            team, // Team ka naam
            live: liveMatches, // Live matches
            recent: recentMatches // Recent matches DB se
        });

    } catch (error) {
        console.error("TEAM MATCHES ERROR:", error.message); // Error log karna
        res.status(500).json({ message: "Error fetching team matches" }); // Error response
    }
};


// ── Filtered Fixtures ──────────────────────────────────────────────────────────
// Filters lagaake matches dhundhta hai - team, gender, category etc.
const getFilteredFixtures = async (req, res) => {
    try {
        const team = req.query.team || ""; // Team filter, nahi toh blank
        const gender = req.params.gender?.toLowerCase() || "men"; // Gender filter, default men
        const category = req.params.category?.toLowerCase() || ""; // Category filter
        const typeFilter = req.query.type || ""; // Match type filter (test/odi/t20)
        const viewMode = req.query.view || "live"; // Kaunsa view - live, recent ya upcoming

        const endpoint = viewMode === "recent" // View mode ke hisaab se endpoint choose karna
            ? `${CRICBUZZ_BASE}/matches/v1/recent` // Recent matches endpoint
            : viewMode === "upcoming"
                ? `${CRICBUZZ_BASE}/matches/v1/upcoming` // Upcoming matches endpoint
                : `${CRICBUZZ_BASE}/matches/v1/live`; // Default: live matches endpoint

        const liveRes = await axios.get(endpoint, { headers: apiHeaders() }); // API call karna
        const flatList = flattenMatches(liveRes.data?.typeMatches || []); // Flat list banana
        const live = filterMatches(flatList.map(cleanMatch), team, gender, category, typeFilter); // Filters lagana

        res.json({ // Response bhejna
            success: true,
            filters: { gender, category, team, viewMode }, // Jo filters lagaye
            data: { live, recent: [] } // Filtered data
        });

    } catch (error) {
        console.error("FILTER ERROR:", error.message); // Error log karna
        res.status(500).json({ message: "Filtering failed" }); // Error response
    }
};


// ── Helper: filter cleaned match list ─────────────────────────────────────────
// Match list ko given filters ke basis pe chhantta hai
const filterMatches = (matchList = [], team = "", gender = "men", league = "", typeFilter = "") => {
    return matchList.filter(m => { // Har match check karna
        const seriesName = (m.seriesName || "").toLowerCase(); // Series naam lowercase
        const fmt = (m.matchFormat || "").toLowerCase(); // Format lowercase

        if (typeFilter && fmt !== typeFilter.toLowerCase()) return false; // Type filter match nahi hua toh hatana

        const isWomen = seriesName.includes("women"); // Women match hai kya
        if (gender === "women" && !isWomen) return false; // Women filter hai par women nahi - hatana
        if (gender === "men" && isWomen) return false; // Men filter hai par women hai - hatana

        if (league) { // League filter lagana
            const s = league.toLowerCase(); // League naam lowercase
            const isIPL = s === "ipl" && seriesName.includes("indian premier league"); // IPL check
            const isBBL = s === "bbl" && seriesName.includes("big bash"); // BBL check
            const isPSL = s === "psl" && seriesName.includes("pakistan super league"); // PSL check
            if (!seriesName.includes(s) && !isIPL && !isBBL && !isPSL) return false; // Koi league match nahi - hatana
        }

        if (team) { // Team filter lagana
            const t1 = (m.teams?.team1?.teamName || "").toLowerCase(); // Team 1 naam
            const t2 = (m.teams?.team2?.teamName || "").toLowerCase(); // Team 2 naam
            if (!t1.includes(team.toLowerCase()) && !t2.includes(team.toLowerCase())) return false; // Team nahi mili - hatana
        }

        return true; // Sab filters pass - match rakhna
    });
};


module.exports = { // Sab functions bahar use karne ke liye export karna
    getLiveMatches,
    getRecentMatches,
    getMatchScorecard,
    getUpcomingMatches,
    getMatchesFromDB,
    getMatchesByTeam,
    getFilteredFixtures
};