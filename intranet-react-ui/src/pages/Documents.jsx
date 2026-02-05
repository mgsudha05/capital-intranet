import React, { useMemo, useRef, useState, useEffect } from "react";

/**
 * Documents.jsx (Inline CSS, no Tailwind)
 * ✅ Create Folder (persist locally)
 * ✅ Upload to FastAPI (real file persistence)
 * ✅ List files from FastAPI per category+folder
 * ✅ Download from FastAPI
 * ✅ Delete in FastAPI
 * ✅ Search filters docs (client-side)
 * ✅ Star/Unstar (local metadata)
 * ✅ Multi-select actions: Delete / Download
 *
 * Backend endpoints used (your existing):
 * GET    /api/v1/documents?category=Projects&folder=Test
 * POST   /api/v1/documents/upload?category=Projects&folder=Test   (multipart file)
 * GET    /api/v1/documents/download?category=Projects&folder=Test&filename=a.pdf
 * DELETE /api/v1/documents?category=Projects&folder=Test&filename=a.pdf
 */

const API = "http://127.0.0.1:8000/api/v1";

async function apiGet(path) {
  const r = await fetch(API + path);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

async function apiPostForm(path, formData) {
  const r = await fetch(API + path, {
    method: "POST",
    body: formData,
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

async function apiDelete(path) {
  const r = await fetch(API + path, { method: "DELETE" });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

// Simple inline SVG icons (no lucide, no tailwind)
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
const LS_STAR = "cm_docs_star_map_v1"; // filename-based star map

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

function guessType(filename) {
  const parts = String(filename).split(".");
  const ext = (parts[parts.length - 1] || "").toUpperCase();
  return ext || "FILE";
}

function safeFolderName(name) {
  // backend folder is used in filesystem. Keep it clean.
  return String(name || "")
    .trim()
    .replace(/[\/\\?%*:|"<>]/g, "-")
    .replace(/\s+/g, " ")
    .slice(0, 60);
}

export default function Documents() {
  const fileInputRef = useRef(null);

  const [viewMode, setViewMode] = useState("grid");
  const [selectedFolder, setSelectedFolder] = useState("All Documents");
  const [selectedItems, setSelectedItems] = useState([]); // filenames (unique per folder)

  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [folderCategory, setFolderCategory] = useState("Projects");

  const [showUpload, setShowUpload] = useState(false);
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploadAuthor, setUploadAuthor] = useState("You");
  const [uploadCategory, setUploadCategory] = useState("Projects");
  const [uploadToFolderName, setUploadToFolderName] = useState("Root"); // "Root" or custom folder name

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  // sidebar quick access (UI only)
  const folders = [
    { name: "All Documents", key: "all" },
    { name: "Recent", key: "recent" },
    { name: "Starred", key: "starred" },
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

  // ✅ Persisted custom folders (UI structure)
  const [customFolders, setCustomFolders] = useState(() => {
    try {
      const saved = localStorage.getItem(LS_FOLDERS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { name: "Client Contracts 2025", category: "Legal" },
      { name: "Annual Reports", category: "Finance" },
      { name: "Team Resources", category: "HR & Policies" },
      { name: "Product Launch 2025", category: "Projects" },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(LS_FOLDERS, JSON.stringify(customFolders));
    } catch {}
  }, [customFolders]);

  // Star map persisted (keyed by: category|folder|filename)
  const [starMap, setStarMap] = useState(() => {
    try {
      const saved = localStorage.getItem(LS_STAR);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(LS_STAR, JSON.stringify(starMap));
    } catch {}
  }, [starMap]);

  // ===== Backend driven file list for current folder =====
  const [backendFiles, setBackendFiles] = useState([]); // [{filename, sizeBytes?}]

  function getCurrentLocation() {
    // Root folder = "Root" (we will store in backend as folder="Root")
    // For custom folders, folder = folder name
    if (folders.some((f) => f.name === selectedFolder)) {
      // Quick access views map to Root+Projects by default
      return { category: "Projects", folder: "Root", quick: selectedFolder };
    }
    const cf = customFolders.find((f) => f.name === selectedFolder);
    if (cf) return { category: cf.category, folder: cf.name, quick: null };
    // fallback
    return { category: "Projects", folder: "Root", quick: null };
  }

  const currentLoc = useMemo(getCurrentLocation, [selectedFolder, customFolders]);

  async function refreshFromBackend() {
    setLoading(true);
    setErrMsg("");
    try {
      const category = encodeURIComponent(currentLoc.category);
      const folder = encodeURIComponent(currentLoc.folder);
      const data = await apiGet(`/documents?category=${category}&folder=${folder}`);
      // your API returns {files: [...]}
      const files = Array.isArray(data.files) ? data.files : [];
      // normalize to objects
      setBackendFiles(files.map((x) => (typeof x === "string" ? { filename: x } : x)));
    } catch (e) {
      setBackendFiles([]);
      setErrMsg(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshFromBackend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLoc.category, currentLoc.folder]);

  // ===== Selection helpers =====
  const toggleSelection = (filename) => {
    setSelectedItems((prev) => (prev.includes(filename) ? prev.filter((i) => i !== filename) : [...prev, filename]));
  };

  const clearSelection = () => setSelectedItems([]);

  // ===== Derived documents for UI (adds metadata for display) =====
  function starKey(category, folder, filename) {
    return `${category}|${folder}|${filename}`;
  }

  const docsForUI = useMemo(() => {
    const base = backendFiles.map((f) => {
      const filename = f.filename || f.name || "";
      const key = starKey(currentLoc.category, currentLoc.folder, filename);
      return {
        filename,
        name: filename,
        type: guessType(filename),
        sizeBytes: f.sizeBytes ?? f.size ?? null,
        author: uploadAuthor || "You",
        category: currentLoc.category,
        modified: "", // backend not providing modified yet
        starred: !!starMap[key],
      };
    });

    // Quick access filters
    if (currentLoc.quick === "Starred") {
      return base.filter((d) => d.starred);
    }
    if (currentLoc.quick === "Recent") {
      // until backend sends modified, just show all
      return base;
    }
    // All Documents
    return base;
  }, [backendFiles, currentLoc, starMap, uploadAuthor]);

  const filteredDocs = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return docsForUI;
    return docsForUI.filter((d) => {
      return (
        (d.name || "").toLowerCase().includes(s) ||
        (d.type || "").toLowerCase().includes(s) ||
        (d.category || "").toLowerCase().includes(s)
      );
    });
  }, [docsForUI, search]);

  const folderCounts = useMemo(() => {
    // counts for sidebar (best effort: only for current folder from backend)
    // We'll compute custom folder counts by calling backend only when selected (keep minimum change).
    const m = new Map();
    m.set("all", backendFiles.length);
    m.set("starred", docsForUI.filter((d) => d.starred).length);
    m.set("recent", backendFiles.length);
    return m;
  }, [backendFiles, docsForUI]);

  // ===== Actions =====
  const handleCreateFolder = () => {
    const raw = newFolderName.trim();
    if (!raw) return;

    const name = safeFolderName(raw);

    const exists = customFolders.some((f) => f.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      alert("Folder already exists with same name.");
      return;
    }

    setCustomFolders((prev) => [...prev, { name, category: folderCategory }]);
    setNewFolderName("");
    setFolderCategory("Projects");
    setShowCreateFolder(false);

    // switch to it
    setSelectedFolder(name);
  };

  function openUpload() {
    // default upload target = current folder if custom, else Root
    if (folders.some((f) => f.name === selectedFolder)) {
      setUploadToFolderName("Root");
      setUploadCategory("Projects");
    } else {
      const cf = customFolders.find((f) => f.name === selectedFolder);
      setUploadToFolderName(cf?.name || "Root");
      setUploadCategory(cf?.category || "Projects");
    }
    setUploadFiles([]);
    setShowUpload(true);
  }

  function pickFiles() {
    fileInputRef.current?.click();
  }

  function onFilesChosen(e) {
    const files = Array.from(e.target.files || []);
    setUploadFiles(files);
    e.target.value = "";
  }

  async function uploadNow() {
    if (!uploadFiles.length) {
      alert("Please select at least one file.");
      return;
    }

    const targetFolder = uploadToFolderName === "Root" ? "Root" : uploadToFolderName;
    const category = uploadCategory;

    setLoading(true);
    setErrMsg("");
    try {
      for (const f of uploadFiles) {
        const fd = new FormData();
        fd.append("file", f);

        await apiPostForm(
          `/documents/upload?category=${encodeURIComponent(category)}&folder=${encodeURIComponent(targetFolder)}`,
          fd
        );
      }

      setShowUpload(false);
      setUploadFiles([]);
      // refresh list
      // If user uploaded to a different folder, switch to it
      if (targetFolder !== currentLoc.folder || category !== currentLoc.category) {
        // ensure folder exists in UI if not Root
        if (targetFolder !== "Root") {
          const exists = customFolders.some((x) => x.name === targetFolder);
          if (!exists) setCustomFolders((p) => [...p, { name: targetFolder, category }]);
          setSelectedFolder(targetFolder);
        } else {
          setSelectedFolder("All Documents");
        }
      } else {
        await refreshFromBackend();
      }
    } catch (e) {
      setErrMsg(String(e?.message || e));
      alert("Upload failed: " + String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  function toggleStar(filename) {
    const key = starKey(currentLoc.category, currentLoc.folder, filename);
    setStarMap((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function deleteSelected() {
    if (!selectedItems.length) return;
    const ok = window.confirm(`Delete ${selectedItems.length} document(s)?`);
    if (!ok) return;

    setLoading(true);
    setErrMsg("");
    try {
      for (const filename of selectedItems) {
        await apiDelete(
          `/documents?category=${encodeURIComponent(currentLoc.category)}&folder=${encodeURIComponent(currentLoc.folder)}&filename=${encodeURIComponent(filename)}`
        );
        // cleanup star map
        const key = starKey(currentLoc.category, currentLoc.folder, filename);
        setStarMap((prev) => {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        });
      }
      clearSelection();
      await refreshFromBackend();
    } catch (e) {
      setErrMsg(String(e?.message || e));
      alert("Delete failed: " + String(e?.message || e));
    } finally {
      setLoading(false);
    }
  }

  function downloadSelected() {
    if (!selectedItems.length) return;

    // open downloads (one by one)
    selectedItems.forEach((filename) => {
      const url =
        `${API}/documents/download?category=${encodeURIComponent(currentLoc.category)}` +
        `&folder=${encodeURIComponent(currentLoc.folder)}&filename=${encodeURIComponent(filename)}`;
      window.open(url, "_blank");
    });
  }

  function shareSelected() {
    if (!selectedItems.length) return;
    alert("Share placeholder. Next step: implement sharing/permissions in backend.");
  }

  const categoryPill = (catName) => categories.find((c) => c.name === catName)?.pill || S.pillGray;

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

            <button style={S.btnPrimary} type="button" onClick={openUpload} disabled={loading}>
              {I.upload({ style: { marginRight: 8 } })} {loading ? "Working..." : "Upload"}
            </button>

            <input ref={fileInputRef} type="file" multiple style={{ display: "none" }} onChange={onFilesChosen} />
          </div>
        </div>

        {/* Search */}
        <div style={S.searchRow}>
          <div style={S.searchBox}>
            <span style={S.searchIcon}>{I.search()}</span>
            <input
              style={S.searchInput}
              placeholder="Search documents, type, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button style={S.btnGhost} type="button" onClick={() => refreshFromBackend()} disabled={loading}>
            {I.filter({ style: { marginRight: 8 } })} Refresh
          </button>
        </div>

        {errMsg ? (
          <div style={S.errBox}>
            <b>Backend error:</b> <span style={{ fontFamily: "monospace" }}>{errMsg}</span>
          </div>
        ) : null}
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
                <span style={S.count}>{folderCounts.get(f.key) ?? 0}</span>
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
                onClick={() => setSearch(c.name)}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ opacity: 0.7 }}>{I.file()}</span>
                  <span>{c.name}</span>
                </div>
                <span style={{ ...S.pillBase, ...c.pill }}>{/* just UI */}</span>
              </button>
            ))}
          </div>

          <div style={S.sideBlock}>
            <div style={S.sideTitle}>My Folders</div>
            {customFolders.map((f) => (
              <button key={f.name} style={S.catRow} type="button" onClick={() => setSelectedFolder(f.name)}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ opacity: 0.8 }}>{I.folder()}</span>
                  <span>{f.name}</span>
                </div>
                <span style={S.count}>—</span>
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
                <button style={S.btnDanger} type="button" onClick={deleteSelected} disabled={loading}>
                  Delete
                </button>
              </div>
            </div>
          )}

          {loading ? <div style={{ padding: 10, color: "#64748b", fontWeight: 800 }}>Loading…</div> : null}

          {/* Content */}
          {viewMode === "grid" ? (
            <div style={S.grid}>
              {filteredDocs.map((doc) => (
                <div
                  key={doc.filename}
                  onClick={() => toggleSelection(doc.filename)}
                  style={S.card(selectedItems.includes(doc.filename))}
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
                          toggleStar(doc.filename);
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
                    <span style={S.meta}>{doc.sizeBytes ? fmtBytes(doc.sizeBytes) : "-"}</span>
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
                <div style={{ flex: 2, fontWeight: 900 }}>Category</div>
                <div style={{ flex: 1, fontWeight: 900 }}>Size</div>
              </div>

              {filteredDocs.map((doc) => (
                <div
                  key={doc.filename}
                  style={S.tableRow(selectedItems.includes(doc.filename))}
                  onClick={() => toggleSelection(doc.filename)}
                >
                  <div style={{ width: 36 }}>
                    <input type="checkbox" checked={selectedItems.includes(doc.filename)} onChange={() => {}} />
                  </div>

                  <div style={{ flex: 3, display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <span style={{ opacity: 0.8 }}>{I.file()}</span>
                    <span style={{ fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {doc.name}
                    </span>
                    <button
                      title={doc.starred ? "Unstar" : "Star"}
                      style={S.starBtn(doc.starred)}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStar(doc.filename);
                      }}
                    >
                      {I.star({})}
                    </button>
                  </div>

                  <div style={{ flex: 2 }}>
                    <span style={{ ...S.pillBase, ...categoryPill(doc.category) }}>{doc.category}</span>
                  </div>

                  <div style={{ flex: 1, color: "#475569", fontWeight: 800 }}>
                    {doc.sizeBytes ? fmtBytes(doc.sizeBytes) : "-"}
                  </div>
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
              <button style={S.btnGhost} onClick={() => setShowCreateFolder(false)} type="button">
                Close
              </button>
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
                    <button key={t.name} style={S.templateCard} type="button" onClick={() => setNewFolderName(t.name)}>
                      <div style={{ fontSize: 22 }}>{t.icon}</div>
                      <div style={{ fontWeight: 900, marginTop: 6 }}>{t.name}</div>
                      <div style={{ color: "#64748b", fontSize: 12, marginTop: 4 }}>{t.description}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div style={S.modalFoot}>
              <button style={S.btnGhost} onClick={() => setShowCreateFolder(false)} type="button">
                Cancel
              </button>
              <button style={S.btnPrimary} onClick={handleCreateFolder} disabled={!newFolderName.trim()} type="button">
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
              <button style={S.btnGhost} onClick={() => setShowUpload(false)} type="button">
                Close
              </button>
            </div>

            <div style={S.modalBody}>
              <div style={S.field}>
                <div style={S.label}>Target Folder</div>
                <select
                  style={S.input}
                  value={uploadToFolderName}
                  onChange={(e) => setUploadToFolderName(e.target.value)}
                >
                  <option value="Root">All Documents (Root)</option>
                  {customFolders.map((f) => (
                    <option key={f.name} value={f.name}>
                      {f.name} ({f.category})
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
                  <select style={S.input} value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)}>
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
                  Choose one or more files. These will be uploaded to FastAPI storage.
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
                          <div style={{ fontWeight: 900, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {f.name}
                          </div>
                          <div style={{ color: "#64748b", fontSize: 12 }}>{fmtBytes(f.size)}</div>
                        </div>
                        <button style={S.btnDanger} type="button" onClick={() => setUploadFiles((p) => p.filter((x) => x !== f))}>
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
              <button style={S.btnPrimary} type="button" onClick={uploadNow} disabled={!uploadFiles.length || loading}>
                {loading ? "Uploading..." : "Upload"}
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

  errBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    background: "rgba(239,68,68,0.08)",
    border: "1px solid rgba(239,68,68,0.20)",
    color: "#7f1d1d",
    fontWeight: 800,
  },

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
    whiteSpace: "nowrap",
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
