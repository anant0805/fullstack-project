const axios = require('axios');

const CRICBUZZ_HOST = "cricbuzz-cricket.p.rapidapi.com";
const CRICBUZZ_BASE = "https://cricbuzz-cricket.p.rapidapi.com";

const apiCache = {};

function cricbuzzHeaders() {
    return {
        "X-RapidAPI-Key": process.env.RAPID_API_KEY,
        "X-RapidAPI-Host": CRICBUZZ_HOST
    };
}

async function fetchWithCache(url, headers, ttlSeconds) {
    const now = Date.now() / 1000;
    
    if (apiCache[url] && now < apiCache[url].expires) {
        console.log(`📦 [CACHE HIT] ${url}`);
        return apiCache[url].data;
    }
    
    console.log(`🚀 [API FETCH] ${url}`);
    try {
        const response = await axios.get(url, { headers, timeout: 15000 });
        if (response.status === 200) {
            apiCache[url] = { data: response.data, expires: now + ttlSeconds };
            return response.data;
        } else {
            if (apiCache[url]) return apiCache[url].data;
            return { message: "Cricbuzz API error", status: "failure", code: response.status };
        }
    } catch (e) {
        console.log(`🔥 [API ERROR] ${e.message}`);
        if (apiCache[url]) return apiCache[url].data;
        return { message: e.message, status: "failure" };
    }
}

module.exports = {
    cricbuzzHeaders,
    fetchWithCache,
    CRICBUZZ_BASE
};
