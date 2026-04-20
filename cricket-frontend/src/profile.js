import React, { useState } from "react";
import ProfileDropdown from "./ProfileDropdown";
import "./website.css";

const API = "http://127.0.0.1:5000";

function Profile({ currentUser, onLogout, setPage, onUsernameChange }) {
  // ── Username change state ──────────────────────────────────────────────────
  const [newUsername, setNewUsername] = useState("");
  const [usernameMsg, setUsernameMsg] = useState(null); // { type: "ok"|"err", text }
  const [usernameLoading, setUsernameLoading] = useState(false);

  // ── Password change state ──────────────────────────────────────────────────
  // steps: "idle" | "choose-method" | "otp" | "new-password" | "done"
  const [pwdStep, setPwdStep] = useState("idle");
  const [pwdOtpMethod, setPwdOtpMethod] = useState(null); // "email" | "phone"
  const [pwdOtp, setPwdOtp] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState(null);
  const [pwdLoading, setPwdLoading] = useState(false);

  // ── OTP helpers ────────────────────────────────────────────────────────────
  const handleOtpChange = (el, idx) => {
    if (isNaN(el.value)) return;
    const next = [...pwdOtp];
    next[idx] = el.value;
    setPwdOtp(next);
    if (el.nextSibling && el.value !== "") el.nextSibling.focus();
  };
  const handleOtpBackspace = (e, idx) => {
    if (e.key === "Backspace" && !pwdOtp[idx] && e.target.previousSibling)
      e.target.previousSibling.focus();
  };

  // ── Change username ────────────────────────────────────────────────────────
  const handleUsernameSubmit = async (e) => {
    e.preventDefault();
    if (!newUsername.trim()) return;
    setUsernameLoading(true);
    setUsernameMsg(null);
    try {
      const res  = await fetch(`${API}/profile/update-username`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username:     currentUser.username,
          new_username: newUsername.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onUsernameChange(newUsername.trim());
        setUsernameMsg({ type: "ok", text: `✅ Username changed to "${newUsername.trim()}"` });
        setNewUsername("");
      } else {
        setUsernameMsg({ type: "err", text: `❌ ${data.message}` });
      }
    } catch {
      setUsernameMsg({ type: "err", text: "❌ Server error." });
    } finally {
      setUsernameLoading(false);
    }
  };

  // ── Change password: step 1 – request OTP ─────────────────────────────────
  const handleSendPasswordOtp = async (method) => {
    setPwdOtpMethod(method);
    setPwdLoading(true);
    setPwdMsg(null);
    setPwdOtp(["", "", "", "", "", ""]);
    try {
      const res  = await fetch(`${API}/profile/send-change-password-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: currentUser.username, via: method }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwdStep("otp");
        if (data.dev_otp) setPwdMsg({ type: "info", text: `📱 Dev OTP: ${data.dev_otp}` });
        else setPwdMsg({ type: "info", text: data.message });
      } else {
        setPwdMsg({ type: "err", text: `❌ ${data.message}` });
      }
    } catch {
      setPwdMsg({ type: "err", text: "❌ Server error." });
    } finally {
      setPwdLoading(false);
    }
  };

  // ── Change password: step 2 – verify OTP ──────────────────────────────────
  const handleVerifyPwdOtp = async (e) => {
    e.preventDefault();
    const otpStr = pwdOtp.join("");
    if (otpStr.length !== 6) { setPwdMsg({ type: "err", text: "Enter the full 6-digit OTP." }); return; }
    setPwdLoading(true);
    setPwdMsg(null);
    try {
      const res  = await fetch(`${API}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: `pwd_change:${currentUser.username}`,
          otp: otpStr,
          keep: true
        }),
      });
      const data = await res.json();
      
      if (!res.ok) {
        setPwdMsg({ type: "err", text: `❌ ${data.message}` });
        return;
      }

      setPwdStep("new-password");
      setPwdMsg(null);
    } catch {
      setPwdMsg({ type: "err", text: "❌ Server error." });
    } finally {
      setPwdLoading(false);
    }
  };

  // ── Change password: step 3 – save new password ────────────────────────────
  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setPwdMsg({ type: "err", text: "Password must be at least 6 characters." }); return;
    }
    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: "err", text: "Passwords don't match." }); return;
    }
    setPwdLoading(true);
    setPwdMsg(null);
    try {
      const res  = await fetch(`${API}/profile/verify-and-change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username:     currentUser.username,
          otp:          pwdOtp.join(""),
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwdStep("done");
        setPwdMsg({ type: "ok", text: "✅ Password changed successfully!" });
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPwdMsg({ type: "err", text: `❌ ${data.message}` });
        // If OTP was wrong/expired, go back to method selection
        if (data.message?.toLowerCase().includes("otp")) {
          setPwdStep("choose-method");
        }
      }
    } catch {
      setPwdMsg({ type: "err", text: "❌ Server error." });
    } finally {
      setPwdLoading(false);
    }
  };

  const resetPwdFlow = () => {
    setPwdStep("idle");
    setPwdMsg(null);
    setPwdOtp(["", "", "", "", "", ""]);
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="profile-page-wrap">
      <div className="animated-bg" />

      {/* Top bar */}
      <div className="profile-topbar">
        <button className="back-link-topbar" onClick={() => setPage("live")}>
          ← Back
        </button>
        <h1 className="profile-page-title">My Profile</h1>
        <ProfileDropdown
          currentUser={currentUser}
          onLogout={onLogout}
          setPage={setPage}
        />
      </div>

      <div className="profile-content">

        {/* ── Avatar card ── */}
        <div className="profile-avatar-card">
          <div className="profile-big-avatar">
            {currentUser?.username?.slice(0, 2).toUpperCase()}
          </div>
          <div className="profile-username-display">{currentUser?.username}</div>
          <div className="profile-contact-display">
            {currentUser?.contact_type === "email" ? "📧" : "📱"} {currentUser?.contact}
          </div>
        </div>

        {/* ── Change Username ── */}
        <div className="profile-card">
          <h3 className="profile-card-title">✏️ Change Username</h3>
          <form onSubmit={handleUsernameSubmit} className="profile-form">
            <div className="input-group">
              <input
                type="text"
                className="floaty-input"
                placeholder={`New username (current: ${currentUser?.username})`}
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                minLength={3}
                required
              />
            </div>
            {usernameMsg && (
              <div className={`profile-msg ${usernameMsg.type}`}>{usernameMsg.text}</div>
            )}
            <button className="profile-action-btn" type="submit" disabled={usernameLoading}>
              {usernameLoading ? "Saving..." : "Save Username"}
            </button>
          </form>
        </div>

        {/* ── Change Password ── */}
        <div className="profile-card">
          <h3 className="profile-card-title">🔒 Change Password</h3>

          {pwdStep === "idle" && (
            <>
              <p className="profile-card-desc">
                For security, we'll verify your identity with an OTP before letting you change your password.
              </p>
              {pwdMsg && <div className={`profile-msg ${pwdMsg.type}`}>{pwdMsg.text}</div>}
              <button
                className="profile-action-btn"
                onClick={() => { setPwdStep("choose-method"); setPwdMsg(null); }}
              >
                Change Password
              </button>
            </>
          )}

          {pwdStep === "choose-method" && (
            <>
              <p className="profile-card-desc">How would you like to receive your OTP?</p>
              {pwdMsg && <div className={`profile-msg ${pwdMsg.type}`}>{pwdMsg.text}</div>}
              <div className="otp-method-btns">
                <button
                  className="otp-method-btn"
                  onClick={() => handleSendPasswordOtp("email")}
                  disabled={pwdLoading || currentUser?.contact_type !== "email"}
                  title={currentUser?.contact_type !== "email" ? "You signed up with phone" : ""}
                >
                  📧 Email OTP
                  {currentUser?.contact_type === "email" && (
                    <span className="method-contact">{currentUser.contact}</span>
                  )}
                </button>
                <button
                  className="otp-method-btn"
                  onClick={() => handleSendPasswordOtp("phone")}
                  disabled={pwdLoading || currentUser?.contact_type !== "phone"}
                  title={currentUser?.contact_type !== "phone" ? "You signed up with email" : ""}
                >
                  📱 Phone OTP
                  {currentUser?.contact_type === "phone" && (
                    <span className="method-contact">{currentUser.contact}</span>
                  )}
                </button>
              </div>
              <button className="back-link" onClick={resetPwdFlow} style={{ marginTop: "12px" }}>
                Cancel
              </button>
            </>
          )}

          {pwdStep === "otp" && (
            <>
              <p className="profile-card-desc">
                Enter the 6-digit OTP sent to <strong>{currentUser?.contact}</strong>
              </p>
              {pwdMsg && <div className={`profile-msg ${pwdMsg.type}`}>{pwdMsg.text}</div>}
              <form onSubmit={handleVerifyPwdOtp}>
                <div className="otp-container">
                  {pwdOtp.map((d, i) => (
                    <input
                      key={i}
                      className="otp-field"
                      type="text"
                      maxLength="1"
                      value={d}
                      onChange={(e) => handleOtpChange(e.target, i)}
                      onKeyDown={(e) => handleOtpBackspace(e, i)}
                      onFocus={(e) => e.target.select()}
                      autoFocus={i === 0}
                    />
                  ))}
                </div>
                <button className="profile-action-btn" type="submit" disabled={pwdLoading}>
                  {pwdLoading ? "Verifying..." : "Verify OTP"}
                </button>
              </form>
              <button className="back-link" onClick={resetPwdFlow}>Cancel</button>
            </>
          )}

          {pwdStep === "new-password" && (
            <>
              <p className="profile-card-desc">OTP verified! Enter your new password.</p>
              {pwdMsg && <div className={`profile-msg ${pwdMsg.type}`}>{pwdMsg.text}</div>}
              <form onSubmit={handleSavePassword} className="profile-form">
                <div className="input-group" style={{ position: "relative" }}>
                  <input
                    type={showNewPwd ? "text" : "password"}
                    className="floaty-input"
                    placeholder="NEW PASSWORD"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={6}
                    required
                    autoFocus
                  />
                  <button type="button" className="pwd-toggle" onClick={() => setShowNewPwd(v => !v)}>
                    {showNewPwd ? "🙈" : "👁️"}
                  </button>
                </div>
                <div className="input-group" style={{ position: "relative" }}>
                  <input
                    type={showConfirmPwd ? "text" : "password"}
                    className="floaty-input"
                    placeholder="CONFIRM PASSWORD"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <button type="button" className="pwd-toggle" onClick={() => setShowConfirmPwd(v => !v)}>
                    {showConfirmPwd ? "🙈" : "👁️"}
                  </button>
                </div>
                <button className="profile-action-btn" type="submit" disabled={pwdLoading}>
                  {pwdLoading ? "Saving..." : "Save Password"}
                </button>
              </form>
              <button className="back-link" onClick={resetPwdFlow}>Cancel</button>
            </>
          )}

          {pwdStep === "done" && (
            <>
              {pwdMsg && <div className={`profile-msg ${pwdMsg.type}`}>{pwdMsg.text}</div>}
              <button className="profile-action-btn" onClick={resetPwdFlow}>
                Done
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
}

export default Profile;
