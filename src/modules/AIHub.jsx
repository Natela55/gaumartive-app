import { useState, useEffect, useRef } from "react";
import {
  Upload,
  FileText,
  Sparkles,
  Send,
  BookOpen,
  Swords,
  CheckCircle2,
  XCircle,
  Loader2,
  RotateCcw,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const MathText = ({ children }) => (
  <div className="md-body">
    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
      {children}
    </ReactMarkdown>
  </div>
);

export default function AIHub({ lang }) {
  const [doc, setDoc] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("ask"); // ask | cheatsheet | quiz

  // Ask Tutor state
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [asking, setAsking] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, asking]);

  // Cheat Sheet state
  const [cheatsheet, setCheatsheet] = useState("");
  const [loadingSheet, setLoadingSheet] = useState(false);

  // Exam Boss Fight (Quiz) state
  const [quiz, setQuiz] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Upload failed");

      setDoc(data);
      setMessages([]);
      setCheatsheet("");
      setQuiz([]);
      setAnswers({});
    } catch (err) {
      setError(err.message || "Could not connect to AI backend (is port 8000 running?)");
    } finally {
      setUploading(false);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!doc || !question.trim() || asking) return;
    const q = question.trim();
    const prevMessages = messages;
    setQuestion("");
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setAsking(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_id: doc.doc_id, question: q, lang, history: prevMessages }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to get answer");
      setMessages((prev) => [...prev, { role: "ai", text: data.answer }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  };

  const handleCheatSheet = async () => {
    if (!doc || loadingSheet) return;
    setLoadingSheet(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE}/cheatsheet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_id: doc.doc_id, lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to generate cheat sheet");
      setCheatsheet(data.cheatsheet);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSheet(false);
    }
  };

  const handleQuiz = async () => {
    if (!doc || loadingQuiz) return;
    setLoadingQuiz(true);
    setAnswers({});
    setError("");

    try {
      const res = await fetch(`${API_BASE}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_id: doc.doc_id, lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to generate quiz");
      setQuiz(data.questions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingQuiz(false);
    }
  };

  const score = quiz.reduce((s, q, i) => s + (answers[i] === q.answerIndex ? 1 : 0), 0);

  return (
    <div className="view-enter">
      <div className="hero">
        <div>
          <span className="hero-tag" style={{ background: "var(--violet-soft)", color: "var(--violet)" }}>
            {lang === "ge" ? "მოდული 04 · AI სასწავლო ჰაბი" : "MODULE 04 · AI STUDY HUB"}
          </span>
          <h1>{lang === "ge" ? "AI სასწავლო ჰაბი" : "AI Study Hub"}</h1>
          <p>
            {lang === "ge"
              ? "ატვირთე ლექციის PDF, დაუსვი კითხვები, შექმენი შპარგალკა ან გაიარე Boss Fight ტესტი."
              : "Upload any lecture PDF for grounded Q&A, exam cheat sheets, and Boss Fight mock tests."}
          </p>
        </div>

        <label className="btn btn-primary" style={{ cursor: "pointer" }}>
          {uploading ? <Loader2 size={16} className="spin" /> : <Upload size={16} />}
          {uploading
            ? lang === "ge" ? "იტვირთება..." : "Uploading..."
            : doc
            ? lang === "ge" ? "სხვა PDF-ის ატვირთვა" : "Switch PDF"
            : lang === "ge" ? "PDF-ის ატვირთვა" : "Upload Lecture PDF"}
          <input type="file" accept=".pdf" onChange={handleUpload} hidden />
        </label>
      </div>

      {error && <div className="ai-error">{error}</div>}

      {!doc ? (
        <label className="ai-dropzone">
          <div className="ai-drop-icon">
            <FileText size={28} />
          </div>
          <h2>{lang === "ge" ? "ჩააგდე ან აირჩიე ლექციის PDF" : "Drop or pick a lecture PDF"}</h2>
          <p>
            {lang === "ge"
              ? "მუშაობს როგორც ქართულ, ისე ინგლისურ სლაიდებსა და კონსპექტებზე."
              : "Works with both Georgian and English lecture slides and syllabi."}
          </p>
          <input type="file" accept=".pdf" onChange={handleUpload} hidden />
        </label>
      ) : (
        <>
          <div className="ai-doc-bar">
            <div className="ai-doc-info">
              <FileText size={18} style={{ color: "var(--violet)" }} />
              <strong>{doc.filename}</strong>
              <span className="pill pill-violet">
                {doc.pages} {lang === "ge" ? "გვერდი" : "pages"}
              </span>
            </div>

            <div className="ai-tabs">
              <button className={`ai-tab ${tab === "ask" ? "active" : ""}`} onClick={() => setTab("ask")}>
                <Sparkles size={15} /> {lang === "ge" ? "კითხვები" : "Ask Tutor"}
              </button>
              <button className={`ai-tab ${tab === "cheatsheet" ? "active" : ""}`} onClick={() => setTab("cheatsheet")}>
                <BookOpen size={15} /> {lang === "ge" ? "შპარგალკა" : "Cheat Sheet"}
              </button>
              <button className={`ai-tab ${tab === "quiz" ? "active" : ""}`} onClick={() => setTab("quiz")}>
                <Swords size={15} /> {lang === "ge" ? "Boss Fight" : "Boss Fight"}
              </button>
            </div>
          </div>

          {/* TAB 1: ASK TUTOR */}
          {tab === "ask" && (
            <div className="ai-panel">
              <div className="ai-chat-feed">
                {messages.length === 0 ? (
                  <div className="ai-empty">
                    {lang === "ge"
                      ? "დასვი ნებისმიერი კითხვა ატვირთული ლექციიდან..."
                      : "Ask any question about your uploaded lecture..."}
                  </div>
                ) : (
                  messages.map((m, i) => (
                    <div key={i} className={`chat-bubble ${m.role === "user" ? "chat-user" : "chat-ai"}`}>
                      {m.role === "ai" ? <MathText>{m.text}</MathText> : m.text}
                    </div>
                  ))
                )}
                {asking && (
                  <div className="chat-bubble chat-ai chat-loading">
                    <Loader2 size={15} className="spin" /> {lang === "ge" ? "ფიქრობს..." : "Thinking..."}
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form className="ai-chat-form" onSubmit={handleAsk}>
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={lang === "ge" ? "მაგ: ახსენი მთავარი ფორმულა მარტივად..." : "e.g. Explain the main concept simply..."}
                />
                <button type="submit" className="btn btn-primary" disabled={asking}>
                  <Send size={15} /> {lang === "ge" ? "გაგზავნა" : "Ask"}
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: CHEAT SHEET */}
          {tab === "cheatsheet" && (
            <div className="ai-panel">
              <div className="ai-panel-head">
                <div>
                  <h3>{lang === "ge" ? "გამოცდის შპარგალკა" : "High-Yield Exam Cheat Sheet"}</h3>
                  <p>{lang === "ge" ? "მთავარი თემები, ფორმულები და შუალედურის ხაფანგები." : "Core concepts, formulas, and likely midterm traps."}</p>
                </div>
                <button className="btn btn-primary" onClick={handleCheatSheet} disabled={loadingSheet}>
                  {loadingSheet ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                  {loadingSheet
                    ? lang === "ge" ? "იქმნება..." : "Generating..."
                    : lang === "ge" ? "გენერირება" : "Generate"}
                </button>
              </div>

              {cheatsheet && (
                <div className="ai-sheet">
                  <MathText>{cheatsheet}</MathText>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: EXAM BOSS FIGHT */}
          {tab === "quiz" && (
            <div className="ai-panel">
              <div className="ai-panel-head">
                <div>
                  <h3>{lang === "ge" ? "Exam Boss Fight (5 კითხვა)" : "Exam Boss Fight (5 Questions)"}</h3>
                  <p>
                    {quiz.length > 0
                      ? `${lang === "ge" ? "შედეგი:" : "Score:"} ${score} / ${quiz.length}`
                      : lang === "ge" ? "შეამოწმე ცოდნა რეალური შუალედურის სტილის ტესტით." : "Test yourself with midterm-style multiple-choice questions."}
                  </p>
                </div>
                <button className="btn btn-primary" onClick={handleQuiz} disabled={loadingQuiz}>
                  {loadingQuiz ? <Loader2 size={15} className="spin" /> : <RotateCcw size={15} />}
                  {loadingQuiz
                    ? lang === "ge" ? "იქმნება..." : "Building..."
                    : quiz.length > 0
                    ? lang === "ge" ? "ახალი ტესტი" : "New Boss Fight"
                    : lang === "ge" ? "დაწყება" : "Start Quiz"}
                </button>
              </div>

              <div className="quiz-list">
                {quiz.map((item, qi) => {
                  const picked = answers[qi];
                  const answered = picked !== undefined;
                  return (
                    <div key={qi} className="quiz-card">
                      <div className="quiz-q">
                        <MathText>{`**${qi + 1}.** ${item.q}`}</MathText>
                      </div>
                      <div className="quiz-options">
                        {item.options.map((opt, oi) => {
                          let cls = "quiz-opt";
                          if (answered && oi === item.answerIndex) cls += " opt-correct";
                          else if (answered && oi === picked) cls += " opt-wrong";

                          return (
                            <button
                              key={oi}
                              className={cls}
                              disabled={answered}
                              onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                            >
                              <MathText>{opt}</MathText>
                              {answered && oi === item.answerIndex && <CheckCircle2 size={16} />}
                              {answered && oi === picked && oi !== item.answerIndex && <XCircle size={16} />}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <div className="quiz-exp">
                          <MathText>{item.explanation}</MathText>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}