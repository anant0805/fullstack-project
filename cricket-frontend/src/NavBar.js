import React, { useState, useEffect, useRef } from "react";
import "./website.css";
import ProfileDropdown from "./ProfileDropdown";

function NavBar({ page, setPage, goToPlayer, currentUser, onLogout, onUsernameChange, isMusicOpen, setIsMusicOpen }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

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
    if (page === "custom" || query.trim().length < 3) {
      setResults([]);
      setSearching(false);
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      setSearching(true);
      fetch(`http://127.0.0.1:5000/search/players?q=${query}`)
        .then(r => r.json())
        .then(d => {
          setResults(d.player || []);
        })
        .catch(console.error)
        .finally(() => setSearching(false));
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const handlePlayerClick = (id) => {
    setShowDropdown(false);
    setQuery("");
    goToPlayer(id);
  };

  return (
    <div className="navbar" style={{
      display: "flex", alignItems: "center", justifyContent: "space-between", 
      padding: "15px 30px", background: "rgba(13, 8, 20, 0.95)", 
      borderBottom: "1px solid rgba(176, 38, 255, 0.2)",
      position: "sticky", top: 0, zIndex: 1000, backdropFilter: "blur(10px)"
    }}>
      {/* Brand / Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <div className="app-brand-name" style={{ fontSize: 24, cursor: "pointer", display: "inline-block" }} onClick={() => setPage("live")}>
          CRIC<span>ELLA</span>
        </div>
        
        {/* Navigation Links */}
        <div style={{ display: "flex", gap: 20 }}>
          <button 
            className={`nav-link ${page === "live" ? "active" : ""}`}
            onClick={() => setPage("live")}
            style={{
              background: "none", border: "none", color: page === "live" ? "#b026ff" : "#ccc",
              fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "0.2s"
            }}
          >Matches</button>
          <button 
            className={`nav-link ${page === "rankings" ? "active" : ""}`}
            onClick={() => setPage("rankings")}
            style={{
              background: "none", border: "none", color: page === "rankings" ? "#b026ff" : "#ccc",
              fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "0.2s"
            }}
          >Rankings</button>
          <button 
             className={`nav-link ${page === "team" ? "active" : ""}`}
            onClick={() => setPage("team")}
            style={{
              background: "none", border: "none", color: page === "team" ? "#b026ff" : "#ccc",
              fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "0.2s"
            }}
          >Teams</button>
          <button 
             className={`nav-link ${page === "compare" ? "active" : ""}`}
            onClick={() => setPage("compare")}
            style={{
              background: "none", border: "none", color: page === "compare" ? "#b026ff" : "#ccc",
              fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "0.2s"
            }}
          >Compare</button>
          <button 
             className={`nav-link ${page === "custom" ? "active" : ""}`}
            onClick={() => setPage("custom")}
            style={{
              background: "none", border: "none", color: page === "custom" ? "#b026ff" : "#ccc",
              fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "0.2s"
            }}
          >Custom Match</button>
          
          {/* New Music Toggle Link */}
          <button 
             className={`nav-link ${isMusicOpen ? "active" : ""}`}
             onClick={() => setIsMusicOpen(!isMusicOpen)}
             style={{
               background: isMusicOpen ? "rgba(29, 185, 84, 0.15)" : "none", 
               border: "none", 
               color: isMusicOpen ? "#1db954" : "#ccc",
               fontWeight: 700, fontSize: 15, cursor: "pointer", transition: "0.2s",
               display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 8
             }}
          >
             <span style={{ fontSize: 18 }}>{isMusicOpen ? "🟢" : "🎵"}</span> 
             {isMusicOpen ? "Playing Mode" : "Vibe Mode"}
          </button>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {/* Search Bar */}
        <div ref={dropdownRef} style={{ position: "relative" }}>
          <div className="nav-search" style={{
            display: "flex", alignItems: "center", background: "rgba(255,255,255,0.06)",
            borderRadius: 20, padding: "5px 15px", border: "1px solid rgba(255,255,255,0.1)"
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="nav-search-icon" stroke="#ccc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 8 }}>
              <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input 
              type="text" 
              className="nav-search-input"
              placeholder="Search players..."
              value={query}
              onChange={(e) => { setQuery(e.target.value); setShowDropdown(true); }}
              onFocus={() => setShowDropdown(true)}
              disabled={page === "custom"}
              style={{
                background: "transparent", border: "none", color: "#fff", outline: "none",
                width: 200, fontSize: 14, fontFamily: "Poppins, sans-serif",
                opacity: page === "custom" ? 0.3 : 1
              }}
            />
          </div>

          {/* Search Dropdown */}
          {showDropdown && query.trim().length >= 3 && (
            <div style={{
              position: "absolute", top: "100%", right: 0, marginTop: 10, width: 300,
              background: "#110b1a", border: "1px solid #30363d", borderRadius: 12,
              boxShadow: "0 10px 40px rgba(0,0,0,0.5)", overflow: "hidden", zIndex: 1001
            }}>
              {searching ? (
                <div style={{ padding: 15, textAlign: "center", color: "#888", fontSize: 13 }}>Searching...</div>
              ) : results.length > 0 ? (
                results.map(p => (
                  <div 
                    key={p.id}
                    onClick={() => handlePlayerClick(p.id)}
                    style={{
                      display: "flex", alignItems: "center", gap: 12, padding: "10px 15px",
                      borderBottom: "1px solid #222", cursor: "pointer", transition: "0.2s"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "rgba(176,38,255,0.1)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                  >
                    <div style={{ width: 40, height: 40, borderRadius: 20, overflow: "hidden", background: "#333" }}>
                      <img src={`http://i.cricketcb.com/stats/img/faceImages/${p.faceImageId}.jpg`} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={(e) => e.target.style.display="none"} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: "#fff", fontSize: 14 }}>{p.name}</div>
                      <div style={{ color: "#aaa", fontSize: 12 }}>{p.teamName}</div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ padding: 15, textAlign: "center", color: "#888", fontSize: 13 }}>No players found</div>
              )}
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <ProfileDropdown
          currentUser={currentUser}
          onLogout={onLogout}
          setPage={setPage}
          onUsernameChange={onUsernameChange}
        />
      </div>
    </div>
  );
}

export default NavBar;
