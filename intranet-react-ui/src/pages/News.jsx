import { useMemo, useState } from "react";

export default function News() {
  const [activeGroup, setActiveGroup] = useState("market");   // market, internal, training, client
  const [activeSub, setActiveSub] = useState("global");       // sub filter for group
  const [q, setQ] = useState("");

  const groups = [
    {
      key: "market",
      title: "Market News & Analysis",
      subs: [
        { key: "global", title: "Global Markets" },
        { key: "india", title: "India Markets" },
      ],
    },
    {
      key: "internal",
      title: "Internal Company News",
      subs: [
        { key: "performance", title: "Performance & Results" },
        { key: "people", title: "People & Culture" },
        { key: "ops", title: "Operations" },
      ],
    },
    {
      key: "training",
      title: "Training & Development",
      subs: [
        { key: "programs", title: "Training Programs" },
        { key: "certs", title: "Certifications & Compliance" },
        { key: "events", title: "Events & Conferences" },
      ],
    },
    {
      key: "client",
      title: "Client & Partner News",
      subs: [
        { key: "wins", title: "Client Wins & Success Stories" },
        { key: "partners", title: "Partnerships & Awards" },
      ],
    },
  ];

  // ✅ MVP static data (later replace with backend API)
  const items = [
    { id: 1, group: "market", sub: "global", title: "US CPI comes in mixed; markets volatile", date: "2026-01-13", priority: "Medium" },
    { id: 2, group: "market", sub: "india", title: "Nifty trends: Bank stocks lead early session", date: "2026-01-13", priority: "High" },

    { id: 3, group: "internal", sub: "people", title: "Team Recognition: Automation milestone achieved", date: "2026-01-10", priority: "Medium" },
    { id: 4, group: "internal", sub: "ops", title: "Office Notice: VPN maintenance window", date: "2026-01-09", priority: "High" },

    { id: 5, group: "training", sub: "programs", title: "Upcoming: GenAI for Test Architects (internal)", date: "2026-01-15", priority: "Low" },
    { id: 6, group: "training", sub: "certs", title: "Reminder: Annual compliance certification due", date: "2026-01-20", priority: "High" },

    { id: 7, group: "client", sub: "wins", title: "Client Win: New engagement kickoff completed", date: "2026-01-08", priority: "Medium" },
    { id: 8, group: "client", sub: "partners", title: "Partnership update: Tool vendor support plan", date: "2026-01-07", priority: "Low" },
  ];

  const currentGroup = groups.find(g => g.key === activeGroup);
  const currentSubs = currentGroup?.subs || [];

  // keep sub valid when group changes
  useMemo(() => {
    if (!currentSubs.find(s => s.key === activeSub)) {
      setActiveSub(currentSubs[0]?.key || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGroup]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return items
      .filter(x => x.group === activeGroup)
      .filter(x => !activeSub ? true : x.sub === activeSub)
      .filter(x => !qq ? true : x.title.toLowerCase().includes(qq));
  }, [items, activeGroup, activeSub, q]);

  return (
    <div style={styles.page}>
      <div style={styles.headerRow}>
        <div>
          <div style={styles.h1}>News & Updates</div>
          <div style={styles.sub}>Browse categories and read updates</div>
        </div>

        <input
          style={styles.search}
          placeholder="Search in current category..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div style={styles.body}>
        {/* LEFT: categories */}
        <div style={styles.left}>
          <div style={styles.panelTitle}>Categories</div>

          {groups.map(g => (
            <button
              key={g.key}
              style={g.key === activeGroup ? styles.catBtnActive : styles.catBtn}
              onClick={() => setActiveGroup(g.key)}
              type="button"
            >
              {g.title}
            </button>
          ))}

          <div style={{ height: 12 }} />

          <div style={styles.panelTitle}>Sub-category</div>
          {currentSubs.map(s => (
            <button
              key={s.key}
              style={s.key === activeSub ? styles.subBtnActive : styles.subBtn}
              onClick={() => setActiveSub(s.key)}
              type="button"
            >
              {s.title}
            </button>
          ))}
        </div>

        {/* RIGHT: content */}
        <div style={styles.right}>
          <div style={styles.rightHeader}>
            <div style={styles.rightTitle}>{currentGroup?.title}</div>
            <div style={styles.pill}>{currentSubs.find(x => x.key === activeSub)?.title}</div>
          </div>

          {filtered.length === 0 ? (
            <div style={styles.empty}>No items found.</div>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {filtered.map(n => (
                <div key={n.id} style={styles.card}>
                  <div style={styles.cardTop}>
                    <div style={styles.cardTitle}>{n.title}</div>
                    <div style={priorityPill(n.priority)}>{n.priority}</div>
                  </div>
                  <div style={styles.cardMeta}>Date: {n.date}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { padding: 18, color: "#e5e7eb" },
  headerRow: { display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  h1: { fontSize: 18, fontWeight: 800 },
  sub: { fontSize: 12.5, opacity: 0.75, marginTop: 2 },
  search: {
    width: 320,
    maxWidth: "48vw",
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(0,0,0,0.18)",
    color: "#e5e7eb",
    outline: "none",
  },

  
  body: { display: "grid", gridTemplateColumns: "280px 1fr",
    gap: 12,
  },
  left: {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.10)",
    borderRadius: 14,
    padding: 12,
  },
  right: {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.10)",
    borderRadius: 14,
    padding: 12,
    minHeight: 360,
  },
  panelTitle: { fontSize: 12.5, fontWeight: 800, opacity: 0.85, marginBottom: 8 },

  catBtn: {
    width: "100%",
    textAlign: "left",
    padding: "10px 10px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.04)",
    color: "#e5e7eb",
    cursor: "pointer",
    marginBottom: 8,
  },
  catBtnActive: {
    width: "100%",
    textAlign: "left",
    padding: "10px 10px",
    borderRadius: 12,
    border: "1px solid rgba(59,130,246,0.55)",
    background: "rgba(59,130,246,0.18)",
    color: "#e5e7eb",
    cursor: "pointer",
    marginBottom: 8,
    fontWeight: 800,
  },

  subBtn: {
    width: "100%",
    textAlign: "left",
    padding: "9px 10px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "transparent",
    color: "#e5e7eb",
    cursor: "pointer",
    marginBottom: 8,
    opacity: 0.9,
  },
  subBtnActive: {
    width: "100%",
    textAlign: "left",
    padding: "9px 10px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.16)",
    background: "rgba(255,255,255,0.08)",
    color: "#e5e7eb",
    cursor: "pointer",
    marginBottom: 8,
    fontWeight: 800,
  },

  rightHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  rightTitle: { fontSize: 14, fontWeight: 900 },
  pill: {
    padding: "6px 10px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(0,0,0,0.16)",
    fontSize: 12,
    opacity: 0.9,
  },

  card: {
    padding: 12,
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(0,0,0,0.16)",
  },
  cardTop: { display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" },
  cardTitle: { fontWeight: 800, fontSize: 13.5, lineHeight: 1.3 },
  cardMeta: { fontSize: 12, opacity: 0.75, marginTop: 6 },

  empty: {
    padding: 14,
    borderRadius: 14,
    border: "1px dashed rgba(255,255,255,0.18)",
    opacity: 0.8,
  },
};

function priorityPill(p) {
  const base = {
    padding: "6px 10px",
    borderRadius: 999,
    fontSize: 12,
    border: "1px solid rgba(255,255,255,0.14)",
    background: "rgba(255,255,255,0.06)",
    opacity: 0.95,
    whiteSpace: "nowrap",
  };
  return base;
}
