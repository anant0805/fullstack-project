const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const router = express.Router();
const { fetchWithCache, cricbuzzHeaders, CRICBUZZ_BASE } = require('../utils/fetchApi');

router.get('/match/:match_id', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/mcenter/v1/${req.params.match_id}`, cricbuzzHeaders(), 30);
    if (typeof raw === 'object' && raw !== null) {
        let mh = raw.matchInfo || raw.matchHeader || {};
        if (typeof mh === 'object' && raw.seriesId === undefined) {
            raw.seriesId = String(mh.seriesId || "");
        }
    }
    return res.json(raw);
});

router.get('/match/:match_id/scorecard', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/mcenter/v1/${req.params.match_id}/hscard`, cricbuzzHeaders(), 10);
    return res.json(raw);
});

router.get('/match/:match_id/commentary', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/mcenter/v1/${req.params.match_id}/comm`, cricbuzzHeaders(), 15);
    return res.json(raw);
});

router.get('/match/:match_id/leanback', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/mcenter/v1/${req.params.match_id}/leanback`, cricbuzzHeaders(), 15);
    return res.json(raw);
});

router.get('/match/:match_id/overs', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/mcenter/v1/${req.params.match_id}/overs`, cricbuzzHeaders(), 30);
    return res.json(raw);
});

router.get('/match/:match_id/squads', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/mcenter/v1/${req.params.match_id}/squads`, cricbuzzHeaders(), 300);
    return res.json(raw);
});

router.get('/match/:match_id/squads/clean', async (req, res) => {
    try {
        const { match_id } = req.params;
        const sc_url = `${CRICBUZZ_BASE}/mcenter/v1/${match_id}/hscard`;
        const sc_raw = await fetchWithCache(sc_url, cricbuzzHeaders(), 60);
        
        const md_url = `${CRICBUZZ_BASE}/mcenter/v1/${match_id}`;
        const md_raw = await fetchWithCache(md_url, cricbuzzHeaders(), 60);

        const innings = sc_raw.scorecard || sc_raw.scoreCard || [];
        if (!innings.length) {
            return res.json({ success: false, squads: [], matchId: match_id });
        }

        const team1_info = md_raw.team1 || {};
        const team2_info = md_raw.team2 || {};
        const teams = {};

        for (let inn of innings) {
            const bat_team = inn.batteamname || "";
            const bat_sname = inn.batteamsname || "";

            if (!teams[bat_sname]) teams[bat_sname] = { teamName: bat_team, teamSName: bat_sname, players: {} };

            const batsmen = inn.batsman || {};
            const bat_list = Array.isArray(batsmen) ? batsmen : Object.values(batsmen);
            for (let b of bat_list) {
                const pid = String(b.id || "");
                if (pid && !teams[bat_sname].players[pid]) {
                    const is_impact = (b.playingxichange || "").toUpperCase() === "IN";
                    teams[bat_sname].players[pid] = {
                        id: pid,
                        name: b.name || b.nickname || "Unknown",
                        role: "",
                        isCaptain: !!(b.iscaptain || false),
                        isKeeper: !!(b.iskeeper || false),
                        isImpact: is_impact
                    };
                }
            }

            const bowlers = inn.bowler || {};
            const bowl_list = Array.isArray(bowlers) ? bowlers : Object.values(bowlers);

            let bowl_sname = "";
            let bowl_name = "";
            if (bat_sname === team1_info.teamsname) {
                bowl_sname = team2_info.teamsname || "";
                bowl_name = team2_info.teamname || "";
            } else if (bat_sname === team2_info.teamsname) {
                bowl_sname = team1_info.teamsname || "";
                bowl_name = team1_info.teamname || "";
            } else {
                for (let t of [team1_info, team2_info]) {
                    if (t.teamsname !== bat_sname) {
                        bowl_sname = t.teamsname || "";
                        bowl_name = t.teamname || "";
                        break;
                    }
                }
            }

            if (bowl_sname && !teams[bowl_sname]) {
                teams[bowl_sname] = { teamName: bowl_name, teamSName: bowl_sname, players: {} };
            }

            if (bowl_sname) {
                for (let b of bowl_list) {
                    const pid = String(b.id || "");
                    if (pid && !teams[bowl_sname].players[pid]) {
                        const is_impact = (b.playingxichange || "").toUpperCase() === "IN";
                        teams[bowl_sname].players[pid] = {
                            id: pid,
                            name: b.name || b.nickname || "Unknown",
                            role: "",
                            isCaptain: !!(b.iscaptain || false),
                            isKeeper: !!(b.iskeeper || false),
                            isImpact: is_impact
                        };
                    }
                }
            }
        }

        const squads = [];
        for (let sname in teams) {
            const team_data = teams[sname];
            const all_players = Object.values(team_data.players);
            const playing11 = all_players.filter(p => !p.isImpact);
            const impactSubs = all_players.filter(p => p.isImpact);
            squads.push({
                teamName: team_data.teamName,
                teamSName: team_data.teamSName,
                playing11: playing11,
                impactSubs: impactSubs,
                bench: []
            });
        }

        return res.json({ success: squads.length > 0, matchId: match_id, squads: squads.slice(0, 2) });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
});

router.get('/match/:match_id/commentary/innings/:inngs_id', async (req, res) => {
    let url = `${CRICBUZZ_BASE}/mcenter/v1/${req.params.match_id}/comm?inningsId=${req.params.inngs_id}&commentaryType=ALL`;
    if (req.query.lastUpdated) url += `&lastTimestamp=${req.query.lastUpdated}`;
    let raw = await fetchWithCache(url, cricbuzzHeaders(), 15);
    return res.json(raw);
});

router.get('/teams/:category', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/teams/v1/${req.params.category}`, cricbuzzHeaders(), 3600);
    return res.json(raw);
});

router.get('/series/list/:category', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/series/v1/${req.params.category}`, cricbuzzHeaders(), 3600);
    return res.json(raw);
});

router.get('/series/:series_id', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/series/v1/${req.params.series_id}`, cricbuzzHeaders(), 3600);
    return res.json(raw);
});

router.get('/series/:series_id/points-table', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/stats/v1/series/${req.params.series_id}/points-table`, cricbuzzHeaders(), 300);
    if (raw && typeof raw === 'object' && raw.pointsTable) {
        for (let group of raw.pointsTable) {
            for (let row of (group.pointsTableInfo || [])) {
                let played = row.matchesPlayed || 0;
                let won = row.matchesWon || 0;
                let nr = row.matchesNR || 0;
                if (row.teamFullName && (row.teamName || "").length <= 5) {
                    row.teamShortName = row.teamName;
                    row.teamName = row.teamFullName;
                }
                if (row.matchesLost === undefined) {
                    row.matchesLost = played - won - nr;
                }
                if (row.matchesNR === undefined) {
                    row.matchesNR = 0;
                }
            }
        }
    }
    return res.json(raw);
});

router.get('/player/:player_id/batting', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/stats/v1/player/${req.params.player_id}/batting`, cricbuzzHeaders(), 3600);
    return res.json(raw);
});

router.get('/player/:player_id/bowling', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/stats/v1/player/${req.params.player_id}/bowling`, cricbuzzHeaders(), 3600);
    return res.json(raw);
});

router.get('/schedules/:category', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/schedule/v1/${req.params.category}`, cricbuzzHeaders(), 600);
    return res.json(raw);
});

router.get('/rankings/:category', async (req, res) => {
    let fmt = (req.query.formatType || "odi").toLowerCase();
    let url = `${CRICBUZZ_BASE}/stats/v1/rankings/${req.params.category}?formatType=${fmt}`;
    let raw = await fetchWithCache(url, cricbuzzHeaders(), 3600);
    return res.json(raw);
});

router.get('/check', (req, res) => res.send("OK"));

router.get('/debug-cricbuzz', async (req, res) => {
    let path = req.query.path;
    if (!path) return res.status(400).json({ message: "Provide ?path=<endpoint>" });
    try {
        let resp = await axios.get(`${CRICBUZZ_BASE}/${path}`, { headers: cricbuzzHeaders() });
        return res.json(resp.data);
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.get('/search/music', async (req, res) => {
    let query = req.query.q;
    if (!query) return res.status(400).json({ error: "No query provided" });
    try {
        let url = "https://spotify81.p.rapidapi.com/search";
        let headers = {
            "X-RapidAPI-Key": process.env.RAPID_API_KEY,
            "X-RapidAPI-Host": "spotify81.p.rapidapi.com"
        };
        let resp = await axios.get(url, { headers, params: { q: query, type: "multi", offset: "0", limit: "5" } });
        let data = resp.data;
        let tracks = [];
        let t_list = (data.tracks || {}).items || [];
        for (let item of t_list) {
            let d = item.data || {};
            let t_id = d.id;
            let t_name = d.name || "Unknown Track";
            let artists = (d.artists || {}).items || [{}];
            let t_artist = (artists[0].profile || {}).name || "Unknown Artist";
            let sources = ((d.albumOfTrack || {}).coverArt || {}).sources || [{}];
            let t_art = sources[0].url || "";
            if (t_id) {
                tracks.push({ id: t_id, name: `${t_name} - ${t_artist}`, image: t_art });
            }
        }
        return res.json({ tracks });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
});

router.get('/search/youtube', async (req, res) => {
    let query = req.query.q;
    if (!query) return res.status(400).json({ error: "No query" });
    try {
        let url = "https://lite.duckduckgo.com/lite/";
        let headers = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" };
        let resp = await axios.post(url, `q=site:youtube.com "${encodeURIComponent(query)}"`, { 
            headers: {
                ...headers,
                'Content-Type': 'application/x-www-form-urlencoded'
            } 
        });
        let vids = resp.data.match(/v=([a-zA-Z0-9_-]{11})/);
        if (vids) {
            return res.json({ videoId: vids[1] });
        }
        return res.status(404).json({ error: "Not found" });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
});

router.get('/player/:player_id', async (req, res) => {
    let raw = await fetchWithCache(`${CRICBUZZ_BASE}/stats/v1/player/${req.params.player_id}`, cricbuzzHeaders(), 3600);
    return res.json(raw);
});

router.get('/search/players', async (req, res) => {
    let q = req.query.q || "";
    if (!q) return res.status(400).json({ message: "Provide ?q=<name>" });
    let url = `${CRICBUZZ_BASE}/stats/v1/player/search?plrN=${q}`;
    let raw = await fetchWithCache(url, cricbuzzHeaders(), 300);
    return res.json(raw);
});

// Compare Matchup Endpoint via Cricmetric
router.get('/compare/matchup', async (req, res) => {
    const { batsman, bowler } = req.query;
    if (!batsman || !bowler) {
        return res.status(400).json({ success: false, message: "Both batsman and bowler are required" });
    }

    try {
        const initialUrl = `http://www.cricmetric.com/matchup.py?batsman=${encodeURIComponent(batsman)}&bowler=${encodeURIComponent(bowler)}`;
        const initialRes = await axios.get(initialUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        
        const cookies = initialRes.headers['set-cookie'] ? initialRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ') : '';
        const $ = cheerio.load(initialRes.data);
        
        let fetchPromises = [];
        $('script').each((i, el) => {
            const text = $(el).html() || "";
            // Find url_string definitions
            const matches = [...text.matchAll(/var url_string = "([^"]+)"/g)];
            for (const m of matches) {
                const url = "http://www.cricmetric.com" + m[1];
                let formatMatch = url.match(/format=([^&]+)/);
                let format = formatMatch ? formatMatch[1] : "UNKNOWN";
                
                let p = axios.get(url, {
                    headers: {
                        'User-Agent': 'Mozilla/5.0',
                        'Referer': initialUrl,
                        'Cookie': cookies,
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                }).then(r => {
                    let rows = [];
                    const dataObj = r.data && r.data.data ? r.data.data : null;
                    if (dataObj && dataObj.cols && dataObj.rows) {
                        const columns = dataObj.cols.map(c => c.label);
                        rows = dataObj.rows.map(r => {
                            let rowData = {};
                            if (r.c) {
                                r.c.forEach((cell, i) => { rowData[columns[i]] = cell ? cell.v : null; });
                            }
                            return rowData;
                        });
                    }
                    return { format, stats: rows };
                }).catch(e => {
                    console.error("Failed fetching format", format, e.message);
                    return { format, stats: [] };
                });
                
                fetchPromises.push(p);
            }
        });

        const results = await Promise.all(fetchPromises);
        let finalData = {};
        let totalStatsFound = false;

        results.forEach(r => {
            if (r.stats && r.stats.length > 0) {
                finalData[r.format] = r.stats;
                totalStatsFound = true;
            }
        });

        if (!totalStatsFound) {
            return res.json({ success: false, message: "No match-up stats found for these players." });
        }

        return res.json({ success: true, matchup: finalData });

    } catch (error) {
        console.error("Matchup fetch error:", error.message);
        return res.status(500).json({ success: false, message: "Failed to fetch matchup data." });
    }
});

module.exports = router;
