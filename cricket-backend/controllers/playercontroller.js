const axios = require("axios"); // HTTP requests karne ka tool

// ── Shared config ──────────────────────────────────────────────────────────────
const CRICBUZZ_BASE = "https://cricbuzz-cricket.p.rapidapi.com"; // API ka base URL
const CRICBUZZ_HOST = "cricbuzz-cricket.p.rapidapi.com"; // API ka host name

// API ke headers banata hai - key aur host ke saath
const apiHeaders = () => ({
    "Content-Type": "application/json", // JSON format mein data bhejna hai
    "x-rapidapi-key": process.env.RAPID_API_KEY, // API ki secret key environment se lena
    "x-rapidapi-host": CRICBUZZ_HOST // Kis host pe request bhejna hai
});


// ── GET /players/search?query=Kohli ───────────────────────────────────────────
// Player ka naam se search karta hai
const getPlayers = async (req, res) => {
    try {
        const query = req.query.query || req.query.name || ""; // URL se search term lena
        if (!query) { // Agar koi search term nahi diya
            return res.status(400).json({ // Error bhejna
                message: "Provide a search term. Usage: /players/search?query=Kohli"
            });
        }

        // Cricbuzz player search endpoint
        const response = await axios.get(`${CRICBUZZ_BASE}/stats/v1/player/search`, { // Player search API call
            headers: apiHeaders(), // Headers attach karna
            params: { plrN: query } // Search query parameter
        });

        const results = response.data?.player || response.data?.results || response.data || []; // Results nikalna - jo bhi format mein aaye

        const cleanPlayers = (Array.isArray(results) ? results : []).map(p => ({ // Array nahi toh empty array, phir clean karna
            id: p.id || p.playerId, // Player ki ID
            name: p.name || p.fullName, // Player ka naam
            country: p.country || p.teamName || "N/A", // Player ka desh
            role: p.role || p.playingRole || "N/A", // Batsman/Bowler/All-rounder
            imgUrl: p.imageId ? `https://cricbuzz-cricket.p.rapidapi.com/img/v1/i1/c${p.imageId}/i.jpg` : null // Photo ka URL, nahi toh null
        }));

        res.json({ success: true, count: cleanPlayers.length, data: cleanPlayers }); // Players ka data bhejna

    } catch (error) {
        console.error("PLAYER SEARCH ERROR:", error.response?.data || error.message); // Error log karna
        res.status(500).json({ message: "Error searching players" }); // Error response bhejna
    }
};


// ── GET /players/:id ──────────────────────────────────────────────────────────
// Player ki ID se uski puri detail fetch karta hai
const getPlayerById = async (req, res) => {
    try {
        const playerId = req.params.id; // URL se player ID lena

        const response = await axios.get(`${CRICBUZZ_BASE}/stats/v1/player/${playerId}`, { // Player detail API call
            headers: apiHeaders() // Headers attach karna
        });

        const p = response.data; // Player ka data
        if (!p) { // Agar player nahi mila
            return res.status(404).json({ message: "Player not found" }); // 404 error bhejna
        }

        res.json({ // Player ki detail bhejna
            success: true,
            data: {
                id: p.id || playerId, // Player ki ID
                name: p.name || p.fullName, // Player ka naam
                country: p.country || p.teamName || "N/A", // Player ka desh
                role: p.role || p.playingRole || "N/A", // Playing role
                battingStyle: p.bat || p.battingStyle || "N/A", // Batting style - right/left hand
                bowlingStyle: p.bowl || p.bowlingStyle || "N/A", // Bowling style
                born: p.dob || "N/A", // Date of birth
                intlTeamId: p.intlTeamId || null, // International team ID
                imgUrl: p.imageId // Photo ka URL banana
                    ? `https://cricbuzz-cricket.p.rapidapi.com/img/v1/i1/c${p.imageId}/i.jpg`
                    : null, // imageId nahi toh null
                bio: p.bio || p.description || "" // Player ki biography
            }
        });

    } catch (error) {
        console.error("PLAYER DETAIL ERROR:", error.response?.data || error.message); // Error log karna
        if (error.response?.status === 404) { // Agar player mila hi nahi
            return res.status(404).json({ message: "Player not found" }); // 404 bhejna
        }
        res.status(500).json({ message: "Error fetching player details" }); // Doosra error response
    }
};


// ── GET /players/:id/career ───────────────────────────────────────────────────
// Player ki poori career stats fetch karta hai
const getPlayerCareer = async (req, res) => {
    try {
        const playerId = req.params.id; // URL se player ID lena
        const response = await axios.get(`${CRICBUZZ_BASE}/stats/v1/player/${playerId}/career`, { // Career stats API call
            headers: apiHeaders() // Headers attach karna
        });
        res.json({ success: true, data: response.data }); // Career data bhejna
    } catch (error) {
        console.error("PLAYER CAREER ERROR:", error.response?.data || error.message); // Error log karna
        res.status(500).json({ message: "Error fetching player career stats" }); // Error response
    }
};


// ── Local store for add/update/delete (API is read-only) ───────────────────────
let localPlayers = []; // Local mein players store karne ki list (API read-only hai isliye)

// Naya player local list mein add karta hai
const addPlayer = (req, res) => {
    const newPlayer = req.body; // Request body se naya player data lena
    if (!newPlayer.name) { // Naam nahi diya toh error
        return res.status(400).json({ message: "Player name is required" }); // Error bhejna
    }
    newPlayer.id = newPlayer.id || Date.now(); // ID nahi di toh current timestamp ID banana
    localPlayers.push(newPlayer); // Local list mein daalna
    res.status(201).json({ message: "Player added to local store", player: newPlayer }); // Success response
};

// Existing player ki info update karta hai
const updatePlayer = (req, res) => {
    const id = parseInt(req.params.id); // URL se ID lena aur number banana
    const player = localPlayers.find(p => p.id === id); // List mein us ID ka player dhundhna
    if (!player) { // Player nahi mila
        return res.status(404).json({ message: "Player not found in local store" }); // 404 error
    }
    player.name = req.body.name || player.name; // Naam update karna, nahi diya toh purana rakhna
    player.country = req.body.country || player.country; // Country update karna
    player.role = req.body.role || player.role; // Role update karna
    res.json({ message: "Player updated", player }); // Updated player bhejna
};

// Player ko local list se delete karta hai
const deletePlayer = (req, res) => {
    const id = parseInt(req.params.id); // URL se ID lena aur number banana
    const index = localPlayers.findIndex(p => p.id === id); // List mein index dhundhna
    if (index === -1) { // Mila hi nahi
        return res.status(404).json({ message: "Player not found in local store" }); // 404 error
    }
    const deleted = localPlayers.splice(index, 1); // List se nikalna
    res.json({ message: "Player deleted", player: deleted[0] }); // Delete hua player ka data bhejna
};


module.exports = { // Sab functions bahar use karne ke liye export karna
    getPlayers,
    getPlayerById,
    getPlayerCareer,
    addPlayer,
    updatePlayer,
    deletePlayer
};