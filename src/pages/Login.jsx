import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  HeartPulse,
  Phone,
  Lock,
  ArrowRight,
  Eye,
  EyeOff
} from "lucide-react";

import {
  loginUser,
  saveSession
} from "../services/api";

import "./Auth.css";


function Login() {

  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);


  async function handleLogin(e) {

    e.preventDefault();

    setMessage("");

    if (!/^[6-9][0-9]{9}$/.test(phone)) {
      setMessage("Enter a valid mobile number.");
      return;
    }

    setLoading(true);

    try {

      const data = await loginUser(
        `+91${phone}`,
        password
      );

      saveSession(data);

      navigate("/dashboard", {
        replace: true
      });

    } catch (error) {

      setMessage(error.message);

    } finally {

      setLoading(false);

    }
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

          <label htmlFor="login-phone">
            Mobile Number
          </label>

          <div className="ll-auth-input">

            <Phone size={20} />

            <span>+91</span>

            <input
              id="login-phone"
              type="tel"
              placeholder="Enter mobile number"
              value={phone}
              onChange={(e) =>
                setPhone(
                  e.target.value.replace(/\D/g, "")
                )
              }
              maxLength={10}
              pattern="[6-9][0-9]{9}"
              autoComplete="tel-national"
              required
            />

          </div>

          <label htmlFor="login-password">
            Password
          </label>

          <div className="ll-auth-input">

            <Lock size={20} />

            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
              onClick={() =>
                setShowPassword(!showPassword)
              }
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center"
              }}
            >

              {showPassword
                ? <EyeOff size={20} />
                : <Eye size={20} />
              }

            </button>

          </div>

          {message && (

            <p
              className="ll-auth-message"
              role="alert"
              style={{ color: "#dc2626" }}
            >
              {message}
            </p>

          )}

          <button
            className="ll-auth-button"
            type="submit"
            disabled={loading}
          >

            {loading ? "Logging in..." : "Login"}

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