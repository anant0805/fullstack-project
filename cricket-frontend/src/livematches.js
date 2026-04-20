import React, { useState, useEffect } from "react";
import ProfileDropdown from "./ProfileDropdown";
import "./website.css";

const STATE_COLORS = {
  Live: { bg: "rgba(176,38,255,0.15)", border: "#b026ff", dot: "#b026ff", label: "● LIVE" },
  Delay: { bg: "rgba(255,200,0,0.1)", border: "#ffc800", dot: "#ffc800", label: "⏸ DELAYED" },
  Complete: { bg: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.1)", dot: "#888", label: "✓ COMPLETED" },
  Upcoming: { bg: "rgba(100,150,255,0.07)", border: "rgba(100,150,255,0.3)", dot: "#7fa4ff", label: "📅 UPCOMING" },
};

function getStateStyle(state = "", status = "") {
  const s = (state + " " + status).toLowerCase();
  if (s.includes("live") || s.includes("inning") || s.includes("progress")) return STATE_COLORS.Live;
  if (s.includes("delay") || s.includes("toss")) return STATE_COLORS.Delay;
  if (s.includes("complete") || s.includes("finished") || s.includes("won")) return STATE_COLORS.Complete;
  if (s.includes("preview") || s.includes("upcoming") || s.includes("scheduled")) return STATE_COLORS.Upcoming;
  return STATE_COLORS.Complete;
}

// ── Score formatter ────────────────────────────────────────────────────────────
// Cricbuzz inngs object: { runs, wickets, overs, isDeclared, isFollowOn }
function formatScore(inngs) {
  if (!inngs) return null;
  const runs = inngs.runs ?? inngs.score ?? null;
  const wickets = inngs.wickets ?? null;
  const overs = inngs.overs ?? inngs.ballNbr ?? null;
  if (runs === null) return null;
  const wStr = wickets !== null && wickets < 10 ? `/${wickets}` : "";
  const oStr = overs !== null ? ` (${overs})` : "";
  return `${runs}${wStr}${oStr}`;
}

// ── Match card ─────────────────────────────────────────────────────────────────
// Each item from backend: { matchInfo, matchScore, matchType }
function MatchCard({ match, onMatchClick }) {
  const mi = match?.matchInfo || {};
  const ms = match?.matchScore || {};
  if (!mi.team1) return null;

  const state = mi.state || "";
  const status = mi.status || "";
  const style = getStateStyle(state, status);

  // Scores: Cricbuzz shape → team1Score: { inngs1, inngs2 }
  const t1s1 = formatScore(ms.team1Score?.inngs1);
  const t1s2 = formatScore(ms.team1Score?.inngs2);
  const t2s1 = formatScore(ms.team2Score?.inngs1);
  const t2s2 = formatScore(ms.team2Score?.inngs2);

  const t1Score = [t1s1, t1s2].filter(Boolean).join(" & ") || null;
  const t2Score = [t2s1, t2s2].filter(Boolean).join(" & ") || null;

  const venue = mi.venueInfo
    ? `${mi.venueInfo.ground || ""}, ${mi.venueInfo.city || ""}`.replace(/^,\s*|,\s*$/, "")
    : "";

  return (
    <div
      className="lm-card"
      style={{ background: style.bg, borderColor: style.border, cursor: "pointer" }}
      onClick={() => onMatchClick && onMatchClick(match)}
    >
      {/* Header */}
      <div className="lm-card-header">
        <div className="lm-series">{mi.seriesName}</div>
        <div className="lm-badge" style={{ color: style.dot }}>{style.label}</div>
      </div>

      {/* Match meta */}
      <div className="lm-meta">
        {mi.matchDesc} {mi.matchFormat && <>· <span className="lm-format">{mi.matchFormat}</span></>}
      </div>

      {/* Teams + Scores */}
      <div className="lm-teams">
        <div className="lm-team-row">
          <div className="lm-team-name">
            <span className="lm-team-short">{mi.team1?.teamSName}</span>
            <span className="lm-team-full">{mi.team1?.teamName}</span>
          </div>
          <div className="lm-score">
            {t1Score
              ? <strong>{t1Score}</strong>
              : <span className="lm-yet">Yet to bat</span>
            }
          </div>
        </div>

        <div className="lm-team-row">
          <div className="lm-team-name">
            <span className="lm-team-short">{mi.team2?.teamSName}</span>
            <span className="lm-team-full">{mi.team2?.teamName}</span>
          </div>
          <div className="lm-score">
            {t2Score
              ? <strong>{t2Score}</strong>
              : <span className="lm-yet">Yet to bat</span>
            }
          </div>
        </div>
      </div>

      {/* Status */}
      <div className="lm-status">{status}</div>

      {/* Venue */}
      {venue && <div className="lm-venue">📍 {venue}</div>}

      <div className="lm-card-tap-hint">Tap for details →</div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
function LiveMatches({ selectedTeam, onMatchClick, currentUser, onLogout, setPage, onUsernameChange }) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("All");
  const [viewMode, setViewMode] = useState("live");

  const FILTERS = ["All", "International", "League", "Domestic", "Women"];

  useEffect(() => {
    setLoading(true);
    setError(null);
    setMatches([]);

    const endpoint =
      viewMode === "recent" ? "http://127.0.0.1:5000/matches/recent"
        : viewMode === "upcoming" ? "http://127.0.0.1:5000/matches/upcoming"
          : "http://127.0.0.1:5000/matches/live";

    const fetchMatches = () => {
      fetch(endpoint)
        .then(r => {
          if (!r.ok) throw new Error("NETWORK_ERROR");
          return r.json();
        })
        .then(data => {
          if (data.message?.includes("quota") || data.message?.includes("exceeded")) {
            throw new Error("QUOTA_EXCEEDED");
          }
          // Backend returns { matches: [...] }
          setMatches(data.matches || []);
        })
        .catch(err => {
          if (err.message === "NETWORK_ERROR") {
            setError("Server is currently unreachable. Please check your connection.");
          } else if (err.message === "QUOTA_EXCEEDED") {
            setError("RapidAPI Rate Limit Exceeded! Your free plan ran out of requests.");
          } else {
            setError(viewMode === "live"
              ? "No live matches right now. Try Recent or Upcoming."
              : "No matches found.");
          }
        })
        .finally(() => setLoading(false));
    };

    fetchMatches();
    const t = setInterval(fetchMatches, 15000);
    return () => clearInterval(t);
  }, [viewMode]);

  // ── Filter by category ─────────────────────────────────────────────────────
  const filtered = filter === "All"
    ? matches
    : matches.filter(m => {
      const matchType = (m.matchType || "").toLowerCase();
      const series = (m.matchInfo?.seriesName || "").toLowerCase();
      const fmt = (m.matchInfo?.matchFormat || "").toLowerCase();

      if (filter === "Women") return matchType === "women" || series.includes("women");
      if (filter === "International") return matchType === "international";
      if (filter === "League") return matchType === "league";
      if (filter === "Domestic") return matchType === "domestic";
      return true;
    });

  // ── Filter by selected team ────────────────────────────────────────────────
  const displayed = selectedTeam
    ? filtered.filter(m => {
      const mi = m.matchInfo || {};
      const t1 = (mi.team1?.teamName || "").toLowerCase();
      const t2 = (mi.team2?.teamName || "").toLowerCase();
      const sn = (selectedTeam.teamName || "").toLowerCase();
      return t1.includes(sn) || t2.includes(sn);
    })
    : filtered;

  const getPageTitle = () => {
    if (viewMode === "live") return "🔴 Live Matches";
    if (viewMode === "recent") return "🏏 Recent Matches";
    return "📅 Upcoming Matches";
  };

  return (
    <div className="lm-wrapper">
      <div className="animated-bg" />
      <div className="watermark-layer">🏏</div>

      <div className="lm-container">
        <div className="lm-page-header" style={{ flexWrap: "wrap", gap: "16px" }}>
          <h1 className="lm-title">{getPageTitle()}</h1>

          <div className="lm-view-toggle">
            <button className={`lm-toggle-btn ${viewMode === "live" ? "active" : ""}`} onClick={() => setViewMode("live")}>Live</button>
            <button className={`lm-toggle-btn ${viewMode === "recent" ? "active" : ""}`} onClick={() => setViewMode("recent")}>Recent</button>
            <button className={`lm-toggle-btn ${viewMode === "upcoming" ? "active" : ""}`} onClick={() => setViewMode("upcoming")}>Upcoming</button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginLeft: "auto" }}>
            {selectedTeam && (
              <div className="lm-team-filter-tag">
                Filtered: <strong>{selectedTeam.teamName}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="lm-filters">
          {FILTERS.map(f => (
            <button
              key={f}
              className={`lm-filter-btn ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >{f}</button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="lm-loading">
            <div className="spinner" />
            <span>Fetching matches...</span>
          </div>
        ) : error ? (
          <div className="lm-error">{error}</div>
        ) : displayed.length === 0 ? (
          <div className="lm-empty">
            {selectedTeam
              ? `No matches found for ${selectedTeam.teamName}.`
              : "No matches found."}
          </div>
        ) : (
          <div className="lm-grid">
            {displayed.map((match, i) => (
              <MatchCard
                key={match.matchInfo?.matchId || i}
                match={match}
                onMatchClick={onMatchClick}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default LiveMatches;
