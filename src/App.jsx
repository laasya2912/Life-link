import { useEffect, useState } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation
} from "react-router-dom";

import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Incident from "./pages/Incident";
import Tracking from "./pages/Tracking";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Bystander from "./pages/Bystander";
import AIAssistant from "./pages/AIAssistant";

import {
  getToken,
  getCurrentUser,
  saveSession,
  logout
} from "./services/api";


function useSession() {

  const location = useLocation();

  const token = getToken();

  const [session, setSession] = useState({
    token: null,
    status: "checking"
  });

  const [retry, setRetry] = useState(0);

  useEffect(() => {

    let active = true;

    async function verifySession() {

      if (!token) {

        setSession({
          token: null,
          status: "unauthenticated"
        });

        return;
      }

      setSession({
        token,
        status: "checking"
      });

      try {

        const user = await getCurrentUser();

        if (!active || getToken() !== token) return;

        saveSession({
          access_token: token,
          user
        });

        setSession({
          token,
          status: "authenticated"
        });

      } catch (error) {

        if (!active) return;

        setSession({
          token,
          status: getToken()
            ? "error"
            : "unauthenticated"
        });

      }
    }

    verifySession();

    return () => {
      active = false;
    };

  }, [token, location.pathname, retry]);

  return {
    status: !token
      ? "unauthenticated"
      : session.token !== token
        ? "checking"
        : session.status,

    retry: () => setRetry(value => value + 1)
  };
}


function SessionMessage({ session }) {

  if (session.status === "error") {

    return (
      <div style={{ padding: "40px", textAlign: "center" }}>

        <h3>Unable to verify your session.</h3>

        <p>Check whether the backend is running.</p>

        <button onClick={session.retry}>
          Try Again
        </button>

        <button onClick={() => {
          logout();
          window.location.replace("/login");
        }}>
          Logout
        </button>

      </div>
    );
  }

  return (
    <div style={{ padding: "40px", textAlign: "center" }}>
      Verifying your session...
    </div>
  );
}


function ProtectedRoute({ children }) {

  const session = useSession();

  if (session.status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  if (session.status !== "authenticated") {
    return <SessionMessage session={session} />;
  }

  return children;
}


function PublicRoute({ children }) {

  const session = useSession();

  if (session.status === "authenticated") {
    return <Navigate to="/dashboard" replace />;
  }

  if (session.status !== "unauthenticated") {
    return <SessionMessage session={session} />;
  }

  return children;
}


function App() {

  return (

    <BrowserRouter>

      <Navbar />

      <main className="main-content">

        <Routes>

          <Route
            path="/"
            element={
              <PublicRoute>
                <Home />
              </PublicRoute>
            }
          />

          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/incident"
            element={
              <ProtectedRoute>
                <Incident />
              </ProtectedRoute>
            }
          />

          <Route
            path="/tracking"
            element={
              <ProtectedRoute>
                <Tracking />
              </ProtectedRoute>
            }
          />

          <Route
            path="/ai-assistant"
            element={
              <ProtectedRoute>
                <AIAssistant />
              </ProtectedRoute>
            }
          />

          <Route
            path="/bystander"
            element={<Bystander />}
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>

      </main>

    </BrowserRouter>
  );
}

export default App;