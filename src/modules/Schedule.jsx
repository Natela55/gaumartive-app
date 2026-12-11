import { useState, useEffect } from "react";
import { Plus, Trash2, AlertTriangle, MapPin, User, Clock } from "lucide-react";

const DAYS = [
  { id: "mon", en: "Monday", ge: "ორშაბათი" },
  { id: "tue", en: "Tuesday", ge: "სამშაბათი" },
  { id: "wed", en: "Wednesday", ge: "ოთხშაბათი" },
  { id: "thu", en: "Thursday", ge: "ხუთშაბათი" },
  { id: "fri", en: "Friday", ge: "პარასკევი" },
];

const DEFAULT_CLASSES = [
  { id: "1", day: "mon", start: "11:00", end: "13:00", title: "ტექნიკური ინგლისური I", lecturer: "ნინო ივანიძე", room: "A322", type: "Lecture", color: "mint" },
  { id: "2", day: "mon", start: "13:00", end: "15:00", title: "კალკულუსი", lecturer: "ნიკოლოზ მალაფერიძე", room: "A317", type: "Lecture", color: "coral" },
  { id: "3", day: "mon", start: "14:00", end: "16:00", title: "სტიპენდიის საინფორმაციო შეხვედრა", lecturer: "GAU ღონისძიება", room: "A200", type: "Event", color: "sky" },
  { id: "4", day: "thu", start: "10:00", end: "12:00", title: "ვებ ტექნოლოგიები 1 (HTML, CSS)", lecturer: "ნინო მამაგულაშვილი", room: "A322", type: "Lecture", color: "violet" },
  { id: "5", day: "thu", start: "12:00", end: "14:00", title: "ინფორმაციული ტექნოლოგიების საფუძვლები", lecturer: "ნინო ოოფურია", room: "A316", type: "Lecture", color: "sun" },
];

function toMinutes(timeStr) {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

function hasClash(target, allOnDay) {
  const s1 = toMinutes(target.start);
  const e1 = toMinutes(target.end);
  return allOnDay.some((other) => {
    if (other.id === target.id) return false;
    const s2 = toMinutes(other.start);
    const e2 = toMinutes(other.end);
    return s1 < e2 && s2 < e1;
  });
}

export default function Schedule({ lang }) {
  const [classes, setClasses] = useState(() => {
    try {
      const saved = localStorage.getItem("gaumartive_schedule_v1");
      return saved ? JSON.parse(saved) : DEFAULT_CLASSES;
    } catch {
      return DEFAULT_CLASSES;
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    day: "tue",
    start: "10:00",
    end: "12:00",
    title: "",
    lecturer: "",
    room: "A322",
    color: "coral",
  });

  useEffect(() => {
    localStorage.setItem("gaumartive_schedule_v1", JSON.stringify(classes));
  }, [classes]);

  const addClass = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setClasses((prev) => [...prev, { ...form, id: String(Date.now()), type: "Lecture" }]);
    setForm({ ...form, title: "", lecturer: "" });
    setShowForm(false);
  };

  const removeClass = (id) => setClasses((prev) => prev.filter((c) => c.id !== id));

  const totalClashes = DAYS.reduce((count, d) => {
    const dayItems = classes.filter((c) => c.day === d.id);
    return count + dayItems.filter((c) => hasClash(c, dayItems)).length;
  }, 0);

  return (
    <div className="view-enter">
      <div className="hero">
        <div>
          <span className="hero-tag">
            {lang === "ge" ? "მოდული 01 · განრიგი" : "MODULE 01 · SMART TIMETABLE"}
          </span>
          <h1>{lang === "ge" ? "კვირის განრიგი" : "Smart Weekly Schedule"}</h1>
          <p>
            {lang === "ge"
              ? "ავტომატური გადაფარვების დეტექტორი, აუდიტორიები და ლექტორები."
              : "Auto-detects time clashes, highlights rooms, and hides empty clutter."}
          </p>
        </div>

        <div className="btn-row">
          {totalClashes > 0 && (
            <span className="clash-banner">
              <AlertTriangle size={15} />
              {totalClashes} {lang === "ge" ? "გადაფარვა" : "Clash Alerts"}
            </span>
          )}
          <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
            <Plus size={16} />
            {lang === "ge" ? "ლექციის დამატება" : "Add Class"}
          </button>
        </div>
      </div>

      {showForm && (
        <form className="add-form" onSubmit={addClass}>
          <input
            placeholder={lang === "ge" ? "საგნის დასახელება..." : "Course title..."}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <input
            placeholder={lang === "ge" ? "ლექტორი" : "Lecturer"}
            value={form.lecturer}
            onChange={(e) => setForm({ ...form, lecturer: e.target.value })}
          />
          <input
            placeholder="Room (A322)"
            value={form.room}
            onChange={(e) => setForm({ ...form, room: e.target.value })}
            style={{ maxWidth: 110 }}
          />
          <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
            {DAYS.map((d) => (
              <option key={d.id} value={d.id}>{lang === "ge" ? d.ge : d.en}</option>
            ))}
          </select>
          <input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
          <input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
          <button type="submit" className="btn btn-primary">
            {lang === "ge" ? "შენახვა" : "Save"}
          </button>
        </form>
      )}

      <div className="schedule-stack">
        {DAYS.map((day) => {
          const dayItems = classes
            .filter((c) => c.day === day.id)
            .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

          return (
            <section key={day.id} className="day-block">
              <div className="day-head">
                <h2>{lang === "ge" ? day.ge : day.en}</h2>
                <span className="pill">{dayItems.length} {lang === "ge" ? "საგანი" : "items"}</span>
              </div>

              {dayItems.length === 0 ? (
                <div className="day-empty">
                  {lang === "ge" ? "თავისუფალი დღე — ლექციები არ არის" : "Free day — no classes scheduled"}
                </div>
              ) : (
                <div className="day-cards">
                  {dayItems.map((item) => {
                    const clash = hasClash(item, dayItems);
                    return (
                      <article key={item.id} className={`class-card cc-${item.color} ${clash ? "cc-clash" : ""}`}>
                        <div className="class-time">
                          <Clock size={14} />
                          <span>{item.start} – {item.end}</span>
                          {clash && (
                            <span className="clash-pill">
                              <AlertTriangle size={12} /> {lang === "ge" ? "გადაფარვა" : "Overlap"}
                            </span>
                          )}
                        </div>

                        <div className="class-body">
                          <h3>{item.title}</h3>
                          <div className="class-meta">
                            <span><User size={13} /> {item.lecturer || "TBA"}</span>
                            <span><MapPin size={13} /> {item.room || "TBA"}</span>
                          </div>
                        </div>

                        <button className="del-btn" onClick={() => removeClass(item.id)} title="Remove">
                          <Trash2 size={15} />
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
    </div>
  );
}