import React, { useState, useEffect } from "react";
import { GoogleLogin } from "@react-oauth/google";
import "./website.css";

const API = "http://127.0.0.1:5000";

function Login({ onLogin }) {
  // "main" | "phone" | "otp" | "credentials"
  const [view, setView] = useState("main");

  const [identifier, setIdentifier] = useState("");
  const [idType, setIdType] = useState("email"); // "email" | "phone"
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);

  // Login form
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Generated credentials to show user
  const [genCredentials, setGenCredentials] = useState(null); // { username, password }
  const [copied, setCopied] = useState({ user: false, pass: false });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Forgot Password state
  const [forgotId, setForgotId] = useState("");
  const [forgotUsername, setForgotUsername] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showNewPwd, setShowNewPwd] = useState(false);

  // ── 3D Rotation State ──────────────────────────────────────────────────────
  const [rotation, setRotation] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);

  // ── Hero Match Stats ──────────────────────────────────────────────────────
  const [heroStat, setHeroStat] = useState({
    title1: "TOP SCORE (IPL)", val1: "92", sub1: "S Gill · GT vs RR",
    title2: "BEST SPELL", val2: "3/22", sub2: "Rashid Khan · GT vs RR"
  });

  useEffect(() => {
    async function fetchHeroMatch() {
      try {
        let res = await fetch("http://127.0.0.1:5000/matches/live");
        let data = await res.json();
        let matches = data.matches || data.matchInfoList || [];
        
        // Find a live IPL match
        let match = matches.find(m => {
           let sname = (m.matchInfo?.seriesName || "").toLowerCase();
           return sname.includes("ipl") || sname.includes("indian premier league");
        });
        
        // Fallback to recent matches
        if (!match) {
           res = await fetch("http://127.0.0.1:5000/matches/recent");
           data = await res.json();
           matches = data.matches || data.matchInfoList || [];
           
           // Look for an IPL match in recent
           match = matches.find(m => {
               let sname = (m.matchInfo?.seriesName || "").toLowerCase();
               return sname.includes("ipl") || sname.includes("indian premier league");
           });
           
           // Final fallback: just use the very first match available
           if (!match && matches.length > 0) {
               match = matches[0];
           }
        }

        if (match) {
           let mi = match.matchInfo || {};
           let ms = match.matchScore || {};
           
           let t1Name = mi.team1?.teamSName || "TEAM 1";
           let t2Name = mi.team2?.teamSName || "TEAM 2";
           let vs = `${t1Name} vs ${t2Name}`;
           let series = mi.seriesName || "IPL";
           let status = mi.status || "Match Info";

           const formatGrp = (inng) => {
               if (!inng) return null;
               const r = inng.runs ?? inng.score ?? null;
               if (r === null) return null;
               const w = inng.wickets !== undefined ? `/${inng.wickets}` : "";
               const o = inng.overs ?? inng.ballNbr ?? null;
               const oStr = o !== null ? ` (${o})` : "";
               return `${r}${w}${oStr}`;
           };

           const t1s1 = ms.team1Score?.inngs1;
           const t2s1 = ms.team2Score?.inngs1;

           setHeroStat({
             title1: `${t1Name} SCORE`, 
             val1: formatGrp(t1s1) || "Yet to bat", 
             sub1: `${series} · ${vs}`,
             title2: `${t2Name} SCORE`, 
             val2: formatGrp(t2s1) || "Yet to bat", 
             sub2: status
           });
        }
      } catch (e) {
        console.error("Failed to fetch hero match data:", e);
      }
    }
    fetchHeroMatch();
  }, []);

  const handlePointerDown = (e) => {
    if (e.target.closest('input, button, a')) return;
    setIsDragging(true);
    setStartX(e.clientX || (e.touches && e.touches[0]?.clientX) || 0);
    e.currentTarget.style.cursor = "grabbing";
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const currentX = e.clientX || (e.touches && e.touches[0]?.clientX) || 0;
    const diff = currentX - startX;
    setRotation(r => r + diff * 0.6);
    setStartX(currentX);
  };

  const handlePointerUp = (e) => {
    setIsDragging(false);
    e.currentTarget.style.cursor = "grab";
    
    // Snap to nearest 180 degrees
    setRotation(r => {
      const remainder = r % 180;
      let target = r;
      if (remainder > 90) target = r + (180 - remainder);
      else if (remainder < -90) target = r - (180 + remainder);
      else target = r - remainder;
      return target;
    });
  };

  // ── OTP input helpers ──────────────────────────────────────────────────────
  const handleOtpChange = (el, idx) => {
    if (isNaN(el.value)) return;
    const next = [...otp];
    next[idx] = el.value;
    setOtp(next);
    if (el.nextSibling && el.value !== "") el.nextSibling.focus();
  };

  const handleOtpBackspace = (e, idx) => {
    if (e.key === "Backspace" && !otp[idx] && e.target.previousSibling)
      e.target.previousSibling.focus();
  };

  // ── Google signup ──────────────────────────────────────────────────────────
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setLoading(true);
      setError("");
      const token   = credentialResponse.credential;
      const payload = JSON.parse(atob(token.split(".")[1]));
      const email   = payload.email;

      setIdentifier(email);
      setIdType("email");

      const res  = await fetch(`${API}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setView("otp");
      } else {
        setError(data.message || "Failed to send OTP.");
      }
    } catch (err) {
      setError("Error handling Google sign-up.");
    } finally {
      setLoading(false);
    }
  };

  // ── Phone OTP ──────────────────────────────────────────────────────────────
  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    if (!identifier || identifier.length < 10) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res  = await fetch(`${API}/auth/send-otp/phone`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: identifier }),
      });
      const data = await res.json();
      if (res.ok) {
        setView("otp");
        if (data.dev_otp) {
          setError(`📱 Dev mode — your OTP is: ${data.dev_otp}`);
        }
      } else {
        setError(data.message);
      }
    } catch {
      setError("Server error.");
    } finally {
      setLoading(false);
    }
  };

  // ── OTP verify → signup complete ───────────────────────────────────────────
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otpStr = otp.join("");
    if (otpStr.length !== 6) { setError("Enter the full 6-digit OTP."); return; }

    try {
      setLoading(true);
      setError("");

      const verifyRes  = await fetch(`${API}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, otp: otpStr }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) { setError(verifyData.message); return; }

      const signupRes  = await fetch(`${API}/signup/otp-complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, type: idType }),
      });
      const signupData = await signupRes.json();
      if (!signupRes.ok) {
        setError(signupData.message || "Signup/Login failed.");
        return;
      }

      if (signupData.already_exists) {
        // It's a login! User already has an account.
        if (window.showWelcomeToast) window.showWelcomeToast('login');
        onLogin({
          username: signupData.username,
          contact: signupData.contact,
          contact_type: signupData.contact_type
        });
      } else {
        // New account created
        if (window.showWelcomeToast) window.showWelcomeToast('signup');
        setGenCredentials({ username: signupData.username, password: signupData.password });
        setView("credentials");
      }
    } catch {
      setError("Server error.");
    } finally {
      setLoading(false);
    }
  };

  // ── Forgot Password Logic ──────────────────────────────────────────────────
  const handleForgotIdSubmit = async (e) => {
    e.preventDefault();
    if (!forgotId) { setError("Enter username, email or phone."); return; }
    try {
      setLoading(true);
      setError("");
      const res = await fetch(`${API}/auth/forgot-password/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: forgotId }),
      });
      const data = await res.json();
      if (res.ok) {
        setForgotUsername(data.username);
        setView("forgot_otp");
        setOtp(["", "", "", "", "", ""]);
        if (data.dev_otp) setError(`📱 Dev mode — OTP: ${data.dev_otp}`);
      } else {
        setError(data.message);
      }
    } catch {
      setError("Server error.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotResetSubmit = async (e) => {
    e.preventDefault();
    const otpStr = otp.join("");
    if (otpStr.length !== 6) { setError("Enter the 6-digit OTP."); return; }
    if (newPwd.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (newPwd !== confirmPwd) { setError("Passwords do not match."); return; }

    try {
      setLoading(true);
      setError("");
      const res = await fetch(`${API}/auth/forgot-password/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: forgotUsername,
          otp: otpStr,
          new_password: newPwd
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Password reset successful! Please log in.");
        setView("main");
        setError("");
      } else {
        setError(data.message);
      }
    } catch {
      setError("Server error.");
    } finally {
      setLoading(false);
    }
  };

  // ── Copy helpers ───────────────────────────────────────────────────────────
  const copyText = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopied((prev) => ({ ...prev, [field]: true }));
    setTimeout(() => setCopied((prev) => ({ ...prev, [field]: false })), 1800);
  };

  const handleEnterApp = () => {
    if (!genCredentials) return;
    onLogin({
      username:     genCredentials.username,
      contact:      identifier,
      contact_type: idType,
    });
  };

  // ── Login submit ───────────────────────────────────────────────────────────
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginUsername || !loginPassword) { setError("Fill in both fields."); return; }

    try {
      setLoading(true);
      setError("");
      const res  = await fetch(`${API}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        if (window.showWelcomeToast) window.showWelcomeToast('login');
        onLogin({ username: data.username, contact: data.contact, contact_type: data.contact_type });
      } else {
        if (res.status === 404) {
          setError("User not found. Try signing up with Phone or Google below.");
        } else if (res.status === 401) {
          setError("Incorrect password. Please try again.");
        } else {
          setError(data.message || "Invalid credentials.");
        }
      }
    } catch {
      setError("Server error.");
    } finally {
      setLoading(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="login-split-page" style={{ display: "flex", minHeight: "100vh", background: "var(--bg-main)" }}>
      {/* ══ LEFT PANEL (STATS) ══ */}
      <div className="login-left-panel">
        <div className="watermark-rings">
          <div className="ring ring-1"></div>
          <div className="ring ring-2"></div>
          <div className="ring ring-3"></div>
        </div>
        
        <div className="login-stats-content">
          <div className="ls-card">
            <div className="ls-label">{heroStat.title1}</div>
            <div className="ls-val">{heroStat.val1}</div>
            <div className="ls-sub">{heroStat.sub1}</div>
          </div>
          
          <div className="ls-card">
            <div className="ls-label">{heroStat.title2}</div>
            <div className="ls-val">{heroStat.val2}</div>
            <div className="ls-sub">{heroStat.sub2}</div>
          </div>
          
          <div className="ls-footer">
            C R I C E L L A &nbsp;&nbsp;·&nbsp;&nbsp; L I V E &nbsp; S T A T S
          </div>
        </div>
      </div>

      {/* ══ RIGHT PANEL (FORM) ══ */}
      <div className="login-right-panel">
        <div className="login-form-wrapper">

          {/* MAIN VIEW */}
          {view === "main" && (
            <>
              <h2 className="login-title-new">SIGN_IN</h2>
              <p className="login-subtitle-new">Your cricket command center</p>

              {error && <div className="auth-error-new" style={{ color: error.includes("already exists") ? "#ffaa00" : undefined }}>{error}</div>}

              <form onSubmit={handleLoginSubmit} style={{ marginTop: "30px" }}>
                <div className="input-group-new">
                  <label>EMAIL / USERNAME / PHONE</label>
                  <input
                    type="text"
                    className="box-input"
                    placeholder="you@cricella.com or +1 234..."
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    required
                  />
                </div>
                
                <div className="input-group-new" style={{ position: "relative" }}>
                  <label>PASSWORD</label>
                  <input
                    type={showLoginPwd ? "text" : "password"}
                    className="box-input"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="pwd-toggle-new"
                    onClick={() => setShowLoginPwd((v) => !v)}
                  >
                    {showLoginPwd ? "🙈" : "👁️"}
                  </button>
                  <div style={{ textAlign: "right", marginTop: "8px" }}>
                    <span 
                      className="forgot-link-new" 
                      onClick={() => { setView("forgot_id"); setError(""); }}
                    >
                      Forgot?
                    </span>
                  </div>
                </div>

                <div style={{ textAlign: "center", margin: "15px 0" }}>
                  <span 
                    className="guest-link-new" 
                    onClick={() => onLogin({ username: "Guest", contact: "", contact_type: "guest" })}
                  >
                    Continue as Guest
                  </span>
                </div>

                <button type="submit" className="btn-access" disabled={loading}>
                  {loading ? "AUTHENTICATING..." : "LOGIN WITH PASSWORD →"}
                </button>
              </form>

              <div style={{ marginTop: "30px", textAlign: "center", color: "#888", fontSize: "14px" }}>
                <div style={{ marginBottom: "15px", letterSpacing: "1px" }}>— OR —</div>
                <button 
                  type="button" 
                  className="btn-access" 
                  style={{ background: "transparent", border: "1px solid #b026ff", color: "#b026ff" }}
                  onClick={() => { setView("phone"); setError(""); }}
                >
                  CONTINUE WITH MOBILE (OTP)
                </button>
              </div>
            </>
          )}

          {/* SIGNUP / PHONE */}
          {view === "phone" && (
            <>
              <button className="back-link-new" onClick={() => { setView("main"); setError(""); }}>← Back</button>
              <h2 className="login-title-new" style={{ marginTop: "20px" }}>MOBILE_ACCESS</h2>
              <p className="login-subtitle-new">Sign in or create account instantly</p>
              {error && <div className="auth-error-new">{error}</div>}

              <form onSubmit={handlePhoneSubmit} style={{ marginTop: "30px" }}>
                <div className="input-group-new">
                  <label>EMAIL OR PHONE</label>
                  <input
                    type="text"
                    className="box-input"
                    placeholder="+1 234 567 8900"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-access" disabled={loading}>
                  {loading ? "SENDING..." : "SEND CODE →"}
                </button>
              </form>
            </>
          )}

          {/* SIGNUP / OTP */}
          {view === "otp" && (
            <>
              <button className="back-link-new" onClick={() => { setView("phone"); setError(""); }}>← Back</button>
              <h2 className="login-title-new" style={{ marginTop: "20px" }}>VERIFY_OTP</h2>
              <p className="login-subtitle-new">Code sent to {identifier}</p>
              {error && <div className="auth-error-new">{error}</div>}
              
              <div className="otp-container-new" style={{ marginTop: "30px" }}>
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    type="text"
                    maxLength="1"
                    className="otp-box-new"
                    value={digit}
                    onChange={(e) => handleOtpChange(e.target, idx)}
                    onFocus={(e) => e.target.select()}
                  />
                ))}
              </div>
              <button className="btn-access" style={{ marginTop: "30px" }} onClick={handleVerifyOtp} disabled={loading}>
                {loading ? "VERIFYING..." : "VERIFY →"}
              </button>
            </>
          )}

          {/* CREDENTIALS */}
          {view === "credentials" && genCredentials && (
            <>
              <h2 className="login-title-new">SECURE_ACCESS</h2>
              <p className="login-subtitle-new">Your vault credentials</p>
              
              <div className="credential-card" style={{ marginTop: "30px" }}>
                <label>USERNAME</label>
                <div className="cred-val">
                  {genCredentials.username}
                  <button onClick={() => copyText(genCredentials.username, "user")}>
                    {copied.user ? "✓" : "Copy"}
                  </button>
                </div>
              </div>
              <div className="credential-card" style={{ marginTop: "15px" }}>
                <label>TEMPORARY PASSWORD</label>
                <div className="cred-val">
                  {genCredentials.password}
                  <button onClick={() => copyText(genCredentials.password, "pass")}>
                    {copied.pass ? "✓" : "Copy"}
                  </button>
                </div>
              </div>

              <button className="btn-access" style={{ marginTop: "30px" }} onClick={() => setView("main")}>
                PROCEED TO LOGIN →
              </button>
            </>
          )}

          {/* FORGOT PASSWORD LOGIC */}
          {view === "forgot_id" && (
            <>
              <button className="back-link-new" onClick={() => { setView("main"); setError(""); }}>← Back</button>
              <h2 className="login-title-new" style={{ marginTop: "20px" }}>RECOVER_ACCESS</h2>
              <p className="login-subtitle-new">Enter associated email or phone</p>
              {error && <div className="auth-error-new">{error}</div>}
              <form onSubmit={handleForgotIdSubmit} style={{ marginTop: "30px" }}>
                <div className="input-group-new">
                  <label>IDENTIFIER</label>
                  <input
                    type="text"
                    className="box-input"
                    value={forgotId}
                    onChange={(e) => setForgotId(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-access" disabled={loading}>
                  {loading ? "LOCATING..." : "FIND ACCOUNT →"}
                </button>
              </form>
            </>
          )}
          
          {view === "forgot_otp" && (
            <>
              <button className="back-link-new" onClick={() => { setView("forgot_id"); setError(""); }}>← Back</button>
              <h2 className="login-title-new" style={{ marginTop: "20px" }}>VERIFY_OWNER</h2>
              <p className="login-subtitle-new">Enter code sent to {forgotId}</p>
              {error && <div className="auth-error-new">{error}</div>}
              <div className="otp-container-new" style={{ marginTop: "30px" }}>
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    type="text"
                    maxLength="1"
                    className="otp-box-new"
                    value={digit}
                    onChange={(e) => handleOtpChange(e.target, idx)}
                    onFocus={(e) => e.target.select()}
                  />
                ))}
              </div>
              <button className="btn-access" style={{ marginTop: "30px" }} onClick={() => setView("forgot_reset")} disabled={otp.join("").length !== 6}>
                VERIFY →
              </button>
            </>
          )}

          {view === "forgot_reset" && (
            <>
              <button className="back-link-new" onClick={() => { setView("forgot_otp"); setError(""); }}>← Back</button>
              <h2 className="login-title-new" style={{ marginTop: "20px" }}>NEW_KEY</h2>
              <p className="login-subtitle-new">Set a secure password</p>
              {error && <div className="auth-error-new">{error}</div>}
              <form onSubmit={handleForgotResetSubmit} style={{ marginTop: "30px" }}>
                <div className="input-group-new">
                  <label>NEW PASSWORD</label>
                  <input
                    type={showNewPwd ? "text" : "password"}
                    className="box-input"
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    required
                  />
                </div>
                <div className="input-group-new">
                  <label>CONFIRM PASSWORD</label>
                  <input
                    type={showNewPwd ? "text" : "password"}
                    className="box-input"
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-access" disabled={loading}>
                  {loading ? "SECURING..." : "UPDATE & LOGIN →"}
                </button>
              </form>
            </>
          )}
        </div>
        <div style={{ textAlign: "center", marginTop: "20px", fontSize: "12px", color: "#888", letterSpacing: "1px" }}>
          Live Match Data Credits to Cricbuzz
        </div>
      </div>
    </div>
  );
}

export default Login;
