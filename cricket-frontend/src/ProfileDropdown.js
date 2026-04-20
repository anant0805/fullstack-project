import React, { useState, useEffect, useRef } from "react";
import "./website.css";

function ProfileDropdown({ currentUser, onLogout, setPage }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("cricket_theme") || "dark"
  );
  const ref = useRef(null);

  // Apply theme on mount and change
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("cricket_theme", theme);
  }, [theme]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    setOpen(false);
  };

  const initials = currentUser?.username
    ? currentUser.username.slice(0, 2).toUpperCase()
    : "??";

  return (
    <div className="profile-dropdown-wrap" ref={ref}>
      <button
        className="profile-avatar-btn"
        onClick={() => setOpen((v) => !v)}
        title={currentUser?.username || "Profile"}
        id="profile-avatar-btn"
      >
        {initials}
      </button>

      {open && (
        <div className="profile-dropdown-menu">
          {/* User info */}
          <div className="pd-user-info">
            <div className="pd-avatar-lg">{initials}</div>
            <div className="pd-username">{currentUser?.username}</div>
          </div>

          <div className="pd-divider" />

          {/* Profile */}
          <button
            className="pd-item"
            onClick={() => { setPage("profile"); setOpen(false); }}
            id="pd-profile-btn"
          >
            <span className="pd-icon">👤</span>
            Profile
          </button>

          {/* Theme toggle */}
          <button
            className="pd-item"
            onClick={toggleTheme}
            id="pd-theme-btn"
          >
            <span className="pd-icon">{theme === "dark" ? "☀️" : "🌙"}</span>
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>

          <div className="pd-divider" />

          {/* Logout */}
          <button
            className="pd-item pd-logout"
            onClick={() => { onLogout(); setOpen(false); }}
            id="pd-logout-btn"
          >
            <span className="pd-icon">🚪</span>
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default ProfileDropdown;
