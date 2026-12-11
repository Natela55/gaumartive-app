import { useState, useEffect } from "react";
import { RotateCcw, CheckCircle2, CircleDashed, Lock } from "lucide-react";

const TREE_KEY = "gaumartive_tree_react_v1";

export const DIGITAL_TECH_AI_CURRICULUM = [
  // Semester 1
  { id: "cs_intro", sem: 1, ge: "შესავალი კომპიუტერულ მეცნიერებებში", en: "Introduction to Computer Science", ects: 6, prereqs: [] },
  { id: "py_prog", sem: 1, ge: "პროგრამირების საფუძვლები (Python)", en: "Programming Fundamentals (Python)", ects: 6, prereqs: [] },
  { id: "calc_1", sem: 1, ge: "მათემატიკური ანალიზი I (Calculus I)", en: "Calculus I", ects: 6, prereqs: [] },
  { id: "web_1", sem: 1, ge: "ვებ-ტექნოლოგიები I (HTML & CSS)", en: "Web Technologies I (HTML & CSS)", ects: 5, prereqs: [] },
  { id: "acad_eng_1", sem: 1, ge: "აკადემიური ინგლისური ენა I", en: "Academic English I", ects: 5, prereqs: [] },

  // Semester 2
  { id: "oop_cpp", sem: 2, ge: "ობიექტზე ორიენტირებული პროგრამირება", en: "Object-Oriented Programming", ects: 6, prereqs: ["py_prog"] },
  { id: "calc_2", sem: 2, ge: "მათემატიკური ანალიზი II (Calculus II)", en: "Calculus II", ects: 6, prereqs: ["calc_1"] },
  { id: "discrete_math", sem: 2, ge: "დისკრეტული მათემატიკა და ლოგიკა", en: "Discrete Mathematics & Logic", ects: 6, prereqs: ["cs_intro"] },
  { id: "comp_arch", sem: 2, ge: "კომპიუტერული არქიტექტურა და ოპერაციული სისტემები", en: "Computer Architecture & OS", ects: 5, prereqs: ["cs_intro"] },
  { id: "web_2", sem: 2, ge: "ვებ-ტექნოლოგიები II (JavaScript)", en: "Web Technologies II (JavaScript)", ects: 5, prereqs: ["web_1"] },

  // Semester 3
  { id: "dsa", sem: 3, ge: "მონაცემთა სტრუქტურები და ალგორითმები", en: "Data Structures & Algorithms", ects: 6, prereqs: ["oop_cpp", "discrete_math"] },
  { id: "lin_alg_prob", sem: 3, ge: "წრფივი ალგებრა, ალბათობა და სტატისტიკა", en: "Linear Algebra, Probability & Statistics", ects: 6, prereqs: ["calc_2"] },
  { id: "db_sys", sem: 3, ge: "მონაცემთა ბაზების სისტემები", en: "Database Systems", ects: 6, prereqs: ["oop_cpp"] },
  { id: "comp_net", sem: 3, ge: "კომპიუტერული ქსელები", en: "Computer Networks", ects: 5, prereqs: ["comp_arch"] },
  { id: "frontend_ui", sem: 3, ge: "თანამედროვე ვებ-დეველოპმენტი (React)", en: "Modern Web Development (React)", ects: 5, prereqs: ["web_2"] },

  // Semester 4
  { id: "ai_fund", sem: 4, ge: "ხელოვნური ინტელექტის საფუძვლები", en: "Foundations of Artificial Intelligence", ects: 6, prereqs: ["dsa", "lin_alg_prob"] },
  { id: "ml_intro", sem: 4, ge: "მანქანური სწავლების საფუძვლები", en: "Introduction to Machine Learning", ects: 6, prereqs: ["dsa", "lin_alg_prob"] },
  { id: "soft_eng", sem: 4, ge: "პროგრამული ინჟინერია და Git", en: "Software Engineering & Version Control", ects: 5, prereqs: ["db_sys", "frontend_ui"] },
  { id: "info_sec", sem: 4, ge: "ინფორმაციული და კიბერუსაფრთხოება", en: "Information & Cybersecurity", ects: 5, prereqs: ["comp_net"] },
];

export const ECTS_MAP = Object.fromEntries(
  DIGITAL_TECH_AI_CURRICULUM.map((c) => [c.id, c.ects])
);

export default function SkillTree({ lang }) {
  const [completed, setCompleted] = useState(() => {
    try {
      const saved = localStorage.getItem(TREE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed)
        ? parsed.filter((id) => Boolean(ECTS_MAP[id]))
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(TREE_KEY, JSON.stringify(completed));
    } catch {
      // ignore storage errors
    }
  }, [completed]);

  const completedSet = new Set(completed);
  const isUnlocked = (course) => course.prereqs.every((p) => completedSet.has(p));

  const toggleCourse = (id) => {
    const course = DIGITAL_TECH_AI_CURRICULUM.find((c) => c.id === id);
    if (!course) return;

    if (completedSet.has(id)) {
      const toDrop = new Set([id]);
      let changed = true;
      while (changed) {
        changed = false;
        DIGITAL_TECH_AI_CURRICULUM.forEach((c) => {
          if (!toDrop.has(c.id) && c.prereqs.some((p) => toDrop.has(p))) {
            toDrop.add(c.id);
            changed = true;
          }
        });
      }
      setCompleted((prev) => prev.filter((x) => !toDrop.has(x)));
    } else if (isUnlocked(course)) {
      setCompleted((prev) => [...prev, id]);
    }
  };

  const earnedEcts = DIGITAL_TECH_AI_CURRICULUM
    .filter((c) => completedSet.has(c.id))
    .reduce((s, c) => s + c.ects, 0);
  const pct = Math.min(100, (earnedEcts / 240) * 100);

  return (
    <div className="view-enter">
      <div className="hero">
        <div>
          <span className="hero-tag" style={{ background: "var(--sky-soft)", color: "var(--sky)" }}>
            {lang === "ge"
              ? "მოდული 03 · ციფრული ტექნოლოგიები და AI · 240 ECTS"
              : "MODULE 03 · DIGITAL TECH & AI · 240 ECTS"}
          </span>
          <h1>{lang === "ge" ? "სასწავლო პროგრამის ხე" : "Degree Skill Tree"}</h1>
          <p>
            {lang === "ge"
              ? "ციფრული ტექნოლოგიებისა და ხელოვნური ინტელექტის საბაკალავრო პროგრამის საგნები და პრერეკვიზიტები."
              : "Digital Technology & AI undergraduate courses, prerequisites, and 240 ECTS progress."}
          </p>
        </div>
        <button className="btn btn-soft" onClick={() => setCompleted([])}>
          <RotateCcw size={15} />
          {lang === "ge" ? "განულება" : "Reset Tree"}
        </button>
      </div>

      <div className="ects-card">
        <div className="ects-head">
          <span>
            {lang === "ge"
              ? "ციფრული ტექნოლოგიები და ხელოვნური ინტელექტი (BSc)"
              : "BSc Digital Technology & Artificial Intelligence"}
          </span>
          <span className="mono">
            {earnedEcts} / 240 ECTS ({pct.toFixed(1)}%)
          </span>
        </div>
        <div className="ects-track">
          <div className="ects-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="tree-grid">
        {[1, 2, 3, 4].map((sem) => {
          const semCourses = DIGITAL_TECH_AI_CURRICULUM.filter((c) => c.sem === sem);
          const doneCount = semCourses.filter((c) => completedSet.has(c.id)).length;

          return (
            <div key={sem} className="sem-col">
              <div className="sem-title">
                <span>{lang === "ge" ? `სემესტრი 0${sem}` : `Semester 0${sem}`}</span>
                <span style={{ color: "var(--sky)" }}>
                  {doneCount}/{semCourses.length}
                </span>
              </div>

              {semCourses.map((c) => {
                const done = completedSet.has(c.id);
                const open = isUnlocked(c);
                const cls = done ? "node-done" : open ? "node-open" : "node-locked";
                const courseTitle = lang === "ge" ? c.ge : c.en;
                const missing = c.prereqs
                  .filter((p) => !completedSet.has(p))
                  .map((p) => {
                    const found = DIGITAL_TECH_AI_CURRICULUM.find((x) => x.id === p);
                    return found ? (lang === "ge" ? found.ge : found.en) : p;
                  })
                  .join(", ");

                return (
                  <button
                    key={c.id}
                    className={`node-btn ${cls}`}
                    onClick={() => toggleCourse(c.id)}
                    disabled={!done && !open}
                  >
                    <div className="node-top">
                      {done ? (
                        <CheckCircle2 size={18} />
                      ) : open ? (
                        <CircleDashed size={18} />
                      ) : (
                        <Lock size={18} />
                      )}
                      <span className="pill">{c.ects} ECTS</span>
                    </div>
                    <div className="node-name">{courseTitle}</div>
                    <div className="node-sub">
                      {done
                        ? lang === "ge"
                          ? "ჩაბარებულია"
                          : "Completed"
                        : open
                        ? lang === "ge"
                          ? "დააკლიკე მოსანიშნად"
                          : "Click to complete"
                        : `${lang === "ge" ? "საჭიროებს:" : "Needs:"} ${missing}`}
                    </div>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}