import React, { useMemo, useState } from "react";

/**
 * Minimal, stable Org Chart (inline styles, no libs).
 * - Vertical / Horizontal layout toggle
 * - Expand All / Collapse All
 * - Search
 * - Add Employee (simple)
 * - Import/Export JSON (basic)
 *
 * NOTE: Layout here is "tree in boxes" (not fancy auto-layout).
 * For 100+ employees, this still works, but for very large trees we’ll add virtualization + better layout later.
 */

const sampleEmployees = [
  {
    id: "ceo",
    name: "John Smith",
    title: "Chief Executive Officer",
    department: "Executive",
    email: "john.smith@company.com",
    phone: "+1 234 567 8900",
    reports: ["cto", "cfo"],
  },
  {
    id: "cto",
    name: "Sarah Johnson",
    title: "Chief Technology Officer",
    department: "Technology",
    email: "sarah.j@company.com",
    phone: "+1 234 567 8901",
    reports: [],
  },
  {
    id: "cfo",
    name: "David Brown",
    title: "Chief Financial Officer",
    department: "Finance",
    email: "david.b@company.com",
    phone: "+1 234 567 8904",
    reports: [],
  },
];

function buildIndex(list) {
  const map = new Map();
  list.forEach((e) => map.set(e.id, { ...e }));
  return map;
}

function findRoot(list) {
  const all = new Set(list.map((e) => e.id));
  const child = new Set();
  list.forEach((e) => (e.reports || []).forEach((c) => child.add(c)));
  for (const id of all) if (!child.has(id)) return id;
  return list[0]?.id;
}

function deptColor(dept) {
  const m = {
    Executive: { header: "#7c3aed", border: "#a78bfa", pillBg: "rgba(124,58,237,0.12)", pill: "#6d28d9" },
    Technology: { header: "#2563eb", border: "#93c5fd", pillBg: "rgba(37,99,235,0.12)", pill: "#1d4ed8" },
    Finance: { header: "#f59e0b", border: "#fcd34d", pillBg: "rgba(245,158,11,0.14)", pill: "#b45309" },
    HR: { header: "#10b981", border: "#6ee7b7", pillBg: "rgba(16,185,129,0.14)", pill: "#047857" },
    Default: { header: "#334155", border: "#cbd5e1", pillBg: "rgba(51,65,85,0.10)", pill: "#334155" },
  };
  return m[dept] || m.Default;
}

function Icon({ name }) {
  const common = { width: 18, height: 18, fill: "none", stroke: "currentColor", strokeWidth: 2 };
  switch (name) {
    case "users":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
          <path d="M9 11a4 4 0 100-8 4 4 0 000 8z" />
          <path d="M23 21v-2a4 4 0 00-3-3.87" />
          <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
      );
    case "upload":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <path d="M7 10l5-5 5 5" />
          <path d="M12 5v14" />
        </svg>
      );
    case "download":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <path d="M7 10l5 5 5-5" />
          <path d="M12 15V3" />
        </svg>
      );
    case "search":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
      );
    case "chev":
      return (
        <svg {...common} viewBox="0 0 24 24">
          <path d="M9 18l6-6-6-6" />
        </svg>
      );
    default:
      return null;
  }
}

function Button({ children, tone = "neutral", onClick, disabled }) {
  const t =
    {
      neutral: { bg: "#fff", bd: "#d7e1f0", c: "#0b1220" },
      blue: { bg: "#2563eb", bd: "#2563eb", c: "#fff" },
      green: { bg: "#16a34a", bd: "#16a34a", c: "#fff" },
      orange: { bg: "#f59e0b", bd: "#f59e0b", c: "#0b1220" },
      purple: { bg: "#7c3aed", bd: "#7c3aed", c: "#fff" },
    }[tone] || { bg: "#fff", bd: "#d7e1f0", c: "#0b1220" };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...S.btn,
        background: t.bg,
        borderColor: t.bd,
        color: t.c,
        opacity: disabled ? 0.6 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      type="button"
    >
      {children}
    </button>
  );
}

function NodeCard({ emp, index, collapsedSet, toggleOne, layout }) {
  const c = deptColor(emp.department);
  const hasReports = (emp.reports || []).length > 0;
  const isCollapsed = collapsedSet.has(emp.id);

  return (
    <div style={{ ...S.nodeCard, borderColor: c.border, width: layout === "vertical" ? 360 : 360 }}>
      <div style={{ ...S.nodeHeader, background: c.header }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={S.avatarChip}>{emp.name?.[0] || "U"}</div>
          <div style={{ minWidth: 0 }}>
            <div style={S.nodeName} title={emp.name}>
              {emp.name}
            </div>
            <div style={S.nodeTitle} title={emp.title}>
              {emp.title}
            </div>
          </div>
        </div>

        {hasReports && (
          <button
            onClick={() => toggleOne(emp.id)}
            style={S.collapseBtn}
            title={isCollapsed ? "Expand" : "Collapse"}
            type="button"
          >
            {isCollapsed ? "+" : "–"}
          </button>
        )}
      </div>

      <div style={S.nodeBody}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ ...S.pill, background: c.pillBg, color: c.pill }}>{emp.department || "Department"}</span>
          <span style={S.muted}>{hasReports ? `${emp.reports.length} direct reports` : "No reports"}</span>
        </div>

        <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
          <div style={S.infoRow}>
            <span style={S.infoKey}>Email</span>
            <span style={S.infoVal}>{emp.email || "-"}</span>
          </div>
          <div style={S.infoRow}>
            <span style={S.infoKey}>Phone</span>
            <span style={S.infoVal}>{emp.phone || "-"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Tree({ rootId, index, collapsedSet, toggleOne, layout }) {
  const root = index.get(rootId);
  if (!root) return null;

  const children = (root.reports || []).filter((id) => index.has(id));
  const isCollapsed = collapsedSet.has(root.id);

  return (
    <div style={layout === "vertical" ? S.treeV : S.treeH}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <NodeCard emp={root} index={index} collapsedSet={collapsedSet} toggleOne={toggleOne} layout={layout} />

        {!isCollapsed && children.length > 0 && (
          <>
            <div style={S.connectorDown} />
            <div style={layout === "vertical" ? S.childrenRowV : S.childrenRowH}>
              {children.map((cid) => (
                <div key={cid} style={S.childWrap}>
                  <Tree
                    rootId={cid}
                    index={index}
                    collapsedSet={collapsedSet}
                    toggleOne={toggleOne}
                    layout={layout}
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function Organization() {
  const [layout, setLayout] = useState("vertical"); // vertical | horizontal
  const [q, setQ] = useState("");
  const [employees, setEmployees] = useState(sampleEmployees);
  const [collapsedSet, setCollapsedSet] = useState(new Set());
  const [showAdd, setShowAdd] = useState(false);

  const index = useMemo(() => buildIndex(employees), [employees]);
  const rootId = useMemo(() => findRoot(employees), [employees]);

  const totalEmployees = employees.length;

  const toggleOne = (id) => {
    setCollapsedSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setCollapsedSet(new Set());
  const collapseAll = () => {
    // Collapse anyone who has reports
    const s = new Set();
    employees.forEach((e) => {
      if ((e.reports || []).length > 0) s.add(e.id);
    });
    setCollapsedSet(s);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(employees, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "orgchart.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (file) => {
    const text = await file.text();
    const data = JSON.parse(text);
    if (!Array.isArray(data)) throw new Error("Invalid JSON. Expected an array.");
    setEmployees(data);
    setCollapsedSet(new Set());
  };

  const filteredInfo = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return { ok: true, hint: "" };

    const hit = employees.some(
      (e) =>
        (e.name || "").toLowerCase().includes(query) ||
        (e.title || "").toLowerCase().includes(query) ||
        (e.department || "").toLowerCase().includes(query) ||
        (e.email || "").toLowerCase().includes(query)
    );
    return hit
      ? { ok: true, hint: "Matches found (chart is unchanged; this is just a quick search indicator)." }
      : { ok: false, hint: "No matches found." };
  }, [q, employees]);

  // simple add employee (adds as report under CEO by default)
  const [newEmp, setNewEmp] = useState({
    name: "",
    title: "",
    department: "Technology",
    email: "",
    phone: "",
    managerId: "ceo",
  });

  const addEmployee = () => {
    const id = `emp_${Date.now()}`;
    const emp = {
      id,
      name: newEmp.name || "New Employee",
      title: newEmp.title || "Role",
      department: newEmp.department || "Department",
      email: newEmp.email || "",
      phone: newEmp.phone || "",
      reports: [],
    };

    setEmployees((prev) => {
      const list = [...prev, emp];
      // attach to manager
      const idx = list.findIndex((x) => x.id === newEmp.managerId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], reports: [...(list[idx].reports || []), id] };
      }
      return list;
    });

    setShowAdd(false);
    setNewEmp({ name: "", title: "", department: "Technology", email: "", phone: "", managerId: "ceo" });
  };

  return (
    <div style={S.page}>
      {/* Header area like your screenshot */}
      <div style={S.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={S.headerIcon}>
            <Icon name="users" />
          </div>
          <div>
            <div style={S.h1}>Organization Chart</div>
            <div style={S.sub}>Full editing, moving, and reorganization (we’ll add drag later)</div>
          </div>
        </div>

        <div style={S.toolbar}>
          <div style={S.kpiBox}>
            <div style={S.kpiLabel}>Total Employees</div>
            <div style={S.kpiValue}>{totalEmployees}</div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Button tone="neutral" onClick={() => setLayout("horizontal")}>
              ⟷ Horizontal
            </Button>
            <Button tone="neutral" onClick={() => setLayout("vertical")}>
              ↕ Vertical
            </Button>

            <Button tone="green" onClick={expandAll}>
              Expand All
            </Button>
            <Button tone="orange" onClick={collapseAll}>
              Collapse All
            </Button>

            <Button tone="green" onClick={exportJson}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Icon name="download" /> Export
              </span>
            </Button>

            <label style={{ ...S.btn, background: "#2563eb", borderColor: "#2563eb", color: "#fff" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Icon name="upload" /> Import
              </span>
              <input
                type="file"
                accept="application/json"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    await importJson(f);
                  } catch (err) {
                    alert(err?.message || "Import failed");
                  } finally {
                    e.target.value = "";
                  }
                }}
              />
            </label>

            <Button tone="purple" onClick={() => setShowAdd(true)}>
              + Employee
            </Button>
          </div>
        </div>

        {/* Search row */}
        <div style={S.searchRow}>
          <div style={S.searchWrap}>
            <span style={S.searchIcon}>
              <Icon name="search" />
            </span>
            <input
              style={S.searchInput}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search employees..."
            />
          </div>

          <div style={S.dropdownFake}>
            <span style={{ color: "#64748b", fontWeight: 800 }}>All Departments</span>
            <span style={{ color: "#64748b" }}>
              <Icon name="chev" />
            </span>
          </div>
        </div>

        <div style={{ marginTop: 8, color: filteredInfo.ok ? "#15803d" : "#b91c1c", fontWeight: 800 }}>
          {q.trim() ? filteredInfo.hint : ""}
        </div>
      </div>

      {/* Chart canvas */}
      <div style={S.canvas}>
        <Tree rootId={rootId} index={index} collapsedSet={collapsedSet} toggleOne={toggleOne} layout={layout} />
      </div>

      {/* Add Employee Modal */}
      {showAdd && (
        <div style={S.modalOverlay} onClick={() => setShowAdd(false)}>
          <div style={S.modal} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalHead}>
              <div style={{ fontWeight: 900, fontSize: 18, color: "#0b1220" }}>Add Employee</div>
            </div>

            <div style={S.modalBody}>
              <div style={S.formRow}>
                <label style={S.lbl}>Name</label>
                <input style={S.inp} value={newEmp.name} onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })} />
              </div>
              <div style={S.formRow}>
                <label style={S.lbl}>Title</label>
                <input style={S.inp} value={newEmp.title} onChange={(e) => setNewEmp({ ...newEmp, title: e.target.value })} />
              </div>
              <div style={S.formRow}>
                <label style={S.lbl}>Department</label>
                <input
                  style={S.inp}
                  value={newEmp.department}
                  onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
                  placeholder="Technology / Finance / HR / Executive"
                />
              </div>
              <div style={S.formRow}>
                <label style={S.lbl}>Email</label>
                <input style={S.inp} value={newEmp.email} onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })} />
              </div>
              <div style={S.formRow}>
                <label style={S.lbl}>Phone</label>
                <input style={S.inp} value={newEmp.phone} onChange={(e) => setNewEmp({ ...newEmp, phone: e.target.value })} />
              </div>
              <div style={S.formRow}>
                <label style={S.lbl}>Manager ID</label>
                <input
                  style={S.inp}
                  value={newEmp.managerId}
                  onChange={(e) => setNewEmp({ ...newEmp, managerId: e.target.value })}
                  placeholder="ceo"
                />
                <div style={{ color: "#64748b", fontSize: 12, marginTop: 6 }}>
                  Tip: Use <b>ceo</b> for now. Later we’ll select manager from dropdown.
                </div>
              </div>
            </div>

            <div style={S.modalFoot}>
              <Button onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button tone="blue" onClick={addEmployee} disabled={!newEmp.name.trim()}>
                Add
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const S = {
  page: { background: "#f5f7fb", padding: 12, borderRadius: 14 },

  header: {
    background: "#fff",
    border: "1px solid #e8edf6",
    borderRadius: 14,
    padding: 14,
    boxShadow: "0 6px 18px rgba(15,23,42,0.04)",
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    background: "#2563eb",
    color: "#fff",
    display: "grid",
    placeItems: "center",
  },
  h1: { fontSize: 22, fontWeight: 900, color: "#0b1220" },
  sub: { marginTop: 2, color: "#64748b", fontWeight: 700 },

  toolbar: { marginTop: 12, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" },
  kpiBox: {
    minWidth: 140,
    borderRadius: 14,
    background: "#2563eb",
    color: "#fff",
    padding: "10px 12px",
    boxShadow: "0 10px 20px rgba(37,99,235,0.18)",
  },
  kpiLabel: { fontSize: 12, fontWeight: 800, opacity: 0.92 },
  kpiValue: { fontSize: 20, fontWeight: 900, marginTop: 2 },

  btn: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    background: "#fff",
    fontWeight: 900,
    color: "#0b1220",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    userSelect: "none",
  },

  searchRow: { marginTop: 12, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" },
  searchWrap: { position: "relative", flex: 1, minWidth: 260 },
  searchIcon: { position: "absolute", left: 12, top: 12, color: "#64748b" },
  searchInput: {
    width: "100%",
    padding: "12px 12px 12px 40px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    outline: "none",
    fontWeight: 800,
  },
  dropdownFake: {
    minWidth: 220,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    background: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  canvas: {
    marginTop: 12,
    background: "#fff",
    border: "1px solid #e8edf6",
    borderRadius: 14,
    padding: 14,
    minHeight: 520,
    overflow: "auto",
  },

  treeV: { paddingTop: 10 },
  treeH: { paddingTop: 10 },

  connectorDown: { width: 2, height: 18, background: "#cbd5e1", margin: "10px 0" },

  childrenRowV: { display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap", justifyContent: "center" },
  childrenRowH: { display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap", justifyContent: "center" },
  childWrap: { display: "flex", justifyContent: "center" },

  nodeCard: {
    border: "2px solid #cbd5e1",
    borderRadius: 14,
    overflow: "hidden",
    boxShadow: "0 10px 20px rgba(15,23,42,0.06)",
    background: "#fff",
  },
  nodeHeader: {
    color: "#fff",
    padding: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  avatarChip: {
    width: 34,
    height: 34,
    borderRadius: 10,
    background: "rgba(255,255,255,0.22)",
    display: "grid",
    placeItems: "center",
    fontWeight: 900,
  },
  nodeName: { fontWeight: 900, fontSize: 16, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  nodeTitle: { fontWeight: 800, opacity: 0.92, fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },

  collapseBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.35)",
    background: "rgba(255,255,255,0.18)",
    color: "#fff",
    fontWeight: 900,
    cursor: "pointer",
    display: "grid",
    placeItems: "center",
  },

  nodeBody: { padding: 12 },
  pill: { padding: "6px 10px", borderRadius: 999, fontWeight: 900, fontSize: 12 },
  muted: { color: "#64748b", fontWeight: 800, fontSize: 12 },

  infoRow: { display: "flex", justifyContent: "space-between", gap: 12 },
  infoKey: { color: "#64748b", fontWeight: 900, fontSize: 12 },
  infoVal: { color: "#0b1220", fontWeight: 800, fontSize: 12, textAlign: "right" },

  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.45)",
    display: "grid",
    placeItems: "center",
    zIndex: 9999,
    padding: 16,
  },
  modal: {
    width: "min(760px, 96vw)",
    background: "#fff",
    borderRadius: 14,
    border: "1px solid #e8edf6",
    boxShadow: "0 20px 50px rgba(0,0,0,0.22)",
    overflow: "hidden",
  },
  modalHead: { padding: 14, borderBottom: "1px solid #e8edf6" },
  modalBody: { padding: 14, display: "grid", gap: 12 },
  modalFoot: { padding: 14, borderTop: "1px solid #e8edf6", display: "flex", justifyContent: "flex-end", gap: 10 },

  formRow: { display: "grid", gap: 6 },
  lbl: { fontWeight: 900, color: "#334155", fontSize: 13 },
  inp: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    outline: "none",
    fontWeight: 800,
  },
};
