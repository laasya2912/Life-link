import {
  NavLink,
  Link,
  useNavigate,
  useLocation
} from "react-router-dom";

import {
  HeartPulse,
  Home,
  LayoutDashboard,
  Activity,
  MapPin,
  UserRound,
  LogOut,
  Siren,
  Brain
} from "lucide-react";

import {
  getToken,
  logout
} from "../services/api";


function Navbar() {

  const navigate = useNavigate();

  useLocation();

  let user = null;

  try {

    if (getToken()) {

      user = JSON.parse(
        localStorage.getItem("lifelink_user")
      );

    }

  } catch {

    user = null;

  }


  function handleLogout() {

    logout();

    localStorage.removeItem("lifelink_incident");

    localStorage.removeItem("lifelink_victim_status");

    navigate("/login", {
      replace: true
    });
  }


  return (

    <nav className="navbar">

      <Link
        to={user ? "/dashboard" : "/"}
        className="navbar-logo"
      >

        <HeartPulse size={28} />

        <span>LIFELINK AI</span>

      </Link>

      <div className="navbar-links">

        {!user && (

          <NavLink
            to="/"
            end
            className="nav-link"
          >
            <Home size={18} />
            Home
          </NavLink>

        )}

        {user && (

          <>

            <NavLink
              to="/dashboard"
              className="nav-link"
            >
              <LayoutDashboard size={18} />
              Dashboard
            </NavLink>

            <NavLink
              to="/incident"
              className="nav-link"
            >
              <Activity size={18} />
              Incident
            </NavLink>

            <NavLink
              to="/tracking"
              className="nav-link"
            >
              <MapPin size={18} />
              Tracking
            </NavLink>

            <NavLink
              to="/ai-assistant"
              className="nav-link"
            >
              <Brain size={18} />
              AI Assistant
            </NavLink>

          </>

        )}

        <NavLink
          to="/bystander"
          className="ll-nav-emergency"
        >
          <Siren size={18} />
          Report Emergency
        </NavLink>

        {user ? (

          <div className="ll-navbar-user">

            <div className="ll-user-avatar">
              <UserRound size={20} />
            </div>

            <span className="ll-user-name">
              {user.full_name || user.name}
            </span>

            <button
              className="ll-logout-button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={19} />
            </button>

          </div>

        ) : (

          <>

            <NavLink
              to="/login"
              className="nav-link"
            >
              <UserRound size={18} />
              Login
            </NavLink>

            <Link
              to="/register"
              className="ll-nav-register"
            >
              Register
            </Link>

          </>

        )}

      </div>

    </nav>
  );
}

export default Navbar;