import { useState } from "react";
import { Mail, Lock, User, GraduationCap, ShieldAlert, ArrowRight, Sparkles } from "lucide-react";
import {
  FACULTIES,
  AVATAR_COLORS,
  loginUser,
  registerUser,
  updateUser,
} from "../utils/authStore";

export default function AuthFlow({ user, lang, setLang, theme, onAuthComplete }) {
  const needsOnboarding = Boolean(user && !user.onboarded);

  const [mode, setMode] = useState("register"); // register | login
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  // Onboarding fields
  const [faculty, setFaculty] = useState(FACULTIES[0].id);
  const [semester, setSemester] = useState(1);
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || AVATAR_COLORS[0]);
  const [logoFailed, setLogoFailed] = useState(false);

  const translateError = (code) => {
    const map = {
      name_required: lang === "ge" ? "შეიყვანე სახელი და გვარი." : "Please enter your name.",
      invalid_email: lang === "ge" ? "მეილი აუცილებლად უნდა მთავრდებოდეს @gau.edu.ge-ით." : "Email must end with @gau.edu.ge.",
      weak_password: lang === "ge" ? "პაროლი უნდა შეიცავდეს მინიმუმ 4 სიმბოლოს." : "Password must be at least 4 characters.",
      email_exists: lang === "ge" ? "ეს @gau.edu.ge მეილი უკვე რეგისტრირებულია. სცადე შესვლა." : "This @gau.edu.ge email is already registered. Try signing in.",
      invalid_credentials: lang === "ge" ? "მეილი ან პაროლი არასწორია." : "Incorrect email or password.",
    };
    return map[code] || code;
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setError("");

    const result =
      mode === "register"
        ? registerUser({ name, email, password })
        : loginUser({ email, password });

    if (result.error) {
      setError(translateError(result.error));
      return;
    }
    onAuthComplete(result.user);
  };

  const handleOnboardingSubmit = (e) => {
    e.preventDefault();
    const updated = updateUser(user.id, {
      faculty,
      semester: Number(semester),
      bio: bio.trim(),
      avatarColor,
      onboarded: true,
    });
    onAuthComplete(updated);
  };

  return (
    <div className="auth-shell">
      <div className="auth-card view-enter">
        <div className="auth-top-row">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {!logoFailed ? (
              <img
                src="/gau-christmas.png"
                alt="GAU"
                onError={() => setLogoFailed(true)}
                className={`gau-logo-img ${theme === "dark" ? "gau-logo-pill" : ""}`}
                style={{ height: "38px" }}
              />
            ) : (
              <div className="brand-mark">G</div>
            )}
            <div>
              <strong style={{ display: "block", fontSize: "16px" }}>GAUMARTIVE</strong>
              <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>GAU Student OS ❄️</span>
            </div>
          </div>

          <button className="lang-btn" onClick={() => setLang((l) => (l === "ge" ? "en" : "ge"))}>
            {lang === "ge" ? "🇬🇪 GE → EN" : "🇬🇧 EN → GE"}
          </button>
        </div>

        {!needsOnboarding ? (
          <>
            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab ${mode === "register" ? "active" : ""}`}
                onClick={() => { setMode("register"); setError(""); }}
              >
                {lang === "ge" ? "რეგისტრაცია" : "Create Account"}
              </button>
              <button
                type="button"
                className={`auth-tab ${mode === "login" ? "active" : ""}`}
                onClick={() => { setMode("login"); setError(""); }}
              >
                {lang === "ge" ? "შესვლა" : "Sign In"}
              </button>
            </div>

            {/* Required RED disclaimer */}
            <div className="gau-red-notice">
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
              <span>
                {lang === "ge"
                  ? "არ არის საჭირო ოფიციალური GAU-ს ექაუნთი! უბრალოდ გამოიყენე ნებისმიერი @gau.edu.ge ფორმატის მეილი (მაგ: saxeli@gau.edu.ge) და შენი სასურველი პაროლი."
                  : "Does NOT need to be an official GAU account! Just use any @gau.edu.ge email format (e.g. name@gau.edu.ge) with your own password."}
              </span>
            </div>

            {error && <div className="ai-error" style={{ marginBottom: 0 }}>{error}</div>}

            <form className="auth-form" onSubmit={handleAuthSubmit}>
              {mode === "register" && (
                <label className="auth-field">
                  <span>{lang === "ge" ? "სახელი და გვარი" : "Full Name"}</span>
                  <div className="auth-input-wrap">
                    <User size={16} />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={lang === "ge" ? "მაგ: ნიკოლოზ ნათელაშვილი" : "e.g. Nikoloz Natelashvili"}
                      required
                    />
                  </div>
                </label>
              )}

              <label className="auth-field">
                <span>{lang === "ge" ? "GAU ელ-ფოსტა (@gau.edu.ge)" : "GAU Email (@gau.edu.ge)"}</span>
                <div className="auth-input-wrap">
                  <Mail size={16} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@gau.edu.ge"
                    required
                  />
                </div>
              </label>

              <label className="auth-field">
                <span>{lang === "ge" ? "პაროლი" : "Password"}</span>
                <div className="auth-input-wrap">
                  <Lock size={16} />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>
              </label>

              <button type="submit" className="btn btn-primary auth-submit">
                {mode === "register"
                  ? lang === "ge" ? "გაგრძელება" : "Continue"
                  : lang === "ge" ? "სისტემაში შესვლა" : "Sign In"}
                <ArrowRight size={16} />
              </button>
            </form>
          </>
        ) : (
          <form className="auth-form" onSubmit={handleOnboardingSubmit}>
            <div>
              <span className="hero-tag">
                <Sparkles size={12} style={{ marginRight: 5, verticalAlign: "middle" }} />
                {lang === "ge" ? "ნაბიჯი 2 / 2 · პროფილის გამართვა" : "STEP 2 OF 2 · PROFILE SETUP"}
              </span>
              <h2 style={{ fontSize: "22px", fontWeight: 800 }}>
                {lang === "ge" ? `კეთილი იყოს შენი მობრძანება, ${user.name.split(" ")[0]}!` : `Welcome, ${user.name.split(" ")[0]}!`}
              </h2>
              <p style={{ color: "var(--text-secondary)", fontSize: "13.5px", marginTop: "4px" }}>
                {lang === "ge"
                  ? "აირჩიე ფაკულტეტი და სემესტრი შენი პროფილისა და სტატისტიკისთვის."
                  : "Pick your faculty and current semester so your profile displays accurately."}
              </p>
            </div>

            <label className="auth-field">
              <span>
                <GraduationCap size={14} style={{ marginRight: 5, verticalAlign: "middle" }} />
                {lang === "ge" ? "ფაკულტეტი / სკოლა" : "Faculty / School"}
              </span>
              <select
                className="auth-select"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
              >
                {FACULTIES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {lang === "ge" ? f.ge : f.en}
                  </option>
                ))}
              </select>
            </label>

            <div className="auth-field">
              <span>{lang === "ge" ? "რომელ სემესტრზე ხარ?" : "Which semester are you in?"}</span>
              <div className="sem-picker">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`sem-chip ${semester === s ? "active" : ""}`}
                    onClick={() => setSemester(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="auth-field">
              <span>{lang === "ge" ? "ავატარის ფერი" : "Profile Accent Color"}</span>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarColor(c)}
                    style={{
                      width: "28px",
                      height: "28px",
                      borderRadius: "999px",
                      background: c,
                      border: avatarColor === c ? "3px solid var(--text-primary)" : "2px solid transparent",
                      cursor: "pointer",
                    }}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>

            <label className="auth-field">
              <span>{lang === "ge" ? "მოკლე ბიო (არასავალდებულო)" : "Short Bio (Optional)"}</span>
              <input
                className="auth-select"
                type="text"
                maxLength={100}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={lang === "ge" ? "მაგ: Digital Tech & AI · Python & Calculus" : "e.g. Digital Tech & AI · Python & Calculus"}
              />
            </label>

            <button type="submit" className="btn btn-primary auth-submit">
              {lang === "ge" ? "GAUMARTIVE-ის გახსნა" : "Enter GAUMARTIVE"}
              <ArrowRight size={16} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}