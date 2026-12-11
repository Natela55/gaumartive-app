import { useState } from "react";
import {
  Mail,
  Lock,
  User,
  GraduationCap,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Camera,
  X,
  Loader2,
} from "lucide-react";
import {
  FACULTIES,
  AVATAR_COLORS,
  loginUser,
  registerUser,
  updateUser,
  compressProfilePhoto,
} from "../utils/authStore";

export default function AuthFlow({ user, lang, setLang, theme, onAuthComplete }) {
  const needsOnboarding = Boolean(user && !user.onboarded);

  // Default to login first
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Onboarding fields
  const [faculty, setFaculty] = useState(FACULTIES[0].id);
  const [semester, setSemester] = useState(1);
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || AVATAR_COLORS[0]);
  const [photo, setPhoto] = useState(user?.photo || "");

  const translateError = (code) => {
    const map = {
      name_required: lang === "ge" ? "შეიყვანე სახელი და გვარი." : "Please enter your name.",
      invalid_email: lang === "ge" ? "მეილი აუცილებლად უნდა მთავრდებოდეს @gau.edu.ge-ით." : "Email must end with @gau.edu.ge.",
      weak_password: lang === "ge" ? "პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს." : "Password must be at least 6 characters.",
      email_exists: lang === "ge" ? "ეს @gau.edu.ge მეილი უკვე რეგისტრირებულია. სცადე შესვლა." : "This @gau.edu.ge email is already registered. Try signing in.",
      invalid_credentials: lang === "ge" ? "მეილი ან პაროლი არასწორია." : "Incorrect email or password.",
    };
    return map[code] || code;
  };

  const handlePhotoPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const dataUrl = await compressProfilePhoto(file, 256);
      setPhoto(dataUrl);
    } catch {
      setError(lang === "ge" ? "ფოტოს ატვირთვა ვერ მოხერხდა." : "Could not process image.");
    } finally {
      e.target.value = "";
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const result =
        mode === "register"
          ? await registerUser({ name, email, password })
          : await loginUser({ email, password });

      if (result.error) {
        setError(translateError(result.error));
        return;
      }
      onAuthComplete(result.user);
    } catch (err) {
      setError(err?.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOnboardingSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !user?.id) return;
    setError("");
    setSubmitting(true);

    try {
      const updated = await updateUser(user.id, {
        faculty,
        semester: Number(semester),
        bio: bio.trim(),
        avatarColor,
        photo,
        onboarded: true,
      });
      onAuthComplete(updated);
    } catch (err) {
      setError(err?.message || "Could not save profile.");
    } finally {
      setSubmitting(false);
    }
  };

  const initials = (user?.name || "G")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  return (
    <div className="auth-shell">
      <div className="auth-card view-enter">
        <div className="auth-header-stack">
          <div className="auth-lang-corner">
            <button
              type="button"
              className="lang-btn"
              onClick={() => setLang((l) => (l === "ge" ? "en" : "ge"))}
            >
              {lang === "ge" ? "🇬🇪 GE → EN" : "🇬🇧 EN → GE"}
            </button>
          </div>

          <div className="auth-logo-center">
            <div className={`auth-logo-clean ${theme === "light" ? "is-light" : "is-dark"}`}>
              <img
                src="/gau-christmas.png"
                alt="GAU"
                className="auth-top-logo-clean"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
            <strong className="auth-brand-title">GAUMARTIVE</strong>
            <span className="auth-brand-sub">GAU Student OS ❄️</span>
          </div>
        </div>

        {!needsOnboarding ? (
          <>
            <div className="auth-heading-block">
              <h2>
                {mode === "login"
                  ? lang === "ge"
                    ? "კეთილი იყოს დაბრუნება"
                    : "Welcome Back"
                  : lang === "ge"
                    ? "შექმენი ანგარიში"
                    : "Create Account"}
              </h2>
              <p>
                {mode === "login"
                  ? lang === "ge"
                    ? "შედი შენს GAU Student OS სივრცეში"
                    : "Sign in to access your GAU Student OS"
                  : lang === "ge"
                    ? "დარეგისტრირდი ნებისმიერი @gau.edu.ge მეილით"
                    : "Join using any @gau.edu.ge email format"}
              </p>
            </div>

            {mode === "register" && (
              <div className="gau-red-notice">
                <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
                <span>
                  {lang === "ge"
                    ? "არ არის საჭირო ოფიციალური GAU-ს ექაუნთი! უბრალოდ გამოიყენე ნებისმიერი @gau.edu.ge ფორმატის მეილი (მაგ: saxeli@gau.edu.ge) და შენი სასურველი პაროლი."
                    : "Does NOT need to be an official GAU account! Just use any @gau.edu.ge email format (e.g. name@gau.edu.ge) with your own password."}
                </span>
              </div>
            )}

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
                      placeholder={lang === "ge" ? "მაგ: მარიამ ლომიძე" : "e.g. Mariam Lomidze"}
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

              <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    {lang === "ge" ? "იტვირთება..." : "Please wait..."}
                  </>
                ) : (
                  <>
                    {mode === "login"
                      ? lang === "ge"
                        ? "სისტემაში შესვლა"
                        : "Sign In"
                      : lang === "ge"
                        ? "გაგრძელება"
                        : "Create Account"}
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Clean, fashionable mode switch prompt */}
            <div className="auth-switch-bar">
              {mode === "login" ? (
                <>
                  <span>
                    {lang === "ge" ? "ჯერ არ გაქვს ანგარიში?" : "Don’t have an account yet?"}
                  </span>
                  <button
                    type="button"
                    className="auth-switch-link"
                    onClick={() => switchMode("register")}
                  >
                    {lang === "ge" ? "დარეგისტრირდი აქ" : "Register here"}
                    <ArrowRight size={13} />
                  </button>
                </>
              ) : (
                <>
                  <span>
                    {lang === "ge" ? "უკვე გაქვს ანგარიში?" : "Already have an account?"}
                  </span>
                  <button
                    type="button"
                    className="auth-switch-link"
                    onClick={() => switchMode("login")}
                  >
                    {lang === "ge" ? "შესვლა" : "Sign in"}
                    <ArrowRight size={13} />
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <form className="auth-form" onSubmit={handleOnboardingSubmit}>
            <div>
              <span className="hero-tag">
                <Sparkles size={12} style={{ marginRight: 5, verticalAlign: "middle" }} />
                {lang === "ge" ? "ნაბიჯი 2 / 2 · პროფილის გამართვა" : "STEP 2 OF 2 · PROFILE SETUP"}
              </span>
              <h2 style={{ fontSize: "22px", fontWeight: 800 }}>
                {lang === "ge"
                  ? `კეთილი იყოს შენი მობრძანება, ${user.name.split(" ")[0]}!`
                  : `Welcome, ${user.name.split(" ")[0]}!`}
              </h2>
              <p style={{ color: "var(--text-secondary)", fontSize: "13.5px", marginTop: "4px" }}>
                {lang === "ge"
                  ? "აირჩიე ფაკულტეტი, სემესტრი და სურვილისამებრ დაამატე პროფილის ფოტო."
                  : "Pick your faculty, semester, and optionally add a profile photo."}
              </p>
            </div>

            {error && <div className="ai-error" style={{ marginBottom: 0 }}>{error}</div>}

            <div className="photo-upload-row">
              <div className="avatar-lg" style={{ background: avatarColor }}>
                {photo ? <img src={photo} alt="Preview" className="avatar-img" /> : initials}
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <label className="btn btn-soft" style={{ cursor: "pointer", padding: "8px 13px", fontSize: "12.5px" }}>
                  <Camera size={14} />
                  {photo
                    ? lang === "ge"
                      ? "ფოტოს შეცვლა"
                      : "Change Photo"
                    : lang === "ge"
                      ? "ფოტოს ატვირთვა"
                      : "Upload Photo"}
                  <input type="file" accept="image/*" onChange={handlePhotoPick} hidden />
                </label>
                {photo && (
                  <button
                    type="button"
                    className="btn btn-soft"
                    style={{ padding: "8px 10px", fontSize: "12.5px", color: "var(--coral)" }}
                    onClick={() => setPhoto("")}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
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
              <span>{lang === "ge" ? "რომელ სემესტრზე ხარ? (1–3)" : "Which semester are you in? (1–3)"}</span>
              <div className="sem-picker">
                {[1, 2, 3].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`sem-chip ${semester === s ? "active" : ""}`}
                    onClick={() => setSemester(s)}
                  >
                    {lang === "ge" ? `სემესტრი ${s}` : `Sem ${s}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="auth-field">
              <span>{lang === "ge" ? "ავატარის ფერი" : "Fallback Avatar Color"}</span>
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

            <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" />
                  {lang === "ge" ? "ინახება..." : "Saving..."}
                </>
              ) : (
                <>
                  {lang === "ge" ? "GAUMARTIVE-ის გახსნა" : "Enter GAUMARTIVE"}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}