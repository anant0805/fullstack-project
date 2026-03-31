import React, { useState } from "react";
import "./website.css";

function Login() {

  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
  e.preventDefault();

  const url = isSignup 
    ? "http://127.0.0.1:5000/signup"
    : "http://127.0.0.1:5000/login";

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        password,
      }),
    });

    const data = await res.json();

    if (res.status === 200) {
      alert("✅ " + data.message);
    } else {
      alert("❌ " + data.message);
    }

  } catch (err) {
    console.error(err);
    alert("Server error");
  }
};

  return (
    <div>
      <div className="animated-bg"></div>

      <div className="login-container">
        <div className="login-box">

          {/* 🔥 Heading change */}
          <h2>{isSignup ? "SIGN UP" : "LOGIN"}</h2>

          {/* 🔥 Signup extra options */}
          {isSignup && (
            <>
              <button className="social-btn google">
                Continue with Google
              </button>

              <button className="social-btn phone">
                Continue with Phone
              </button>

              <div className="divider">OR</div>
            </>
          )}

          {/* 🔥 Form */}
          <form onSubmit={handleSubmit}>

            <div className="input-group">
              <input 
                type="text"
                className="floaty-input"
                placeholder="USERNAME"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <input 
                type="password"
                className="floaty-input"
                placeholder="PASSWORD"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button className="login-btn">
              {isSignup ? "SIGN UP" : "LOGIN"}
            </button>

          </form>

          {/* 🔥 Toggle link */}
          <div className="signup-link">
            {isSignup ? (
              <>
                Already have an account?{" "}
                <span onClick={() => setIsSignup(false)}>Login</span>
              </>
            ) : (
              <>
                New User?{" "}
                <span onClick={() => setIsSignup(true)}>Sign up</span>
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

export default Login;