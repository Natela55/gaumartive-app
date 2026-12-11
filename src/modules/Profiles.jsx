import { useState, useMemo } from "react";
import {
  GraduationCap,
  Search,
  UserPlus,
  UserCheck,
  Flame,
  Edit3,
  Check,
  X,
  LogOut,
  ArrowLeftRight,
  BookOpen,
  Award,
  Camera,
  Trash2,
  Shield,
  Download,
} from "lucide-react";
import {
  FACULTIES,
  AVATAR_COLORS,
  MAX_SEMESTERS,
  loadUsers,
  updateUser,
  deleteUserAccount,
  toggleFollowUser,
  toggleKudosUser,
  getFacultyLabel,
  getFollowers,
  getFollowing,
  matchesBilingualSearch,
  compressProfilePhoto,
  clampSemester,
  isHiddenOwner,
} from "../utils/authStore";

function Avatar({ user, size = "md" }) {
  const initials = (user?.name || "G")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`avatar-${size}`} style={{ background: user?.avatarColor || "var(--violet)" }}>
      {user?.photo ? <img src={user.photo} alt={user.name} className="avatar-img" /> : initials}
    </div>
  );
}

function SemesterDisplayer({ semester, lang }) {
  const current = clampSemester(semester);
  const pct = Math.round((current / MAX_SEMESTERS) * 100);

  return (
    <div className="sem-displayer">
      <div className="sem-disp-head">
        <span>
          <GraduationCap size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
          {lang === "ge"
            ? `სემესტრი ${current} / ${MAX_SEMESTERS}`
            : `Semester ${current} of ${MAX_SEMESTERS}`}
        </span>
        <span className="mono">{pct}%</span>
      </div>
      <div className="sem-segments">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`sem-seg ${s < current ? "done" : s === current ? "now" : ""}`}
          >
            {lang === "ge" ? `სემ ${s}` : `Sem ${s}`}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Profiles({ user, myStats, lang, onUserChange, onLogout }) {
  const ownerAccess = isHiddenOwner(user);
  const [users, setUsers] = useState(() => loadUsers());
  const [subTab, setSubTab] = useState("me"); // me | community | hidden_console
  const [selectedId, setSelectedId] = useState(null);
  const [compareWithId, setCompareWithId] = useState(null);
  const [followModal, setFollowModal] = useState(null); // { title, list }
  const [search, setSearch] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("all");
  const [photoError, setPhotoError] = useState("");

  // Edit own profile state
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editFaculty, setEditFaculty] = useState(user.faculty || FACULTIES[0].id);
  const [editSemester, setEditSemester] = useState(clampSemester(user.semester));
  const [editBio, setEditBio] = useState(user.bio || "");
  const [editStatus, setEditStatus] = useState(user.status || "Studying");
  const [editColor, setEditColor] = useState(user.avatarColor || AVATAR_COLORS[0]);
  const [editPhoto, setEditPhoto] = useState(user.photo || "");

  // Hidden owner target edit
  const [ownerEditTarget, setOwnerEditTarget] = useState(null);

  const enrichedUsers = useMemo(() => {
    return users.map((u) =>
      u.id === user.id
        ? {
            ...u,
            gpa: myStats.gpa,
            ects: myStats.ects,
            classesCount: myStats.classCount,
          }
        : u
    );
  }, [users, user.id, myStats]);

  const me = enrichedUsers.find((u) => u.id === user.id) || { ...user, ...myStats };
  const peers = enrichedUsers.filter((u) => u.id !== user.id && u.onboarded !== false);

  const myFollowers = getFollowers(enrichedUsers, me.id);
  const myFollowing = getFollowing(enrichedUsers, me.id);

  const filteredPeers = peers.filter((p) => {
    const matchesFaculty = facultyFilter === "all" || p.faculty === facultyFilter;
    const matchesQuery = matchesBilingualSearch(
      search,
      p.name,
      p.email,
      p.bio,
      getFacultyLabel(p.faculty, "ge"),
      getFacultyLabel(p.faculty, "en")
    );
    return matchesFaculty && matchesQuery;
  });

  const selectedPeer = selectedId ? enrichedUsers.find((u) => u.id === selectedId) : null;
  const comparePeer = compareWithId ? enrichedUsers.find((u) => u.id === compareWithId) : null;

  const handlePhotoUpload = async (e, onSuccess) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    try {
      const dataUrl = await compressProfilePhoto(file, 256);
      onSuccess(dataUrl);
    } catch {
      setPhotoError(lang === "ge" ? "ფოტოს ატვირთვა ვერ მოხერხდა." : "Could not process image.");
    } finally {
      e.target.value = "";
    }
  };

  const handleQuickPhotoChange = (dataUrl) => {
    const updated = updateUser(user.id, { photo: dataUrl });
    setEditPhoto(dataUrl);
    setUsers(loadUsers());
    if (updated) onUserChange(updated);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    const updated = updateUser(user.id, {
      name: editName.trim() || user.name,
      faculty: editFaculty,
      semester: clampSemester(editSemester),
      bio: editBio.trim(),
      status: editStatus.trim() || "Studying",
      avatarColor: editColor,
      photo: editPhoto,
    });
    setUsers(loadUsers());
    if (updated) onUserChange(updated);
    setEditing(false);
  };

  const handleFollow = (targetId) => {
    const res = toggleFollowUser(user.id, targetId);
    setUsers(res.users);
    if (res.me) onUserChange(res.me);
  };

  const handleKudos = (targetId) => {
    const res = toggleKudosUser(user.id, targetId);
    setUsers(res.users);
    if (res.me) onUserChange(res.me);
  };

  // Hidden owner actions
  const handleOwnerSaveTarget = (e) => {
    e.preventDefault();
    if (!ownerAccess || !ownerEditTarget) return;
    updateUser(ownerEditTarget.id, {
      name: ownerEditTarget.name.trim(),
      faculty: ownerEditTarget.faculty,
      semester: clampSemester(ownerEditTarget.semester),
      bio: ownerEditTarget.bio,
      kudos: Math.max(0, Number(ownerEditTarget.kudos) || 0),
    });
    const fresh = loadUsers();
    setUsers(fresh);
    if (ownerEditTarget.id === user.id) {
      const updatedMe = fresh.find((u) => u.id === user.id);
      if (updatedMe) onUserChange(updatedMe);
    }
    setOwnerEditTarget(null);
  };

  const handleOwnerDelete = (targetId) => {
    if (!ownerAccess || targetId === user.id) return;
    const cleaned = deleteUserAccount(targetId);
    setUsers(cleaned);
    if (selectedId === targetId) setSelectedId(null);
    if (compareWithId === targetId) setCompareWithId(null);
  };

  const handleOwnerExport = () => {
    const blob = new Blob([JSON.stringify(users, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gaumartive-users-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const roleLabel = lang === "ge" ? "სტუდენტი" : "Student";

  return (
    <div className="view-enter">
      <div className="hero">
        <div>
          <span className="hero-tag" style={{ background: "var(--mint-soft)", color: "var(--mint)" }}>
            {lang === "ge" ? "მოდული 05 · GAU პროფილები" : "MODULE 05 · GAU PROFILES"}
          </span>
          <h1>{lang === "ge" ? "სტუდენტური პროფილები" : "Student Profiles"}</h1>
          <p>
            {lang === "ge"
              ? "მართე შენი პროფილი, მოძებნე თანაკურსელები ქართულად ან ლათინურად და შეადარე სტატისტიკა."
              : "Customize your profile, search peers in Georgian or English, and compare stats."}
          </p>
        </div>

        <div className="btn-row">
          <button
            className={`btn ${subTab === "me" ? "btn-primary" : "btn-soft"}`}
            onClick={() => { setSubTab("me"); setSelectedId(null); }}
          >
            {lang === "ge" ? "ჩემი პროფილი" : "My Profile"}
          </button>
          <button
            className={`btn ${subTab === "community" ? "btn-primary" : "btn-soft"}`}
            onClick={() => setSubTab("community")}
          >
            {lang === "ge" ? `სტუდენტები (${peers.length})` : `Students (${peers.length})`}
          </button>

          {/* Completely hidden from regular students */}
          {ownerAccess && (
            <button
              className={`btn ${subTab === "hidden_console" ? "btn-primary" : "btn-soft"}`}
              onClick={() => setSubTab("hidden_console")}
              title="Owner Controls"
            >
              <Shield size={15} />
            </button>
          )}
        </div>
      </div>

      {photoError && <div className="ai-error">{photoError}</div>}

      {/* Followers / Following List Drawer */}
      {followModal && (
        <div className="compare-card view-enter" style={{ marginBottom: "18px" }}>
          <div className="card-head-row">
            <strong>{followModal.title} ({followModal.list.length})</strong>
            <button className="del-btn" onClick={() => setFollowModal(null)}>
              <X size={16} />
            </button>
          </div>
          {followModal.list.length === 0 ? (
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              {lang === "ge" ? "სია ცარიელია." : "No students yet."}
            </p>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              {followModal.list.map((u) => (
                <div key={u.id} className="follow-chip">
                  <Avatar user={u} size="sm" />
                  <div>
                    <strong style={{ fontSize: "13px", display: "block" }}>{u.name}</strong>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{u.email}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MY PROFILE TAB */}
      {subTab === "me" && (
        <div className="profile-layout">
          <div className="profile-hero-card">
            <div className="profile-top">
              <div className="profile-identity">
                <label className="avatar-upload-trigger" title={lang === "ge" ? "ფოტოს შეცვლა" : "Change photo"}>
                  <Avatar user={me} size="lg" />
                  <span className="avatar-cam-badge"><Camera size={12} /></span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePhotoUpload(e, handleQuickPhotoChange)}
                    hidden
                  />
                </label>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <h2 style={{ fontSize: "22px", fontWeight: 800 }}>{me.name}</h2>
                    <span className="pill pill-sky">{roleLabel}</span>
                    {me.status && <span className="pill pill-mint">{me.status}</span>}
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                    {me.email}
                  </div>
                  <div style={{ fontSize: "13.5px", color: "var(--text-secondary)", marginTop: "4px" }}>
                    {getFacultyLabel(me.faculty, lang)}
                  </div>
                </div>
              </div>

              <div className="btn-row">
                <button className="btn btn-soft" onClick={() => setEditing((v) => !v)}>
                  <Edit3 size={15} />
                  {editing
                    ? lang === "ge" ? "გაუქმება" : "Cancel"
                    : lang === "ge" ? "რედაქტირება" : "Edit"}
                </button>
                <button className="btn btn-soft" onClick={onLogout} style={{ color: "var(--coral)" }}>
                  <LogOut size={15} />
                  {lang === "ge" ? "გასვლა" : "Sign Out"}
                </button>
              </div>
            </div>

            {me.bio && !editing && <p className="profile-bio">{me.bio}</p>}

            <SemesterDisplayer semester={me.semester} lang={lang} />

            {/* Real Follow Counts + Academic Stats */}
            <div className="profile-stat-grid">
              <button
                type="button"
                className="p-stat p-stat-btn"
                onClick={() =>
                  setFollowModal({
                    title: lang === "ge" ? "მიმდევრები" : "Followers",
                    list: myFollowers,
                  })
                }
              >
                <span className="stat-label">{lang === "ge" ? "მიმდევრები" : "Followers"}</span>
                <strong className="big-num">{myFollowers.length}</strong>
              </button>

              <button
                type="button"
                className="p-stat p-stat-btn"
                onClick={() =>
                  setFollowModal({
                    title: lang === "ge" ? "გამოწერილები" : "Following",
                    list: myFollowing,
                  })
                }
              >
                <span className="stat-label">{lang === "ge" ? "გამოწერილი" : "Following"}</span>
                <strong className="big-num">{myFollowing.length}</strong>
              </button>

              <div className="p-stat">
                <span className="stat-label">GPA</span>
                <strong className="big-num">{Number(me.gpa || 0).toFixed(2)}<small>/4.0</small></strong>
              </div>

              <div className="p-stat">
                <span className="stat-label">ECTS · Kudos</span>
                <strong className="big-num">
                  {me.ects || 0}<small> · {me.kudos || 0}🔥</small>
                </strong>
              </div>
            </div>

            {editing && (
              <form className="edit-profile-box" onSubmit={handleSaveEdit}>
                <div className="photo-upload-row">
                  <Avatar user={{ ...me, photo: editPhoto, avatarColor: editColor }} size="lg" />
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <label className="btn btn-soft" style={{ cursor: "pointer", padding: "8px 13px", fontSize: "12.5px" }}>
                      <Camera size={14} />
                      {lang === "ge" ? "ფოტოს ატვირთვა" : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePhotoUpload(e, (url) => setEditPhoto(url))}
                        hidden
                      />
                    </label>
                    {editPhoto && (
                      <button
                        type="button"
                        className="btn btn-soft"
                        style={{ padding: "8px 12px", fontSize: "12.5px", color: "var(--coral)" }}
                        onClick={() => setEditPhoto("")}
                      >
                        <Trash2 size={14} /> {lang === "ge" ? "წაშლა" : "Remove"}
                      </button>
                    )}
                  </div>
                </div>

                <div className="edit-grid">
                  <label className="auth-field">
                    <span>{lang === "ge" ? "სახელი" : "Name"}</span>
                    <input className="auth-select" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  </label>
                  <label className="auth-field">
                    <span>{lang === "ge" ? "სტატუსი" : "Study Status"}</span>
                    <input
                      className="auth-select"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      placeholder="Finals Mode / Coffee & Code"
                    />
                  </label>
                  <label className="auth-field" style={{ gridColumn: "1 / -1" }}>
                    <span>{lang === "ge" ? "ფაკულტეტი" : "Faculty"}</span>
                    <select className="auth-select" value={editFaculty} onChange={(e) => setEditFaculty(e.target.value)}>
                      {FACULTIES.map((f) => (
                        <option key={f.id} value={f.id}>{lang === "ge" ? f.ge : f.en}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="auth-field">
                  <span>{lang === "ge" ? "სემესტრი (1–3)" : "Semester (1–3)"}</span>
                  <div className="sem-picker">
                    {[1, 2, 3].map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`sem-chip ${editSemester === s ? "active" : ""}`}
                        onClick={() => setEditSemester(s)}
                      >
                        {lang === "ge" ? `სემესტრი ${s}` : `Sem ${s}`}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="auth-field">
                  <span>{lang === "ge" ? "ბიო" : "Bio"}</span>
                  <input className="auth-select" value={editBio} onChange={(e) => setEditBio(e.target.value)} maxLength={100} />
                </label>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {AVATAR_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditColor(c)}
                        style={{
                          width: "24px",
                          height: "24px",
                          borderRadius: "999px",
                          background: c,
                          border: editColor === c ? "3px solid var(--text-primary)" : "2px solid transparent",
                          cursor: "pointer",
                        }}
                      />
                    ))}
                  </div>
                  <button type="submit" className="btn btn-primary">
                    <Check size={15} /> {lang === "ge" ? "შენახვა" : "Save Changes"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* COMMUNITY DIRECTORY TAB */}
      {subTab === "community" && (
        <div className="profile-layout">
          <div className="community-toolbar">
            <div className="auth-input-wrap" style={{ flex: 1, minWidth: "220px" }}>
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === "ge"
                    ? "ძებნა (მაგ: mariam ან მარიამ)..."
                    : "Search in English or Georgian (e.g. mariam / მარიამ)..."
                }
              />
            </div>

            <select
              className="auth-select"
              style={{ width: "auto", minWidth: "200px" }}
              value={facultyFilter}
              onChange={(e) => setFacultyFilter(e.target.value)}
            >
              <option value="all">{lang === "ge" ? "ყველა ფაკულტეტი" : "All Faculties"}</option>
              {FACULTIES.map((f) => (
                <option key={f.id} value={f.id}>{lang === "ge" ? f.ge : f.en}</option>
              ))}
            </select>
          </div>

          {/* Side-by-side Stat Comparison */}
          {comparePeer && (
            <div className="compare-card view-enter">
              <div className="card-head-row">
                <strong>
                  <ArrowLeftRight size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
                  {lang === "ge" ? "სტატისტიკის შედარება" : "Side-by-Side Stat Comparison"}
                </strong>
                <button className="del-btn" onClick={() => setCompareWithId(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="compare-grid">
                <div>
                  <span className="pill pill-violet">{me.name} ({lang === "ge" ? "შენ" : "You"})</span>
                  <div className="compare-row"><span>GPA</span><strong>{Number(me.gpa || 0).toFixed(2)}</strong></div>
                  <div className="compare-row"><span>ECTS</span><strong>{me.ects || 0} / 240</strong></div>
                  <div className="compare-row"><span>{lang === "ge" ? "სემესტრი" : "Semester"}</span><strong>{clampSemester(me.semester)} / {MAX_SEMESTERS}</strong></div>
                  <div className="compare-row"><span>{lang === "ge" ? "მიმდევრები" : "Followers"}</span><strong>{myFollowers.length}</strong></div>
                </div>
                <div>
                  <span className="pill pill-sky">{comparePeer.name}</span>
                  <div className="compare-row"><span>GPA</span><strong>{Number(comparePeer.gpa || 0).toFixed(2)}</strong></div>
                  <div className="compare-row"><span>ECTS</span><strong>{comparePeer.ects || 0} / 240</strong></div>
                  <div className="compare-row"><span>{lang === "ge" ? "სემესტრი" : "Semester"}</span><strong>{clampSemester(comparePeer.semester)} / {MAX_SEMESTERS}</strong></div>
                  <div className="compare-row"><span>{lang === "ge" ? "მიმდევრები" : "Followers"}</span><strong>{getFollowers(enrichedUsers, comparePeer.id).length}</strong></div>
                </div>
              </div>
            </div>
          )}

          {/* Expanded Peer Profile */}
          {selectedPeer && (() => {
            const peerFollowers = getFollowers(enrichedUsers, selectedPeer.id);
            const peerFollowing = getFollowing(enrichedUsers, selectedPeer.id);
            return (
              <div className="profile-hero-card view-enter">
                <div className="profile-top">
                  <div className="profile-identity">
                    <Avatar user={selectedPeer} size="lg" />
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <h2 style={{ fontSize: "20px", fontWeight: 800 }}>{selectedPeer.name}</h2>
                        <span className="pill pill-sky">{roleLabel}</span>
                        {selectedPeer.status && <span className="pill pill-mint">{selectedPeer.status}</span>}
                      </div>
                      <div style={{ fontSize: "12.5px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                        {selectedPeer.email}
                      </div>
                      <div style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "3px" }}>
                        {getFacultyLabel(selectedPeer.faculty, lang)}
                      </div>
                    </div>
                  </div>
                  <button className="del-btn" onClick={() => setSelectedId(null)}><X size={18} /></button>
                </div>

                {selectedPeer.bio && <p className="profile-bio">{selectedPeer.bio}</p>}
                <SemesterDisplayer semester={selectedPeer.semester} lang={lang} />

                <div className="profile-stat-grid">
                  <button
                    type="button"
                    className="p-stat p-stat-btn"
                    onClick={() => setFollowModal({ title: `${selectedPeer.name} · ${lang === "ge" ? "მიმდევრები" : "Followers"}`, list: peerFollowers })}
                  >
                    <span className="stat-label">{lang === "ge" ? "მიმდევრები" : "Followers"}</span>
                    <strong className="big-num">{peerFollowers.length}</strong>
                  </button>
                  <button
                    type="button"
                    className="p-stat p-stat-btn"
                    onClick={() => setFollowModal({ title: `${selectedPeer.name} · ${lang === "ge" ? "გამოწერილი" : "Following"}`, list: peerFollowing })}
                  >
                    <span className="stat-label">{lang === "ge" ? "გამოწერილი" : "Following"}</span>
                    <strong className="big-num">{peerFollowing.length}</strong>
                  </button>
                  <div className="p-stat">
                    <span className="stat-label"><Award size={12} style={{ marginRight: 4 }} />GPA</span>
                    <strong className="big-num">{Number(selectedPeer.gpa || 0).toFixed(2)}<small>/4.0</small></strong>
                  </div>
                  <div className="p-stat">
                    <span className="stat-label"><BookOpen size={12} style={{ marginRight: 4 }} />ECTS</span>
                    <strong className="big-num">{selectedPeer.ects || 0}<small>/240</small></strong>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Peer Cards */}
          <div className="peer-grid">
            {filteredPeers.length === 0 ? (
              <div className="ai-empty" style={{ gridColumn: "1 / -1", padding: "36px 12px", textAlign: "center" }}>
                {lang === "ge" ? "სტუდენტი ვერ მოიძებნა." : "No matching students found."}
              </div>
            ) : (
              filteredPeers.map((peer) => {
                const isFollowing = (me.following || []).includes(peer.id);
                const hasKudos = (me.kudosGiven || []).includes(peer.id);
                const followerCount = getFollowers(enrichedUsers, peer.id).length;
                const followingCount = (peer.following || []).length;
                const sem = clampSemester(peer.semester);

                return (
                  <article key={peer.id} className="peer-card">
                    <div className="peer-head" onClick={() => setSelectedId(peer.id)} style={{ cursor: "pointer" }}>
                      <Avatar user={peer} size="md" />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <strong style={{ display: "block", fontSize: "15px" }}>{peer.name}</strong>
                        <span style={{ fontSize: "12px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                          {peer.email}
                        </span>
                      </div>
                      <span className="pill pill-violet">
                        {lang === "ge" ? `სემ ${sem}/3` : `Sem ${sem}/3`}
                      </span>
                    </div>

                    <p style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
                      {getFacultyLabel(peer.faculty, lang)}
                    </p>
                    {peer.bio && <p style={{ fontSize: "13px" }}>{peer.bio}</p>}

                    <div className="mini-sem-bar" title={`Semester ${sem}/3`}>
                      {[1, 2, 3].map((s) => (
                        <span key={s} className={s <= sem ? "filled" : ""} />
                      ))}
                    </div>

                    <div className="peer-stats-strip">
                      <span>{lang === "ge" ? "მიმდევარი" : "Followers"} <strong>{followerCount}</strong></span>
                      <span>{lang === "ge" ? "გამოწერილი" : "Following"} <strong>{followingCount}</strong></span>
                      <span>GPA <strong>{Number(peer.gpa || 0).toFixed(2)}</strong></span>
                    </div>

                    <div className="peer-actions">
                      <button
                        className={`btn ${isFollowing ? "btn-soft" : "btn-primary"}`}
                        style={{ padding: "7px 12px", fontSize: "12px" }}
                        onClick={() => handleFollow(peer.id)}
                      >
                        {isFollowing ? <UserCheck size={14} /> : <UserPlus size={14} />}
                        {isFollowing
                          ? lang === "ge" ? "გამოწერილია" : "Following"
                          : lang === "ge" ? "გამოწერა" : "Follow"}
                      </button>

                      <button
                        className="btn btn-soft"
                        style={{
                          padding: "7px 11px",
                          fontSize: "12px",
                          borderColor: hasKudos ? "var(--sun)" : undefined,
                          color: hasKudos ? "var(--sun)" : undefined,
                        }}
                        onClick={() => handleKudos(peer.id)}
                        title={lang === "ge" ? "მხარდაჭერა" : "Send Study Kudos"}
                      >
                        <Flame size={14} /> {peer.kudos || 0}
                      </button>

                      <button
                        className="btn btn-soft"
                        style={{ padding: "7px 11px", fontSize: "12px" }}
                        onClick={() => setCompareWithId(peer.id)}
                        title={lang === "ge" ? "სტატისტიკის შედარება" : "Compare Stats"}
                      >
                        <ArrowLeftRight size={14} />
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* HIDDEN OWNER CONSOLE — NEVER VISIBLE TO REGULAR STUDENTS */}
      {ownerAccess && subTab === "hidden_console" && (
        <div className="profile-layout">
          <div className="profile-hero-card">
            <div className="card-head-row" style={{ flexWrap: "wrap" }}>
              <div>
                <h2 style={{ fontSize: "19px", fontWeight: 800 }}>
                  <Shield size={17} style={{ verticalAlign: "middle", marginRight: 6, color: "var(--violet)" }} />
                  Hidden Control Panel
                </h2>
                <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                  Only visible to your account. Manage all profiles, edit stats/semesters, remove accounts, or export JSON.
                </p>
              </div>
              <button className="btn btn-soft" onClick={handleOwnerExport}>
                <Download size={15} /> Export JSON ({users.length})
              </button>
            </div>

            {ownerEditTarget && (
              <form className="edit-profile-box" onSubmit={handleOwnerSaveTarget}>
                <strong>Editing: {ownerEditTarget.email}</strong>
                <div className="edit-grid">
                  <label className="auth-field">
                    <span>Name</span>
                    <input
                      className="auth-select"
                      value={ownerEditTarget.name}
                      onChange={(e) => setOwnerEditTarget({ ...ownerEditTarget, name: e.target.value })}
                    />
                  </label>
                  <label className="auth-field">
                    <span>Kudos</span>
                    <input
                      className="auth-select"
                      type="number"
                      value={ownerEditTarget.kudos || 0}
                      onChange={(e) => setOwnerEditTarget({ ...ownerEditTarget, kudos: e.target.value })}
                    />
                  </label>
                  <label className="auth-field">
                    <span>Faculty</span>
                    <select
                      className="auth-select"
                      value={ownerEditTarget.faculty}
                      onChange={(e) => setOwnerEditTarget({ ...ownerEditTarget, faculty: e.target.value })}
                    >
                      {FACULTIES.map((f) => (
                        <option key={f.id} value={f.id}>{f.en}</option>
                      ))}
                    </select>
                  </label>
                  <label className="auth-field">
                    <span>Semester (1–3)</span>
                    <select
                      className="auth-select"
                      value={clampSemester(ownerEditTarget.semester)}
                      onChange={(e) => setOwnerEditTarget({ ...ownerEditTarget, semester: Number(e.target.value) })}
                    >
                      {[1, 2, 3].map((s) => (
                        <option key={s} value={s}>Semester {s}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="btn-row">
                  <button type="submit" className="btn btn-primary"><Check size={14} /> Save</button>
                  <button type="button" className="btn btn-soft" onClick={() => setOwnerEditTarget(null)}>Cancel</button>
                </div>
              </form>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {enrichedUsers.map((u) => (
                <div key={u.id} className="owner-user-row">
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                    <Avatar user={u} size="sm" />
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: "block", fontSize: "13.5px" }}>{u.name}</strong>
                      <span style={{ fontSize: "11.5px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                        {u.email} · Sem {clampSemester(u.semester)}/3 · {getFollowers(enrichedUsers, u.id).length} followers
                      </span>
                    </div>
                  </div>
                  <div className="btn-row">
                    <button
                      className="btn btn-soft"
                      style={{ padding: "6px 10px", fontSize: "12px" }}
                      onClick={() => setOwnerEditTarget(u)}
                    >
                      <Edit3 size={13} /> Edit
                    </button>
                    {u.id !== user.id && (
                      <button
                        className="btn btn-soft"
                        style={{ padding: "6px 10px", fontSize: "12px", color: "var(--coral)" }}
                        onClick={() => handleOwnerDelete(u.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}