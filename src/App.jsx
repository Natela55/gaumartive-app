import { useState, useEffect } from "react";
import {
  LayoutGrid,
  Calendar,
  Calculator,
  GitBranch,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  Moon,
  Sun,
  Play,
  Pause,
  RotateCcw,
} from "lucide-react";
import Schedule from "./modules/Schedule";
import GradeSim from "./modules/GradeSim";
import SkillTree from "./modules/SkillTree";
import AIHub from "./modules/AIHub";
import ChristmasDecor from "./components/ChristmasDecor";

const ECTS_MAP = {
  py1: 6, calc1: 6, web1: 5, arch: 5,
  oop: 6, calc2: 6, net: 5, os: 5,
  dsa: 6, linalg: 6, js: 5, db: 5,
  ml: 6, ai: 6, fullstack: 6, sec: 5,
};

function getDashboardStats() {
  let classes = [];
  try {
    const saved = localStorage.getItem("gaumartive_schedule_v1");
    classes = saved ? JSON.parse(saved) : [
      { id: "1", day: "mon", start: "11:00", end: "13:00" },
      { id: "2", day: "mon", start: "13:00", end: "15:00" },
      { id: "3", day: "mon", start: "14:00", end: "16:00" },
      { id: "4", day: "thu", start: "10:00", end: "12:00" },
      { id: "5", day: "thu", start: "12:00", end: "14:00" },
    ];
  } catch { classes = []; }

  const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  let clashes = 0;
  ["mon", "tue", "wed", "thu", "fri"].forEach((day) => {
    const items = classes.filter((c) => c.day === day);
    items.forEach((a) => {
      if (items.some((b) => b.id !== a.id && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end))) {
        clashes++;
      }
    });
  });

  let courses = [];
  try {
    const saved = localStorage.getItem("gaumartive_courses_react_v1");
    courses = saved ? JSON.parse(saved) : [
      { credits: 6, preFinal: 48, finalScore: 34 },
      { credits: 6, preFinal: 36, finalScore: 24 },
      { credits: 5, preFinal: 52, finalScore: 36 },
      { credits: 5, preFinal: 30, finalScore: 18 },
    ];
  } catch { courses = []; }

  const toGpa = (t) => (t >= 91 ? 4 : t >= 81 ? 3 : t >= 71 ? 2 : t >= 61 ? 1 : t >= 51 ? 0.5 : 0);
  const totalCredits = courses.reduce((s, c) => s + Number(c.credits), 0);
  const gpa = totalCredits
    ? courses.reduce((s, c) => s + toGpa(c.preFinal + c.finalScore) * c.credits, 0) / totalCredits
    : 0;
  const fxCount = courses.filter((c) => {
    const t = c.preFinal + c.finalScore;
    return t >= 41 && t <= 50;
  }).length;

  let completed = ["py1", "web1"];
  try {
    const saved = localStorage.getItem("gaumartive_tree_react_v1");
    if (saved) completed = JSON.parse(saved);
  } catch { /* keep default */ }

  const ects = completed.reduce((s, id) => s + (ECTS_MAP[id] || 0), 0);

  return { classCount: classes.length, clashes, gpa, fxCount, ects, passedCount: completed.length };
}

function getNewYearCountdown() {
  const now = new Date();
  const nextYear = now.getFullYear() + 1;
  const target = new Date(nextYear, 0, 1, 0, 0, 0);
  const diff = Math.max(0, target - now);
  return {
    year: nextYear,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    mins: Math.floor((diff / (1000 * 60)) % 60),
    secs: Math.floor((diff / 1000) % 60),
  };
}

export default function App() {
  const [route, setRoute] = useState("dashboard");
  const [lang, setLang] = useState("ge");
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("gaumartive_theme") || "dark";
    } catch {
      return "dark";
    }
  });
  const [logoFailed, setLogoFailed] = useState(false);

  // Holiday countdown state
  const [countdown, setCountdown] = useState(getNewYearCountdown);

  // Quick 25-min Focus Pomodoro state
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("gaumartive_theme", theme);
    } catch { /* ignore */ }
  }, [theme]);

  useEffect(() => {
    const id = setInterval(() => setCountdown(getNewYearCountdown()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const navItems = [
    { id: "dashboard", icon: LayoutGrid, en: "Home", ge: "მთავარი", pill: "Core" },
    { id: "schedule", icon: Calendar, en: "Schedule", ge: "განრიგი", pill: "Live", cls: "pill-coral" },
    { id: "grade-sim", icon: Calculator, en: "Grades", ge: "ქულები", pill: "Live", cls: "pill-mint" },
    { id: "skill-tree", icon: GitBranch, en: "ECTS Tree", ge: "ECTS ხე", pill: "Live", cls: "pill-sky" },
    { id: "ai-hub", icon: Sparkles, en: "AI Hub", ge: "AI ჰაბი", pill: "Live", cls: "pill-violet" },
  ];

  const stats = route === "dashboard" ? getDashboardStats() : null;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="app-shell">
      <style>{`
        [data-theme="dark"],
        [data-theme="dark"] body {
          background-color: #090d16 !important;
          color: #f1f5f9 !important;
        }
        [data-theme="dark"] .app-shell,
        [data-theme="dark"] .main-wrap,
        [data-theme="dark"] .viewport {
          background-color: #090d16 !important;
          color: #f1f5f9 !important;
        }
        [data-theme="dark"] .sidebar,
        [data-theme="dark"] .topbar,
        [data-theme="dark"] .mobile-nav {
          background-color: #0f1624 !important;
          border-color: rgba(148, 163, 184, 0.14) !important;
          color: #f1f5f9 !important;
        }
        [data-theme="dark"] .card,
        [data-theme="dark"] .ai-dropzone {
          background-color: #111827 !important;
          border-color: rgba(148, 163, 184, 0.14) !important;
          color: #f1f5f9 !important;
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.28) !important;
        }
        [data-theme="dark"] .card:hover {
          border-color: rgba(167, 139, 250, 0.45) !important;
        }
        [data-theme="dark"] .card p,
        [data-theme="dark"] .hero p,
        [data-theme="dark"] .brand-sub,
        [data-theme="dark"] .nav-label,
        [data-theme="dark"] .big-num small {
          color: #94a3b8 !important;
        }
        [data-theme="dark"] .nav-item,
        [data-theme="dark"] .mobile-nav-btn {
          color: #cbd5e1 !important;
        }
        [data-theme="dark"] .nav-item:hover,
        [data-theme="dark"] .nav-item.active {
          background-color: rgba(139, 92, 246, 0.16) !important;
          color: #ffffff !important;
        }
        [data-theme="dark"] .lang-btn {
          background-color: #1e293b !important;
          border-color: rgba(148, 163, 184, 0.2) !important;
          color: #f8fafc !important;
        }
        [data-theme="dark"] input,
        [data-theme="dark"] select,
        [data-theme="dark"] textarea {
          background-color: #0f172a !important;
          border-color: rgba(148, 163, 184, 0.22) !important;
          color: #f8fafc !important;
        }
        .holiday-card {
          background: linear-gradient(135deg, rgba(139, 92, 246, 0.14), rgba(56, 189, 248, 0.08)) !important;
          border-color: rgba(139, 92, 246, 0.3) !important;
        }
        .countdown-row {
          display: flex;
          gap: 10px;
          margin-top: 8px;
          flex-wrap: wrap;
        }
        .cd-box {
          min-width: 58px;
          padding: 8px 10px;
          border-radius: 12px;
          background: rgba(148, 163, 184, 0.12);
          text-align: center;
        }
        .cd-box strong {
          display: block;
          font-size: 20px;
          line-height: 1.1;
        }
        .cd-box span {
          font-size: 11px;
          opacity: 0.7;
        }
      `}</style>

      <ChristmasDecor theme={theme} />

      <aside className="sidebar">
        <div
          className="brand"
          onClick={() => setRoute("dashboard")}
          style={{ flexDirection: "column", alignItems: "flex-start", gap: "8px" }}
        >
          {!logoFailed ? (
            <img
              src="/gau-christmas.png"
              alt="GAU"
              onError={() => setLogoFailed(true)}
              style={{
                height: "44px",
                width: "auto",
                objectFit: "contain",
                display: "block",
                background: theme === "dark" ? "rgba(255,255,255,0.92)" : "transparent",
                padding: theme === "dark" ? "4px 8px" : "0",
                borderRadius: "10px",
              }}
            />
          ) : (
            <div className="brand-mark">G</div>
          )}
          <div>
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
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {!logoFailed && (
              <img
                src="/gau-christmas.png"
                alt="GAU"
                onError={() => setLogoFailed(true)}
                style={{
                  height: "26px",
                  width: "auto",
                  objectFit: "contain",
                  background: theme === "dark" ? "rgba(255,255,255,0.92)" : "transparent",
                  padding: theme === "dark" ? "2px 6px" : "0",
                  borderRadius: "7px",
                }}
              />
            )}
            <strong style={{ fontSize: 14 }}>
              GAUMARTIVE / {navItems.find((n) => n.id === route)?.[lang]}
            </strong>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              className="lang-btn"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
              {theme === "dark" ? (lang === "ge" ? "ნათელი" : "Light") : (lang === "ge" ? "მუქი" : "Dark")}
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

          {route === "dashboard" && stats && (
            <div className="view-enter">
              <div className="hero">
                <div>
                  <span className="hero-tag">🎄 GAU · DIGITAL TECH &amp; AI</span>
                  <h1>{lang === "ge" ? "გაუმარტივე სტუდენტობა." : "Make GAU effortless."}</h1>
                  <p>
                    {lang === "ge"
                      ? "განრიგი, ქულების სიმულატორი, ECTS ხე და AI — ერთ სივრცეში."
                      : "Smart schedule, Grade/FX simulator, ECTS tree, and AI tools in one OS."}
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
                      ? `კვირაში ${stats.classCount} ლექციაა ჩანიშნული. შეამოწმე აუდიტორიები და გადაფარვები.`
                      : `${stats.classCount} classes tracked this week. Check rooms, lecturers, and overlaps.`}
                  </p>
                  <strong className="card-cta">
                    {lang === "ge" ? "განრიგის გახსნა" : "Open Schedule"} <ArrowRight size={15} />
                  </strong>
                </article>

                <article className="card" onClick={() => setRoute("grade-sim")}>
                  <div className="card-head-row">
                    <span className="pill pill-mint">GPA</span>
                    {stats.fxCount > 0 && (
                      <span className="pill pill-sun">{stats.fxCount} FX</span>
                    )}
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
                      ? "ატვირთე ლექციის PDF-ები, მიიღე ფორმულების ფურცლები, ფლეშქარდები და Exam Boss Fight ტესტები."
                      : "Upload lecture PDFs for cheat sheets, flashcards, and timed Exam Boss Fight tests."}
                  </p>
                  <strong className="card-cta">
                    {lang === "ge" ? "ჰაბის გახსნა" : "Open AI Hub"} <ArrowRight size={15} />
                  </strong>
                </article>

                {/* ROW 3: HOLIDAY COUNTDOWN + FOCUS TIMER */}
                <article className="card span-2 holiday-card" style={{ cursor: "default" }}>
                  <span className="pill pill-violet" style={{ alignSelf: "flex-start" }}>
                    ❄️ {lang === "ge" ? `ახალი წელი ${countdown.year}` : `New Year ${countdown.year}`}
                  </span>
                  <h2>{lang === "ge" ? "ზამთრის სეზონი და ფინალურები" : "Winter Season & Finals Countdown"}</h2>
                  <div className="countdown-row">
                    <div className="cd-box">
                      <strong>{countdown.days}</strong>
                      <span>{lang === "ge" ? "დღე" : "Days"}</span>
                    </div>
                    <div className="cd-box">
                      <strong>{String(countdown.hours).padStart(2, "0")}</strong>
                      <span>{lang === "ge" ? "საათი" : "Hrs"}</span>
                    </div>
                    <div className="cd-box">
                      <strong>{String(countdown.mins).padStart(2, "0")}</strong>
                      <span>{lang === "ge" ? "წუთი" : "Min"}</span>
                    </div>
                    <div className="cd-box">
                      <strong>{String(countdown.secs).padStart(2, "0")}</strong>
                      <span>{lang === "ge" ? "წამი" : "Sec"}</span>
                    </div>
                  </div>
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