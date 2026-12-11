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
} from "lucide-react";
import {
  FACULTIES,
  AVATAR_COLORS,
  loadUsers,
  updateUser,
  toggleFollowUser,
  toggleKudosUser,
  getFacultyLabel,
} from "../utils/authStore";

function SemesterDisplayer({ semester, lang }) {
  const current = Math.min(8, Math.max(1, Number(semester) || 1));
  const year = Math.ceil(current / 2);
  const pct = Math.round((current / 8) * 100);

  return (
    <div className="sem-displayer">
      <div className="sem-disp-head">
        <span>
          <GraduationCap size={15} style={{ verticalAlign: "middle", marginRight: 6 }} />
          {lang === "ge"
            ? `სემესტრი ${current} / 8 · კურსი ${year}`
            : `Semester ${current} of 8 · Year ${year}`}
        </span>
        <span className="mono">{pct}%</span>
      </div>
      <div className="sem-segments">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
          <div
            key={s}
            className={`sem-seg ${s < current ? "done" : s === current ? "now" : ""}`}
            title={`${lang === "ge" ? "სემესტრი" : "Semester"} ${s}`}
          >
            {s}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Profiles({ user, myStats, lang, onUserChange, onLogout }) {
  const [users, setUsers] = useState(() => loadUsers());
  const [subTab, setSubTab] = useState("me"); // me | community
  const [selectedId, setSelectedId] = useState(null);
  const [compareWithId, setCompareWithId] = useState(null);
  const [search, setSearch] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("all");

  // Edit profile state
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editFaculty, setEditFaculty] = useState(user.faculty || FACULTIES[0].id);
  const [editSemester, setEditSemester] = useState(user.semester || 1);
  const [editBio, setEditBio] = useState(user.bio || "");
  const [editStatus, setEditStatus] = useState(user.status || "Studying");
  const [editColor, setEditColor] = useState(user.avatarColor || AVATAR_COLORS[0]);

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

  const filteredPeers = peers.filter((p) => {
    const matchesFaculty = facultyFilter === "all" || p.faculty === facultyFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.bio || "").toLowerCase().includes(q);
    return matchesFaculty && matchesSearch;
  });

  const selectedPeer = selectedId ? enrichedUsers.find((u) => u.id === selectedId) : null;
  const comparePeer = compareWithId ? enrichedUsers.find((u) => u.id === compareWithId) : null;

  const handleSaveEdit = (e) => {
    e.preventDefault();
    const updated = updateUser(user.id, {
      name: editName.trim() || user.name,
      faculty: editFaculty,
      semester: Number(editSemester),
      bio: editBio.trim(),
      status: editStatus.trim() || "Studying",
      avatarColor: editColor,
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

  const getInitials = (fullName) =>
    (fullName || "G")
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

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
              ? "მართე შენი სემესტრი, ნახე თანაკურსელების პროფილები და შეადარე სტატისტიკა."
              : "Track your semester, connect with GAU peers, send study kudos, and compare stats."}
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
        </div>
      </div>

      {/* MY PROFILE TAB */}
      {subTab === "me" && (
        <div className="profile-layout">
          <div className="profile-hero-card">
            <div className="profile-top">
              <div className="profile-identity">
                <div className="avatar-lg" style={{ background: me.avatarColor || "var(--violet)" }}>
                  {getInitials(me.name)}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <h2 style={{ fontSize: "22px", fontWeight: 800 }}>{me.name}</h2>
                    <span className="pill pill-mint">{me.status || "Studying"}</span>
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

            <div className="profile-stat-grid">
              <div className="p-stat">
                <span className="stat-label">GPA</span>
                <strong className="big-num">{Number(me.gpa || 0).toFixed(2)}<small>/4.0</small></strong>
              </div>
              <div className="p-stat">
                <span className="stat-label">ECTS</span>
                <strong className="big-num">{me.ects || 0}<small>/240</small></strong>
              </div>
              <div className="p-stat">
                <span className="stat-label">{lang === "ge" ? "ლექციები" : "Classes"}</span>
                <strong className="big-num">{me.classesCount || 0}</strong>
              </div>
              <div className="p-stat">
                <span className="stat-label">{lang === "ge" ? "მხარდაჭერა / მიმდევრობა" : "Kudos / Following"}</span>
                <strong className="big-num">
                  {me.kudos || 0}<small> 🔥 · {(me.following || []).length} {lang === "ge" ? "მეგ." : "fol"}</small>
                </strong>
              </div>
            </div>

            {editing && (
              <form className="edit-profile-box" onSubmit={handleSaveEdit}>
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
                  <span>{lang === "ge" ? "სემესტრი (1–8)" : "Semester (1–8)"}</span>
                  <div className="sem-picker">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`sem-chip ${editSemester === s ? "active" : ""}`}
                        onClick={() => setEditSemester(s)}
                      >
                        {s}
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
            <div className="auth-input-wrap" style={{ flex: 1, minWidth: "200px" }}>
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === "ge" ? "მოძებნე სახელით ან @gau.edu.ge მეილით..." : "Search by name or @gau.edu.ge email..."}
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

          {/* Side-by-side Stat Comparison Drawer */}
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
                  <div className="compare-row"><span>{lang === "ge" ? "სემესტრი" : "Semester"}</span><strong>{me.semester || 1} / 8</strong></div>
                </div>
                <div>
                  <span className="pill pill-sky">{comparePeer.name}</span>
                  <div className="compare-row"><span>GPA</span><strong>{Number(comparePeer.gpa || 0).toFixed(2)}</strong></div>
                  <div className="compare-row"><span>ECTS</span><strong>{comparePeer.ects || 0} / 240</strong></div>
                  <div className="compare-row"><span>{lang === "ge" ? "სემესტრი" : "Semester"}</span><strong>{comparePeer.semester || 1} / 8</strong></div>
                </div>
              </div>
            </div>
          )}

          {/* Expanded Single Peer Profile View */}
          {selectedPeer && (
            <div className="profile-hero-card view-enter" style={{ marginBottom: "18px" }}>
              <div className="profile-top">
                <div className="profile-identity">
                  <div className="avatar-lg" style={{ background: selectedPeer.avatarColor || "var(--sky)" }}>
                    {getInitials(selectedPeer.name)}
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <h2 style={{ fontSize: "20px", fontWeight: 800 }}>{selectedPeer.name}</h2>
                      <span className="pill pill-sky">{selectedPeer.status || "GAU Student"}</span>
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
                <div className="p-stat">
                  <span className="stat-label"><Award size={12} style={{ marginRight: 4 }} />GPA</span>
                  <strong className="big-num">{Number(selectedPeer.gpa || 0).toFixed(2)}<small>/4.0</small></strong>
                </div>
                <div className="p-stat">
                  <span className="stat-label"><BookOpen size={12} style={{ marginRight: 4 }} />ECTS</span>
                  <strong className="big-num">{selectedPeer.ects || 0}<small>/240</small></strong>
                </div>
                <div className="p-stat">
                  <span className="stat-label">{lang === "ge" ? "ლექციები" : "Classes"}</span>
                  <strong className="big-num">{selectedPeer.classesCount || 0}</strong>
                </div>
                <div className="p-stat">
                  <span className="stat-label">Kudos</span>
                  <strong className="big-num">{selectedPeer.kudos || 0} 🔥</strong>
                </div>
              </div>
            </div>
          )}

          {/* Peer Cards Grid */}
          <div className="peer-grid">
            {filteredPeers.map((peer) => {
              const isFollowing = (me.following || []).includes(peer.id);
              const hasKudos = (me.kudosGiven || []).includes(peer.id);

              return (
                <article key={peer.id} className="peer-card">
                  <div className="peer-head" onClick={() => setSelectedId(peer.id)} style={{ cursor: "pointer" }}>
                    <div className="avatar-md" style={{ background: peer.avatarColor || "var(--violet)" }}>
                      {getInitials(peer.name)}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <strong style={{ display: "block", fontSize: "15px" }}>{peer.name}</strong>
                      <span style={{ fontSize: "12px", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                        {peer.email}
                      </span>
                    </div>
                    <span className="pill pill-violet">
                      {lang === "ge" ? `სემ ${peer.semester || 1}` : `Sem ${peer.semester || 1}`}
                    </span>
                  </div>

                  <p style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
                    {getFacultyLabel(peer.faculty, lang)}
                  </p>
                  {peer.bio && <p style={{ fontSize: "13px" }}>{peer.bio}</p>}

                  {/* Mini Semester Bar */}
                  <div className="mini-sem-bar" title={`Semester ${peer.semester || 1}/8`}>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <span key={s} className={s <= (peer.semester || 1) ? "filled" : ""} />
                    ))}
                  </div>

                  <div className="peer-stats-strip">
                    <span>GPA <strong>{Number(peer.gpa || 0).toFixed(2)}</strong></span>
                    <span>ECTS <strong>{peer.ects || 0}</strong></span>
                    <span>🔥 <strong>{peer.kudos || 0}</strong></span>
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
            })}
          </div>
        </div>
      )}
    </div>
  );
}