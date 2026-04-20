import React, { useState, useEffect } from "react"; // React aur hooks import karna
import Login from "./login"; // Login page component
import TeamSelect from "./teamselect"; // Team chunne ka page
import LiveMatches from "./livematches"; // Live matches dekhne ka page
import MatchDetail from "./matchdetail"; // Match ki detail dekhne ka page
import Profile from "./profile"; // User profile page
import NavBar from "./NavBar"; // Upar wala navigation bar
import PlayerProfile from "./PlayerProfile"; // Player ki profile dekhne ka page
import Rankings from "./Rankings"; // Rankings dekhne ka page
import CompareStats from "./CompareStats"; // Do players compare karne ka page
import CustomMatch from "./CustomMatch"; // Custom match banana ka page
import SpotifyPlayer from "./SpotifyPlayer"; // Music player component

function App() {
  const [page, setPage] = useState("login"); // Abhi kaunsa page dikhana hai - default login
  const [selectedTeam, setSelectedTeam] = useState(null); // User ne kaunsi team select ki
  const [selectedMatch, setSelectedMatch] = useState(null); // User ne kaunsa match select kiya
  const [selectedPlayerId, setSelectedPlayerId] = useState(null); // User ne kaunsa player select kiya
  const [currentUser, setCurrentUser] = useState(null); // Login kiya hua user ka data { username, contact, contact_type }
  const [isMusicOpen, setIsMusicOpen] = useState(false); // Music player khula hai ya band

  // On mount — restore session from sessionStorage
  useEffect(() => { // App load hone par ek baar chalega
    const saved = sessionStorage.getItem("cricket_user"); // Pehle se saved user data dhundhna
    if (saved) { // Agar kuch mila
      try {
        const parsed = JSON.parse(saved); // JSON string ko object banana
        setCurrentUser(parsed); // User set karna
        setPage("team"); // Team page pe bhej dena
      } catch {
        sessionStorage.removeItem("cricket_user"); // Kharab data mila toh hata dena
      }
    }
  }, []); // Sirf ek baar - mount pe

  useEffect(() => { // Welcome toast setup - ek baar chalega
    window.showWelcomeToast = (type) => { // Global function banana taaki kahin se bhi call ho sake
      const wrap = document.getElementById('welcomeToastWrap'); // Toast ka container dhundhna
      const text = document.getElementById('welcomeToastText'); // Toast ka text element
      const arm = document.getElementById('armRight'); // Waving arm ka element
      if (!wrap || !text || !arm) return; // Koi element nahi mila toh band karo

      wrap.classList.remove('show', 'hide'); // Pehle classes hata dena
      void wrap.offsetWidth; // Browser ko force karna layout recalculate karne ke liye

      text.innerHTML = type === 'signup' // Signup hai ya login - message alag hoga
        ? '<span>Welcome</span> to Cricella!' // Pehli baar aaya hai
        : '<span>Welcome back</span> to Cricella!'; // Pehle se registered hai

      wrap.classList.add('show'); // Toast dikhana
      arm.classList.remove('wave'); // Pehle wave animation hata dena
      void arm.offsetWidth; // Phir se reflow force karna
      setTimeout(() => arm.classList.add('wave'), 300); // 300ms baad wave animation shuru karna

      setTimeout(() => { // 3.2 second baad toast band karna
        wrap.classList.remove('show');
        wrap.classList.add('hide'); // Hide animation chalana
      }, 3200);
    };
  }, []); // Sirf ek baar setup karna

  // User login hone par chalega
  const handleLogin = (userData) => {
    setCurrentUser(userData); // User data state mein save karna
    sessionStorage.setItem("cricket_user", JSON.stringify(userData)); // Browser mein bhi save karna
    setPage("team"); // Team select page pe bhej dena
  };

  // User logout hone par chalega
  const handleLogout = () => {
    setCurrentUser(null); // User data hata dena
    sessionStorage.removeItem("cricket_user"); // Browser se bhi hata dena
    setPage("login"); // Login page pe bhej dena
  };

  // Username badalne par chalega
  const handleUsernameChange = (newUsername) => {
    const updated = { ...currentUser, username: newUsername }; // Purana data rakhke sirf username badalna
    setCurrentUser(updated); // State update karna
    sessionStorage.setItem("cricket_user", JSON.stringify(updated)); // Browser mein bhi update karna
  };

  // Live matches page pe jaana
  const goToLive = (team) => {
    setSelectedTeam(team || null); // Team set karna, nahi di toh null
    setPage("live"); // Live matches page pe jaana
  };

  // Match detail page pe jaana
  const goToMatch = (match) => {
    setSelectedMatch(match); // Match set karna
    setPage("match"); // Match detail page pe jaana
  };

  // Match se wapas live matches pe jaana
  const backToLive = () => {
    setSelectedMatch(null); // Selected match hata dena
    setPage("live"); // Live page pe wapas jaana
  };

  // Player profile page pe jaana
  const goToPlayer = (id) => {
    setSelectedPlayerId(id); // Player ID set karna
    setPage("player"); // Player profile page pe jaana
  };

  // ── Global Theme Logic
  const [theme, setTheme] = useState(localStorage.getItem("cricket_theme") || "dark"); // Theme - pehle se saved ya default dark
  useEffect(() => { // Theme badalne par chalega
    document.body.setAttribute("data-theme", theme); // Body pe theme attribute set karna
    localStorage.setItem("cricket_theme", theme); // Theme localStorage mein save karna
  }, [theme]); // Jab bhi theme badle
  const toggleTheme = () => setTheme(t => t === "dark" ? "light" : "dark"); // Dark se light aur light se dark

  return (
    <>
      {/* Theme toggle button - hamesha dikhega */}
      <button className="theme-toggle-btn" onClick={toggleTheme}>
        {theme === "dark" ? "☀️ Light Theme" : "🌙 Dark Theme"} {/* Theme ke hisaab se button text */}
      </button>

      {/* Login page pe NavBar nahi dikhana */}
      {page !== "login" && (
        <NavBar
          page={page} // Abhi kaunsa page hai
          setPage={setPage} // Page change karne ka function
          goToPlayer={goToPlayer} // Player page pe jaane ka function
          currentUser={currentUser} // Login user ka data
          onLogout={handleLogout} // Logout ka function
          onUsernameChange={handleUsernameChange} // Username change ka function
          isMusicOpen={isMusicOpen} // Music player ka state
          setIsMusicOpen={setIsMusicOpen} // Music player toggle karne ka function
        />
      )}

      {/* Login page */}
      {page === "login" && (
        <Login onLogin={handleLogin} /> // Login hone par handleLogin chalega
      )}

      {/* Team select page */}
      {page === "team" && (
        <TeamSelect
          goToLive={goToLive} // Live matches pe jaane ka function
          currentUser={currentUser} // Login user ka data
          onLogout={handleLogout} // Logout ka function
          setPage={setPage} // Page change karne ka function
          onUsernameChange={handleUsernameChange} // Username change ka function
        />
      )}

      {/* Live matches page */}
      {page === "live" && (
        <LiveMatches
          selectedTeam={selectedTeam} // Chunni hui team
          onMatchClick={goToMatch} // Match pe click hone par goToMatch chalega
          currentUser={currentUser} // Login user ka data
          onLogout={handleLogout} // Logout ka function
          setPage={setPage} // Page change karne ka function
          onUsernameChange={handleUsernameChange} // Username change ka function
        />
      )}

      {/* Match detail page */}
      {page === "match" && (
        <MatchDetail
          match={selectedMatch} // Selected match ka data
          onBack={backToLive} // Wapas jaane par backToLive chalega
          onPlayerClick={goToPlayer} // Player pe click hone par goToPlayer chalega
          currentUser={currentUser} // Login user ka data
          onLogout={handleLogout} // Logout ka function
          setPage={setPage} // Page change karne ka function
          onUsernameChange={handleUsernameChange} // Username change ka function
        />
      )}

      {/* Profile page */}
      {page === "profile" && (
        <Profile
          currentUser={currentUser} // Login user ka data
          onLogout={handleLogout} // Logout ka function
          setPage={setPage} // Page change karne ka function
          onUsernameChange={handleUsernameChange} // Username change ka function
        />
      )}

      {/* Rankings page */}
      {page === "rankings" && (
        <Rankings /> // Rankings component - koi props nahi
      )}

      {/* Player profile page */}
      {page === "player" && (
        <PlayerProfile
          playerId={selectedPlayerId} // Jis player ki profile dekhni hai uski ID
          onBack={() => setPage(selectedMatch ? "match" : "live")} // Match tha toh match pe warna live pe jaana
        />
      )}

      {/* Compare stats page */}
      {page === "compare" && (
        <CompareStats
          onBack={() => setPage("live")} // Wapas live matches pe jaana
        />
      )}

      {/* Custom match page */}
      {page === "custom" && (
        <CustomMatch /> // Custom match component - koi props nahi
      )}

      {/* Music player - login page pe nahi dikhana */}
      {page !== "login" && <SpotifyPlayer isOpen={isMusicOpen} setIsOpen={setIsMusicOpen} />}
    </>
  );
}

export default App; // App component bahar use karne ke liye export karna