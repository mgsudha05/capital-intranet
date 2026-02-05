import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import qkLogo from "../assets/qk-logo.jpg";
import { useEffect } from "react";
import { loginUser } from "../api";


export default function Login() {
  const nav = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");


  const canSubmit = useMemo(() => {
    return email.trim().length > 0 && password.trim().length > 0 && !busy;
  }, [email, password, busy]);


  useEffect(() => {
  setEmail("");
  setPassword("");
  setError("");
}, []);

  const onClear = () => {
    setEmail("");
    setPassword("");
    setError("");
  };

  const onLogin = async (e) => {
    e.preventDefault();
    setError("");
   const emailNorm = email.trim().toLowerCase();


    if (!emailNorm|| !password.trim()) {
      setError("Please enter email and password.");
      return;
    }

    try {
    setBusy(true);

    const data = await loginUser({
      email: emailNorm,
      password: password,
    });

    // SINGLE SOURCE OF TRUTH
    localStorage.setItem("intranet_user", JSON.stringify(data.user));
    localStorage.setItem("token", "demo-token");

    //nav("/home");
    nav("/app");
  } catch (err) {
    setError(err.message || "Login failed.");
  } finally {
    setBusy(false);
  }
};

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logoWrap}>
            <img src={qkLogo} alt="QK" style={styles.logo} />
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={styles.title}>QK Capital Market Intranet</div>
            <div style={styles.subTitle}>Secure access to internal tools & documents</div>
          </div>
        </div>

        <div style={styles.sectionTitle}>Login</div>

        {error ? <div style={styles.error}>{error}</div> : null}

     
          <form onSubmit={onLogin} autoComplete="off" style={{ display: "grid", gap: 10 }}>

          <label style={styles.label}>Email</label>
          <input
            style={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g., name@qualitykiosk.com"
            autoComplete="username"
            autoFocus
          />

          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />

          <button type="submit" disabled={!canSubmit} style={btnPrimary(canSubmit)}>
            {busy ? "Signing in..." : "Login"}
          </button>

          <div style={styles.actionsRow}>
            <button type="button" onClick={onClear} style={styles.btn} disabled={busy}>
              Clear
            </button>

            <Link to="/register" style={styles.btnGhost}>
              Register
            </Link>
          </div>

          <div style={styles.footer}>© {new Date().getFullYear()} QualityKiosk</div>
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
    padding: 24,
    background: "linear-gradient(135deg, #0b1220 0%, #111827 55%, #0b1220 100%)",
  },
  card: {
    width: "100%",
    maxWidth: 520,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 16,
    padding: 22,
    boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
    backdropFilter: "blur(10px)",
    color: "#e5e7eb",
  },

  header: {
    display: "flex",
    gap: 12,
    alignItems: "center",
    marginBottom: 14,
  },

  // ✅ keeps logo small and aligned, never “huge”
  logoWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    display: "grid",
    placeItems: "center",
    flex: "0 0 auto",
  },
  logo: {
    width: 28,
    height: 28,
    objectFit: "contain",
    display: "block",
  },

  title: { fontSize: 18, fontWeight: 800, lineHeight: 1.2, letterSpacing: 0.2 },
  subTitle: { fontSize: 12.5, opacity: 0.82, marginTop: 4 },

  sectionTitle: { marginTop: 10, marginBottom: 6, fontSize: 14, fontWeight: 700, opacity: 0.95 },

  label: { display: "block", fontSize: 12.5, marginTop: 8, marginBottom: 4, opacity: 0.9 },
  input: {
    width: "100%",
    padding: "11px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.16)",
    background: "rgba(0,0,0,0.25)",
    color: "#e5e7eb",
    outline: "none",
  },

  error: {
    marginTop: 6,
    marginBottom: 6,
    padding: "10px 12px",
    borderRadius: 12,
    background: "rgba(239, 68, 68, 0.15)",
    border: "1px solid rgba(239, 68, 68, 0.35)",
    color: "#fecaca",
    fontSize: 13,
  },

  actionsRow: { display: "flex", gap: 10, marginTop: 8 },
  btn: {
    padding: "11px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.18)",
    background: "rgba(255,255,255,0.08)",
    color: "#e5e7eb",
    cursor: "pointer",
    flex: 1,
    textAlign: "center",
  },
  btnGhost: {
    padding: "11px 12px",
    borderRadius: 12,
    border: "1px dashed rgba(255,255,255,0.25)",
    background: "transparent",
    color: "#e5e7eb",
    cursor: "pointer",
    flex: 1,
    textAlign: "center",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  },

  footer: { marginTop: 14, fontSize: 12, opacity: 0.7, textAlign: "center" },
};

function btnPrimary(enabled) {
  return {
    padding: "11px 12px",
    borderRadius: 12,
    border: "1px solid rgba(59,130,246,0.55)",
    background: enabled ? "rgba(59,130,246,0.9)" : "rgba(59,130,246,0.35)",
    color: "#0b1220",
    cursor: enabled ? "pointer" : "not-allowed",
    fontWeight: 800,
    marginTop: 10,
  };
}
