import React, { useEffect, useMemo, useState } from "react";

/**
 * Calendar.jsx
 * Inline CSS only (NO Tailwind)
 * Safe drop-in page
 * Data persisted via localStorage
 */

const LS_EVENTS = "cm_calendar_events_v1";

/* ------------------ Helpers ------------------ */
const todayISO = () => new Date().toISOString().slice(0, 10);

function uid() {
  return "evt_" + Math.random().toString(16).slice(2);
}

function formatDate(d) {
  return new Date(d).toDateString();
}

/* ------------------ Main Component ------------------ */
export default function Calendar() {
  const [view, setView] = useState("month"); // month | week | day
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [showAdd, setShowAdd] = useState(false);

  const [filters, setFilters] = useState({
    type: "All",
    dept: "All",
  });

  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem(LS_EVENTS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: uid(),
        title: "Capital Markets Weekly Sync",
        date: todayISO(),
        type: "Meeting",
        dept: "Capital Markets",
        owner: "Sudhakar",
        desc: "Weekly platform sync",
      },
      {
        id: uid(),
        title: "Release – Trading API v2",
        date: todayISO(),
        type: "Release",
        dept: "Technology",
        owner: "Platform Team",
        desc: "Prod release window",
      },
    ];
  });

  useEffect(() => {
    localStorage.setItem(LS_EVENTS, JSON.stringify(events));
  }, [events]);

  /* ------------------ Derived ------------------ */
  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (filters.type !== "All" && e.type !== filters.type) return false;
      if (filters.dept !== "All" && e.dept !== filters.dept) return false;
      return true;
    });
  }, [events, filters]);

  const dayEvents = filteredEvents.filter((e) => e.date === selectedDate);

  /* ------------------ Actions ------------------ */
  function addEvent(evt) {
    setEvents((prev) => [...prev, evt]);
    setShowAdd(false);
  }

  function deleteEvent(id) {
    if (!window.confirm("Delete this event?")) return;
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  /* ------------------ UI ------------------ */
  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <div style={S.title}>Calendar</div>
          <div style={S.sub}>
            Organization • Capital Markets • Team Activities
          </div>
        </div>

        <div style={S.headerActions}>
          <button style={S.tab(view === "month")} onClick={() => setView("month")}>
            Month
          </button>
          <button style={S.tab(view === "week")} onClick={() => setView("week")}>
            Week
          </button>
          <button style={S.tab(view === "day")} onClick={() => setView("day")}>
            Day
          </button>
          <button style={S.primary} onClick={() => setShowAdd(true)}>
            + Add Event
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={S.filters}>
        <select
          style={S.select}
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value })}
        >
          <option>All</option>
          <option>Meeting</option>
          <option>Training</option>
          <option>Release</option>
          <option>Market Event</option>
          <option>Holiday</option>
        </select>

        <select
          style={S.select}
          value={filters.dept}
          onChange={(e) => setFilters({ ...filters, dept: e.target.value })}
        >
          <option>All</option>
          <option>Capital Markets</option>
          <option>Technology</option>
          <option>QA</option>
          <option>Product</option>
          <option>LinkedIn</option>
        </select>

        <input
          type="date"
          style={S.select}
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>

      {/* Content */}
      <div style={S.content}>
        {dayEvents.length === 0 && (
          <div style={S.empty}>No events for {formatDate(selectedDate)}</div>
        )}

        {dayEvents.map((e) => (
          <div key={e.id} style={S.card}>
            <div>
              <div style={S.cardTitle}>{e.title}</div>
              <div style={S.meta}>
                {e.type} • {e.dept} • {e.owner}
              </div>
              <div style={S.desc}>{e.desc}</div>
            </div>
            <button style={S.delete} onClick={() => deleteEvent(e.id)}>
              Delete
            </button>
          </div>
        ))}
      </div>

      {/* Add Event Modal */}
      {showAdd && (
        <AddEventModal
          date={selectedDate}
          onClose={() => setShowAdd(false)}
          onSave={addEvent}
        />
      )}
    </div>
  );
}

/* ------------------ Add Event Modal ------------------ */
function AddEventModal({ date, onClose, onSave }) {
  const [form, setForm] = useState({
    title: "",
    date,
    type: "Meeting",
    dept: "Capital Markets",
    owner: "You",
    desc: "",
  });

  function save() {
    if (!form.title.trim()) return alert("Title required");
    onSave({ ...form, id: uid() });
  }

  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={S.modal} onClick={(e) => e.stopPropagation()}>
        <div style={S.modalTitle}>Add Calendar Event</div>

        <input
          style={S.input}
          placeholder="Event title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <input
          type="date"
          style={S.input}
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
        />

        <select
          style={S.input}
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        >
          <option>Meeting</option>
          <option>Training</option>
          <option>Release</option>
          <option>Market Event</option>
          <option>Holiday</option>
        </select>

        <select
          style={S.input}
          value={form.dept}
          onChange={(e) => setForm({ ...form, dept: e.target.value })}
        >
          <option>Capital Markets</option>
          <option>Technology</option>
          <option>QA</option>
          <option>Product</option>
        </select>

        <textarea
          style={{ ...S.input, height: 80 }}
          placeholder="Description"
          value={form.desc}
          onChange={(e) => setForm({ ...form, desc: e.target.value })}
        />

        <div style={S.modalActions}>
          <button style={S.btn} onClick={onClose}>
            Cancel
          </button>
          <button style={S.primary} onClick={save}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------ Styles ------------------ */
const S = {
  page: { padding: 18, background: "#f5f7fb", minHeight: "100vh" },

  header: {
    background: "#fff",
    borderRadius: 14,
    padding: 14,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    border: "1px solid #e8edf6",
  },
  title: { fontSize: 22, fontWeight: 900 },
  sub: { fontSize: 13, color: "#64748b", marginTop: 4 },

  headerActions: { display: "flex", gap: 8, flexWrap: "wrap" },
  tab: (on) => ({
    padding: "8px 12px",
    borderRadius: 10,
    border: "1px solid #d7e1f0",
    background: on ? "#eef4ff" : "#fff",
    cursor: "pointer",
    fontWeight: 800,
  }),
  primary: {
    padding: "8px 14px",
    borderRadius: 10,
    border: "1px solid #2563eb",
    background: "#2563eb",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 900,
  },

  filters: {
    marginTop: 12,
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
  },
  select: {
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid #d7e1f0",
  },

  content: { marginTop: 14, display: "grid", gap: 12 },
  empty: { color: "#64748b", fontStyle: "italic" },

  card: {
    background: "#fff",
    borderRadius: 14,
    padding: 14,
    border: "1px solid #e8edf6",
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
  },
  cardTitle: { fontWeight: 900 },
  meta: { fontSize: 12, color: "#64748b", marginTop: 4 },
  desc: { marginTop: 6, fontSize: 13 },
  delete: {
    border: "1px solid rgba(239,68,68,0.4)",
    background: "rgba(239,68,68,0.1)",
    color: "#b91c1c",
    borderRadius: 10,
    cursor: "pointer",
    padding: "6px 10px",
    fontWeight: 800,
  },

  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.45)",
    display: "grid",
    placeItems: "center",
    zIndex: 9999,
  },
  modal: {
    background: "#fff",
    width: "min(420px, 92vw)",
    borderRadius: 14,
    padding: 16,
    border: "1px solid #e8edf6",
  },
  modalTitle: { fontWeight: 900, fontSize: 16, marginBottom: 10 },

  input: {
    width: "100%",
    padding: "10px",
    borderRadius: 10,
    border: "1px solid #d7e1f0",
    marginBottom: 10,
  },
  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 10,
  },
  btn: {
    padding: "8px 12px",
    borderRadius: 10,
    border: "1px solid #d7e1f0",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 800,
  },
};
