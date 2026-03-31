const axios = require("axios");//it needs url and header to bring data
const Match = require("../models/match");//exporting the match
const getLiveMatches = async (req, res) => {
    try {
        const options = {
            method: 'GET',
            url: 'https://cricbuzz-cricket.p.rapidapi.com/matches/v1/live',
            headers: {
                'x-rapidapi-key': process.env.RAPID_API_KEY,
                'x-rapidapi-host': 'cricbuzz-cricket.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);
        const matches = response.data.typeMatches;
        let cleanMatches = [];

        matches?.forEach(type => {
            type.seriesMatches?.forEach(series => {
                if (series.seriesAdWrapper) {
                    series.seriesAdWrapper.matches?.forEach(match => {
                        const info = match.matchInfo;
                        const score = match.matchScore;

                        // Important Data Points Only
                        cleanMatches.push({
                            id: info?.matchId,//agar exist karta hai toh id do warna undefine rehn do,?prevents crashjing
                            seriesName: info?.seriesName,
                            matchDesc: info?.matchDesc, // e.g., "1st T20I"
                            format: info?.matchFormat,
                            venue: info?.venueInfo?.ground,
                            teams: {
                                team1: info?.team1?.teamName,
                                team2: info?.team2?.teamName
                            },
                            //live score ka structure saaf
                            liveScore: {
                                team1Score: score?.team1Score?.inngs1?.runs 
                                            ? `${score.team1Score.inngs1.runs}/${score.team1Score.inngs1.wickets} (${score.team1Score.inngs1.overs})` 
                                            : "Yet to bat",
                                team2Score: score?.team2Score?.inngs1?.runs 
                                            ? `${score.team2Score.inngs1.runs}/${score.team2Score.inngs1.wickets} (${score.team2Score.inngs1.overs})` 
                                            : "Yet to bat",
                            },
                            status: info?.status, // e.g., "India opt to bowl"
                            lastUpdated:new Date()
                        });
                    });
                }
            });
        });
        //saving the data to db
        await Promise.all(
            cleanMatches.map(match =>
                Match.findOneAndUpdate(
                    { matchId: match.matchId },
                    match,
                    { upsert: true, new: true }
                )
            )
        );

        res.status(200).json({
            success: true,
            count: cleanMatches.length,
            data: cleanMatches
        });

    } catch (error) {
        console.log("LIVE MATCH ERROR:", error.response?.data || error.message);
        res.status(500).json({ message: "Error fetching live matches" });
    }
};
const getRecentMatches = async (req, res) => {
    try {
        console.log("My API Key is:", process.env.RAPID_API_KEY);
        const options = {
            method: 'GET',
            // Notice the URL changed from /live to /recent
            url: 'https://cricbuzz-cricket.p.rapidapi.com/matches/v1/recent', 
            headers: {
                'x-rapidapi-key': process.env.RAPID_API_KEY,
                'x-rapidapi-host': 'cricbuzz-cricket.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);
        const matches = response.data.typeMatches;
        let cleanMatches = [];

        // The nested structure is exactly the same as live matches!
        matches?.forEach(type => {
            type.seriesMatches?.forEach(series => {
                if (series.seriesAdWrapper) {
                    series.seriesAdWrapper.matches?.forEach(match => {
                        let matchDetails = match.matchInfo || match; 

                        cleanMatches.push({
                            id: matchDetails?.matchId,
                            name: matchDetails?.seriesName,
                            team1: matchDetails.team1?.teamName,
                            team2: matchDetails.team2?.teamName,
                            status: matchDetails.status,
                            venue: matchDetails.venueInfo?.ground,
                            date: matchDetails.state
                        });
                    });
                }
            });
        });

        res.json(cleanMatches);

    } catch (error) {
        console.log("FULL ERROR:", error.response ? error.response.data : error.message);
        res.status(500).json({ message: "Error fetching recent matches",
            api_error: error.response ? error.response.data : error.message
         });
    }
};
const getMatchScorecard = async (req, res) => {
    try {
        const matchId = req.params.id;

        const options = {
            method: 'GET',
            url: `https://cricbuzz-cricket.p.rapidapi.com/mcenter/v1/${matchId}/scard`,
            headers: {
                'x-rapidapi-key': process.env.RAPID_API_KEY,
                'x-rapidapi-host': 'cricbuzz-cricket.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);

       const data = response.data;

        // 1. Check if the scorecard actually exists to prevent crashes
        if (!data.scorecard || data.scorecard.length === 0) {
            return res.json({
                matchInfo: data.matchHeader || data,
                message: "Scorecard not available yet.",
                scorecard: []
            });
        }

        //needing only the required things
        const cleanScorecard = data.scorecard.map((innings) => {
            return {
                inningsId: innings.inningsid,
                batters: innings.batsman?.map((b) => ({//.map returns a new array
                    name: b.name,
                    dismissal: b.outdec,
                    runs: b.runs,
                    balls: b.balls,
                    fours: b.fours,
                    sixes: b.sixes,
                    strikeRate: b.strkrate
                })),
                bowlers: innings.bowler?.map((w) => ({
                    name: w.name,
                    overs: w.overs,
                    maidens: w.maidens,
                    runs: w.runs,
                    wickets: w.wickets,
                    economy: w.economy
                }))
            };
        });

        //sending the response in json format
        res.json({
            matchInfo: data.matchHeader,
            scorecard: cleanScorecard
        });

    } catch (error) {
        console.log("FULL SCORECARD ERROR:", error.message);
        res.status(500).json({ message: "Error fetching scorecard" });
    }
};
const getUpcomingMatches = async (req, res) => {
    try {
        const options = {
            method: 'GET',
            url: 'https://cricbuzz-cricket.p.rapidapi.com/matches/v1/upcoming', 
            headers: {
                'x-rapidapi-key': process.env.RAPID_API_KEY,
                'x-rapidapi-host': 'cricbuzz-cricket.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);
        const matches = response.data.typeMatches;
        let cleanMatches = [];

        matches?.forEach(type => {
            type.seriesMatches?.forEach(series => {
                if (series.seriesAdWrapper) {
                    series.seriesAdWrapper.matches?.forEach(match => {
                        const info = match.matchInfo;

                        // Milliseconds ko readable date mein convert karna
                        let readableDate = "TBA";
                        if (info?.startDate) {
                            readableDate = new Date(parseInt(info.startDate)).toLocaleString('en-IN', {
                                timeZone: 'Asia/Kolkata',
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                            });
                        }

                        cleanMatches.push({
                            id: info?.matchId,
                            seriesName: info?.seriesName,
                            matchDesc: info?.matchDesc,
                            format: info?.matchFormat,
                            venue: `${info?.venueInfo?.ground}, ${info?.venueInfo?.city}`,
                            teams: {
                                team1: info?.team1?.teamName,
                                team2: info?.team2?.teamName
                            },
                            startTime: readableDate,
                            status: info?.status || "Scheduled"
                        });
                    });
                }
            });
        });

        res.json(cleanMatches);

    } catch (error) {
        console.log("Error:", error.message);
        res.status(500).json({ message: "Error fetching upcoming matches" });
    }
};
const getMatchesFromDB = async (req, res) => {
    const matches = await Match.find();
    res.json(matches);
};
const getMatchesByTeam = async (req, res) => {
    try {
        const team = req.params.teamName;

        // LIVE matches (API)
        const liveResponse = await axios.get(
            "https://cricbuzz-cricket.p.rapidapi.com/matches/v1/live",
            {
                headers: {
                    'x-rapidapi-key': process.env.RAPID_API_KEY,
                    'x-rapidapi-host': 'cricbuzz-cricket.p.rapidapi.com'
                }
            }
        );

        //RECENT matches (DB)
        const recentMatches = await Match.find({
  $or: [
    { "teams.team1": new RegExp(team, 'i') },
    { "teams.team2": new RegExp(team, 'i') }
  ]
});

        //UPCOMING matches (API)
        const upcomingResponse = await axios.get(
            "https://cricbuzz-cricket.p.rapidapi.com/matches/v1/upcoming",
            {
                headers: {
                    'x-rapidapi-key': process.env.RAPID_API_KEY,
                    'x-rapidapi-host': 'cricbuzz-cricket.p.rapidapi.com'
                }
            }
        );

        
        const liveMatches = filterMatches(liveResponse.data.typeMatches);
        const upcomingMatches = filterMatches(upcomingResponse.data.typeMatches);

        //Final response
        res.json({
            success: true,
            team: team,
            live: liveMatches,
            recent: recentMatches,
            upcoming: upcomingMatches
        });

    } catch (error) {
        console.log(error.message);
        res.status(500).json({ message: "Error fetching team matches" });
    }
};
const getFilteredFixtures = async (req, res) => {
    try {//bottom three lines means ki url mei se gender,team,category uthana (params keyword)
        const gender = req.params.gender?.toLowerCase();
        const team = req.query.team || "";   
        const category = req.params.category?.toLowerCase();
        //const leagueParam = category === "league" ? req.query.name : category;
        const typeFilter = req.query.type || "";
        // API setup
        const apiHeaders = {
            'x-rapidapi-key': process.env.RAPID_API_KEY,
            'x-rapidapi-host': 'cricbuzz-cricket.p.rapidapi.com'
        };

        // Live aur Upcoming API se fetch karo
        const [liveRes, upcomingRes] = await Promise.all([//live aur upcoming together to save time
            axios.get("https://cricbuzz-cricket.p.rapidapi.com/matches/v1/live", { headers: apiHeaders }),
            axios.get("https://cricbuzz-cricket.p.rapidapi.com/matches/v1/upcoming", { headers: apiHeaders })
        ]);

        const leagueParam = category === "league" ? req.query.name : category; // Flexible league name
        //live aur upcoming matches pe filter lagana ki humei required matches hi mile
        const live = filterMatches(liveRes.data.typeMatches, team, gender, leagueParam, typeFilter);
        const upcoming = filterMatches(upcomingRes.data.typeMatches, team, gender, leagueParam, typeFilter);

        // Recent matches ke liye DB logic
        // Inside getFilteredFixtures controller
let dbQuery = {};//final mongodb query
let andConditions = [];//list of filters

//Team filter
if (team) {
    andConditions.push({
        $or: [//or because team kisi bhi side ho sakti hai
            { "teams.team1": new RegExp(team, 'i') },//reexp flexible hai and different cases ko handle karta
            { "teams.team2": new RegExp(team, 'i') }
        ]
    });
}

//League filter
if (leagueParam) {
    andConditions.push({//andconditions.push pushes the particular filter to the list
        seriesName: new RegExp(leagueParam, 'i')//filter only the asked league in the url
    });
}

//Gender filter
if (gender === "women") {
    andConditions.push({
        seriesName: /women/i    //return me only women matches
    });
} else {
    andConditions.push({
        seriesName: { $not: /women/i }//saare matches jinme women na ho i.e. men
    });
}

//MatchType filter (if you are using it)
if (typeFilter) {
    andConditions.push({
        matchType: typeFilter.toLowerCase()//matchtype ko filter karna ki international hai ya domestic
    });
}

//Final query
if (andConditions.length > 0) {
    dbQuery.$and = andConditions;//adding all the conditions together
}

const recent = await Match.find(dbQuery).sort({ lastUpdated: -1 }).limit(10);//five me the latest 10 matches
        //sends response in json format
        res.json({
            success: true,
            filters: { gender, category, team },
            data: { live, upcoming, recent }
        });

    } catch (error) {
        console.log("FILTER ERROR:", error.message);
        res.status(500).json({ message: "Filtering failed" });
    }
};
// Helper function to filter matches
        const filterMatches = (typeMatches, team = "", gender = "men", league = "", typeFilter = "") => {//ki kya kya filter chaiye 
    let result = [];

    typeMatches?.forEach(type => {
         const matchType = type.matchType?.toLowerCase();
         if (typeFilter && matchType !== typeFilter.toLowerCase()) return;//give only the required data mtlb if league is asked then only league matches
        type.seriesMatches?.forEach(series => {
            const wrapper = series.seriesAdWrapper;
            if (!wrapper) return;//skip invalid entries

            const seriesName = wrapper.seriesName?.toLowerCase() || "";

            // --- 1. GENDER FILTER ---
            const isWomen = seriesName.includes("women");
            if (gender === "women" && !isWomen) return;//only women matches
            if (gender === "men" && isWomen) return;//only men matches

            // --- 2. STRICT LEAGUE FILTER ---
            if (league) {
                const search = league.toLowerCase();
                
                // Check for exact word or common abbreviations
                const isIPL = (search === "ipl" && seriesName.includes("indian premier league"));
                const isLegends = (search === "legends" && seriesName.includes("legends league"));
                const isBBL = (search === "bbl" && seriesName.includes("big bash"));
                const isCSA = (search === "csa" && seriesName.includes("csa provincial"));

                const matchFound = seriesName.includes(search) || isIPL || isLegends || isBBL || isCSA;

                // If it's NOT the league we want, SKIP it immediately
                if (!matchFound) return; 
            }

            // --- 3. PUSH MATCHES ---
            wrapper.matches?.forEach(match => {
                const info = match.matchInfo || match;
                const t1 = info.team1?.teamName?.toLowerCase() || "";
                const t2 = info.team2?.teamName?.toLowerCase() || "";

                // Team Filter (Only if a team name is provided)
                if (team && !t1.includes(team.toLowerCase()) && !t2.includes(team.toLowerCase())) return;

                result.push({//give only clean data and not raw data
                    matchId: info.matchId,
                    seriesName: info.seriesName,
                    team1: info.team1?.teamName,
                    team2: info.team2?.teamName,
                    status: info.status,
                    format: info.matchFormat,
                    venue: info.venueInfo?.ground
                });
            });
        });
    });

    return result;
};

//exporting modules
module.exports = {
    getLiveMatches,
    getRecentMatches,
    getMatchScorecard,
    getUpcomingMatches,
    getMatchesFromDB,
    getMatchesByTeam,
    getFilteredFixtures
};