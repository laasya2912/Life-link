import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  HeartPulse,
  User,
  Phone,
  ArrowRight
} from "lucide-react";

import "./Auth.css";

function Login() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  function handleLogin(e) {
    e.preventDefault();

    if (!name.trim() || !/^[0-9]{10}$/.test(phone)) {
      return;
    }

    localStorage.setItem(
      "lifelink_user",
      JSON.stringify({
        name: name.trim()
      })
    );

    navigate("/dashboard", { replace: true });
  }

  return (
    <div className="ll-auth-page">

      <div className="ll-auth-card">

        <div className="ll-auth-logo">
          <HeartPulse size={42} />
          <h1>LifeLink AI</h1>
        </div>

        <h2>Welcome back</h2>

        <p className="ll-auth-description">
          Access your personal safety dashboard.
        </p>

        <p className="ll-auth-description">
          Demo access — use fictional details.
        </p>

        <form onSubmit={handleLogin}>

          <label htmlFor="login-name">Full Name</label>

          <div className="ll-auth-input">

            <User size={20} />

            <input
              id="login-name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

          </div>

          <label htmlFor="login-phone">Mobile Number</label>

          <div className="ll-auth-input">

            <Phone size={20} />

            <span>+91</span>

            <input
              id="login-phone"
              type="tel"
              placeholder="Enter mobile number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={10}
              pattern="[0-9]{10}"
              required
            />

          </div>

          <button
            className="ll-auth-button"
            type="submit"
          >
            Login
            <ArrowRight size={19} />
          </button>

        </form>

        <div className="ll-auth-footer">

          New to LifeLink?

          <Link to="/register">
            Create Account
          </Link>

        </div>

      </div>

    </div>
  );
}

export default Login;