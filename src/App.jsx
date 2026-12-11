import ChristmasDecor from "./components/ChristmasDecor";
import { useState } from "react";
import { LayoutGrid, Calendar, Calculator, GitBranch, Sparkles, ArrowRight, AlertTriangle } from "lucide-react";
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

export default function App() {
  const [route, setRoute] = useState("dashboard");
  const [lang, setLang] = useState("ge");

  const navItems = [
    { id: "dashboard", icon: LayoutGrid, en: "Home", ge: "მთავარი", pill: "Core" },
    { id: "schedule", icon: Calendar, en: "Schedule", ge: "განრიგი", pill: "Live", cls: "pill-coral" },
    { id: "grade-sim", icon: Calculator, en: "Grades", ge: "ქულები", pill: "Live", cls: "pill-mint" },
    { id: "skill-tree", icon: GitBranch, en: "ECTS Tree", ge: "ECTS ხე", pill: "Live", cls: "pill-sky" },
    { id: "ai-hub", icon: Sparkles, en: "AI Hub", ge: "AI ჰაბი", pill: "Live", cls: "pill-violet" },
  ];

  const stats = route === "dashboard" ? getDashboardStats() : null;

  return (
    <div className="app-shell">
      <ChristmasDecor />

      <aside className="sidebar">
        <div
          className="brand"
          onClick={() => setRoute("dashboard")}
          style={{ flexDirection: "column", alignItems: "flex-start", gap: "8px" }}
        >
          <img
            src="/gau-christmas.png"
            alt="GAU Christmas Logo"
            style={{
              height: "46px",
              width: "auto",
              objectFit: "contain",
              display: "block",
            }}
          />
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
            <img
              src="/gau-christmas.png"
              alt="GAU"
              style={{ height: "28px", width: "auto", objectFit: "contain" }}
            />
            <strong style={{ fontSize: 14 }}>
              GAUMARTIVE / {navItems.find((n) => n.id === route)?.[lang]}
            </strong>
          </div>
          <button className="lang-btn" onClick={() => setLang((l) => (l === "ge" ? "en" : "ge"))}>
            {lang === "ge" ? "🇬🇪 GE → EN" : "🇬🇧 EN → GE"}
          </button>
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
                      ? "ატვირთე ლექციის PDF-ები, მიიღე ფორმულების ფურცლები და Exam Boss Fight ტესტები."
                      : "Upload lecture PDFs for formula sheets and timed Exam Boss Fight mock tests."}
                  </p>
                  <strong className="card-cta">
                    {lang === "ge" ? "ჰაბის გახსნა" : "Open AI Hub"} <ArrowRight size={15} />
                  </strong>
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