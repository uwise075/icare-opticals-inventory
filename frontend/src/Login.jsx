import { useState } from "react";
import api from "./api";

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("login/", {
        username,
        password,
      });

      onLogin(response.data);
    } catch (err) {
      console.error(
        "Login error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Login failed. Check username, password or server connection."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <form onSubmit={handleLogin} style={styles.card}>

        <img
  src="/icare-logo.webp"
  alt="I Care Opticals"
  style={styles.logo}
/>

        <p style={styles.subtitle}>
          Inventory Management System
        </p>

        <label>Username</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Enter username"
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          required
        />

        {error && (
          <p style={styles.error}>{error}</p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#eef2f7",
  },

  card: {
    width: "350px",
    maxWidth: "90%",
    padding: "30px",
    background: "white",
    borderRadius: "12px",
    boxShadow: "0 4px 20px #0001",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },

  logo: {
    width: "100%",
    maxWidth: "250px",
    height: "auto",
    alignSelf: "center",
    borderRadius: "12px",
    objectFit: "contain",
  },

  subtitle: {
    textAlign: "center",
    color: "#64748b",
    fontSize: "14px",
    marginBottom: "15px",
  },

  error: {
    color: "red",
  },
};

export default Login;