import React, { useState } from "react";
import "./website.css";

const CATEGORIES = ["international", "domestic", "league"];

const ICONS = {
  international: "🌍",
  domestic: "🏠",
  league: "🏆",
};

function fetchTeams(category) {
  return fetch(`http://127.0.0.1:5000/teams/${category}`)
    .then((res) => res.json())
    .then((data) => {
      let rawList = [];
      if (Array.isArray(data.list)) rawList = data.list;
      else if (Array.isArray(data.teamList)) rawList = data.teamList;
      else if (Array.isArray(data)) rawList = data;
      return rawList.filter((item) => item.teamId);
    });
}

function CategoryDropdown({ category, selectedTeam, onSelectTeam }) {
  const [open, setOpen] = useState(false);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !loaded) {
      setLoading(true);
      fetchTeams(category)
        .then((t) => {
          setTeams(t);
          setLoaded(true);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  };

  const label = category.charAt(0).toUpperCase() + category.slice(1);
  const hasSelected = selectedTeam && teams.find((t) => t.teamId === selectedTeam.teamId);

  return (
    <div className="accordion-item">
      {/* Dropdown Header */}
      <button className={`accordion-header ${open ? "open" : ""}`} onClick={toggle}>
        <span className="accordion-icon">{ICONS[category]}</span>
        <span className="accordion-label">{label}</span>
        {hasSelected && (
          <span className="accordion-selected-badge">{selectedTeam.teamSName || selectedTeam.teamName}</span>
        )}
        <span className={`accordion-arrow ${open ? "rotated" : ""}`}>▾</span>
      </button>

      {/* Dropdown Body */}
      {open && (
        <div className="accordion-body">
          {loading ? (
            <div className="accordion-loading">
              <div className="spinner" />
              <span>Loading teams...</span>
            </div>
          ) : (
            <div className="teams-grid">
              {teams.map((team) => {
                const isSelected = selectedTeam?.teamId === team.teamId;
                return (
                  <button
                    key={team.teamId}
                    className={`team-card ${isSelected ? "selected" : ""}`}
                    onClick={() => onSelectTeam(isSelected ? null : team)}
                  >
                    <div className="team-name">{team.teamName}</div>
                    {team.teamSName && (
                      <div className="team-short">{team.teamSName}</div>
                    )}
                    {isSelected && <div className="team-check">✓</div>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TeamSelect({ goToLive }) {
  const [selectedTeam, setSelectedTeam] = useState(null);

  const handleNext = () => {
    goToLive(selectedTeam); // passes team or null (skip)
  };

  return (
    <div className="teamselect-wrapper">
      {/* Background */}
      <div className="animated-bg" />
      <div className="watermark-layer">🏏</div>

      <div className="teamselect-container">
        <h1 className="teamselect-title">🏏 Choose Your Team</h1>
        <p className="teamselect-subtitle">
          Pick a team to follow — or skip and explore everything.
        </p>

        {/* Accordion Dropdowns */}
        <div className="accordion-list">
          {CATEGORIES.map((cat) => (
            <CategoryDropdown
              key={cat}
              category={cat}
              selectedTeam={selectedTeam}
              onSelectTeam={setSelectedTeam}
            />
          ))}
        </div>

        {/* Selected info */}
        {selectedTeam && (
          <div className="selection-banner">
            ✅ <strong>{selectedTeam.teamName}</strong> selected
            <button className="clear-btn" onClick={() => setSelectedTeam(null)}>
              ✕
            </button>
          </div>
        )}

        {/* Next Button */}
        <button className="next-btn" onClick={handleNext}>
          {selectedTeam ? `Continue with ${selectedTeam.teamSName || selectedTeam.teamName}` : "Skip & Continue →"}
        </button>
      </div>
    </div>
  );
}

export default TeamSelect;