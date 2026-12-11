import { useState, useEffect } from "react";
import { RotateCcw, CheckCircle2, CircleDashed, Lock } from "lucide-react";

const TREE_KEY = "gaumartive_tree_react_v1";

const CURRICULUM = [
  { id: "py1", sem: 1, name: "Python Programming", ects: 6, prereqs: [] },
  { id: "calc1", sem: 1, name: "Calculus I", ects: 6, prereqs: [] },
  { id: "web1", sem: 1, name: "HTML & CSS Foundations", ects: 5, prereqs: [] },
  { id: "arch", sem: 1, name: "Binary & Computer Arch", ects: 5, prereqs: [] },
  { id: "oop", sem: 2, name: "Object-Oriented Prog", ects: 6, prereqs: ["py1"] },
  { id: "calc2", sem: 2, name: "Calculus II", ects: 6, prereqs: ["calc1"] },
  { id: "net", sem: 2, name: "Computer Networks", ects: 5, prereqs: ["arch"] },
  { id: "os", sem: 2, name: "Operating Systems", ects: 5, prereqs: ["arch"] },
  { id: "dsa", sem: 3, name: "Data Structures & Algos", ects: 6, prereqs: ["oop"] },
  { id: "linalg", sem: 3, name: "Linear Algebra & Prob", ects: 6, prereqs: ["calc2"] },
  { id: "js", sem: 3, name: "JavaScript & DOM", ects: 5, prereqs: ["web1", "py1"] },
  { id: "db", sem: 3, name: "Databases & SQL", ects: 5, prereqs: ["oop"] },
  { id: "ml", sem: 4, name: "Machine Learning", ects: 6, prereqs: ["dsa", "linalg"] },
  { id: "ai", sem: 4, name: "AI & Neural Networks", ects: 6, prereqs: ["dsa", "linalg"] },
  { id: "fullstack", sem: 4, name: "Full-Stack Web Apps", ects: 6, prereqs: ["js", "db"] },
  { id: "sec", sem: 4, name: "Cybersecurity Basics", ects: 5, prereqs: ["net", "os"] },
];

export default function SkillTree({ lang }) {
  const [completed, setCompleted] = useState(() => {
    try {
      const saved = localStorage.getItem(TREE_KEY);
      return saved ? JSON.parse(saved) : ["py1", "web1"];
    } catch {
      return ["py1", "web1"];
    }
  });

  useEffect(() => {
    localStorage.setItem(TREE_KEY, JSON.stringify(completed));
  }, [completed]);

  const completedSet = new Set(completed);
  const isUnlocked = (course) => course.prereqs.every((p) => completedSet.has(p));

  const toggleCourse = (id) => {
    const course = CURRICULUM.find((c) => c.id === id);
    if (!course) return;

    if (completedSet.has(id)) {
      const toDrop = new Set([id]);
      let changed = true;
      while (changed) {
        changed = false;
        CURRICULUM.forEach((c) => {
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

  const earnedEcts = CURRICULUM.filter((c) => completedSet.has(c.id)).reduce((s, c) => s + c.ects, 0);
  const pct = Math.min(100, (earnedEcts / 240) * 100);

  return (
    <div className="view-enter">
      <div className="hero">
        <div>
          <span className="hero-tag" style={{ background: "var(--sky-soft)", color: "var(--sky)" }}>
            {lang === "ge" ? "მოდული 03 · 240 ECTS ხე" : "MODULE 03 · DEGREE SKILL TREE"}
          </span>
          <h1>{lang === "ge" ? "სასწავლო პროგრამის ხე" : "Degree Skill Tree"}</h1>
          <p>
            {lang === "ge"
              ? "მონიშნე ჩაბარებული საგნები და გახსენი მომდევნო სემესტრის პრერეკვიზიტები."
              : "Click unlocked courses to mark them passed and unlock next-semester prerequisites."}
          </p>
        </div>
        <button className="btn btn-soft" onClick={() => setCompleted([])}>
          <RotateCcw size={15} />
          {lang === "ge" ? "განულება" : "Reset Tree"}
        </button>
      </div>

      <div className="ects-card">
        <div className="ects-head">
          <span>BSc Digital Technology &amp; AI</span>
          <span className="mono">{earnedEcts} / 240 ECTS ({pct.toFixed(1)}%)</span>
        </div>
        <div className="ects-track">
          <div className="ects-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="tree-grid">
        {[1, 2, 3, 4].map((sem) => {
          const semCourses = CURRICULUM.filter((c) => c.sem === sem);
          const doneCount = semCourses.filter((c) => completedSet.has(c.id)).length;

          return (
            <div key={sem} className="sem-col">
              <div className="sem-title">
                <span>{lang === "ge" ? `სემესტრი 0${sem}` : `Semester 0${sem}`}</span>
                <span style={{ color: "var(--sky)" }}>{doneCount}/{semCourses.length}</span>
              </div>

              {semCourses.map((c) => {
                const done = completedSet.has(c.id);
                const open = isUnlocked(c);
                const cls = done ? "node-done" : open ? "node-open" : "node-locked";
                const missing = c.prereqs
                  .filter((p) => !completedSet.has(p))
                  .map((p) => CURRICULUM.find((x) => x.id === p)?.name)
                  .join(", ");

                return (
                  <button
                    key={c.id}
                    className={`node-btn ${cls}`}
                    onClick={() => toggleCourse(c.id)}
                    disabled={!done && !open}
                  >
                    <div className="node-top">
                      {done ? <CheckCircle2 size={18} /> : open ? <CircleDashed size={18} /> : <Lock size={18} />}
                      <span className="pill">{c.ects} ECTS</span>
                    </div>
                    <div className="node-name">{c.name}</div>
                    <div className="node-sub">
                      {done
                        ? lang === "ge" ? "ჩაბარებულია" : "Completed"
                        : open
                        ? lang === "ge" ? "დააკლიკე მოსანიშნად" : "Click to complete"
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