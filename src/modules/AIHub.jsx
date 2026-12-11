import { useState, useEffect, useRef } from "react";
import {
  Upload,
  FileText,
  Sparkles,
  Send,
  BookOpen,
  Swords,
  Layers,
  CheckCircle2,
  XCircle,
  Loader2,
  RotateCcw,
  Copy,
  Check,
  Printer,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

const API_BASE = (import.meta.env.VITE_API_URL || "[http://127.0.0.1:8000](http://127.0.0.1:8000)").replace(/\/+$/, "");
const STORAGE_KEY = "gaumartive_ai_hub_v1";

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const MathText = ({ children }) => (
  <div className="md-body">
    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
      {children}
    </ReactMarkdown>
  </div>
);

export default function AIHub({ lang }) {
  const saved = useRef(loadSession()).current;

  const [doc, setDoc] = useState(saved?.doc || null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(saved?.tab || "ask"); // ask | cheatsheet | flashcards | quiz

  // Ask Tutor state
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState(saved?.messages || []);
  const [asking, setAsking] = useState(false);
  const chatEndRef = useRef(null);

  // Cheat Sheet state
  const [cheatsheet, setCheatsheet] = useState(saved?.cheatsheet || "");
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  const sheetRef = useRef(null);

  // Flashcards state
  const [cards, setCards] = useState(saved?.cards || []);
  const [cardStatus, setCardStatus] = useState(saved?.cardStatus || {}); // { [index]: "known" | "review" }
  const [cardPos, setCardPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [loadingCards, setLoadingCards] = useState(false);

  // Exam Boss Fight (Quiz) state
  const [quiz, setQuiz] = useState(saved?.quiz || []);
  const [answers, setAnswers] = useState(saved?.answers || {});
  const [loadingQuiz, setLoadingQuiz] = useState(false);

  // Persist session to localStorage
  useEffect(() => {
    try {
      if (!doc) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ doc, tab, messages, cheatsheet, cards, cardStatus, quiz, answers })
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [doc, tab, messages, cheatsheet, cards, cardStatus, quiz, answers]);

  useEffect(() => {
  chatEndRef.current?.scrollIntoView({ behavior: asking ? "auto" : "smooth" });
}, [messages, asking]);

  const parseError = async (res, fallback) => {
    if (res.status === 429) {
      return lang === "ge"
        ? "ძალიან ბევრი მოთხოვნაა — დაელოდე ერთ წუთს და სცადე თავიდან."
        : "Too many requests — please wait a minute and try again.";
    }
    if (res.status === 404) {
      return lang === "ge"
        ? "სესიის ვადა ამოიწურა (სერვერი გადაიტვირთა). ატვირთე PDF თავიდან."
        : "Lecture session expired on the server. Please re-upload the PDF.";
    }
    if (res.status === 503) {
      return lang === "ge"
        ? "AI სერვერი დროებით გადატვირთულია — სცადე რამდენიმე წამში."
        : "AI servers are temporarily busy — please try again in a few seconds.";
    }
    try {
      const data = await res.json();
      return data.detail || fallback;
    } catch {
      return fallback;
    }
  };

  const formatCatchError = (err) => {
    if (err instanceof TypeError || /failed to fetch/i.test(err?.message || "")) {
      return lang === "ge"
        ? "სერვერთან კავშირი ვერ დამყარდა. თუ სერვერი იღვიძებს, სცადე 10 წამში."
        : "Could not reach the AI server. If it's waking up, try again in 10 seconds.";
    }
    return err?.message || "Unexpected error";
  };

  const handleClearSession = () => {
    setDoc(null);
    setMessages([]);
    setCheatsheet("");
    setCards([]);
    setCardStatus({});
    setCardPos(0);
    setFlipped(false);
    setReviewOnly(false);
    setQuiz([]);
    setAnswers({});
    setTab("ask");
    setError("");
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/upload`, { method: "POST", body: formData });
      if (!res.ok) throw new Error(await parseError(res, "Upload failed"));
      const data = await res.json();

      setDoc(data);
      setMessages([]);
      setCheatsheet("");
      setCards([]);
      setCardStatus({});
      setCardPos(0);
      setFlipped(false);
      setReviewOnly(false);
      setQuiz([]);
      setAnswers({});
    } catch (err) {
      setError(formatCatchError(err));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const readStream = async (res, onChunk) => {
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const text = decoder.decode(value, { stream: true });
      if (text) onChunk(text);
    }
    const tail = decoder.decode();
    if (tail) onChunk(tail);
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
      const res = await fetch(`${API_BASE}/ask/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_id: doc.doc_id, question: q, lang, history: prevMessages }),
      });
      if (!res.ok) throw new Error(await parseError(res, "Failed to get answer"));

      let started = false;
      await readStream(res, (chunk) => {
        if (!started) {
          started = true;
          setMessages((prev) => [...prev, { role: "ai", text: chunk }]);
        } else {
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = {
              ...copy[copy.length - 1],
              text: copy[copy.length - 1].text + chunk,
            };
            return copy;
          });
        }
      });
    } catch (err) {
      setError(formatCatchError(err));
    } finally {
      setAsking(false);
    }
  };

  const handleCheatSheet = async () => {
    if (!doc || loadingSheet) return;
    setLoadingSheet(true);
    setCheatsheet("");
    setError("");

    try {
      const res = await fetch(`${API_BASE}/cheatsheet/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_id: doc.doc_id, lang }),
      });
      if (!res.ok) throw new Error(await parseError(res, "Failed to generate cheat sheet"));

      await readStream(res, (chunk) => {
        setCheatsheet((prev) => prev + chunk);
      });
    } catch (err) {
      setError(formatCatchError(err));
    } finally {
      setLoadingSheet(false);
    }
  };

  const handleCopySheet = async () => {
    if (!cheatsheet) return;
    try {
      await navigator.clipboard.writeText(cheatsheet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(lang === "ge" ? "კოპირება ვერ მოხერხდა." : "Could not copy to clipboard.");
    }
  };

  const handlePrintSheet = () => {
    if (!sheetRef.current) return;
    const win = window.open("", "_blank", "width=860,height=900");
    if (!win) {
      window.print();
      return;
    }
    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join("\n");

    win.document.open();
    win.document.write(`<!doctype html><html><head><meta charset="utf-8" />${styles}<style>
      body { background: #fff !important; color: #111 !important; padding: 32px; font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; }
      .print-title { font-size: 20px; font-weight: 700; margin-bottom: 16px; padding-bottom: 10px; border-bottom: 1px solid #ddd; color: #111 !important; }
      .md-body, .md-body *, .katex { color: #111 !important; }
      code, pre { background: #f4f4f5 !important; color: #111 !important; }
    </style></head><body><div class="print-title"></div><div class="print-content"></div></body></html>`);
    win.document.close();

    win.document.title = `${doc?.filename || "GAUMARTIVE"} - Cheat Sheet`;
    win.document.querySelector(".print-title").textContent = doc?.filename || "Exam Cheat Sheet";
    win.document.querySelector(".print-content").innerHTML = sheetRef.current.innerHTML;
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const handleFlashcards = async () => {
    if (!doc || loadingCards) return;
    setLoadingCards(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE}/flashcards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doc_id: doc.doc_id, lang }),
      });
      if (!res.ok) throw new Error(await parseError(res, "Failed to generate flashcards"));
      const data = await res.json();
      setCards(data.cards || []);
      setCardStatus({});
      setCardPos(0);
      setFlipped(false);
      setReviewOnly(false);
    } catch (err) {
      setError(formatCatchError(err));
    } finally {
      setLoadingCards(false);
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
      if (!res.ok) throw new Error(await parseError(res, "Failed to generate quiz"));
      const data = await res.json();
      setQuiz(data.questions || []);
    } catch (err) {
      setError(formatCatchError(err));
    } finally {
      setLoadingQuiz(false);
    }
  };

  // Flashcard deck calculations
  const visibleIndices = cards
    .map((_, i) => i)
    .filter((i) => !reviewOnly || cardStatus[i] !== "known");
  const safePos = visibleIndices.length > 0 ? Math.min(cardPos, visibleIndices.length - 1) : 0;
  const activeCardIdx = visibleIndices[safePos];
  const activeCard = activeCardIdx !== undefined ? cards[activeCardIdx] : null;
  const knownCount = cards.filter((_, i) => cardStatus[i] === "known").length;
  const reviewCount = cards.filter((_, i) => cardStatus[i] === "review").length;

  const markCard = (status) => {
    if (activeCardIdx === undefined) return;
    setCardStatus((prev) => ({ ...prev, [activeCardIdx]: status }));
    setFlipped(false);
    if (!reviewOnly || status === "review") {
      setCardPos((prev) => (prev + 1 < visibleIndices.length ? prev + 1 : 0));
    }
  };

  const stepCard = (delta) => {
    if (visibleIndices.length === 0) return;
    setFlipped(false);
    setCardPos((prev) => (prev + delta + visibleIndices.length) % visibleIndices.length);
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
              ? "ატვირთე ლექციის PDF, დაუსვი კითხვები, შექმენი შპარგალკა, ფლეშქარდები ან Boss Fight ტესტი."
              : "Upload any lecture PDF for grounded Q&A, exam cheat sheets, flashcards, and Boss Fight mock tests."}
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
              <button className={`ai-tab ${tab === "flashcards" ? "active" : ""}`} onClick={() => setTab("flashcards")}>
                <Layers size={15} /> {lang === "ge" ? "ფლეშქარდები" : "Flashcards"}
              </button>
              <button className={`ai-tab ${tab === "quiz" ? "active" : ""}`} onClick={() => setTab("quiz")}>
                <Swords size={15} /> {lang === "ge" ? "Boss Fight" : "Boss Fight"}
              </button>
              <button
                className="ai-tab"
                onClick={handleClearSession}
                title={lang === "ge" ? "სესიის გასუფთავება" : "Clear session"}
              >
                <Trash2 size={15} /> {lang === "ge" ? "გასუფთავება" : "Clear"}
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
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {cheatsheet && (
                    <>
                      <button className="ai-tab" onClick={handleCopySheet}>
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                        {copied
                          ? lang === "ge" ? "დაკოპირდა" : "Copied"
                          : lang === "ge" ? "კოპირება" : "Copy"}
                      </button>
                      <button className="ai-tab" onClick={handlePrintSheet}>
                        <Printer size={15} />
                        {lang === "ge" ? "PDF / ბეჭდვა" : "Save PDF"}
                      </button>
                    </>
                  )}
                  <button className="btn btn-primary" onClick={handleCheatSheet} disabled={loadingSheet}>
                    {loadingSheet ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                    {loadingSheet
                      ? lang === "ge" ? "იქმნება..." : "Generating..."
                      : lang === "ge" ? "გენერირება" : "Generate"}
                  </button>
                </div>
              </div>

              {cheatsheet && (
                <div className="ai-sheet" ref={sheetRef}>
                  <MathText>{cheatsheet}</MathText>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FLASHCARDS */}
          {tab === "flashcards" && (
            <div className="ai-panel">
              <div className="ai-panel-head">
                <div>
                  <h3>{lang === "ge" ? "ფლეშქარდები (სწრაფი გამეორება)" : "Active Recall Flashcards"}</h3>
                  <p>
                    {cards.length > 0
                      ? lang === "ge"
                        ? `ვიცი: ${knownCount}/${cards.length} · გასამეორებელი: ${reviewCount}`
                        : `Known: ${knownCount}/${cards.length} · Review again: ${reviewCount}`
                      : lang === "ge"
                      ? "დააჭირე ბარათს პასუხის სანახავად და მონიშნე რა იცი."
                      : "Tap a card to flip it and track which concepts need review."}
                  </p>
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {cards.length > 0 && (
                    <button
                      className="ai-tab"
                      onClick={() => {
                        setReviewOnly((v) => !v);
                        setCardPos(0);
                        setFlipped(false);
                      }}
                    >
                      {reviewOnly
                        ? lang === "ge" ? "ყველა ბარათი" : "Show All"
                        : lang === "ge" ? "მხოლოდ გასამეორებელი" : "Unmastered Only"}
                    </button>
                  )}
                  <button className="btn btn-primary" onClick={handleFlashcards} disabled={loadingCards}>
                    {loadingCards ? <Loader2 size={15} className="spin" /> : <Layers size={15} />}
                    {loadingCards
                      ? lang === "ge" ? "იქმნება..." : "Generating..."
                      : cards.length > 0
                      ? lang === "ge" ? "ახალი დასტა" : "New Deck"
                      : lang === "ge" ? "შექმნა" : "Generate Cards"}
                  </button>
                </div>
              </div>

              {cards.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "8px" }}>
                  {activeCard ? (
                    <>
                      <div
                        onClick={() => setFlipped((f) => !f)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setFlipped((f) => !f)}
                        style={{
                          minHeight: "210px",
                          padding: "28px 24px",
                          borderRadius: "16px",
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          background: flipped ? "var(--violet-soft)" : "rgba(255, 255, 255, 0.03)",
                          border: flipped ? "1px solid var(--violet)" : "1px solid rgba(255, 255, 255, 0.1)",
                          transition: "all 0.2s ease",
                          userSelect: "none",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", opacity: 0.75 }}>
                          <span className="pill pill-violet">
                            {flipped
                              ? lang === "ge" ? "პასუხი" : "ANSWER"
                              : lang === "ge" ? "კითხვა / ტერმინი" : "TERM / QUESTION"}
                          </span>
                          <span>
                            {safePos + 1} / {visibleIndices.length}
                          </span>
                        </div>

                        <div style={{ margin: "20px 0", fontSize: "1.05rem" }}>
                          <MathText>{flipped ? activeCard.back : activeCard.front}</MathText>
                        </div>

                        <div style={{ fontSize: "12px", opacity: 0.6, textAlign: "center" }}>
                          {lang === "ge" ? "დააჭირე ბარათს გადასაბრუნებლად" : "Tap card to flip"}
                        </div>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                        <button className="ai-tab" onClick={() => stepCard(-1)}>
                          <ChevronLeft size={16} /> {lang === "ge" ? "წინა" : "Prev"}
                        </button>

                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            className="ai-tab"
                            onClick={() => markCard("review")}
                            style={{ borderColor: "rgba(245, 158, 11, 0.45)", color: "#fbbf24" }}
                          >
                            <XCircle size={15} /> {lang === "ge" ? "გამეორება" : "Review Again"}
                          </button>
                          <button
                            className="ai-tab"
                            onClick={() => markCard("known")}
                            style={{ background: "#16a34a", borderColor: "#16a34a", color: "#fff" }}
                          >
                            <CheckCircle2 size={15} /> {lang === "ge" ? "ვიცი" : "Know It"}
                          </button>
                        </div>

                        <button className="ai-tab" onClick={() => stepCard(1)}>
                          {lang === "ge" ? "შემდეგი" : "Next"} <ChevronRight size={16} />
                        </button>
                      </div>                      
                    </>
                  ) : (
                    <div className="ai-empty" style={{ padding: "32px 16px" }}>
                      <p style={{ marginBottom: "12px" }}>
                        {lang === "ge"
                          ? "ყველა ბარათი იცი! შეგიძლია თავიდან დაიწყო ან ახალი დასტა შექმნა."
                          : "You mastered every card in this deck!"}
                      </p>
                      <button
                        className="btn btn-primary"
                        onClick={() => {
                          setCardStatus({});
                          setReviewOnly(false);
                          setCardPos(0);
                          setFlipped(false);
                        }}
                      >
                        <RotateCcw size={15} /> {lang === "ge" ? "პროგრესის განულება" : "Reset Progress"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: EXAM BOSS FIGHT */}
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