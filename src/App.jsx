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

function isLoggedIn() {
  try {
    const user = JSON.parse(
      localStorage.getItem("lifelink_user")
    );

    return Boolean(user?.name);

  } catch {
    return false;
  }
}

function ProtectedRoute({ children }) {
  useLocation();

  return isLoggedIn()
    ? children
    : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  useLocation();

  return isLoggedIn()
    ? <Navigate to="/dashboard" replace />
    : children;
}

function App() {
  return (
    <BrowserRouter>

      <Navbar />

      <main className="main-content">

        <Routes>

          {/* HOMEPAGE */}

          <Route
            path="/"
            element={
              <PublicRoute>
                <Home />
              </PublicRoute>
            }
          />

          {/* LOGIN */}

          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          {/* REGISTRATION */}

          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />

          {/* DASHBOARD */}

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* INCIDENT */}

          <Route
            path="/incident"
            element={
              <ProtectedRoute>
                <Incident />
              </ProtectedRoute>
            }
          />

          {/* TRACKING */}

          <Route
            path="/tracking"
            element={
              <ProtectedRoute>
                <Tracking />
              </ProtectedRoute>
            }
          />

          {/* AI ASSISTANT */}

          <Route
            path="/ai-assistant"
            element={
              <ProtectedRoute>
                <AIAssistant />
              </ProtectedRoute>
            }
          />

          {/* BYSTANDER - PUBLIC ACCESS */}

          <Route
            path="/bystander"
            element={<Bystander />}
          />

          {/* UNKNOWN ROUTES */}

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