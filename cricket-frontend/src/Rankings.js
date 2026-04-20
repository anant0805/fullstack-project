import React, { useState, useEffect } from "react";
import "./website.css";

function Rankings() {
  const [format, setFormat] = useState("odi");
  const [category, setCategory] = useState("batsmen");
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`http://127.0.0.1:5000/rankings/${category}?formatType=${format}`)
      .then(r => r.json())
      .then(d => {
        setRankings(d?.rank || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [format, category]);

  return (
    <div className="lm-wrapper">
      <div className="animated-bg" />
      <div className="lm-container">
        
        <div className="lm-page-header" style={{ marginBottom: 30 }}>
          <h1 className="lm-title">🏆 ICC Rankings</h1>
        </div>

        <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
          {["test", "odi", "t20"].map(f => (
            <button 
              key={f}
              onClick={() => setFormat(f)}
              style={{
                padding: "8px 24px", borderRadius: 20, border: "2px solid",
                fontWeight: 800, fontSize: 14, textTransform: "uppercase", cursor: "pointer", transition: "all 0.2s",
                background: format === f ? "#00ff88" : "transparent",
                borderColor: format === f ? "#00ff88" : "rgba(255,255,255,0.2)",
                color: format === f ? "#000" : "#fff"
              }}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="lm-filters">
          {["batsmen", "bowlers", "allrounders", "teams"].map(c => (
            <button
              key={c}
              className={`lm-filter-btn ${category === c ? "active" : ""}`}
              onClick={() => setCategory(c)}
            >
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="lm-loading"><div className="spinner" /><span>Loading rankings...</span></div>
        ) : (
          <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 16, padding: "20px" }}>
            <table className="md-score-table" style={{ width: "100%", tableLayout: "auto" }}>
              <thead>
                <tr>
                  <th style={{ width: 60, textAlign: "center" }}>Rank</th>
                  <th style={{ textAlign: "left" }}>Name</th>
                  <th style={{ textAlign: "left" }}>Country</th>
                  {category !== "teams" && <th style={{ textAlign: "right" }}>Rating</th>}
                  {category === "teams" && <th style={{ textAlign: "right" }}>Points</th>}
                </tr>
              </thead>
              <tbody>
                {rankings.map((r, i) => (
                  <tr key={i} style={{ backgroundColor: i < 3 ? "rgba(0,255,136,0.05)" : "transparent" }}>
                    <td style={{ textAlign: "center", fontSize: i < 3 ? 18 : 14, fontWeight: i < 3 ? 900 : 500, color: i === 0 ? "#FFD700" : i === 1 ? "#C0C0C0" : i === 2 ? "#CD7F32" : "#ccc" }}>
                      {r.rank}
                    </td>
                    <td style={{ fontWeight: 700, fontSize: 15 }}>{r.name}</td>
                    <td style={{ color: "#aaa" }}>{r.country}</td>
                    <td style={{ textAlign: "right", color: "#00ff88", fontWeight: 800 }}>
                      {category === "teams" ? r.points : r.rating}
                    </td>
                  </tr>
                ))}
                {rankings.length === 0 && (
                  <tr>
                    <td colSpan="4" style={{ textAlign: "center", padding: 30, color: "#888" }}>No rankings available.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Rankings;
