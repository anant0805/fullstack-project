import React, { useState, useEffect } from "react";
import "./website.css";

function PlayerProfile({ playerId, onBack }) {
  const [player, setPlayer] = useState(null);
  const [battingStats, setBattingStats] = useState(null);
  const [bowlingStats, setBowlingStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!playerId) return;
    setLoading(true);
    
    Promise.all([
      fetch(`http://127.0.0.1:5000/player/${playerId}`).then(r => r.json()),
      fetch(`http://127.0.0.1:5000/player/${playerId}/batting`).then(r => r.json()).catch(() => null),
      fetch(`http://127.0.0.1:5000/player/${playerId}/bowling`).then(r => r.json()).catch(() => null)
    ])
      .then(([playerData, battingData, bowlingData]) => {
        setPlayer(playerData);
        if (battingData && battingData.values) setBattingStats(battingData);
        if (bowlingData && bowlingData.values) setBowlingStats(bowlingData);
      })
      .catch(e => setError(true))
      .finally(() => setLoading(false));
  }, [playerId]);

  if (loading) {
    return (
      <div className="lm-wrapper">
        <div className="animated-bg" />
        <div className="lm-loading" style={{ marginTop: 100 }}>
          <div className="spinner" /><span>Loading Player Profile...</span>
        </div>
      </div>
    );
  }

  if (error || !player) {
    return (
      <div className="lm-wrapper">
        <div className="animated-bg" />
        <div className="lm-container">
          <button className="md-back-btn" onClick={onBack}>← Back</button>
          <div className="lm-error">Failed to load player information.</div>
        </div>
      </div>
    );
  }

  const parseBio = (txt) => {
    if (!txt) return "";
    return { __html: txt.replace(/<br\s*\/?>/gi, "<br/>").replace(/<b>/g, "<strong style='color:#b026ff; font-size: 1.1em;'>").replace(/<\/b>/g, "</strong>") };
  };

  const renderStatsTable = (title, statsData) => {
    if (!statsData || !statsData.headers || !statsData.values) return null;
    
    return (
      <div className="player-stats-table" style={{ marginTop: 30, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 16, padding: "20px" }}>
        <h3 className="player-stats-title" style={{ fontSize: 18, color: "#b026ff", marginBottom: 16, textTransform: "uppercase", letterSpacing: 1 }}>{title}</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="md-score-table" style={{ width: "100%" }}>
            <thead>
              <tr>
                {statsData.headers.map((h, i) => (
                  <th key={i} style={{ textAlign: i === 0 ? "left" : "center", width: i === 0 ? "25%" : "auto" }}>
                    {h === "ROWHEADER" ? "Format" : h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {statsData.values.map((row, i) => (
                <tr key={i}>
                  {row.values.map((val, j) => (
                    <td className="player-stat-cell" key={j} style={{ textAlign: j === 0 ? "left" : "center", fontWeight: j === 0 ? 700 : 500, color: j === 0 ? "#ccc" : "#fff" }}>
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="lm-wrapper">
      <div className="animated-bg" />
      <div className="lm-container" style={{ maxWidth: 900 }}>
        <button className="md-back-btn" onClick={onBack} style={{ marginBottom: 20 }}>← Back</button>
        
        <div style={{
          display: "flex", gap: 30, background: "rgba(255,255,255,0.03)", 
          padding: 30, borderRadius: 20, flexWrap: "wrap", border: "1px solid rgba(255,255,255,0.1)"
        }}>
          <div style={{ flexShrink: 0 }}>
            <img 
              src={player.image || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} 
              alt={player.name} 
              style={{ width: 180, height: 180, borderRadius: 90, objectFit: "cover", border: "4px solid #b026ff", boxShadow: "0 8px 30px rgba(176,38,255,0.3)" }} 
              onError={(e) => { e.target.src = "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png" }}
            />
          </div>
          <div style={{ flex: 1, minWidth: 300 }}>
            <h1 style={{ fontSize: 36, fontWeight: 900, margin: "0 0 10px 0", color: "#fff" }}>
              {player.fullName || player.name}
            </h1>
            <div style={{ color: "#b026ff", fontSize: 18, fontWeight: 600, marginBottom: 16 }}>{player.role || "Player"}</div>
            
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 20px", color: "#ccc", fontSize: 14 }}>
              {player.intlTeam && <div><strong>National Team:</strong> <span style={{ color: "#fff" }}>{player.intlTeam}</span></div>}
              {player.bat && <div><strong>Batting:</strong> <span style={{ color: "#fff" }}>{player.bat}</span></div>}
              {player.bowl && <div><strong>Bowling:</strong> <span style={{ color: "#fff" }}>{player.bowl}</span></div>}
              {player.DoB && <div><strong>Born:</strong> <span style={{ color: "#fff" }}>{player.DoB}</span></div>}
              {player.birthPlace && <div><strong>Birth Place:</strong> <span style={{ color: "#fff" }}>{player.birthPlace}</span></div>}
              {player.height && <div><strong>Height:</strong> <span style={{ color: "#fff" }}>{player.height}</span></div>}
            </div>
            
            {player.teams && (
              <div style={{ marginTop: 20, color: "#888", fontSize: 13, lineHeight: 1.6 }}>
                <strong>Teams:</strong> <span style={{ color: "#aaa" }}>{player.teams}</span>
              </div>
            )}
          </div>
        </div>

        {/* ICC Rankings */}
        {player.rankings && (
          <div style={{ marginTop: 30, background: "rgba(0,0,0,0.3)", borderRadius: 16, padding: 20 }}>
            <h3 style={{ fontSize: 18, color: "#b026ff", marginBottom: 16, textTransform: "uppercase", letterSpacing: 1 }}>🎖️ ICC Rankings</h3>
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              {player.rankings.bat && (
                <div style={{ background: "rgba(255,255,255,0.05)", padding: "10px 20px", borderRadius: 10 }}>
                  <div style={{ fontSize: 12, color: "#aaa", marginBottom: 5 }}>BATTING</div>
                  <div style={{ fontSize: 14 }}>Test: <strong style={{ color: "#fff" }}>{player.rankings.bat.testBestRank || "-"}</strong></div>
                  <div style={{ fontSize: 14 }}>ODI: <strong style={{ color: "#fff" }}>{player.rankings.bat.odiBestRank || "-"}</strong></div>
                  <div style={{ fontSize: 14 }}>T20: <strong style={{ color: "#fff" }}>{player.rankings.bat.t20BestRank || "-"}</strong></div>
                </div>
              )}
              {player.rankings.bowl && (
                <div style={{ background: "rgba(255,255,255,0.05)", padding: "10px 20px", borderRadius: 10 }}>
                  <div style={{ fontSize: 12, color: "#aaa", marginBottom: 5 }}>BOWLING</div>
                  <div style={{ fontSize: 14 }}>Test: <strong style={{ color: "#fff" }}>{player.rankings.bowl.testBestRank || "-"}</strong></div>
                  <div style={{ fontSize: 14 }}>ODI: <strong style={{ color: "#fff" }}>{player.rankings.bowl.odiBestRank || "-"}</strong></div>
                  <div style={{ fontSize: 14 }}>T20: <strong style={{ color: "#fff" }}>{player.rankings.bowl.t20BestRank || "-"}</strong></div>
                </div>
              )}
              {player.rankings.all && (
                <div style={{ background: "rgba(255,255,255,0.05)", padding: "10px 20px", borderRadius: 10 }}>
                  <div style={{ fontSize: 12, color: "#aaa", marginBottom: 5 }}>ALL ROUNDER</div>
                  <div style={{ fontSize: 14 }}>Test: <strong style={{ color: "#fff" }}>{player.rankings.all.testBestRank || "-"}</strong></div>
                  <div style={{ fontSize: 14 }}>ODI: <strong style={{ color: "#fff" }}>{player.rankings.all.odiBestRank || "-"}</strong></div>
                  <div style={{ fontSize: 14 }}>T20: <strong style={{ color: "#fff" }}>{player.rankings.all.t20BestRank || "-"}</strong></div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Stats Tables */}
        {renderStatsTable("🏏 Batting Career Stats", battingStats)}
        {renderStatsTable("🎳 Bowling Career Stats", bowlingStats)}

        {/* Bio */}
        {player.bio && (
          <div style={{ marginTop: 30, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 16, padding: 30 }}>
            <h3 style={{ fontSize: 18, color: "#b026ff", marginBottom: 20, textTransform: "uppercase", letterSpacing: 1 }}>📖 Biography</h3>
            <div 
              style={{ color: "#d2d2d2", fontSize: 15, lineHeight: 1.8 }}
              dangerouslySetInnerHTML={parseBio(player.bio)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default PlayerProfile;
