import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getUser, logout } from "../auth";
import Documents from "./Documents"; // adjust path 
import Organization from "./Organization";
import OrgChart from "./OrgChart";
import Calendar from "./Calendar";

//

// ✅ Put your AlphaVantage key here (free key)
const ALPHA_KEY = "RXVQ4QHYWCUWKV0S";

// Auto refresh interval (ms) — keep >= 60s to avoid rate limits
const REFRESH_MS = 60_000;

// ---- Mini chart (sparkline) helper (no libs) ----
function Sparkline({ data = [], width = 120, height = 36 }) {
  if (!data || data.length < 2) {
    return <div style={{ fontSize: 12, color: "#64748b" }}>No chart</div>;
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * (width - 2) + 1;
      const y = height - ((v - min) / range) * (height - 2) - 1;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        style={{ color: "#2563eb" }}
      />
    </svg>
  );
}

// Simple icons (no extra libs)
const Icon = ({ name }) => {
  const common = { width: 18, height: 18, fill: "none", stroke: "currentColor", strokeWidth: 2 };
  switch (name) {
    case "menu":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );
    case "close":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M6 6l12 12M18 6l-12 12" />
        </svg>
      );
    case "dash":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M4 19V5M8 19V9M12 19V12M16 19V7M20 19V10" />
        </svg>
      );
    case "bell":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M18 8a6 6 0 10-12 0c0 7-3 7-3 7h18s-3 0-3-7" />
          <path d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>
      );
    case "doc":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <path d="M14 2v6h6" />
        </svg>
      );
    case "users":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
          <path d="M9 11a4 4 0 100-8 4 4 0 000 8z" />
          <path d="M23 21v-2a4 4 0 00-3-3.87" />
          <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
      );
    case "cal":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M3 4h18v18H3z" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "search":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
      );
    default:
      return null;
  }
};

export default function IntranetApp() {
  const nav = useNavigate();
  const user = getUser();

  useEffect(() => {
    if (!user) nav("/login");
  }, [user, nav]);

  if (!user) return null;

  const [active, setActive] = useState("Dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [q, setQ] = useState("");

  // ✅ Market API states
  const [globalMarkets, setGlobalMarkets] = useState(null);
  const [indiaMarkets, setIndiaMarkets] = useState(null);

  // mini chart series
  const [globalSeries, setGlobalSeries] = useState({}); // { SPY: [..], DIA: [..] }
  const [indiaSeries, setIndiaSeries] = useState({});  // { INDA: [..], INDY: [..] }

  // NSE sectoral (optional via backend proxy)
  const [nseSectoral, setNseSectoral] = useState(null);

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const initials = useMemo(() => {
    const n = (user?.name || user?.email || "U").trim();
    const parts = n.split(/[.\s@_]+/).filter(Boolean);
    const a = parts[0]?.[0] || "U";
    const b = parts[1]?.[0] || "";
    return (a + b).toUpperCase();
  }, [user]);

  const getContentBg = () => {
    switch (active) {
      case "News & Updates":
        return "#b68df0";
      case "Documents":
        return "#72e996";
      case "Team Directory":
        return "#ee9c38";
      case "Calendar":
        return "#a764b6";
      case "Global Markets":
        return "#eef2ff";
      case "India Markets":
        return "#ecfeff";
      default:
        return "#f5f7fb";
    }
  };

  const menu = [
    { key: "Dashboard", icon: "dash" },
    { key: "News & Updates", icon: "bell" },
    { key: "Documents", icon: "doc" },
    { key: "Team Directory", icon: "users" },
    { key: "Calendar", icon: "cal" },


  ];

  // Sample data
  const announcements = [
    { title: "UAT freeze window", body: "UAT freeze for release R1. Please plan merges.", priority: "High" },
    { title: "SEBI circular update", body: "Checklist updated for KYC + audit logging.", priority: "Medium" },
    { title: "New onboarding flow", body: "DigiLocker flow enhancements under review.", priority: "Low" },
  ];

  const marketTiles = [
    { k: "NIFTY 50", v: "24,650.30", sub: "+0.42%" },
    { k: "SENSEX", v: "81,102.10", sub: "+0.35%" },
    { k: "USD/INR", v: "83.12", sub: "-0.08%" },
    { k: "VIX", v: "13.80", sub: "+1.1%" },
  ];

  const quick = [
    { title: "Trading Reports", tone: "blue" },
    { title: "Risk Dashboard", tone: "green" },
    { title: "Team Directory", tone: "purple" },
    { title: "Events", tone: "orange" },
  ];

  const latestNews = [
    { t: "RBI policy commentary – market reaction", d: "Today • 10:30 AM" },
    { t: "IPO pipeline: key updates for Q1", d: "Yesterday • 4:15 PM" },
    { t: "Derivatives: margin rule changes (summary)", d: "Mon • 2:05 PM" },
  ];

  const latestDocs = [
    { t: "SAB_BRD_v3.pdf", d: "Projects/SAB • Updated 2 days ago" },
    { t: "KYC_Checklist.xlsx", d: "Compliance • Updated 3 days ago" },
    { t: "Release_Plan_Q1_2026.docx", d: "PMO • Updated 1 week ago" },
  ];

  const onLogout = () => {
    logout();
    nav("/login");
  };

  const filteredNews = latestNews.filter((x) => x.t.toLowerCase().includes(q.trim().toLowerCase()));
  const filteredDocs = latestDocs.filter((x) => x.t.toLowerCase().includes(q.trim().toLowerCase()));

  // ---- Alpha Vantage helpers ----
  async function alphaGlobalQuote(symbol) {
    const r = await fetch(
      `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}&apikey=${ALPHA_KEY}`
    );
    const j = await r.json();
    const quote = j["Global Quote"] || {};
    return {
      symbol,
      price: quote["05. price"] || "NA",
      change: quote["10. change percent"] || "NA",
    };
  }

  async function alphaIntradaySeries(symbol) {
    // compact returns latest ~100 points
    const r = await fetch(
      `https://www.alphavantage.co/query?function=TIME_SERIES_INTRADAY&symbol=${encodeURIComponent(
        symbol
      )}&interval=5min&outputsize=compact&apikey=${ALPHA_KEY}`
    );
    const j = await r.json();
    const ts = j["Time Series (5min)"] || null;
    if (!ts) return [];

    // turn into sorted values (old -> new), take last 30
    const entries = Object.entries(ts)
      .map(([time, row]) => [time, Number(row["4. close"])])
      .filter(([, v]) => Number.isFinite(v))
      .sort((a, b) => new Date(a[0]) - new Date(b[0]))
      .slice(-30);

    return entries.map(([, v]) => v);
  }

  // ✅ Global markets: use ETFs (stable)
  const GLOBAL_SYMBOLS = ["SPY", "DIA", "QQQ"];

  // ✅ India markets (AlphaVantage often doesn’t support ^NSEI reliably)
  // So we use India exposure ETFs (US-listed) as a stable free demo:
  // INDA = iShares MSCI India ETF, INDY = iShares India 50 ETF
  const INDIA_SYMBOLS = ["INDA", "INDY"];

  async function loadGlobalMarkets() {
    try {
      setLoading(true);
      setApiError("");
      setGlobalMarkets(null);

      const quotes = await Promise.all(GLOBAL_SYMBOLS.map(alphaGlobalQuote));
      setGlobalMarkets(quotes);

      // sparkline series (rate limit sensitive)
      const seriesResults = {};
      for (const sym of GLOBAL_SYMBOLS) {
        seriesResults[sym] = await alphaIntradaySeries(sym);
      }
      setGlobalSeries(seriesResults);

      setActive("Global Markets");
    } catch (e) {
      setApiError("Failed to load Global Markets (API key / rate limit).");
    } finally {
      setLoading(false);
    }
  }

  async function loadIndiaMarkets() {
    try {
      setLoading(true);
      setApiError("");
      setIndiaMarkets(null);

      const quotes = await Promise.all(INDIA_SYMBOLS.map(alphaGlobalQuote));
      setIndiaMarkets(quotes);

      const seriesResults = {};
      for (const sym of INDIA_SYMBOLS) {
        seriesResults[sym] = await alphaIntradaySeries(sym);
      }
      setIndiaSeries(seriesResults);

      // Optional: load NSE sectoral indices via backend proxy (recommended)
      // If you don't have backend endpoint, it will just ignore.
      // try {
      //   const rr = await fetch("http://127.0.0.1:8000/api/nse/sectoral");
      //   if (rr.ok) {
      //     const jj = await rr.json();
      //     setNseSectoral(jj);
      //   } else {
      //     setNseSectoral(null);
      //   }
      // } catch {
      //   setNseSectoral(null);
      // }

      setActive("India Markets");
    } catch (e) {
      setApiError("Failed to load India Markets (API key / rate limit).");
    } finally {
      setLoading(false);
    }
  }

  // ✅ Auto refresh ONLY when market screens are active
  useEffect(() => {
    if (active !== "Global Markets" && active !== "India Markets") return;

    const id = setInterval(() => {
      if (active === "Global Markets") loadGlobalMarkets();
      if (active === "India Markets") loadIndiaMarkets();
    }, REFRESH_MS);

    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return (
    <div style={S.page}>
      {/* Sidebar */}
      <aside style={S.sidebar(collapsed)}>
        <div style={S.sideHeader}>
          <div style={S.brand}>{collapsed ? "CM" : "QK Capital Markets"}</div>
          <button style={S.iconBtn} onClick={() => setCollapsed((v) => !v)} title="Collapse">
            <Icon name={collapsed ? "menu" : "close"} />
          </button>
        </div>

        <div style={{ marginTop: 6 }}>
          {menu.map((m) => (
            <button
              key={m.key}
              style={S.navItem(active === m.key, collapsed)}
              onClick={() => setActive(m.key)}
              title={m.key}
            >
              <span style={S.navIcon}>
                <Icon name={m.icon} />
              </span>
              {!collapsed && <span style={S.navText}>{m.key}</span>}
            </button>
          ))}
        </div>

        <div style={{ marginTop: "auto", padding: 12 }}>
          {!collapsed && (
            <div style={S.userCard}>
              <div style={S.avatarSmall}>{initials}</div>
              <div style={{ minWidth: 0 }}>
                <div style={S.userName}>{user?.name || "Employee"}</div>
                <div style={S.userMail}>{user?.email}</div>
              </div>
            </div>
          )}
          <button style={S.logoutBtn} onClick={onLogout}>
            {!collapsed ? "Logout" : "⟵"}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={S.main}>
        {/* Top header */}
        <div style={S.topBar}>
          <div style={S.topTitleWrap}>
            <div style={S.topTitle}>QK Capital Markets Intranet</div>
          </div>

          <div style={S.searchWrap}>
            <span style={S.searchIcon}>
              <Icon name="search" />
            </span>
            <input
              style={S.searchInput}
              placeholder="Search..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <div style={S.topRight}>
            <div style={S.avatar}>{initials}</div>
          </div>
        </div>

        <div style={{ ...S.content, background: getContentBg() }}>
          {/* DASHBOARD */}
          {active === "Dashboard" && (
            <>
              <section style={S.cardBlue}>
                <div style={S.msgRow}>
                  <div style={S.dhBadge}>DH</div>
                  <div>
                    <div style={S.cardBlueTitle}>Message from Delivery Head</div>
                    <div style={S.cardBlueBody}>
                      Welcome to Q1 2026! As we navigate the evolving capital markets landscape, our focus remains on
                      delivering excellence through innovation, compliance, and client satisfaction.
                    </div>
                    <div style={S.cardBlueFooter}>— Amit Kishore, DU  Head</div>
                  </div>
                </div>
              </section>

              <section style={S.section}>
                <div style={S.sectionTitle}>Important Announcements</div>
                <div style={S.grid2}>
                  {announcements.map((a, idx) => (
                    <div key={idx} style={S.card}>
                      <div style={S.cardHead}>
                        <div style={S.cardH}>{a.title}</div>
                        <span style={S.badge(a.priority)}>{a.priority}</span>
                      </div>
                      <div style={S.cardP}>{a.body}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section style={S.section}>
                <div style={S.sectionTitle}>Market Overview</div>
                <div style={S.grid4}>
                  {marketTiles.map((t, idx) => (
                    <div key={idx} style={S.kpiCard}>
                      <div style={S.kpiKey}>{t.k}</div>
                      <div style={S.kpiVal}>{t.v}</div>
                      <div style={S.kpiSub}>{t.sub}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section style={S.section}>
                <div style={S.sectionTitle}>Quick Access</div>
                <div style={S.quickGrid}>
                  {quick.map((q2, idx) => (
                    <button key={idx} style={S.quickTile(q2.tone)}>
                      <div style={S.quickIcon}>▦</div>
                      <div style={S.quickText}>{q2.title}</div>
                    </button>
                  ))}
                </div>
              </section>

              <section style={S.section}>
                <div style={S.grid2}>
                  <div style={S.card}>
                    <div style={S.cardHead}>
                      <div style={S.cardH}>Latest News</div>
                      <div style={S.miniNote}>{filteredNews.length} items</div>
                    </div>
                    <div style={S.list}>
                      {filteredNews.map((n, idx) => (
                        <div key={idx} style={S.listItem}>
                          <div style={S.listTitle}>{n.t}</div>
                          <div style={S.listMeta}>{n.d}</div>
                        </div>
                      ))}
                      {filteredNews.length === 0 ? <div style={S.empty}>No matching news.</div> : null}
                    </div>
                  </div>

                  <div style={S.card}>
                    <div style={S.cardHead}>
                      <div style={S.cardH}>Latest Documents</div>
                      <div style={S.miniNote}>{filteredDocs.length} items</div>
                    </div>
                    <div style={S.list}>
                      {filteredDocs.map((d, idx) => (
                        <div key={idx} style={S.listItem}>
                          <div style={S.listTitle}>{d.t}</div>
                          <div style={S.listMeta}>{d.d}</div>
                        </div>
                      ))}
                      {filteredDocs.length === 0 ? <div style={S.empty}>No matching documents.</div> : null}
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* NEWS & UPDATES */}
          {active === "News & Updates" && (
            <section style={S.card}>
              <div style={S.cardH}>News & Updates</div>

              <div style={{ marginTop: 10, color: "#334155", lineHeight: 1.6 }}>
                <div>
                  <b>1. Market News & Analysis</b>
                </div>
                <ul>
                  <li
                    style={S.linkItem}
                    onClick={loadGlobalMarkets}
                    title="Load Global Market snapshot (with mini charts)"
                  >
                    Global Markets
                  </li>
                  <li
                    style={S.linkItem}
                    onClick={loadIndiaMarkets}
                    title="Load India snapshot (India ETFs + optional NSE sectoral via backend proxy)"
                  >
                    India Markets
                  </li>
                </ul>

                <div>
                  <b>2. Internal Company News</b>
                </div>
                <ul>
                  <li>Performance & Results</li>
                  <li>People & Culture (Hires, Promotions, Achievements)</li>
                  <li>Operations (Changes, Announcements)</li>
                </ul>

                <div>
                  <b>3. Training & Development</b>
                </div>
                <ul>
                  <li>Training Programs</li>
                  <li>Certifications & Compliance</li>
                  <li>Events & Conferences</li>
                </ul>

                <div>
                  <b>4. Client & Partner News</b>
                </div>
                <ul>
                  <li>Client Wins & Success Stories</li>
                  <li>Partnerships & Awards</li>
                </ul>
              </div>
            </section>
          )}

          {/* GLOBAL MARKETS */}
          {active === "Global Markets" && (
            <section style={S.card}>
              <div style={S.cardHead}>
                <div style={S.cardH}>Global Markets (Auto refresh every {Math.round(REFRESH_MS / 1000)}s)</div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button style={S.btnSmall} onClick={loadGlobalMarkets} type="button">
                    Refresh now
                  </button>
                  <button style={S.btnSmall} onClick={() => setActive("News & Updates")} type="button">
                    ← Back
                  </button>
                </div>
              </div>

              {loading ? <div style={{ color: "#64748b" }}>Loading...</div> : null}
              {apiError ? <div style={{ color: "#b91c1c", marginTop: 8 }}>{apiError}</div> : null}

              {!loading && !apiError && globalMarkets && (
                <div style={{ marginTop: 10, display: "grid", gap: 12 }}>
                  {globalMarkets.map((m, idx) => (
                    <div key={idx} style={{ ...S.listItem, display: "flex", alignItems: "center", gap: 14 }}>
                      <div style={{ minWidth: 90 }}>
                        <div style={S.listTitle}>{m.symbol}</div>
                        <div style={S.listMeta}>
                          <b>{m.price}</b> &nbsp;({m.change})
                        </div>
                      </div>
                      <div style={{ color: "#0b1220" }}>
                        <Sparkline data={globalSeries[m.symbol] || []} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* INDIA MARKETS */}
          {active === "India Markets" && (
            <section style={S.card}>
              <div style={S.cardHead}>
                <div style={S.cardH}>India Markets (Auto refresh every {Math.round(REFRESH_MS / 1000)}s)</div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button style={S.btnSmall} onClick={loadIndiaMarkets} type="button">
                    Refresh now
                  </button>
                  <button style={S.btnSmall} onClick={() => setActive("News & Updates")} type="button">
                    ← Back
                  </button>
                </div>
              </div>

              <div style={{ color: "#64748b", marginTop: 6, fontSize: 13 }}>
                Note: AlphaVantage doesn’t reliably support NSE index symbols in browser.
                Here we show India exposure ETFs (INDA/INDY) as stable free demo.
              </div>

              {loading ? <div style={{ color: "#64748b" }}>Loading...</div> : null}
              {apiError ? <div style={{ color: "#b91c1c", marginTop: 8 }}>{apiError}</div> : null}

              {!loading && !apiError && indiaMarkets && (
                <div style={{ marginTop: 10, display: "grid", gap: 12 }}>
                  {indiaMarkets.map((m, idx) => (
                    <div key={idx} style={{ ...S.listItem, display: "flex", alignItems: "center", gap: 14 }}>
                      <div style={{ minWidth: 90 }}>
                        <div style={S.listTitle}>{m.symbol}</div>
                        <div style={S.listMeta}>
                          <b>{m.price}</b> &nbsp;({m.change})
                        </div>
                      </div>
                      <div style={{ color: "#0b1220" }}>
                        <Sparkline data={indiaSeries[m.symbol] || []} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* NSE sectoral (only works if backend provides /api/nse/sectoral) */}
              <div style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 900, color: "#0b1220", marginBottom: 8 }}>
                  🇮🇳 NSE Sectoral Indices
                </div>
                {nseSectoral ? (
                  <div style={{ display: "grid", gap: 8 }}>
                    {(nseSectoral.items || []).slice(0, 12).map((x, i) => (
                      <div key={i} style={S.listItem}>
                        <div style={S.listTitle}>{x.name}</div>
                        <div style={S.listMeta}>
                          Value: <b>{x.value}</b> | Change: <b>{x.changePct}</b>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ color: "#64748b", fontSize: 13 }}>
                    (To show this, expose a backend endpoint <b>/api/nse/sectoral</b> that returns sectoral index JSON.
                    Browser direct NSE calls usually fail due to CORS/cookies.)
                  </div>
                )}
              </div>
            </section>
          )}
    
     {active === "Documents" && (
       <Documents />
       )}
          {/* PLACEHOLDERS */}
          {/* {active === "Documents" && (
            <section style={S.card}>
              <div style={S.cardH}>Documents</div>
              <div style={{ marginTop: 10, color: "#64748b" }}>
                (Next: connect your DMS + upload + folders APIs)
              </div>
            </section>
          )} */}

          {active === "Team Directory" && (
            <OrgChart/>
          )}
           {/* PLACEHOLDERS */}
           {/* {active === "Team Directory" && (
            <section style={S.card}>
              <div style={S.cardH}>Team Directory</div>
              <div style={{ marginTop: 10, color: "#64748b" }}>
                (Next: show team list, search, role, project mapping)
              </div>
            </section>
          )} */}

          {active === "Calendar" && (
            <Calendar/>
            )}            
                {/* <section style={S.card}>
              <div style={S.cardH}>Calendar</div>
              <div style={{ marginTop: 10, color: "#64748b" }}>
                (Next: events, holiday calendar, release calendar)
              </div>
            </section>
          )} */}
        </div>
      </main>
    </div>
  );
}

/** Styles (kept same + added linkItem) */
const S = {
  page: { minHeight: "100vh", display: "flex", background: "#f5f7fb" },

  sidebar: (collapsed) => ({
    width: collapsed ? 82 : 260,
    background: "linear-gradient(180deg, #0b1220 0%, #0a1020 60%, #070c16 100%)",
    color: "#e5e7eb",
    padding: 12,
    display: "flex",
    flexDirection: "column",
    transition: "width 180ms ease",
  }),

  sideHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: 6 },
  brand: { fontSize: 22, fontWeight: 900, letterSpacing: 0.4 },

  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    color: "#e5e7eb",
    cursor: "pointer",
    display: "grid",
    placeItems: "center",
  },

  navItem: (active, collapsed) => ({
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: collapsed ? "12px 10px" : "12px 12px",
    borderRadius: 12,
    border: active ? "1px solid rgba(59,130,246,0.55)" : "1px solid transparent",
    background: active ? "rgba(59,130,246,0.9)" : "transparent",
    color: active ? "#0b1220" : "#e5e7eb",
    cursor: "pointer",
    marginTop: 6,
    textAlign: "left",
  }),
  navIcon: { display: "grid", placeItems: "center", width: 20 },
  navText: { fontSize: 15, fontWeight: 700 },

  userCard: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    padding: 10,
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    marginBottom: 10,
  },
  avatarSmall: {
    width: 34,
    height: 34,
    borderRadius: 999,
    background: "rgba(59,130,246,0.9)",
    color: "#0b1220",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
  },
  userName: { fontWeight: 800, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  userMail: { fontSize: 12, opacity: 0.75, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },

  logoutBtn: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    color: "#e5e7eb",
    cursor: "pointer",
    fontWeight: 800,
  },

  main: { flex: 1, minWidth: 0 },

  topBar: {
    height: 64,
    background: "#fff",
    borderBottom: "1px solid #e8edf6",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 16px",
    gap: 12,
    position: "sticky",
    top: 0,
    zIndex: 5,
  },
  topTitleWrap: { minWidth: 0 },
  topTitle: { fontSize: 26, fontWeight: 900, color: "#0b1220" },

  searchWrap: {
    flex: 1,
    maxWidth: 520,
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  searchIcon: { position: "absolute", left: 12, color: "#64748b" },
  searchInput: {
    width: "100%",
    padding: "12px 12px 12px 40px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    outline: "none",
    fontSize: 14,
    background: "#fff",
  },

  topRight: { display: "flex", alignItems: "center", gap: 10 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 999,
    background: "#2563eb",
    color: "#fff",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
  },

  content: { padding: 18, display: "grid", gap: 18 },

  cardBlue: {
    borderRadius: 14,
    padding: 18,
    background: "linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%)",
    color: "#fff",
    boxShadow: "0 10px 25px rgba(29,78,216,0.25)",
  },
  msgRow: { display: "flex", gap: 16, alignItems: "flex-start" },
  dhBadge: {
    width: 54,
    height: 54,
    borderRadius: 999,
    background: "rgba(255,255,255,0.9)",
    color: "#1d4ed8",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
    fontSize: 18,
    flex: "0 0 auto",
  },
  cardBlueTitle: { fontSize: 18, fontWeight: 900, marginBottom: 8 },
  cardBlueBody: { opacity: 0.95, lineHeight: 1.5, fontSize: 14.5 },
  cardBlueFooter: { marginTop: 10, opacity: 0.9, fontSize: 13 },

  section: {},
  sectionTitle: { fontSize: 22, fontWeight: 900, color: "#0b1220", marginBottom: 8 },

  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 },
  grid4: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 },

  card: {
    background: "#fff",
    border: "1px solid #e8edf6",
    borderRadius: 14,
    padding: 14,
    boxShadow: "0 6px 18px rgba(15,23,42,0.04)",
  },
  cardHead: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 8 },
  cardH: { fontWeight: 900, color: "#0b1220" },
  cardP: { color: "#334155", fontSize: 13.5, lineHeight: 1.45 },

  kpiCard: {
    background: "#fff",
    border: "1px solid #e8edf6",
    borderRadius: 14,
    padding: 14,
    boxShadow: "0 6px 18px rgba(15,23,42,0.04)",
  },
  kpiKey: { color: "#64748b", fontSize: 12.5, fontWeight: 800 },
  kpiVal: { fontSize: 20, fontWeight: 900, color: "#0b1220", marginTop: 6 },
  kpiSub: { marginTop: 6, fontSize: 12.5, color: "#16a34a", fontWeight: 800 },

  quickGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 },
  quickTile: (tone) => {
    const t =
      {
        blue: { bg: "rgba(59,130,246,0.9)" },
        green: { bg: "rgba(34,197,94,0.9)" },
        purple: { bg: "rgba(168,85,247,0.9)" },
        orange: { bg: "rgba(249,115,22,0.92)" },
      }[tone] || { bg: "rgba(59,130,246,0.9)" };
    return {
      border: "none",
      cursor: "pointer",
      borderRadius: 14,
      padding: 18,
      background: t.bg,
      color: "#fff",
      height: 110,
      display: "grid",
      placeItems: "center",
      gap: 6,
      boxShadow: "0 10px 20px rgba(0,0,0,0.08)",
    };
  },
  quickIcon: { opacity: 0.95, fontSize: 22, fontWeight: 900 },
  quickText: { fontSize: 15, fontWeight: 900 },

  list: { display: "grid", gap: 10 },
  listItem: { padding: 10, borderRadius: 12, background: "#f7f9ff", border: "1px solid #eef2ff" },
  listTitle: { fontWeight: 900, color: "#0b1220", fontSize: 13.5 },
  listMeta: { marginTop: 4, fontSize: 12.5, color: "#64748b" },
  miniNote: { fontSize: 12.5, color: "#64748b", fontWeight: 800 },
  empty: { padding: 10, color: "#64748b", fontSize: 13 },

  linkItem: {
    cursor: "pointer",
    textDecoration: "underline",
    color: "#2563eb",
    fontWeight: 800,
  },

  btnSmall: {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #d7e1f0",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 800,
    color: "#0b1220",
  },

  badge: (p) => {
    const map = {
      High: { bg: "rgba(239,68,68,0.12)", bd: "rgba(239,68,68,0.35)", c: "#b91c1c" },
      Medium: { bg: "rgba(245,158,11,0.12)", bd: "rgba(245,158,11,0.35)", c: "#b45309" },
      Low: { bg: "rgba(34,197,94,0.12)", bd: "rgba(34,197,94,0.35)", c: "#15803d" },
    };
    const s = map[p] || map.Medium;
    return {
      padding: "6px 10px",
      borderRadius: 999,
      fontSize: 12,
      fontWeight: 800,
      background: s.bg,
      border: `1px solid ${s.bd}`,
      color: s.c,
      whiteSpace: "nowrap",
    };
  },
};
