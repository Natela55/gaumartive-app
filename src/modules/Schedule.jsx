import { useState, useEffect } from "react";
import { CalendarPlus, Clock, MapPin, User, Trash2, AlertTriangle, Calendar } from "lucide-react";

const SCHEDULE_KEY = "gaumartive_schedule_v1";

const DAYS = [
  { id: "mon", ge: "ორშაბათი", en: "Monday" },
  { id: "tue", ge: "სამშაბათი", en: "Tuesday" },
  { id: "wed", ge: "ოთხშაბათი", en: "Wednesday" },
  { id: "thu", ge: "ხუთშაბათი", en: "Thursday" },
  { id: "fri", ge: "პარასკევი", en: "Friday" },
];

const ACCENTS = ["cc-mint", "cc-coral", "cc-sky", "cc-violet", "cc-sun"];

function toMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(":")) return 0;
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

export default function Schedule({ lang }) {
  const [classes, setClasses] = useState(() => {
    try {
      const saved = localStorage.getItem(SCHEDULE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [day, setDay] = useState("mon");
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("11:50");
  const [title, setTitle] = useState("");
  const [lecturer, setLecturer] = useState("");
  const [room, setRoom] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(SCHEDULE_KEY, JSON.stringify(classes));
    } catch {
      // ignore storage errors
    }
  }, [classes]);

  const handleAdd = (e) => {
    e.preventDefault();
    setFormError("");
    if (!title.trim()) {
      setFormError(lang === "ge" ? "გთხოვთ, მიუთითოთ საგნის დასახელება." : "Please enter a course name.");
      return;
    }
    if (toMinutes(end) <= toMinutes(start)) {
      setFormError(
        lang === "ge"
          ? "დასრულების დრო უნდა აღემატებოდეს დაწყების დროს."
          : "End time must be later than start time."
      );
      return;
    }

    const newItem = {
      id: "cls_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      day,
      start,
      end,
      title: title.trim(),
      lecturer: lecturer.trim(),
      room: room.trim(),
      accent: ACCENTS[classes.length % ACCENTS.length],
    };

    setClasses((prev) => [...prev, newItem]);
    setTitle("");
    setLecturer("");
    setRoom("");
  };

  const handleDelete = (id) => {
    setClasses((prev) => prev.filter((c) => c.id !== id));
  };

  const isClashing = (item, dayList) => {
    const aStart = toMinutes(item.start);
    const aEnd = toMinutes(item.end);
    return dayList.some((other) => {
      if (other.id === item.id) return false;
      const bStart = toMinutes(other.start);
      const bEnd = toMinutes(other.end);
      return aStart < bEnd && bStart < aEnd;
    });
  };

  const totalClashes = DAYS.reduce((sum, d) => {
    const dayItems = classes.filter((c) => c.day === d.id);
    return sum + dayItems.filter((item) => isClashing(item, dayItems)).length;
  }, 0);

  return (
    <div className="view-enter">
      <div className="hero">
        <div>
          <span className="hero-tag" style={{ background: "var(--coral-soft)", color: "var(--coral)" }}>
            {lang === "ge" ? "მოდული 01 · ჭკვიანი განრიგი" : "MODULE 01 · SMART SCHEDULE"}
          </span>
          <h1>{lang === "ge" ? "სასწავლო განრიგი" : "Class Schedule"}</h1>
          <p>
            {lang === "ge"
              ? "შეადგინეთ თქვენი ინდივიდუალური კვირის განრიგი და აკონტროლეთ დროის გადაფარვები."
              : "Build your weekly timetable and detect scheduling overlaps automatically."}
          </p>
        </div>

        {totalClashes > 0 && (
          <span className="clash-banner">
            <AlertTriangle size={15} />
            {totalClashes} {lang === "ge" ? "დროის გადაფარვა" : "time clashes"}
          </span>
        )}
      </div>

      <form className="add-form" onSubmit={handleAdd}>
        <select value={day} onChange={(e) => setDay(e.target.value)} aria-label="Day">
          {DAYS.map((d) => (
            <option key={d.id} value={d.id}>
              {lang === "ge" ? d.ge : d.en}
            </option>
          ))}
        </select>

        <input
          type="time"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          aria-label="Start time"
        />
        <input
          type="time"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          aria-label="End time"
        />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={lang === "ge" ? "საგნის დასახელება *" : "Course title *"}
        />
        <input
          type="text"
          value={lecturer}
          onChange={(e) => setLecturer(e.target.value)}
          placeholder={lang === "ge" ? "ლექტორი (არასავალდებულო)" : "Lecturer (optional)"}
        />
        <input
          type="text"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
          placeholder={lang === "ge" ? "აუდიტორია (მაგ: A322)" : "Room (e.g. A322)"}
        />

        <button type="submit" className="btn btn-primary">
          <CalendarPlus size={16} />
          {lang === "ge" ? "დამატება" : "Add Class"}
        </button>
      </form>

      {formError && <div className="ai-error">{formError}</div>}

      {classes.length === 0 ? (
        <div className="schedule-empty-prompt">
          <div className="ai-drop-icon" style={{ background: "var(--coral-soft)", color: "var(--coral)" }}>
            <Calendar size={26} />
          </div>
          <h2>
            {lang === "ge"
              ? "თქვენი განრიგი ამჟამად ცარიელია"
              : "Your schedule is currently blank"}
          </h2>
          <p>
            {lang === "ge"
              ? "პატივცემულო სტუდენტო, გთხოვთ, ზემოთ მოცემული ფორმის გამოყენებით შეიყვანოთ თქვენი პირადი სასწავლო განრიგი — მიუთითოთ დღე, საათები, საგნის სახელწოდება, სურვილისამებრ ლექტორი და აუდიტორია."
              : "Dear student, please enter your personal weekly schedule using the form above by specifying the day, time slot, course name, and optionally your lecturer and room."}
          </p>
        </div>
      ) : (
        <div className="schedule-stack">
          {DAYS.map((d) => {
            const items = classes
              .filter((c) => c.day === d.id)
              .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

            return (
              <section key={d.id} className="day-block">
                <div className="day-head">
                  <h2>{lang === "ge" ? d.ge : d.en}</h2>
                  <span className="pill">
                    {items.length} {lang === "ge" ? "საგანი" : items.length === 1 ? "class" : "classes"}
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="day-empty">
                    {lang === "ge" ? "ამ დღეს ლექციები არ არის დამატებული." : "No classes added for this day."}
                  </div>
                ) : (
                  <div className="day-cards">
                    {items.map((item) => {
                      const clash = isClashing(item, items);
                      return (
                        <article
                          key={item.id}
                          className={`class-card ${item.accent || "cc-sky"} ${clash ? "cc-clash" : ""}`}
                        >
                          <div className="class-time">
                            <span>
                              <Clock size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />
                              {item.start} – {item.end}
                            </span>
                            {clash && (
                              <span className="clash-pill">
                                <AlertTriangle size={12} />
                                {lang === "ge" ? "გადაფარვა" : "Overlap"}
                              </span>
                            )}
                          </div>

                          <div className="class-body">
                            <h3>{item.title}</h3>
                            <div className="class-meta">
                              {item.lecturer && (
                                <span>
                                  <User size={13} /> {item.lecturer}
                                </span>
                              )}
                              {item.room && (
                                <span>
                                  <MapPin size={13} /> {item.room}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="del-btn"
                            onClick={() => handleDelete(item.id)}
                            title={lang === "ge" ? "წაშლა" : "Remove"}
                          >
                            <Trash2 size={16} />
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}