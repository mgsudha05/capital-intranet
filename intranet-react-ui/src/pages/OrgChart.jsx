import React, { useMemo, useState, useEffect } from "react";

// --- Inline SVG icons (no Tailwind, no external icon libs needed) ---
const I = {
  edit: (props) => (
    <svg viewBox="0 0 24 24" width="16" height="16" {...props}>
      <path
        d="M12 20h9"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5z"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  ),
  trash: (props) => (
    <svg viewBox="0 0 24 24" width="16" height="16" {...props}>
      <path
        d="M3 6h18"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M8 6V4h8v2"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M6 6l1 16h10l1-16"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M10 11v6M14 11v6"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  ),
  move: (props) => (
    <svg viewBox="0 0 24 24" width="16" height="16" {...props}>
      <path
        d="M12 2l3 3h-2v4h-2V5H9l3-3z"
        fill="currentColor"
      />
      <path
        d="M12 22l-3-3h2v-4h2v4h2l-3 3z"
        fill="currentColor"
      />
      <path
        d="M2 12l3-3v2h4v2H5v2l-3-3z"
        fill="currentColor"
      />
      <path
        d="M22 12l-3 3v-2h-4v-2h4V9l3 3z"
        fill="currentColor"
      />
    </svg>
  ),
};

const seedEmployees = [
  {
    id: "ceo",
    name: "John Smith",
    title: "Delivery Head (DH)",
    dept: "Executive",
    email: "john.smith@company.com",
    phone: "+1 234 567 8900",
    managerId: null, // ✅ top-most
    color: "#7c3aed",
  },
  {
    id: "cto",
    name: "Sarah Johnson",
    title: "Chief Technology Officer",
    dept: "Technology",
    email: "sarah.j@company.com",
    phone: "+1 234 567 8901",
    managerId: "ceo",
    color: "#2563eb",
  },
  {
    id: "cfo",
    name: "David Brown",
    title: "Chief Financial Officer",
    dept: "Finance",
    email: "david.b@company.com",
    phone: "+1 234 567 8904",
    managerId: "ceo",
    color: "#f59e0b",
  },
];

const ORG_KEY = "cm_intranet_org_v1";

function Modal({ open, title, children, onClose }) {
  if (!open) return null;
  return (
    <div style={S.backdrop} onMouseDown={onClose}>
      <div style={S.modal} onMouseDown={(e) => e.stopPropagation()}>
        <div style={S.modalHeader}>
          <div style={S.modalTitle}>{title}</div>
          <button style={S.modalClose} onClick={onClose}>
            ✕
          </button>
        </div>
        <div style={S.modalBody}>{children}</div>
      </div>
    </div>
  );
}

function countReports(employees, id) {
  return employees.filter((e) => e.managerId === id).length;
}

export default function OrganizationChart() {
  // ✅ Persist employees in localStorage so refresh doesn't lose changes
  const [employees, setEmployees] = useState(() => {
    try {
      const saved = localStorage.getItem(ORG_KEY);
      return saved ? JSON.parse(saved) : seedEmployees;
    } catch {
      return seedEmployees;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(ORG_KEY, JSON.stringify(employees));
    } catch {
      // ignore storage failures
    }
  }, [employees]);

  const [layout, setLayout] = useState("vertical"); // "vertical" or "horizontal"
  const [expanded, setExpanded] = useState(true);
  const [q, setQ] = useState("");

  const [showAdd, setShowAdd] = useState(false);

  // ✅ IMPORTANT: managerId default is "" (UI means Top), saved as null
  const [form, setForm] = useState({
    name: "",
    title: "",
    dept: "",
    email: "",
    phone: "",
    managerId: "", // "" => Top / No manager
    color: "#2563eb",
  });

  const [editingId, setEditingId] = useState(null);

  const totalEmployees = employees.length;

  const byId = useMemo(() => {
    const m = new Map();
    employees.forEach((e) => m.set(e.id, e));
    return m;
  }, [employees]);

  // root = the person with no manager
  const root = employees.find((e) => e.managerId === null);

  const filteredEmployees = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return employees;
    return employees.filter(
      (e) =>
        (e.name || "").toLowerCase().includes(needle) ||
        (e.title || "").toLowerCase().includes(needle) ||
        (e.dept || "").toLowerCase().includes(needle) ||
        (e.email || "").toLowerCase().includes(needle)
    );
  }, [employees, q]);

  function childrenOf(id) {
    return employees.filter((e) => e.managerId === id);
  }

  function safeId() {
    return "emp_" + Math.random().toString(16).slice(2);
  }

  function normalizeForm(f) {
    return {
      ...f,
      managerId: f.managerId === "" ? null : f.managerId,
    };
  }

  function onCreateOrUpdate() {
    if (!form.name.trim() || !form.title.trim()) return;

    const normalizedForm = normalizeForm(form);

    if (editingId) {
      setEmployees((prev) =>
        prev.map((e) => (e.id === editingId ? { ...e, ...normalizedForm } : e))
      );
    } else {
      setEmployees((prev) => [
        ...prev,
        {
          id: safeId(),
          ...normalizedForm,
        },
      ]);
    }

    setShowAdd(false);
    setEditingId(null);
    setForm({
      name: "",
      title: "",
      dept: "",
      email: "",
      phone: "",
      managerId: "", // reset to top
      color: "#2563eb",
    });
  }

  function onEdit(emp) {
    setEditingId(emp.id);
    setForm({
      name: emp.name || "",
      title: emp.title || "",
      dept: emp.dept || "",
      email: emp.email || "",
      phone: emp.phone || "",
      // ✅ Fix: keep null as "" so CEO won't be forced to "ceo"
      managerId: emp.managerId ?? "",
      color: emp.color || "#2563eb",
    });
    setShowAdd(true);
  }

  function onDelete(empId) {
    // Prevent delete root
    if (empId === root?.id) return;

    // Reassign children to root (or manager)
    setEmployees((prev) => {
      const emp = prev.find((x) => x.id === empId);
      const mgr = emp?.managerId || root?.id || null;
      return prev
        .filter((x) => x.id !== empId)
        .map((x) => (x.managerId === empId ? { ...x, managerId: mgr } : x));
    });
  }

  // Simple “move” = choose manager via prompt (minimal)
  function onMove(emp) {
    const newMgr = window.prompt(
      "Enter manager id (blank = Top / No manager). Example: ceo / cto / cfo / emp_....",
      emp.managerId || ""
    );

    if (newMgr === null) return; // user cancelled

    const trimmed = (newMgr || "").trim();
    const nextManagerId = trimmed === "" ? null : trimmed;

    // Prevent selecting self as manager
    if (nextManagerId === emp.id) {
      alert("An employee cannot report to themselves.");
      return;
    }

    // If not top, manager must exist
    if (nextManagerId !== null && !byId.get(nextManagerId)) {
      alert("Manager id not found.");
      return;
    }

    setEmployees((prev) =>
      prev.map((x) => (x.id === emp.id ? { ...x, managerId: nextManagerId } : x))
    );
  }

  function Node({ emp }) {
    const reports = countReports(employees, emp.id);

    return (
      <div style={S.card(emp.color)}>
        <div style={S.cardTop(emp.color)}>
          <div style={{ fontWeight: 900, fontSize: 14, color: "#fff" }}>
            {emp.name}
          </div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.9)" }}>
            {emp.title}
          </div>

          <div style={S.actions}>
            <button style={S.actionBtn} title="Edit" onClick={() => onEdit(emp)}>
              {I.edit({ style: { color: "#fff" } })}
            </button>
            <button style={S.actionBtn} title="Move" onClick={() => onMove(emp)}>
              {I.move({ style: { color: "#fff" } })}
            </button>
            <button
              style={S.actionBtn}
              title="Delete"
              onClick={() => onDelete(emp.id)}
              disabled={emp.id === root?.id}
            >
              {I.trash({
                style: {
                  color:
                    emp.id === root?.id ? "rgba(255,255,255,0.5)" : "#fff",
                },
              })}
            </button>
          </div>
        </div>

        <div style={S.cardBody}>
          <div style={S.kv}>
            <b>Dept:</b> {emp.dept || "-"}
          </div>
          <div style={S.kv}>
            <b>Email:</b> {emp.email || "-"}
          </div>
          <div style={S.kv}>
            <b>Phone:</b> {emp.phone || "-"}
          </div>
          <div style={S.kv}>
            <b>Reports:</b> {reports}
          </div>
        </div>

        <div style={S.cardFooter}>
          <button
            style={S.smallBtn}
            onClick={() => {
              setEditingId(null);
              setForm((f) => ({
                ...f,
                name: "",
                title: "",
                dept: "",
                email: "",
                phone: "",
                managerId: emp.id, // report to this emp
                color: emp.color || "#2563eb",
              }));
              setShowAdd(true);
            }}
          >
            + Add Report
          </button>
        </div>
      </div>
    );
  }

  function Tree({ empId }) {
    const emp = employees.find((e) => e.id === empId);
    if (!emp) return null;

    // Search filter: show only nodes that match OR have matching descendants
    const needle = q.trim().toLowerCase();
    if (needle) {
      const selfMatch =
        (emp.name || "").toLowerCase().includes(needle) ||
        (emp.title || "").toLowerCase().includes(needle) ||
        (emp.dept || "").toLowerCase().includes(needle) ||
        (emp.email || "").toLowerCase().includes(needle);

      const kidsAll = childrenOf(emp.id);
      const anyChild = kidsAll.some((k) => {
        const s =
          (k.name || "").toLowerCase().includes(needle) ||
          (k.title || "").toLowerCase().includes(needle) ||
          (k.dept || "").toLowerCase().includes(needle) ||
          (k.email || "").toLowerCase().includes(needle);
        return s;
      });

      if (!selfMatch && !anyChild) return null;
    }

    const kids = expanded ? childrenOf(emp.id) : [];
    return (
      <div style={layout === "vertical" ? S.vNode : S.hNode}>
        <Node emp={emp} />
        {kids.length > 0 && (
          <div style={layout === "vertical" ? S.vChildren : S.hChildren}>
            {kids.map((k) => (
              <Tree key={k.id} empId={k.id} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={S.page}>
      <div style={S.header}>
        <div>
          <div style={S.title}>CM Team Chart</div>
          <div style={S.sub}>
            Edit / Move / Delete / Add employees • Persistent after refresh
          </div>
        </div>

        <div style={S.toolbar}>
          <div style={S.badge}>
            <div style={{ fontSize: 12, opacity: 0.85 }}>Total Employees</div>
            <div style={{ fontWeight: 900, fontSize: 18 }}>{totalEmployees}</div>
          </div>

          <button
            style={S.tbtn(layout === "horizontal")}
            onClick={() => setLayout("horizontal")}
          >
            Horizontal
          </button>
          <button
            style={S.tbtn(layout === "vertical")}
            onClick={() => setLayout("vertical")}
          >
            Vertical
          </button>

          <button style={S.tbtn2} onClick={() => setExpanded(true)}>
            Expand All
          </button>
          <button style={S.tbtn3} onClick={() => setExpanded(false)}>
            Collapse All
          </button>

          <button
            style={S.primary}
            onClick={() => {
              setEditingId(null);
              setForm({
                name: "",
                title: "",
                dept: "",
                email: "",
                phone: "",
                managerId: "", // default top
                color: "#2563eb",
              });
              setShowAdd(true);
            }}
          >
            + Add Employee
          </button>
        </div>
      </div>

      <div style={S.searchRow}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search employees..."
          style={S.search}
        />
        <div style={{ color: "#64748b", fontSize: 12 }}>
          Showing {filteredEmployees.length} / {totalEmployees}
        </div>
      </div>

      <div style={S.canvas}>
        {root ? <Tree empId={root.id} /> : <div>No root employee found.</div>}
      </div>

      <Modal
        open={showAdd}
        title={editingId ? "Edit Employee" : "Create Employee"}
        onClose={() => {
          setShowAdd(false);
          setEditingId(null);
        }}
      >
        <div style={S.formGrid}>
          <label style={S.lbl}>
            Name
            <input
              style={S.inp}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label style={S.lbl}>
            Title
            <input
              style={S.inp}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>

          <label style={S.lbl}>
            Department
            <input
              style={S.inp}
              value={form.dept}
              onChange={(e) => setForm({ ...form, dept: e.target.value })}
            />
          </label>

          <label style={S.lbl}>
            Email
            <input
              style={S.inp}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>

          <label style={S.lbl}>
            Phone
            <input
              style={S.inp}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>

          <label style={S.lbl}>
            Reporting To (Manager)
            <select
              style={S.inp}
              value={form.managerId ?? ""}
              onChange={(e) => setForm({ ...form, managerId: e.target.value })}
            >
              <option value="">— No Manager (Top) —</option>

              {employees
                .filter((e) => e.id !== editingId) // ✅ prevent selecting self
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.id})
                  </option>
                ))}
            </select>
          </label>

          <label style={S.lbl}>
            Card Color
            <input
              style={S.inp}
              type="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
            />
          </label>
        </div>

        <div style={S.modalActions}>
          <button
            style={S.cancel}
            onClick={() => {
              setShowAdd(false);
              setEditingId(null);
            }}
          >
            Cancel
          </button>
          <button style={S.save} onClick={onCreateOrUpdate}>
            Save
          </button>
        </div>
      </Modal>
    </div>
  );
}

const S = {
  page: { padding: 14 },
  header: {
    background: "#fff",
    border: "1px solid #e8edf6",
    borderRadius: 14,
    padding: 14,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  title: { fontSize: 22, fontWeight: 900, color: "#0b1220" },
  sub: { marginTop: 4, fontSize: 13, color: "#64748b" },

  toolbar: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
  badge: {
    padding: "10px 12px",
    borderRadius: 12,
    background: "rgba(37,99,235,0.08)",
    border: "1px solid rgba(37,99,235,0.20)",
    color: "#1d4ed8",
    minWidth: 120,
  },
  tbtn: (active) => ({
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    background: active ? "rgba(37,99,235,0.10)" : "#fff",
    cursor: "pointer",
    fontWeight: 800,
    color: "#0b1220",
  }),
  tbtn2: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(34,197,94,0.30)",
    background: "rgba(34,197,94,0.10)",
    cursor: "pointer",
    fontWeight: 800,
    color: "#166534",
  },
  tbtn3: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(249,115,22,0.30)",
    background: "rgba(249,115,22,0.10)",
    cursor: "pointer",
    fontWeight: 800,
    color: "#9a3412",
  },
  primary: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(168,85,247,0.25)",
    background: "rgba(168,85,247,0.12)",
    cursor: "pointer",
    fontWeight: 900,
    color: "#6d28d9",
  },

  searchRow: {
    marginTop: 12,
    display: "flex",
    gap: 10,
    alignItems: "center",
    justifyContent: "space-between",
  },
  search: {
    width: "100%",
    maxWidth: 520,
    padding: "12px 12px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    outline: "none",
    background: "#fff",
  },

  canvas: {
    marginTop: 14,
    background: "#fff",
    border: "1px solid #e8edf6",
    borderRadius: 14,
    padding: 18,
    minHeight: 420,
    overflow: "auto",
  },

  // Layout wrappers
  vNode: { display: "grid", placeItems: "center", gap: 18, padding: 10 },
  vChildren: {
    display: "flex",
    gap: 22,
    alignItems: "flex-start",
    justifyContent: "center",
    flexWrap: "wrap",
  },

  hNode: { display: "flex", gap: 18, alignItems: "center", padding: 10 },
  hChildren: { display: "flex", flexDirection: "column", gap: 14 },

  // Card
  card: () => ({
    width: 310,
    borderRadius: 14,
    border: "1px solid #e8edf6",
    overflow: "hidden",
    boxShadow: "0 6px 18px rgba(15,23,42,0.06)",
    background: "#fff",
  }),
  cardTop: (accent) => ({
    padding: 12,
    background: accent || "#2563eb",
    position: "relative",
  }),
  actions: {
    position: "absolute",
    right: 10,
    top: 10,
    display: "flex",
    gap: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.25)",
    background: "rgba(255,255,255,0.12)",
    cursor: "pointer",
    display: "grid",
    placeItems: "center",
  },
  cardBody: {
    padding: 12,
    display: "grid",
    gap: 6,
    color: "#0b1220",
    fontSize: 13.5,
  },
  kv: { color: "#334155" },
  cardFooter: {
    padding: 12,
    borderTop: "1px solid #eef2ff",
    display: "flex",
    justifyContent: "center",
  },
  smallBtn: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 900,
    color: "#0b1220",
  },

  // Modal
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.45)",
    display: "grid",
    placeItems: "center",
    zIndex: 9999,
    padding: 12,
  },
  modal: {
    width: "min(720px, 96vw)",
    background: "#fff",
    borderRadius: 14,
    border: "1px solid #e8edf6",
    boxShadow: "0 20px 60px rgba(0,0,0,0.22)",
    overflow: "hidden",
  },
  modalHeader: {
    padding: 14,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "1px solid #eef2ff",
  },
  modalTitle: { fontWeight: 900, fontSize: 16, color: "#0b1220" },
  modalClose: {
    border: "none",
    background: "transparent",
    cursor: "pointer",
    fontSize: 18,
  },
  modalBody: { padding: 14 },
  formGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  lbl: {
    display: "grid",
    gap: 6,
    fontSize: 13,
    fontWeight: 800,
    color: "#0b1220",
  },
  inp: { padding: "10px 10px", borderRadius: 12, border: "1px solid #d7e1f0", outline: "none" },
  modalActions: {
    padding: 14,
    borderTop: "1px solid #eef2ff",
    display: "flex",
    justifyContent: "flex-end",
    gap: 10,
  },
  cancel: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 900,
  },
  save: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(37,99,235,0.25)",
    background: "rgba(37,99,235,0.12)",
    cursor: "pointer",
    fontWeight: 900,
    color: "#1d4ed8",
  },
};
