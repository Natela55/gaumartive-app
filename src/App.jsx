import { useState, useEffect } from "react";
import {
  LayoutGrid,
  Calendar,
  Calculator,
  GitBranch,
  Sparkles,
  Users,
  ArrowRight,
  AlertTriangle,
  Moon,
  Sun,
  Play,
  Pause,
  RotateCcw,
  Loader2,
} from "lucide-react";
import Schedule from "./modules/Schedule";
import GradeSim from "./modules/GradeSim";
import SkillTree, { ECTS_MAP } from "./modules/SkillTree";
import AIHub from "./modules/AIHub";
import Profiles from "./modules/Profiles";
import AuthFlow from "./modules/AuthFlow";
import ChristmasDecor from "./components/ChristmasDecor";
import { supabase } from "./lib/supabaseClient";
import {
  getCurrentUser,
  logoutUser,
  getFacultyLabel,
  syncUserAcademicStats,
} from "./utils/authStore";

const ROUTE_KEY = "gaumartive_route_v1";
const VALID_ROUTES = ["dashboard", "schedule", "grade-sim", "skill-tree", "ai-hub", "profiles"];

function getDashboardStats() {
  let classes = [];
  try {
    const saved = localStorage.getItem("gaumartive_schedule_v1");
    classes = saved ? JSON.parse(saved) : [];
  } catch {
    classes = [];
  }

  const toMin = (t) => {
    if (!t || !t.includes(":")) return 0;
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  let clashes = 0;
  ["mon", "tue", "wed", "thu", "fri"].forEach((day) => {
    const items = classes.filter((c) => c.day === day);
    items.forEach((a) => {
      if (
        items.some(
          (b) =>
            b.id !== a.id &&
            toMin(a.start) < toMin(b.end) &&
            toMin(b.start) < toMin(a.end)
        )
      ) {
        clashes++;
      }
    });
  });

  let courses = [];
  try {
    const saved = localStorage.getItem("gaumartive_courses_react_v1");
    courses = saved ? JSON.parse(saved) : [];
  } catch {
    courses = [];
  }

  const toGpa = (t) => (t >= 91 ? 4 : t >= 81 ? 3 : t >= 71 ? 2 : t >= 61 ? 1 : t >= 51 ? 0.5 : 0);
  const totalCredits = courses.reduce((s, c) => s + Number(c.credits || 0), 0);
  const gpa = totalCredits
    ? courses.reduce(
        (s, c) => s + toGpa(Number(c.preFinal || 0) + Number(c.finalScore || 0)) * Number(c.credits || 0),
        0
      ) / totalCredits
    : 0;
  const fxCount = courses.filter((c) => {
    const t = Number(c.preFinal || 0) + Number(c.finalScore || 0);
    return t >= 41 && t <= 50;
  }).length;

  let completed = [];
  try {
    const saved = localStorage.getItem("gaumartive_tree_react_v1");
    if (saved) {
      const parsed = JSON.parse(saved);
      completed = Array.isArray(parsed) ? parsed.filter((id) => Boolean(ECTS_MAP[id])) : [];
    }
  } catch {
    completed = [];
  }

  const ects = completed.reduce((s, id) => s + (ECTS_MAP[id] || 0), 0);

  return { classCount: classes.length, clashes, gpa, fxCount, ects, passedCount: completed.length };
}

function getChristmasCountdown() {
  const now = new Date();
  let target = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
  if (now >= target) {
    target = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
  }
  const diff = Math.max(0, target - now);
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    mins: Math.floor((diff / (1000 * 60)) % 60),
    secs: Math.floor((diff / 1000) % 60),
  };
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [route, setRoute] = useState(() => {
    try {
      const saved = localStorage.getItem(ROUTE_KEY);
      return saved && VALID_ROUTES.includes(saved) ? saved : "dashboard";
    } catch {
      return "dashboard";
    }
  });
  const [lang, setLang] = useState(() => {
    try {
      const savedLang = localStorage.getItem("gaumartive_lang");
      return savedLang === "en" || savedLang === "ge" ? savedLang : "ge";
    } catch {
      return "ge";
    }
  });
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("gaumartive_theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const [xmas, setXmas] = useState(getChristmasCountdown);

  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const current = await getCurrentUser();
        if (active) setUser(current);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      if (!session?.user) {
        setUser(null);
        setAuthLoading(false);
        return;
      }
      const current = await getCurrentUser();
      if (active) {
        setUser(current);
        setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(ROUTE_KEY, route);
    } catch {
      // ignore storage quota/privacy errors
    }
  }, [route]);

  useEffect(() => {
    try {
      localStorage.setItem("gaumartive_lang", lang);
    } catch {
      // ignore storage quota/privacy errors
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("gaumartive_theme", theme);
    } catch {
      // ignore storage quota/privacy errors
    }
  }, [theme]);

  useEffect(() => {
    const id = setInterval(() => {
      setXmas(getChristmasCountdown());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const stats = getDashboardStats();
  const { classCount, gpa, ects } = stats;

  useEffect(() => {
    if (!user?.id) return;
    syncUserAcademicStats(user.id, { classCount, gpa, ects });
  }, [user?.id, classCount, gpa, ects]);

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setRoute("dashboard");
    setTimerRunning(false);
    setSecondsLeft(25 * 60);
    try {
      localStorage.removeItem(ROUTE_KEY);
    } catch {
      // ignore storage quota/privacy errors
    }
  };

  if (authLoading) {
    return (
      <div className="auth-shell">
        <div style={{ display: "inline-flex", alignItems: "center", gap: "10px", color: "var(--text-secondary)" }}>
          <Loader2 size={20} className="spin" />
          <span>{lang === "ge" ? "იტვირთება..." : "Loading GAUMARTIVE..."}</span>
        </div>
      </div>
    );
  }

  if (!user || !user.onboarded) {
    return (
      <>
        <ChristmasDecor theme={theme} lang={lang} />
        <AuthFlow
          user={user}
          lang={lang}
          setLang={setLang}
          theme={theme}
          onAuthComplete={(nextUser) => setUser(nextUser)}
        />
      </>
    );
  }

  const navItems = [
    { id: "dashboard", icon: LayoutGrid, en: "Home", ge: "მთავარი", pill: "Core" },
    { id: "schedule", icon: Calendar, en: "Schedule", ge: "განრიგი", pill: "Live", cls: "pill-coral" },
    { id: "grade-sim", icon: Calculator, en: "Grades", ge: "ქულები", pill: "Live", cls: "pill-mint" },
    { id: "skill-tree", icon: GitBranch, en: "ECTS Tree", ge: "ECTS ხე", pill: "Live", cls: "pill-sky" },
    { id: "ai-hub", icon: Sparkles, en: "AI Hub", ge: "AI ჰაბი", pill: "Live", cls: "pill-violet" },
    { id: "profiles", icon: Users, en: "Profiles", ge: "პროფილები", pill: "New", cls: "pill-mint" },
  ];

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const initials = (user.name || "G")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <ChristmasDecor theme={theme} lang={lang} />

      <aside className="sidebar">
        <div className="brand brand-centered" onClick={() => setRoute("dashboard")}>
          <img
            src="/gau-christmas.png"
            alt="GAUMARTIVE"
            className="brand-center-logo"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <div className="brand-center-text">
            <span className="brand-name">GAUMARTIVE</span>
            <span className="brand-sub">GAU Student OS ❄️</span>
          </div>
        </div>

        <span className="nav-label">{lang === "ge" ? "მენიუ" : "Workspace"}</span>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${route === item.id ? "active" : ""}`}
              onClick={() => setRoute(item.id)}
            >
              <Icon size={18} />
              <span className="nav-text">{lang === "ge" ? item.ge : item.en}</span>
              <span className={`pill ${item.cls || ""}`}>{item.pill}</span>
            </button>
          );
        })}

        <button className="sidebar-user" onClick={() => setRoute("profiles")}>
          <div className="avatar-sm" style={{ background: user.avatarColor || "var(--violet)" }}>
            {user.photo ? <img src={user.photo} alt={user.name} className="avatar-img" /> : initials}
          </div>
          <div style={{ minWidth: 0, textAlign: "left", flex: 1 }}>
            <strong
              style={{
                display: "block",
                fontSize: "13px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {user.name}
            </strong>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              {lang === "ge" ? `სემესტრი ${Math.min(3, user.semester || 1)}` : `Semester ${Math.min(3, user.semester || 1)}`}
            </span>
          </div>
        </button>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center" }}>
            <strong className="topbar-route">
              GAUMARTIVE / {navItems.find((n) => n.id === route)?.[lang]}
            </strong>
          </div>

          <div className="xmas-top-timer" aria-label="Countdown">
            <span className="xmas-top-label">
              🎄 {lang === "ge" ? "ახალწლამდე" : "New Year"}
            </span>
            <div className="xmas-top-boxes">
              <div className="top-cd-box">
                <strong>{xmas.days}</strong>
                <span>{lang === "ge" ? "დ" : "d"}</span>
              </div>
              <div className="top-cd-box">
                <strong>{String(xmas.hours).padStart(2, "0")}</strong>
                <span>{lang === "ge" ? "სთ" : "h"}</span>
              </div>
              <div className="top-cd-box">
                <strong>{String(xmas.mins).padStart(2, "0")}</strong>
                <span>{lang === "ge" ? "წთ" : "m"}</span>
              </div>
              <div className="top-cd-box">
                <strong>{String(xmas.secs).padStart(2, "0")}</strong>
                <span>{lang === "ge" ? "წმ" : "s"}</span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              className="lang-btn"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
              <span className="hide-xs">
                {theme === "dark" ? (lang === "ge" ? "ნათელი" : "Light") : (lang === "ge" ? "მუქი" : "Dark")}
              </span>
            </button>

            <button className="lang-btn" onClick={() => setLang((l) => (l === "ge" ? "en" : "ge"))}>
              {lang === "ge" ? "🇬🇪 GE → EN" : "🇬🇧 EN → GE"}
            </button>
          </div>
        </header>

        <main className="viewport">
          {route === "schedule" && <Schedule lang={lang} />}
          {route === "grade-sim" && <GradeSim lang={lang} />}
          {route === "skill-tree" && <SkillTree lang={lang} />}
          {route === "ai-hub" && <AIHub lang={lang} />}
          {route === "profiles" && (
            <Profiles
              user={user}
              myStats={stats}
              lang={lang}
              onUserChange={(u) => setUser(u)}
              onLogout={handleLogout}
            />
          )}

          {route === "dashboard" && (
            <div className="view-enter">
              <div className="hero">
                <div>
                  <span className="hero-tag">
                    🎄 {getFacultyLabel(user.faculty, lang)} ·{" "}
                    {lang === "ge" ? `სემესტრი ${Math.min(3, user.semester || 1)}` : `Sem ${Math.min(3, user.semester || 1)}`}
                  </span>
                  <h1>
                    {lang === "ge"
                      ? `გამარჯობა, ${user.name.split(" ")[0]}!`
                      : `Welcome back, ${user.name.split(" ")[0]}.`}
                  </h1>
                  <p>
                    {lang === "ge"
                      ? "განრიგი, ქულების სიმულატორი, ECTS ხე, პროფილები და AI — ერთ სივრცეში."
                      : "Smart schedule, Grade/FX simulator, ECTS tree, profiles, and AI tools in one OS."}
                  </p>
                </div>
              </div>

              <div className="bento-grid">
                <article className="card span-2" onClick={() => setRoute("schedule")}>
                  <div className="card-head-row">
                    <span className="pill pill-coral">Live</span>
                    {stats.clashes > 0 && (
                      <span className="clash-pill">
                        <AlertTriangle size={13} /> {stats.clashes} {lang === "ge" ? "გადაფარვა" : "clashes"}
                      </span>
                    )}
                  </div>
                  <h2>{lang === "ge" ? "ჭკვიანი განრიგი" : "Smart Schedule & Clash Detector"}</h2>
                  <p>
                    {lang === "ge"
                      ? `კვირაში ${stats.classCount} ლექციაა ჩანიშნული. შეამოწმეთ აუდიტორიები და გადაფარვები.`
                      : `${stats.classCount} classes tracked this week. Check rooms, lecturers, and overlaps.`}
                  </p>
                  <strong className="card-cta">
                    {lang === "ge" ? "განრიგის გახსნა" : "Open Schedule"} <ArrowRight size={15} />
                  </strong>
                </article>

                <article className="card" onClick={() => setRoute("grade-sim")}>
                  <div className="card-head-row">
                    <span className="pill pill-mint">GPA</span>
                    {stats.fxCount > 0 && <span className="pill pill-sun">{stats.fxCount} FX</span>}
                  </div>
                  <div className="big-num">
                    {stats.gpa.toFixed(2)}<small>/4.0</small>
                  </div>
                  <p>{lang === "ge" ? "სავარაუდო სემესტრის GPA" : "Estimated Semester GPA"}</p>
                  <strong className="card-cta">
                    {lang === "ge" ? "ქულების გათვლა" : "Open Simulator"} <ArrowRight size={15} />
                  </strong>
                </article>

                <article className="card" onClick={() => setRoute("skill-tree")}>
                  <span className="pill pill-sky" style={{ alignSelf: "flex-start" }}>ECTS</span>
                  <div className="big-num">
                    {stats.ects}<small>/240</small>
                  </div>
                  <p>
                    {lang === "ge"
                      ? `${stats.passedCount} საგანი ჩაბარებულია`
                      : `${stats.passedCount} courses completed`}
                  </p>
                  <strong className="card-cta">
                    {lang === "ge" ? "ხის გახსნა" : "Open Skill Tree"} <ArrowRight size={15} />
                  </strong>
                </article>

                <article className="card span-2" onClick={() => setRoute("ai-hub")}>
                  <span className="pill pill-violet" style={{ alignSelf: "flex-start" }}>Live</span>
                  <h2>{lang === "ge" ? "AI სასწავლო ჰაბი" : "AI Study Hub"}</h2>
                  <p>
                    {lang === "ge"
                      ? "ატვირთეთ ლექციის PDF-ები, მიიღეთ შპარგალკები, ფლეშქარდები და Exam Boss Fight ტესტები."
                      : "Upload lecture PDFs for cheat sheets, flashcards, and timed Exam Boss Fight tests."}
                  </p>
                  <strong className="card-cta">
                    {lang === "ge" ? "ჰაბის გახსნა" : "Open AI Hub"} <ArrowRight size={15} />
                  </strong>
                </article>

                <article className="card span-2 holiday-card" onClick={() => setRoute("profiles")}>
                  <div className="card-head-row">
                    <span className="pill pill-mint">
                      {lang === "ge" ? `სემესტრი ${Math.min(3, user.semester || 1)} / 3` : `Semester ${Math.min(3, user.semester || 1)} / 3`}
                    </span>
                    <span className="pill pill-violet">{user.email}</span>
                  </div>
                  <h2>{lang === "ge" ? "შენი პროფილი და GAU თანაკურსელები" : "Your Profile & GAU Community"}</h2>
                  <p>
                    {lang === "ge"
                      ? "დაათვალიერეთ სხვა სტუდენტების პროფილები, სემესტრები და შეადარეთ GPA / ECTS."
                      : "Browse classmates, check semester progress, and compare GPA / ECTS."}
                  </p>
                  <strong className="card-cta">
                    {lang === "ge" ? "პროფილების ნახვა" : "Open Profiles"} <ArrowRight size={15} />
                  </strong>
                </article>

                <article className="card" style={{ cursor: "default" }}>
                  <span className="pill pill-coral" style={{ alignSelf: "flex-start" }}>
                    {lang === "ge" ? "ფოკუს ტაიმერი" : "Focus Timer"}
                  </span>
                  <div className="big-num" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {mins}:{secs}
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                    <button
                      className="lang-btn"
                      onClick={() => setTimerRunning((r) => !r)}
                      style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}
                    >
                      {timerRunning ? <Pause size={14} /> : <Play size={14} />}
                      {timerRunning ? (lang === "ge" ? "პაუზა" : "Pause") : (lang === "ge" ? "დაწყება" : "Start")}
                    </button>
                    <button
                      className="lang-btn"
                      onClick={() => {
                        setTimerRunning(false);
                        setSecondsLeft(25 * 60);
                      }}
                      title="Reset"
                      style={{ display: "inline-flex", alignItems: "center" }}
                    >
                      <RotateCcw size={14} />
                    </button>
                  </div>
                </article>
              </div>
            </div>
          )}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`mobile-nav-btn ${route === item.id ? "active" : ""}`}
              onClick={() => setRoute(item.id)}
            >
              <Icon size={20} />
              <span>{lang === "ge" ? item.ge : item.en}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}