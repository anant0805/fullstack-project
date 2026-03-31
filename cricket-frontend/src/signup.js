import React, { useState } from "react";
import "./website.css";

function Signup() {

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSignup = (e) => {
    e.preventDefault();

    console.log("Signup Username:", username);
    console.log("Signup Password:", password);
  };

  return (
    <div>
      <div className="animated-bg"></div>

      <div className="login-container">
        <div className="login-box">
          <h2>SIGN UP</h2>

          {/* 🔥 Social Options */}
          <button className="social-btn google">
            Continue with Google
          </button>

          <button className="social-btn phone">
            Continue with Phone
          </button>

          <div className="divider">OR</div>

          {/* 🔥 Normal Signup */}
          <form onSubmit={handleSignup}>

            <div className="input-group">
              <input 
                type="text"
                placeholder="USERNAME"
                className="floaty-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <input 
                type="password"
                placeholder="PASSWORD"
                className="floaty-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button className="login-btn">SIGN UP</button>

          </form>

          <div className="signup-link">
            Already have an account? <a href="#">Login</a>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Signup;