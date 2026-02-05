import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../api";
//import { saveUser } from "../auth";


export default function Register() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [okMsg, setOkMsg] = useState("");

 


  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    setOkMsg("");

    // ✅ 1) Normalize inputs (this is the key fix)
    const emailNorm = email.trim().toLowerCase();
    const nameNorm = name.trim();
    const pass = password || "";


    // ✅ 2) Validation (ONLY here)
    if (!emailNorm) {
      setErr("Email is required.");
      return;
    }
    if (!emailNorm.endsWith("@qualitykiosk.com")) {
      setErr("Only @qualitykiosk.com emails allowed.");
      return;
    }
    if (!nameNorm) {
      setErr("Full Name is required.");
      return;
    }
    if (pass.length < 6) {
      setErr("Password must be at least 6 characters long.");
      return;
    }
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>_\-\\[\]\/~`+=;]/.test(pass);
    if (!hasSpecialChar) {
      setErr("Password must contain at least one special character.");
      return;
    }

    // ✅ 3) If validation passes, proceed to API
    setLoading(true);
    try {
      await registerUser({ email: emailNorm, name: nameNorm, password: pass });
      
      setOkMsg("✅ User  created successfully. Please login.");
      setEmail("");
      setName("");
      setPassword("");
      setTimeout(() => nav("/login"), 2000);

      // For MVP: after register, go to login (cleaner than direct /home)
      //nav("/login");
    } catch (e) {
      setErr(e.message || "Register failed");
    } finally {
      setLoading(false);
    }
  }

  function onClear() {
    setEmail("");
    setName("");
    setPassword("");
    setErr("");
    setOkMsg("");
  }
 //nav("/login", { replace: true, state: { cleared: true } });
  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h2 style={styles.title}>Register</h2>
        <p style={styles.sub}>Only @qualitykiosk.com emails allowed</p>

        {err ? <div style={styles.error}>{err}</div> : null}
        {okMsg ? <div style={styles.success}>{okMsg}</div> : null}

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 10 }}>
          <input
            style={styles.input}
            placeholder="Email (name@qualitykiosk.com)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            style={styles.input}
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
          <input
            style={styles.input}
            placeholder="Password (min 6 + special char)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete="new-password"
          />

          <button style={styles.primaryBtn} disabled={loading} type="submit">
            {loading ? "Creating..." : "Create Account"}
          </button>

          <div style={{ display: "flex", gap: 10 }}>
            <button style={styles.secondaryBtn} type="button" onClick={onClear} disabled={loading}>
              Clear
            </button>
            <Link to="/login" style={styles.linkBtn}>
              Back to Login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    background: "#0b0b0b",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    background: "#111",
    border: "1px solid #222",
    borderRadius: 12,
    padding: 20,
    color: "#fff",
  },
  title: { margin: 0, marginBottom: 6 },
  sub: { marginTop: 0, color: "#aaa", fontSize: 13 },
  input: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #2a2a2a",
    background: "#0d0d0d",
    color: "#fff",
    outline: "none",
  },
  primaryBtn: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #2b5cff",
    background: "#2b5cff",
    color: "#fff",
    cursor: "pointer",
  },
  secondaryBtn: {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #333",
    background: "#1a1a1a",
    color: "#fff",
    cursor: "pointer",
    textAlign: "center",
  },
  linkBtn: {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #333",
    background: "#1a1a1a",
    color: "#fff",
    textDecoration: "none",
    display: "grid",
    placeItems: "center",
  },
  error: {
    background: "#2a0f0f",
    border: "1px solid #5a1f1f",
    color: "#ffb3b3",
    padding: "8px 10px",
    borderRadius: 10,
    marginBottom: 10,
    fontSize: 13,
  },
  success: {
  background: "#0f2a16",
  border: "1px solid #1f5a2c",
  color: "#b6f7c1",
  padding: "8px 10px",
  borderRadius: 10,
  marginBottom: 10,
  fontSize: 13,
},
};
