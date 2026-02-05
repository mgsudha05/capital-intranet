import React, { useMemo, useRef, useState, useEffect } from "react";

/**
 * Documents.jsx (Inline CSS, no Tailwind)
 * ✅ Create Folder (persist)
 * ✅ Upload (file picker + save metadata)
 * ✅ Store documents under folder
 * ✅ Search filters docs
 * ✅ Star/Unstar
 * ✅ Multi-select actions: Delete / Download
 * ✅ Folder filters (Quick Access + My Folders)
 *
 * NOTE:
 * - This stores metadata in localStorage.
 * - Actual File objects are kept in memory for the session (so download works for newly uploaded files).
 * - Next step: connect to FastAPI for real file persistence (recommended).
 */

// Simple inline SVG icons (no lucide, no tailwind)

const API = "http://127.0.0.1:8000/api/v1";

async function apiGet(path) {
  const r = await fetch(API + path);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

async function apiPost(path, body, isForm=false) {
  const r = await fetch(API + path, {
    method: "POST",
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body)
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

async function apiDelete(path) {
  const r = await fetch(API + path, { method: "DELETE" });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}


const I = {
  folder: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M3 7a2 2 0 012-2h5l2 2h9a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
    </svg>
  ),
  file: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <path d="M14 2v6h6" />
    </svg>
  ),
  search: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.35-4.35" />
    </svg>
  ),
  upload: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M12 16V4" />
      <path d="M7 9l5-5 5 5" />
      <path d="M20 20H4" />
    </svg>
  ),
  filter: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M3 4h18l-7 8v6l-4 2v-8L3 4z" />
    </svg>
  ),
  grid: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
    </svg>
  ),
  list: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3 6h1M3 12h1M3 18h1" />
    </svg>
  ),
  star: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
    </svg>
  ),
  dots: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M12 12h.01M12 5h.01M12 19h.01" />
    </svg>
  ),
  chevron: (p) => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" {...p}>
      <path d="M9 18l6-6-6-6" />
    </svg>
  ),
};

const LS_FOLDERS = "cm_docs_custom_folders_v1";
const LS_DOCS = "cm_docs_documents_v1";

function fmtBytes(bytes) {
  if (!Number.isFinite(bytes)) return "-";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n = n / 1024;
    i++;
  }
  return `${n.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function nowHuman() {
  // keep it simple
  const d = new Date();
  return d.toLocaleString();
}

function safeId(prefix = "doc") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

export default function Documents() {
  const fileInputRef = useRef(null);

  const [viewMode, setViewMode] = useState("grid");
  const [selectedFolder, setSelectedFolder] = useState("All Documents");
  const [selectedItems, setSelectedItems] = useState([]);

  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [folderCategory, setFolderCategory] = useState("Projects");

  const [showUpload, setShowUpload] = useState(false);
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploadAuthor, setUploadAuthor] = useState("You");
  const [uploadCategory, setUploadCategory] = useState("Projects");
  const [uploadToFolderId, setUploadToFolderId] = useState("all"); // "all" or a custom folder id

  const [search, setSearch] = useState("");

  // In-memory file store for this session (so Download works for uploaded docs)
  const [fileStore, setFileStore] = useState(() => new Map());




  const folders = [
    { name: "All Documents", countKey: "all" },
    { name: "My Documents", countKey: "mine" },
    { name: "Shared with Me", countKey: "shared" },
    { name: "Recent", countKey: "recent" },
    { name: "Starred", countKey: "starred" },
  ];

  const categories = [
    { name: "HR & Policies", pill: S.pillBlue },
    { name: "Finance", pill: S.pillGreen },
    { name: "Projects", pill: S.pillPurple },
    { name: "Legal", pill: S.pillRed },
    { name: "Marketing", pill: S.pillOrange },
  ];

  const folderTemplates = [
    { name: "Project Folder", icon: "📁", description: "For project documentation and deliverables" },
    { name: "Department Folder", icon: "🏢", description: "For department-specific documents" },
    { name: "Client Folder", icon: "👥", description: "For client-related files and contracts" },
    { name: "Archive Folder", icon: "📦", description: "For historical or archived documents" },
  ];

  // ✅ Persisted folders
  const [customFolders, setCustomFolders] = useState(() => {
    try {
      const saved = localStorage.getItem(LS_FOLDERS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: "fld_1", name: "Client Contracts 2025", category: "Legal", items: 0 },
      { id: "fld_2", name: "Annual Reports", category: "Finance", items: 0 },
      { id: "fld_3", name: "Team Resources", category: "HR & Policies", items: 0 },
      { id: "fld_4", name: "Product Launch 2025", category: "Projects", items: 0 },
    ];
  });

  // ✅ Persisted documents (metadata)
  const [docs, setDocs] = useState(() => {
    try {
      const saved = localStorage.getItem(LS_DOCS);
      if (saved) return JSON.parse(saved);
    } catch {}
    // seed docs
    return [
      { id: "seed_1", name: "Q4 Financial Report 2024.pdf", type: "PDF", sizeBytes: 2.4 * 1024 * 1024, modified: "2 hours ago", author: "John Smith", category: "Finance", starred: true, folderId: "all", owner: "me" },
      { id: "seed_2", name: "Employee Handbook 2025.docx", type: "DOCX", sizeBytes: 1.8 * 1024 * 1024, modified: "1 day ago", author: "Sarah Johnson", category: "HR & Policies", starred: false, folderId: "all", owner: "me" },
      { id: "seed_3", name: "Project Roadmap Q1.xlsx", type: "XLSX", sizeBytes: 856 * 1024, modified: "3 days ago", author: "Mike Chen", category: "Projects", starred: true, folderId: "fld_4", owner: "me" },
      { id: "seed_4", name: "Brand Guidelines.pdf", type: "PDF", sizeBytes: 5.2 * 1024 * 1024, modified: "1 week ago", author: "Emma Davis", category: "Marketing", starred: false, folderId: "all", owner: "shared" },
      { id: "seed_5", name: "Contract Template.docx", type: "DOCX", sizeBytes: 124 * 1024, modified: "2 weeks ago", author: "Legal Team", category: "Legal", starred: false, folderId: "fld_1", owner: "me" },
      { id: "seed_6", name: "Meeting Notes Jan 2025.pdf", type: "PDF", sizeBytes: 445 * 1024, modified: "3 hours ago", author: "You", category: "Projects", starred: false, folderId: "fld_4", owner: "me" },
    ];
  });

  // persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LS_FOLDERS, JSON.stringify(customFolders));
    } catch {}
  }, [customFolders]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_DOCS, JSON.stringify(docs));
    } catch {}
  }, [docs]);

  // Keep folder item counts in sync (computed)
  const folderCounts = useMemo(() => {
    const counts = new Map();
    counts.set("all", docs.length);
    counts.set("starred", docs.filter((d) => d.starred).length);
    counts.set("mine", docs.filter((d) => d.owner === "me").length);
    counts.set("shared", docs.filter((d) => d.owner === "shared").length);

    // recent: last 7 days (best-effort; for seed "human strings", treat as recent)
    const recentIds = new Set();
    docs.forEach((d) => {
      if (d.modified?.includes("hour") || d.modified?.includes("day")) recentIds.add(d.id);
    });
    counts.set("recent", recentIds.size);

    // custom folder counts
    customFolders.forEach((f) => {
      counts.set(f.id, docs.filter((d) => d.folderId === f.id).length);
    });

    return counts;
  }, [docs, customFolders]);

  // update customFolders.items for UI (non-breaking)
  useEffect(() => {
    setCustomFolders((prev) =>
      prev.map((f) => ({
        ...f,
        items: folderCounts.get(f.id) || 0,
      }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folderCounts]);

  const toggleSelection = (id) => {
    setSelectedItems((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const clearSelection = () => setSelectedItems([]);

  const categoryPill = (catName) => categories.find((c) => c.name === catName)?.pill || S.pillGray;

  const selectedFolderMeta = useMemo(() => {
    // quick access
    const qa = folders.find((f) => f.name === selectedFolder);
    if (qa) return { type: "quick", key: qa.countKey };

    // custom folder
    const cf = customFolders.find((f) => f.name === selectedFolder);
    if (cf) return { type: "custom", key: cf.id };

    return { type: "quick", key: "all" };
  }, [selectedFolder, folders, customFolders]);

  const filteredDocs = useMemo(() => {
    const s = search.trim().toLowerCase();

    return docs.filter((d) => {
      // folder filter
      const key = selectedFolderMeta.key;
      if (selectedFolderMeta.type === "quick") {
        if (key === "all") {
          // no filter
        } else if (key === "starred") {
          if (!d.starred) return false;
        } else if (key === "mine") {
          if (d.owner !== "me") return false;
        } else if (key === "shared") {
          if (d.owner !== "shared") return false;
        } else if (key === "recent") {
          if (!(d.modified?.includes("hour") || d.modified?.includes("day"))) return false;
        }
      } else {
        // custom folder
        if (d.folderId !== key) return false;
      }

      // search filter
      if (!s) return true;
      return (
        (d.name || "").toLowerCase().includes(s) ||
        (d.author || "").toLowerCase().includes(s) ||
        (d.category || "").toLowerCase().includes(s) ||
        (d.type || "").toLowerCase().includes(s)
      );
    });
  }, [docs, search, selectedFolderMeta]);

  const handleCreateFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;

    // prevent duplicates by name
    const exists = customFolders.some((f) => f.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      alert("Folder already exists with same name.");
      return;
    }

    const id = safeId("fld");
    setCustomFolders((prev) => [...prev, { id, name, category: folderCategory, items: 0 }]);
    setNewFolderName("");
    setFolderCategory("Projects");
    setShowCreateFolder(false);

    // jump to new folder
    setSelectedFolder(name);
  };

  function openUpload() {
    // default upload folder: if user is inside a custom folder, upload into that folder
    if (selectedFolderMeta.type === "custom") {
      setUploadToFolderId(selectedFolderMeta.key);
    } else {
      setUploadToFolderId("all");
    }
    setUploadCategory("Projects");
    setUploadFiles([]);
    setShowUpload(true);
  }

  function pickFiles() {
    if (fileInputRef.current) fileInputRef.current.click();
  }

  function onFilesChosen(e) {
    const files = Array.from(e.target.files || []);
    setUploadFiles(files);
    // reset input so selecting same file again triggers onChange
    e.target.value = "";
  }

  function guessType(filename) {
    const parts = String(filename).split(".");
    const ext = (parts[parts.length - 1] || "").toUpperCase();
    return ext || "FILE";
  }

  function uploadNow() {
    if (!uploadFiles.length) {
      alert("Please select at least one file.");
      return;
    }

    // Create docs metadata + store File objects in session store
    const newDocs = uploadFiles.map((f) => {
      const id = safeId("doc");
      return {
        id,
        name: f.name,
        type: guessType(f.name),
        sizeBytes: f.size,
        modified: nowHuman(),
        author: uploadAuthor || "You",
        category: uploadCategory || "Projects",
        starred: false,
        folderId: uploadToFolderId === "all" ? "all" : uploadToFolderId,
        owner: "me",
      };
    });

    setDocs((prev) => [...newDocs, ...prev]);

    // session file store
    setFileStore((prev) => {
      const next = new Map(prev);
      uploadFiles.forEach((f, idx) => {
        next.set(newDocs[idx].id, f);
      });
      return next;
    });

    setShowUpload(false);
    setUploadFiles([]);
  }

  function toggleStar(docId) {
    setDocs((prev) => prev.map((d) => (d.id === docId ? { ...d, starred: !d.starred } : d)));
  }

  function deleteSelected() {
    if (!selectedItems.length) return;
    const ok = window.confirm(`Delete ${selectedItems.length} document(s)?`);
    if (!ok) return;

    setDocs((prev) => prev.filter((d) => !selectedItems.includes(d.id)));

    setFileStore((prev) => {
      const next = new Map(prev);
      selectedItems.forEach((id) => next.delete(id));
      return next;
    });

    clearSelection();
  }

  function downloadSelected() {
    if (!selectedItems.length) return;

    // Download only those which exist in fileStore (uploaded in this session)
    const downloadable = selectedItems
      .map((id) => ({ id, file: fileStore.get(id) }))
      .filter((x) => !!x.file);

    if (!downloadable.length) {
      alert("Download works for newly uploaded documents (current session). Next step is FastAPI storage to enable downloads after refresh.");
      return;
    }

    downloadable.forEach(({ file }) => {
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  function shareSelected() {
    if (!selectedItems.length) return;
    alert("Share action placeholder. Next step: implement sharing via backend + permissions.");
  }

  return (
    <div style={S.wrap}>
      {/* Header */}
      <div style={S.header}>
        <div style={S.headerRow}>
          <div style={S.titleWrap}>
            <span style={S.titleIcon}>{I.folder()}</span>
            <div style={S.title}>Document Management</div>
          </div>

          <div style={S.headerActions}>
            <button style={S.btnGhost} onClick={() => setShowCreateFolder(true)} type="button">
              {I.folder({ style: { marginRight: 8 } })} New Folder
            </button>

            <button style={S.btnPrimary} type="button" onClick={openUpload}>
              {I.upload({ style: { marginRight: 8 } })} Upload
            </button>

            {/* hidden input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: "none" }}
              onChange={onFilesChosen}
            />
          </div>
        </div>

        {/* Search */}
        <div style={S.searchRow}>
          <div style={S.searchBox}>
            <span style={S.searchIcon}>{I.search()}</span>
            <input
              style={S.searchInput}
              placeholder="Search documents, folders, author..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button style={S.btnGhost} type="button" onClick={() => alert("Filter UI placeholder (next step).")}>
            {I.filter({ style: { marginRight: 8 } })} Filter
          </button>
        </div>
      </div>

      <div style={S.body}>
        {/* Left Sidebar */}
        <aside style={S.left}>
          <div style={S.sideBlock}>
            <div style={S.sideTitle}>Quick Access</div>
            {folders.map((f) => (
              <button
                key={f.name}
                onClick={() => setSelectedFolder(f.name)}
                style={S.sideItem(selectedFolder === f.name)}
                type="button"
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  {I.folder({ style: { opacity: 0.75 } })}
                  <span style={{ fontWeight: 800 }}>{f.name}</span>
                </div>
                <span style={S.count}>{folderCounts.get(f.countKey) ?? 0}</span>
              </button>
            ))}
          </div>

          <div style={S.sideBlock}>
            <div style={S.sideTitle}>Categories</div>
            {categories.map((c) => (
              <button
                key={c.name}
                style={S.catRow}
                type="button"
                onClick={() => {
                  // quick category search filter (does not break existing search)
                  setSearch(c.name);
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ opacity: 0.7 }}>{I.file()}</span>
                  <span>{c.name}</span>
                </div>
                <span style={{ ...S.pillBase, ...c.pill }}>
                  {docs.filter((d) => d.category === c.name).length}
                </span>
              </button>
            ))}
          </div>

          <div style={S.sideBlock}>
            <div style={S.sideTitle}>My Folders</div>
            {customFolders.map((f) => (
              <button
                key={f.id}
                style={S.catRow}
                type="button"
                onClick={() => setSelectedFolder(f.name)}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ opacity: 0.8 }}>{I.folder()}</span>
                  <span>{f.name}</span>
                </div>
                <span style={S.count}>{folderCounts.get(f.id) ?? 0}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main */}
        <main style={S.main}>
          {/* Breadcrumb + View */}
          <div style={S.toolbar}>
            <div style={S.breadcrumb}>
              <span style={{ opacity: 0.7 }}>Documents</span>
              <span style={{ opacity: 0.7 }}>{I.chevron()}</span>
              <span style={{ fontWeight: 900 }}>{selectedFolder}</span>
              <span style={{ marginLeft: 10, color: "#64748b", fontWeight: 900 }}>
                ({filteredDocs.length})
              </span>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button style={S.iconToggle(viewMode === "grid")} onClick={() => setViewMode("grid")} type="button">
                {I.grid()}
              </button>
              <button style={S.iconToggle(viewMode === "list")} onClick={() => setViewMode("list")} type="button">
                {I.list()}
              </button>
            </div>
          </div>

          {/* Action Bar */}
          {selectedItems.length > 0 && (
            <div style={S.selectionBar}>
              <div style={{ fontWeight: 800 }}>
                {selectedItems.length} item{selectedItems.length > 1 ? "s" : ""} selected
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button style={S.btnGhost} type="button" onClick={downloadSelected}>
                  Download
                </button>
                <button style={S.btnGhost} type="button" onClick={shareSelected}>
                  Share
                </button>
                <button style={S.btnDanger} type="button" onClick={deleteSelected}>
                  Delete
                </button>
              </div>
            </div>
          )}

          {/* Content */}
          {viewMode === "grid" ? (
            <div style={S.grid}>
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => toggleSelection(doc.id)}
                  style={S.card(selectedItems.includes(doc.id))}
                >
                  <div style={S.cardTop}>
                    <div style={S.fileIcon}>{I.file()}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button
                        title={doc.starred ? "Unstar" : "Star"}
                        style={S.starBtn(doc.starred)}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStar(doc.id);
                        }}
                      >
                        {I.star({})}
                      </button>
                      <button style={S.moreBtn} type="button" onClick={(e) => e.stopPropagation()}>
                        {I.dots()}
                      </button>
                    </div>
                  </div>

                  <div style={S.docName} title={doc.name}>
                    {doc.name}
                  </div>

                  <div style={S.metaRow}>
                    <span style={S.meta}>{doc.type}</span>
                    <span style={S.meta}>{fmtBytes(doc.sizeBytes)}</span>
                  </div>

                  <div style={S.bottomRow}>
                    <span style={S.meta2}>{doc.author}</span>
                    <span style={S.meta2}>{doc.modified}</span>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <span style={{ ...S.pillBase, ...categoryPill(doc.category) }}>{doc.category}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={S.tableWrap}>
              <div style={S.tableHeader}>
                <div style={{ width: 36 }}></div>
                <div style={{ flex: 3, fontWeight: 900 }}>Name</div>
                <div style={{ flex: 2, fontWeight: 900 }}>Author</div>
                <div style={{ flex: 2, fontWeight: 900 }}>Category</div>
                <div style={{ flex: 2, fontWeight: 900 }}>Modified</div>
                <div style={{ flex: 1, fontWeight: 900 }}>Size</div>
              </div>

              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  style={S.tableRow(selectedItems.includes(doc.id))}
                  onClick={() => toggleSelection(doc.id)}
                >
                  <div style={{ width: 36 }}>
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(doc.id)}
                      onChange={() => {}}
                    />
                  </div>

                  <div style={{ flex: 3, display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ opacity: 0.8 }}>{I.file()}</span>
                    <span style={{ fontWeight: 800 }}>{doc.name}</span>
                    <button
                      title={doc.starred ? "Unstar" : "Star"}
                      style={S.starBtn(doc.starred)}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStar(doc.id);
                      }}
                    >
                      {I.star({})}
                    </button>
                  </div>

                  <div style={{ flex: 2, color: "#475569" }}>{doc.author}</div>
                  <div style={{ flex: 2 }}>
                    <span style={{ ...S.pillBase, ...categoryPill(doc.category) }}>{doc.category}</span>
                  </div>
                  <div style={{ flex: 2, color: "#475569" }}>{doc.modified}</div>
                  <div style={{ flex: 1, color: "#475569" }}>{fmtBytes(doc.sizeBytes)}</div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Create Folder Modal */}
      {showCreateFolder && (
        <div style={S.modalOverlay} onClick={() => setShowCreateFolder(false)}>
          <div style={S.modal} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalHead}>
              <div style={{ fontSize: 18, fontWeight: 900 }}>Create New Folder</div>
              <button style={S.btnGhost} onClick={() => setShowCreateFolder(false)} type="button">Close</button>
            </div>

            <div style={S.modalBody}>
              <div style={S.field}>
                <div style={S.label}>Folder Name</div>
                <input
                  style={S.input}
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Enter folder name..."
                  autoFocus
                />
              </div>

              <div style={S.field}>
                <div style={S.label}>Category</div>
                <select style={S.input} value={folderCategory} onChange={(e) => setFolderCategory(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={S.field}>
                <div style={S.label}>Folder Templates</div>
                <div style={S.templateGrid}>
                  {folderTemplates.map((t) => (
                    <button
                      key={t.name}
                      style={S.templateCard}
                      type="button"
                      onClick={() => setNewFolderName(t.name)}
                    >
                      <div style={{ fontSize: 22 }}>{t.icon}</div>
                      <div style={{ fontWeight: 900, marginTop: 6 }}>{t.name}</div>
                      <div style={{ color: "#64748b", fontSize: 12, marginTop: 4 }}>{t.description}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div style={S.modalFoot}>
              <button style={S.btnGhost} onClick={() => setShowCreateFolder(false)} type="button">Cancel</button>
              <button
                style={S.btnPrimary}
                onClick={handleCreateFolder}
                disabled={!newFolderName.trim()}
                type="button"
              >
                Create Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div style={S.modalOverlay} onClick={() => setShowUpload(false)}>
          <div style={S.modal} onClick={(e) => e.stopPropagation()}>
            <div style={S.modalHead}>
              <div style={{ fontSize: 18, fontWeight: 900 }}>Upload Documents</div>
              <button style={S.btnGhost} onClick={() => setShowUpload(false)} type="button">Close</button>
            </div>

            <div style={S.modalBody}>
              <div style={S.field}>
                <div style={S.label}>Target Folder</div>
                <select
                  style={S.input}
                  value={uploadToFolderId}
                  onChange={(e) => setUploadToFolderId(e.target.value)}
                >
                  <option value="all">All Documents (root)</option>
                  {customFolders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={S.row2}>
                <div style={S.field}>
                  <div style={S.label}>Author</div>
                  <input
                    style={S.input}
                    value={uploadAuthor}
                    onChange={(e) => setUploadAuthor(e.target.value)}
                    placeholder="Author name..."
                  />
                </div>

                <div style={S.field}>
                  <div style={S.label}>Category</div>
                  <select
                    style={S.input}
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={S.uploadBox}>
                <div style={{ fontWeight: 900, marginBottom: 6 }}>Files</div>
                <div style={{ color: "#64748b", fontSize: 13, marginBottom: 10 }}>
                  Choose one or more files. (Stored locally for now; backend upload comes next.)
                </div>

                <button style={S.btnGhost} type="button" onClick={pickFiles}>
                  {I.upload({ style: { marginRight: 8 } })} Select Files
                </button>

                {uploadFiles.length > 0 && (
                  <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                    {uploadFiles.map((f) => (
                      <div key={f.name + f.size} style={S.fileRow}>
                        <span style={{ opacity: 0.8 }}>{I.file()}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
                          <div style={{ color: "#64748b", fontSize: 12 }}>{fmtBytes(f.size)}</div>
                        </div>
                        <button
                          style={S.btnDanger}
                          type="button"
                          onClick={() => setUploadFiles((prev) => prev.filter((x) => x !== f))}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={S.modalFoot}>
              <button style={S.btnGhost} onClick={() => setShowUpload(false)} type="button">
                Cancel
              </button>
              <button
                style={S.btnPrimary}
                type="button"
                onClick={uploadNow}
                disabled={!uploadFiles.length}
              >
                Upload
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const S = {
  wrap: { minHeight: "100vh", background: "#f5f7fb" },

  header: {
    position: "sticky",
    top: 0,
    zIndex: 10,
    background: "#fff",
    borderBottom: "1px solid #e8edf6",
    padding: "16px 18px",
  },
  headerRow: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 },
  titleWrap: { display: "flex", alignItems: "center", gap: 10 },
  titleIcon: { color: "#2563eb" },
  title: { fontSize: 22, fontWeight: 900, color: "#0b1220" },
  headerActions: { display: "flex", gap: 10, flexWrap: "wrap" },

  searchRow: { marginTop: 12, display: "flex", gap: 10, alignItems: "center" },
  searchBox: { position: "relative", flex: 1 },
  searchIcon: { position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#64748b" },
  searchInput: {
    width: "100%",
    padding: "12px 12px 12px 42px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    outline: "none",
    fontSize: 14,
  },

  body: { display: "flex", gap: 12, padding: 18 },

  left: {
    width: 280,
    background: "#fff",
    border: "1px solid #e8edf6",
    borderRadius: 14,
    padding: 12,
    height: "calc(100vh - 120px)",
    position: "sticky",
    top: 110,
    overflow: "auto",
  },

  sideBlock: { marginBottom: 16 },
  sideTitle: { fontSize: 12, fontWeight: 900, color: "#64748b", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 8 },
  sideItem: (active) => ({
    width: "100%",
    border: "1px solid " + (active ? "rgba(37,99,235,0.35)" : "transparent"),
    background: active ? "rgba(37,99,235,0.08)" : "transparent",
    color: "#0b1220",
    padding: "10px 10px",
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    cursor: "pointer",
    marginTop: 6,
    textAlign: "left",
  }),
  catRow: {
    width: "100%",
    border: "1px solid transparent",
    background: "transparent",
    color: "#0b1220",
    padding: "10px 10px",
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    cursor: "pointer",
    marginTop: 6,
    textAlign: "left",
  },

  main: { flex: 1, minWidth: 0 },

  toolbar: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  breadcrumb: { display: "flex", alignItems: "center", gap: 8, color: "#0b1220", flexWrap: "wrap" },

  iconToggle: (active) => ({
    width: 38,
    height: 38,
    borderRadius: 12,
    border: "1px solid " + (active ? "#c9d7f5" : "#e8edf6"),
    background: active ? "#eef4ff" : "#fff",
    cursor: "pointer",
    display: "grid",
    placeItems: "center",
    color: "#0b1220",
  }),

  selectionBar: {
    background: "#eef4ff",
    border: "1px solid #c9d7f5",
    borderRadius: 14,
    padding: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 10,
    flexWrap: "wrap",
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: 12,
  },
  card: (selected) => ({
    background: selected ? "#eef4ff" : "#fff",
    border: "2px solid " + (selected ? "#2563eb" : "#e8edf6"),
    borderRadius: 14,
    padding: 12,
    cursor: "pointer",
    boxShadow: "0 6px 18px rgba(15,23,42,0.04)",
  }),
  cardTop: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  fileIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    background: "#eef4ff",
    border: "1px solid #dbe6ff",
    color: "#2563eb",
    display: "grid",
    placeItems: "center",
  },
  moreBtn: {
    border: "1px solid #e8edf6",
    background: "#fff",
    borderRadius: 12,
    width: 34,
    height: 34,
    cursor: "pointer",
    display: "grid",
    placeItems: "center",
  },
  starBtn: (on) => ({
    border: "1px solid " + (on ? "rgba(245,158,11,0.45)" : "#e8edf6"),
    background: on ? "rgba(245,158,11,0.12)" : "#fff",
    color: on ? "#b45309" : "#0b1220",
    borderRadius: 12,
    width: 34,
    height: 34,
    cursor: "pointer",
    display: "grid",
    placeItems: "center",
  }),
  docName: { fontWeight: 900, color: "#0b1220", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  metaRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  meta: { fontSize: 12, color: "#64748b", fontWeight: 800 },
  bottomRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
  meta2: { fontSize: 12.5, color: "#475569", fontWeight: 700 },

  tableWrap: { background: "#fff", border: "1px solid #e8edf6", borderRadius: 14, overflow: "hidden" },
  tableHeader: { display: "flex", gap: 12, padding: 12, background: "#f8fafc", borderBottom: "1px solid #e8edf6", color: "#0b1220" },
  tableRow: (selected) => ({
    display: "flex",
    gap: 12,
    padding: 12,
    borderBottom: "1px solid #eef2ff",
    background: selected ? "#eef4ff" : "#fff",
    cursor: "pointer",
    alignItems: "center",
  }),

  btnPrimary: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid #1d4ed8",
    background: "#2563eb",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 900,
    display: "flex",
    alignItems: "center",
    opacity: 1,
  },
  btnGhost: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid #d7e1f0",
    background: "#fff",
    color: "#0b1220",
    cursor: "pointer",
    fontWeight: 900,
    display: "flex",
    alignItems: "center",
  },
  btnDanger: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid rgba(239,68,68,0.35)",
    background: "rgba(239,68,68,0.10)",
    color: "#b91c1c",
    cursor: "pointer",
    fontWeight: 900,
  },
  count: { fontSize: 12, color: "#64748b", fontWeight: 900 },

  pillBase: { fontSize: 12, fontWeight: 900, padding: "4px 10px", borderRadius: 999, border: "1px solid transparent" },
  pillBlue: { background: "rgba(59,130,246,0.10)", border: "1px solid rgba(59,130,246,0.25)", color: "#1d4ed8" },
  pillGreen: { background: "rgba(34,197,94,0.10)", border: "1px solid rgba(34,197,94,0.25)", color: "#15803d" },
  pillPurple: { background: "rgba(168,85,247,0.10)", border: "1px solid rgba(168,85,247,0.25)", color: "#7c3aed" },
  pillRed: { background: "rgba(239,68,68,0.10)", border: "1px solid rgba(239,68,68,0.25)", color: "#b91c1c" },
  pillOrange: { background: "rgba(249,115,22,0.10)", border: "1px solid rgba(249,115,22,0.25)", color: "#c2410c" },
  pillGray: { background: "rgba(100,116,139,0.10)", border: "1px solid rgba(100,116,139,0.25)", color: "#334155" },

  // Modal
  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.5)",
    display: "grid",
    placeItems: "center",
    zIndex: 9999,
    padding: 16,
  },
  modal: {
    width: "min(760px, 96vw)",
    background: "#fff",
    borderRadius: 16,
    border: "1px solid #e8edf6",
    boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
    overflow: "hidden",
  },
  modalHead: { padding: 14, borderBottom: "1px solid #e8edf6", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 },
  modalBody: { padding: 14, display: "grid", gap: 14 },
  modalFoot: { padding: 14, borderTop: "1px solid #e8edf6", display: "flex", justifyContent: "flex-end", gap: 10 },

  field: { display: "grid", gap: 6 },
  label: { fontSize: 13, fontWeight: 900, color: "#0b1220" },
  input: { padding: "10px 12px", borderRadius: 12, border: "1px solid #d7e1f0", outline: "none" },

  templateGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  templateCard: {
    border: "2px solid #e8edf6",
    borderRadius: 14,
    padding: 12,
    cursor: "pointer",
    background: "#fff",
    textAlign: "left",
  },

  uploadBox: {
    border: "2px dashed #d7e1f0",
    borderRadius: 14,
    padding: 12,
    background: "#fbfdff",
  },
  row2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 },
  fileRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 12,
    border: "1px solid #e8edf6",
    background: "#fff",
  },
};
