import React, { useState, useEffect, useRef } from "react";
import "./website.css";

const FORMATS = ["Test", "ODI", "T20", "IPL"];

function CompareStats({ onBack }) {
  const [player1Id, setPlayer1Id] = useState(null);
  const [player2Id, setPlayer2Id] = useState(null);
  const [p1Name, setP1Name] = useState("");
  const [p2Name, setP2Name] = useState("");
  const [activeFormat, setActiveFormat] = useState("ODI");

  return (
    <div className="lm-wrapper">
      <div className="animated-bg" />
      <div className="lm-container" style={{ maxWidth: 1200 }}>
        
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div>
                <h2 style={{ fontSize: 28, color: "#fff", margin: 0 }}>Compare Stats</h2>
                <p style={{ color: "#aaa", fontSize: 13, marginTop: 5 }}>
                    Comparison based on career records. Select format below.
                </p>
            </div>
            {onBack && <button className="md-back-btn" onClick={onBack}>← Back</button>}
        </div>

        {/* Format Selector */}
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 25 }}>
          {FORMATS.map(f => (
            <button
              key={f}
              onClick={() => setActiveFormat(f)}
              style={{
                background: activeFormat === f ? "rgba(176,38,255,0.8)" : "rgba(255,255,255,0.05)",
                color: activeFormat === f ? "#fff" : "#aaa",
                border: "1px solid rgba(176,38,255,0.3)",
                padding: "8px 20px", borderRadius: 20, cursor: "pointer",
                fontWeight: activeFormat === f ? "bold" : "normal", transition: "0.2s"
              }}
            >
              {f}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", justifyContent: "center" }}>
          <PlayerSearchSide 
            label="Player 1" 
            playerId={player1Id} 
            setPlayerId={setPlayer1Id} 
            activeFormat={activeFormat}
            setName={setP1Name}
          />
          <div style={{ display: "flex", alignItems: "center", color: "#b026ff", fontSize: 24, fontWeight: "bold" }}>VS</div>
          <PlayerSearchSide 
            label="Player 2" 
            playerId={player2Id} 
            setPlayerId={setPlayer2Id} 
            activeFormat={activeFormat}
            setName={setP2Name}
          />
        </div>

        {player1Id && player2Id && (
            <HeadToHeadMatchup p1Name={p1Name} p2Name={p2Name} activeFormat={activeFormat} />
        )}

      </div>
    </div>
  );
}

function PlayerSearchSide({ label, playerId, setPlayerId, activeFormat, setName }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch player data independently
  useEffect(() => {
    if (!playerId) {
      setData(null);
      return;
    }
    let isMounted = true;
    const fetchPlayerData = async () => {
      setLoading(true);
      try {
        const [info, bat, bowl] = await Promise.all([
          fetch(`http://127.0.0.1:5000/player/${playerId}`).then(r => r.json()),
          fetch(`http://127.0.0.1:5000/player/${playerId}/batting`).then(r => r.json()).catch(() => null),
          fetch(`http://127.0.0.1:5000/player/${playerId}/bowling`).then(r => r.json()).catch(() => null)
        ]);
        if (isMounted) setData({ info, bat, bowl });
      } catch (e) {
        if (isMounted) setData(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchPlayerData();
    return () => { isMounted = false; };
  }, [playerId]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      setSearching(false);
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      setSearching(true);
      fetch(`http://127.0.0.1:5000/search/players?q=${query}`)
        .then(r => r.json())
        .then(d => { setResults(d.player || []); })
        .catch(console.error)
        .finally(() => setSearching(false));
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const selectPlayer = (id, name) => {
    setPlayerId(id);
    if(setName) setName(name);
    setShowDropdown(false);
    setQuery("");
  };

  const clearSelection = () => {
    setPlayerId(null);
    setData(null);
  };

  const getStat = (valuesArray, format, statName) => {
    if(!valuesArray || !valuesArray.headers || !valuesArray.values) return "-";
    const formatIndex = valuesArray.headers.indexOf(format);
    if(formatIndex === -1) return "-";
    const statRow = valuesArray.values.find(v => v.values[0] === statName);
    return statRow ? statRow.values[formatIndex] || "-" : "-";
  };

  return (
    <div style={{ 
        flex: "1", minWidth: "300px", maxWidth: "500px", background: "rgba(255,255,255,0.03)", 
        border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, padding: 20 
    }}>
      
      {!playerId ? (
        <div ref={dropdownRef} style={{ position: "relative" }}>
          <h3 style={{ color: "#aaa", fontSize: 14, marginBottom: 10, textTransform: "uppercase" }}>Search {label}</h3>
          <input 
            type="text" 
            placeholder="Type player name..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setShowDropdown(true); }}
            onFocus={() => setShowDropdown(true)}
            style={{
               width: "100%", padding: "12px 15px", borderRadius: 8, border: "1px solid rgba(176,38,255,0.5)",
               background: "rgba(0,0,0,0.3)", color: "#fff", outline: "none", boxSizing: "border-box"
            }}
          />
          {showDropdown && query.trim().length >= 3 && (
            <div style={{
              position: "absolute", top: "100%", left: 0, right: 0, marginTop: 5,
              background: "#110b1a", border: "1px solid #30363d", borderRadius: 8,
              boxShadow: "0 10px 30px rgba(0,0,0,0.5)", overflow: "hidden", zIndex: 10
            }}>
              {searching ? (
                <div style={{ padding: 15, textAlign: "center", color: "#888", fontSize: 13 }}>Searching...</div>
              ) : results.length > 0 ? (
                results.map(p => (
                  <div 
                    key={p.id}
                    onClick={() => selectPlayer(p.id, p.name)}
                    style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "10px 15px",
                      borderBottom: "1px solid #222", cursor: "pointer"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "rgba(176,38,255,0.2)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                  >
                    <div style={{ fontWeight: 600, color: "#fff", fontSize: 14 }}>{p.name}</div>
                  </div>
                ))
              ) : (
                <div style={{ padding: 15, textAlign: "center", color: "#888", fontSize: 13 }}>No results</div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div>
          {loading ? (
             <div style={{ padding: 40, textAlign: "center", color: "#888" }}>
               <div className="spinner" style={{ margin: "0 auto 10px", width: 24, height: 24, borderWidth: 2 }} />
               Fetching player...
             </div>
          ) : data ? (
            <div>
              {/* Player Header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                 <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
                     <img 
                        src={data.info.image || "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png"} 
                        alt="" 
                        style={{ width: 80, height: 80, borderRadius: 40, border: "2px solid #b026ff", objectFit: "cover" }}
                        onError={(e) => { e.target.src = "https://upload.wikimedia.org/wikipedia/commons/8/89/Portrait_Placeholder.png" }}
                     />
                     <div>
                         <div style={{ fontSize: 20, fontWeight: "bold", color: "#fff" }}>{data.info.name}</div>
                         <div style={{ color: "#aaa", fontSize: 13 }}>{data.info.intlTeam}</div>
                     </div>
                 </div>
                 <button onClick={clearSelection} style={{ background: "transparent", border: "1px solid #555", color: "#ccc", borderRadius: 4, padding: "4px 8px", cursor: "pointer" }}>✕</button>
              </div>

              {/* Batting Comparison */}
              <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 12, padding: 15, marginBottom: 15 }}>
                  <h4 style={{ color: "#b026ff", margin: "0 0 10px 0", fontSize: 15, textTransform: "uppercase" }}>Batting ({activeFormat})</h4>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 14 }}>
                      <StatRow label="Matches" val={getStat(data.bat, activeFormat, "Matches")} />
                      <StatRow label="Runs" val={getStat(data.bat, activeFormat, "Runs")} />
                      <StatRow label="Average" val={getStat(data.bat, activeFormat, "Average")} />
                      <StatRow label="Strike Rate" val={getStat(data.bat, activeFormat, "SR")} />
                      <StatRow label="100s/50s" val={`${getStat(data.bat, activeFormat, "100s")} / ${getStat(data.bat, activeFormat, "50s")}`} />
                      <StatRow label="Highest" val={getStat(data.bat, activeFormat, "Highest")} />
                  </div>
              </div>

              {/* Bowling Comparison */}
              <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 12, padding: 15, marginBottom: 15 }}>
                  <h4 style={{ color: "#b026ff", margin: "0 0 10px 0", fontSize: 15, textTransform: "uppercase" }}>Bowling ({activeFormat})</h4>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 14 }}>
                      <StatRow label="Matches" val={getStat(data.bowl, activeFormat, "Matches")} />
                      <StatRow label="Wickets" val={getStat(data.bowl, activeFormat, "Wickets")} />
                      <StatRow label="Average" val={getStat(data.bowl, activeFormat, "Average")} />
                      <StatRow label="Economy" val={getStat(data.bowl, activeFormat, "Economy")} />
                      <StatRow label="5 Wickets" val={getStat(data.bowl, activeFormat, "5 Wickets")} />
                      <StatRow label="Best" val={getStat(data.bowl, activeFormat, "Best")} />
                  </div>
              </div>

            </div>
          ) : (
             <div style={{ padding: 20, textAlign: "center", color: "#ff4d4d" }}>Failed to load player data.</div>
          )}
        </div>
      )}
    </div>
  );
}

function StatRow({ label, val }) {
    return (
        <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: 4 }}>
            <span style={{ color: "#888" }}>{label}</span>
            <span style={{ color: "#fff", fontWeight: 600 }}>{val}</span>
        </div>
    );
}

function HeadToHeadMatchup({ p1Name, p2Name, activeFormat }) {
    const [h2h, setH2h] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if(!p1Name || !p2Name) return;
        setLoading(true);
        Promise.all([
            fetch(`http://127.0.0.1:5000/compare/matchup?batsman=${encodeURIComponent(p1Name)}&bowler=${encodeURIComponent(p2Name)}`).then(r => r.json()),
            fetch(`http://127.0.0.1:5000/compare/matchup?batsman=${encodeURIComponent(p2Name)}&bowler=${encodeURIComponent(p1Name)}`).then(r => r.json())
        ]).then(([m1, m2]) => {
            setH2h({ p1bat: m1.matchup, p2bat: m2.matchup });
        }).catch(console.error).finally(() => setLoading(false));
    }, [p1Name, p2Name]);

    if(loading) {
        return <div style={{ color: "#aaa", textAlign: "center", marginTop: 30 }}><div className="spinner" style={{ margin: "0 auto 10px", width: 24, height: 24, borderWidth: 2 }}/> Fetching Head-to-Head...</div>;
    }

    if(!h2h) return null;

    let mFormat = activeFormat === "T20" ? "TWENTY20" : activeFormat; 
    if (activeFormat === "IPL") mFormat = "TWENTY20";

    const renderTable = (bat, bowl, matchupData) => {
        if(!matchupData) return null;
        let stats = matchupData[mFormat] || matchupData["TWENTY20"] || matchupData["T20I"];
        if(activeFormat === "Test") stats = matchupData["Test"];
        if(activeFormat === "ODI") stats = matchupData["ODI"];

        if(!stats || stats.length === 0) return <div style={{ color: "#888", fontSize: 13, marginBottom: 15, padding: 15, background: "rgba(0,0,0,0.2)", borderRadius: 12 }}>No matchups recorded for {bat} vs {bowl} in {activeFormat}.</div>;

        let totalRuns = 0; let totalBalls = 0; let totalOuts = 0;
        let totalDots = 0; let total4s = 0; let total6s = 0;

        stats.forEach(s => {
            totalRuns += Number(s.Runs || 0); totalBalls += Number(s.Balls || 0);
            totalOuts += Number(s.Outs || 0); totalDots += Number(s.Dots || 0);
            total4s += Number(s['4s'] || 0); total6s += Number(s['6s'] || 0);
        });

        const avg = totalOuts > 0 ? (totalRuns / totalOuts).toFixed(1) : totalRuns;
        const sr = totalBalls > 0 ? ((totalRuns / totalBalls) * 100).toFixed(1) : 0;

        return (
            <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 12, padding: 20, marginBottom: 15, border: "1px solid rgba(176,38,255,0.15)" }}>
                <h4 style={{ color: "#fff", margin: "0 0 15px 0", fontSize: 16 }}>
                    <span style={{ color: "#b026ff" }}>{bat}</span> <span style={{ color: "#888", fontSize: 12, fontWeight: "normal"}}>vs</span> {bowl}
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 15, fontSize: 14 }}>
                    <StatRow label="Runs" val={totalRuns} />
                    <StatRow label="Balls" val={totalBalls} />
                    <StatRow label="Dismissals" val={totalOuts} />
                    <StatRow label="Average" val={avg} />
                    <StatRow label="Strike Rate" val={sr} />
                    <StatRow label="Dots" val={totalDots} />
                    <StatRow label="Fours" val={total4s} />
                    <StatRow label="Sixes" val={total6s} />
                </div>
            </div>
        );
    }

    return (
        <div style={{ width: "100%", maxWidth: 800, margin: "40px auto 0", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, padding: "25px 20px" }}>
            <h3 style={{ fontSize: 22, color: "#fff", marginBottom: 25, textAlign: "center", textTransform: "uppercase", letterSpacing: 1 }}>Cricmetric Matchups</h3>
            <div style={{ display: "flex", gap: "5px", flexDirection: "column" }}>
                {renderTable(p1Name, p2Name, h2h.p1bat)}
                {renderTable(p2Name, p1Name, h2h.p2bat)}
            </div>
        </div>
    );
}

export default CompareStats;
