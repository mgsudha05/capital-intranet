import { useNavigate } from "react-router-dom";
import { getUser, logout } from "../auth";

export default function Home() {
  const nav = useNavigate();
  const user = getUser();

  function onLogout() {
    logout();
    nav("/login");
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={{ margin: 0 }}>Home</h2>
        <p style={{ color: "#aaa" }}>
          Logged in as <b>{user?.name}</b> ({user?.email}) | Role: <b>{user?.role}</b>
        </p>

        <button style={styles.primaryBtn} onClick={onLogout}>
          Logout
        </button>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#0b0b0b", padding: 16, color: "#fff" },
  card: {
    maxWidth: 700,
    margin: "20px auto",
    background: "#111",
    border: "1px solid #222",
    borderRadius: 12,
    padding: 20,
  },
  primaryBtn: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #333",
    background: "#1a1a1a",
    color: "#fff",
    cursor: "pointer",
  },
};

