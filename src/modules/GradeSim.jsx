import { useState, useEffect } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";

const STORAGE_KEY = "gaumartive_courses_react_v1";

const DEFAULT_COURSES = [
  { id: "c1", name: "Python Programming", credits: 6, preFinal: 48, maxPre: 60, finalScore: 34 },
  { id: "c2", name: "Calculus I", credits: 6, preFinal: 36, maxPre: 60, finalScore: 24 },
  { id: "c3", name: "Web Technologies 1 (HTML, CSS)", credits: 5, preFinal: 52, maxPre: 60, finalScore: 36 },
  { id: "c4", name: "Operating Systems", credits: 5, preFinal: 30, maxPre: 60, finalScore: 18 },
];

function getGradeMeta(total, lang) {
  if (total >= 91) return { letter: "A", gpa: 4.0, label: lang === "ge" ? "ფრიადი" : "Excellent", cls: "pill-mint" };
  if (total >= 81) return { letter: "B", gpa: 3.0, label: lang === "ge" ? "ძალიან კარგი" : "Very Good", cls: "pill-sky" };
  if (total >= 71) return { letter: "C", gpa: 2.0, label: lang === "ge" ? "კარგი" : "Good", cls: "pill-sky" };
  if (total >= 61) return { letter: "D", gpa: 1.0, label: lang === "ge" ? "დამაკმაყოფილებელი" : "Satisfactory", cls: "pill-violet" };
  if (total >= 51) return { letter: "E", gpa: 0.5, label: lang === "ge" ? "საკმარისი" : "Sufficient", cls: "pill-violet" };
  if (total >= 41) return { letter: "FX", gpa: 0.0, label: lang === "ge" ? "გადაბარება" : "Retake Zone", cls: "pill-sun" };
  return { letter: "F", gpa: 0.0, label: lang === "ge" ? "ჩაჭრა" : "Fail", cls: "pill-coral" };
}

function neededFor(target, pre, maxFinal, lang) {
  const diff = target - pre;
  if (diff <= 0) return lang === "ge" ? "გარანტირებული" : "Secured";
  if (diff > maxFinal) return lang === "ge" ? "შეუძლებელია" : "Impossible";
  return `${diff}/${maxFinal}`;
}

export default function GradeSim({ lang }) {
  const [courses, setCourses] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_COURSES;
    } catch {
      return DEFAULT_COURSES;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
  }, [courses]);

  const updateCourse = (id, field, value) => {
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, [field]: field === "name" ? value : Number(value) };
        if (next.preFinal > next.maxPre) next.preFinal = next.maxPre;
        const maxFinal = 100 - next.maxPre;
        if (next.finalScore > maxFinal) next.finalScore = maxFinal;
        return next;
      })
    );
  };

  const addCourse = () => {
    setCourses((prev) => [
      ...prev,
      {
        id: "c" + Date.now(),
        name: lang === "ge" ? "ახალი საგანი" : "New Course",
        credits: 5,
        preFinal: 40,
        maxPre: 60,
        finalScore: 25,
      },
    ]);
  };

  const removeCourse = (id) => setCourses((prev) => prev.filter((c) => c.id !== id));

  const totalCredits = courses.reduce((s, c) => s + Number(c.credits), 0);
  const avg = totalCredits
    ? courses.reduce((s, c) => s + (c.preFinal + c.finalScore) * c.credits, 0) / totalCredits
    : 0;
  const gpa = totalCredits
    ? courses.reduce((s, c) => s + getGradeMeta(c.preFinal + c.finalScore, lang).gpa * c.credits, 0) / totalCredits
    : 0;
  const fxCount = courses.filter((c) => {
    const t = c.preFinal + c.finalScore;
    return t >= 41 && t <= 50;
  }).length;

  return (
    <div className="view-enter">
      <div className="hero">
        <div>
          <span className="hero-tag">
            {lang === "ge" ? "მოდული 02 · ქულების სიმულატორი" : "MODULE 02 · GRADE & FX SIM"}
          </span>
          <h1>{lang === "ge" ? "GAU ქულების & FX სიმულატორი" : "GAU Grade & FX Simulator"}</h1>
          <p>
            {lang === "ge"
              ? "გამოცადე ფინალურის სცენარები და ნახე რამდენი ქულა გჭირდება ჩასაბარებლად ან A-სთვის."
              : "Drag sliders to test final exam scenarios, avoid the 41–50 FX zone, and track GPA."}
          </p>
        </div>

        <div className="btn-row">
          <button className="btn btn-primary" onClick={addCourse}>
            <Plus size={16} />
            {lang === "ge" ? "საგნის დამატება" : "Add Course"}
          </button>
          <button className="btn btn-soft" onClick={() => setCourses(DEFAULT_COURSES)}>
            <RotateCcw size={15} />
            {lang === "ge" ? "განულება" : "Reset"}
          </button>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-tile">
          <span className="stat-label">{lang === "ge" ? "საშუალო ქულა" : "Weighted Average"}</span>
          <div className="big-num">
            {avg.toFixed(1)}<small>/100</small>
          </div>
        </div>
        <div className="stat-tile">
          <span className="stat-label">{lang === "ge" ? "სავარაუდო GPA" : "Estimated GPA"}</span>
          <div className="big-num">
            {gpa.toFixed(2)}<small>/4.0</small>
          </div>
        </div>
        <div className="stat-tile">
          <span className="stat-label">{lang === "ge" ? "FX გადაბარების რისკი" : "FX Retake Alerts"}</span>
          <div className="big-num" style={{ color: fxCount > 0 ? "var(--sun)" : "var(--mint)" }}>
            {fxCount}
          </div>
        </div>
      </div>

      <div className="sim-grid">
        {courses.map((c) => {
          const maxFinal = 100 - c.maxPre;
          const total = c.preFinal + c.finalScore;
          const meta = getGradeMeta(total, lang);

          return (
            <article key={c.id} className="sim-card">
              <div className="sim-head">
                <div style={{ flex: 1 }}>
                  <input
                    className="course-input"
                    value={c.name}
                    onChange={(e) => updateCourse(c.id, "name", e.target.value)}
                  />
                  <div className="mini-row">
                    <label>
                      ECTS{" "}
                      <input
                        className="mini-num"
                        type="number"
                        min="1"
                        max="15"
                        value={c.credits}
                        onChange={(e) => updateCourse(c.id, "credits", e.target.value)}
                      />
                    </label>
                    <label>
                      {lang === "ge" ? "შუალედური მაქს" : "Pre-Max"}{" "}
                      <input
                        className="mini-num"
                        type="number"
                        min="40"
                        max="70"
                        value={c.maxPre}
                        onChange={(e) => updateCourse(c.id, "maxPre", e.target.value)}
                      />
                    </label>
                  </div>
                </div>

                <div className="score-badge">
                  <span className="score-num">
                    {total}<small>/100</small>
                  </span>
                  <span className={`pill ${meta.cls}`}>
                    {meta.letter} · {meta.label}
                  </span>
                </div>
              </div>

              <div className="slider-block">
                <div className="slider-label">
                  <span>{lang === "ge" ? "შუალედური / ქვიზები" : "Pre-Final (Midterms & Quizzes)"}</span>
                  <span className="mono">{c.preFinal} / {c.maxPre}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={c.maxPre}
                  value={c.preFinal}
                  onChange={(e) => updateCourse(c.id, "preFinal", e.target.value)}
                />
              </div>

              <div className="slider-block">
                <div className="slider-label">
                  <span>{lang === "ge" ? "ფინალური გამოცდა" : "Simulated Final Exam"}</span>
                  <span className="mono">{c.finalScore} / {maxFinal}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={maxFinal}
                  value={c.finalScore}
                  onChange={(e) => updateCourse(c.id, "finalScore", e.target.value)}
                />
              </div>

              <div className="sim-foot">
                <span>
                  {lang === "ge" ? "ჩაბარება (51):" : "Pass (51):"}{" "}
                  <strong className="mono">{neededFor(51, c.preFinal, maxFinal, lang)}</strong>
                </span>
                <span>
                  {lang === "ge" ? "ფრიადი (91):" : "Grade A (91):"}{" "}
                  <strong className="mono">{neededFor(91, c.preFinal, maxFinal, lang)}</strong>
                </span>
                <button className="del-btn" onClick={() => removeCourse(c.id)} title="Remove">
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}