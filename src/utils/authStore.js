const USERS_KEY = "gaumartive_users_v2";
const SESSION_KEY = "gaumartive_session_v2";

export const MAX_SEMESTERS = 3;

const HIDDEN_OWNER_EMAILS = [
  "n.natelashvili@gau.edu.ge",
  "nikoloz@gau.edu.ge",
];

export const FACULTIES = [
  {
    id: "informatics",
    ge: "ინფორმატიკისა და ინჟინერიის სკოლა (ციფრული ტექნოლოგიები და AI)",
    en: "School of Informatics & Engineering (Digital Tech & AI)",
  },
  {
    id: "business",
    ge: "ბიზნესის სკოლა (ბიზნესის ადმინისტრირება, მენეჯმენტი, ფინანსები)",
    en: "Business School (Business Administration, Management, Finance)",
  },
  {
    id: "law",
    ge: "სამართლის, სოციალური მეცნიერებების და დიპლომატიის სკოლა",
    en: "School of Law, Social Sciences & Diplomacy",
  },
  {
    id: "humanities",
    ge: "ჰუმანიტარულ მეცნიერებათა და ლიბერალური განათლების სკოლა",
    en: "School of Humanities & Liberal Arts",
  },
  {
    id: "medicine",
    ge: "მედიცინის სკოლა",
    en: "Medical School",
  },
  {
    id: "other_gau",
    ge: "GAU-ს სხვა პროგრამა / ფაკულტეტი",
    en: "Other GAU Faculty / Program",
  },
];

export function getFacultyLabel(id, lang) {
  const found = FACULTIES.find((f) => f.id === id) || FACULTIES[FACULTIES.length - 1];
  return lang === "ge" ? found.ge : found.en;
}

export const AVATAR_COLORS = ["#7c3aed", "#ff4d6d", "#2563eb", "#10b981", "#f59e0b", "#ec4899"];

const GEO_TO_LATIN = {
  ა: "a", ბ: "b", გ: "g", დ: "d", ე: "e", ვ: "v", ზ: "z", თ: "t",
  ი: "i", კ: "k", ლ: "l", მ: "m", ნ: "n", ო: "o", პ: "p", ჟ: "zh",
  რ: "r", ს: "s", ტ: "t", უ: "u", ფ: "p", ქ: "k", ღ: "g", ყ: "k",
  შ: "sh", ჩ: "ch", ც: "ts", ძ: "dz", წ: "ts", ჭ: "ch", ხ: "x", ჯ: "j", ჰ: "h",
};

export function normalizeBilingual(str = "") {
  const transliterated = Array.from(String(str))
    .map((ch) => GEO_TO_LATIN[ch] ?? ch)
    .join("")
    .toLowerCase();

  return transliterated
    .replace(/kh/g, "x")
    .replace(/gh/g, "g")
    .replace(/ph/g, "p")
    .replace(/f/g, "p")
    .replace(/q/g, "k")
    .replace(/c(?!h)/g, "ts")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesBilingualSearch(query, ...fields) {
  const qRaw = (query || "").trim().toLowerCase();
  if (!qRaw) return true;
  const qNorm = normalizeBilingual(qRaw);

  return fields.some((field) => {
    if (!field) return false;
    const fRaw = String(field).toLowerCase();
    if (fRaw.includes(qRaw)) return true;
    const fNorm = normalizeBilingual(field);
    return fNorm.includes(qNorm);
  });
}

export function compressProfilePhoto(file, size = 256) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("Could not load image."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

export function isHiddenOwner(user) {
  if (!user) return false;
  return (
    user.hiddenOwner === true ||
    HIDDEN_OWNER_EMAILS.includes((user.email || "").trim().toLowerCase())
  );
}

const SEED_PEERS = [
  {
    id: "peer_1",
    name: "Nino Beridze",
    email: "n.beridze@gau.edu.ge",
    password: "gauuser1",
    role: "student",
    faculty: "informatics",
    semester: 3,
    bio: "Python, Data Structures & iced americano.",
    status: "Midterms Mode",
    avatarColor: "#7c3aed",
    photo: "",
    gpa: 3.72,
    ects: 68,
    classesCount: 6,
    following: ["peer_3", "peer_2"],
    kudosGiven: [],
    kudos: 14,
    onboarded: true,
    joinedAt: "2026-09-15",
  },
  {
    id: "peer_2",
    name: "Giorgi Kapanadze",
    email: "g.kapanadze@gau.edu.ge",
    password: "gauuser2",
    role: "student",
    faculty: "business",
    semester: 2,
    bio: "Finance & management. Always down for library study sessions.",
    status: "Finals Mode",
    avatarColor: "#2563eb",
    photo: "",
    gpa: 3.45,
    ects: 54,
    classesCount: 5,
    following: ["peer_1"],
    kudosGiven: [],
    kudos: 9,
    onboarded: true,
    joinedAt: "2026-09-20",
  },
  {
    id: "peer_3",
    name: "მარიამ ლომიძე",
    email: "m.lomidze@gau.edu.ge",
    password: "gauuser3",
    role: "student",
    faculty: "informatics",
    semester: 1,
    bio: "Digital Tech & AI. Surviving Calculus I.",
    status: "Learning React",
    avatarColor: "#ff4d6d",
    photo: "",
    gpa: 3.85,
    ects: 16,
    classesCount: 5,
    following: ["peer_1", "peer_4"],
    kudosGiven: [],
    kudos: 21,
    onboarded: true,
    joinedAt: "2026-10-02",
  },
  {
    id: "peer_4",
    name: "Luka Maisuradze",
    email: "l.maisuradze@gau.edu.ge",
    password: "gauuser4",
    role: "student",
    faculty: "law",
    semester: 3,
    bio: "International Law & debate club.",
    status: "Coffee Break",
    avatarColor: "#10b981",
    photo: "",
    gpa: 3.18,
    ects: 82,
    classesCount: 4,
    following: ["peer_3"],
    kudosGiven: [],
    kudos: 7,
    onboarded: true,
    joinedAt: "2026-10-11",
  },
];

export function isValidGauEmail(email) {
  return /^[^\s@]+@gau\.edu\.ge$/i.test((email || "").trim());
}

export function getFacultyLabel(id, lang) {
  const found = FACULTIES.find((f) => f.id === id);
  if (!found) return id || "GAU";
  return lang === "ge" ? found.ge : found.en;
}

export function clampSemester(sem) {
  return Math.min(MAX_SEMESTERS, Math.max(1, Number(sem) || 1));
}

export function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  localStorage.setItem(USERS_KEY, JSON.stringify(SEED_PEERS));
  return SEED_PEERS;
}

export function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser() {
  try {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    return loadUsers().find((u) => u.id === id) || null;
  } catch {
    return null;
  }
}

export function getFollowers(users, targetId) {
  return users.filter((u) => Array.isArray(u.following) && u.following.includes(targetId));
}

export function getFollowing(users, userId) {
  const user = users.find((u) => u.id === userId);
  if (!user || !Array.isArray(user.following)) return [];
  return users.filter((u) => user.following.includes(u.id));
}

export function registerUser({ name, email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!name.trim()) return { error: "name_required" };
  if (!isValidGauEmail(cleanEmail)) return { error: "invalid_email" };
  if (!password || password.length < 4) return { error: "weak_password" };

  const users = loadUsers();
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return { error: "email_exists" };
  }

  const newUser = {
    id: "u_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5),
    name: name.trim(),
    email: cleanEmail,
    password,
    role: "student",
    hiddenOwner: HIDDEN_OWNER_EMAILS.includes(cleanEmail),
    faculty: FACULTIES[0].id,
    semester: null,
    onboarded: false,
    bio: "",
    status: "Studying",
    avatarColor: AVATAR_COLORS[users.length % AVATAR_COLORS.length],
    photo: "",
    gpa: 0,
    ects: 0,
    classesCount: 0,
    following: [],
    kudosGiven: [],
    kudos: 0,
    joinedAt: new Date().toISOString().slice(0, 10),
  };

  saveUsers([newUser, ...users]);
  localStorage.setItem(SESSION_KEY, newUser.id);
  return { user: newUser };
}

export function loginUser({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!isValidGauEmail(cleanEmail)) return { error: "invalid_email" };

  const users = loadUsers();
  const user = users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user || user.password !== password) {
    return { error: "invalid_credentials" };
  }

  localStorage.setItem(SESSION_KEY, user.id);
  return { user };
}

export function updateUser(userId, patch) {
  const users = loadUsers();
  const safePatch = { ...patch };
  if (safePatch.semester !== undefined && safePatch.semester !== null) {
    safePatch.semester = clampSemester(safePatch.semester);
  }
  const next = users.map((u) => (u.id === userId ? { ...u, ...safePatch } : u));
  saveUsers(next);
  return next.find((u) => u.id === userId) || null;
}

export function syncUserAcademicStats(userId, stats) {
  if (!userId || !stats) return;
  const users = loadUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) return;
  if (
    target.gpa === stats.gpa &&
    target.ects === stats.ects &&
    target.classesCount === stats.classCount
  ) {
    return;
  }
  const next = users.map((u) =>
    u.id === userId
      ? { ...u, gpa: stats.gpa, ects: stats.ects, classesCount: stats.classCount }
      : u
  );
  saveUsers(next);
}

export function deleteUserAccount(targetId) {
  const users = loadUsers();
  const cleaned = users
    .filter((u) => u.id !== targetId)
    .map((u) => ({
      ...u,
      following: (u.following || []).filter((id) => id !== targetId),
      kudosGiven: (u.kudosGiven || []).filter((id) => id !== targetId),
    }));
  saveUsers(cleaned);
  return cleaned;
}

export function toggleFollowUser(meId, targetId) {
  const users = loadUsers();
  const me = users.find((u) => u.id === meId);
  if (!me || meId === targetId) return { users, me };

  const current = me.following || [];
  const exists = current.includes(targetId);
  const following = exists ? current.filter((id) => id !== targetId) : [...current, targetId];
  const updated = users.map((u) => (u.id === meId ? { ...u, following } : u));
  saveUsers(updated);
  return { users: updated, me: updated.find((u) => u.id === meId) };
}

export function toggleKudosUser(meId, targetId) {
  const users = loadUsers();
  const me = users.find((u) => u.id === meId);
  if (!me || meId === targetId) return { users, me };

  const given = me.kudosGiven || [];
  const already = given.includes(targetId);
  const nextGiven = already ? given.filter((id) => id !== targetId) : [...given, targetId];

  const updated = users.map((u) => {
    if (u.id === meId) return { ...u, kudosGiven: nextGiven };
    if (u.id === targetId) return { ...u, kudos: Math.max(0, (u.kudos || 0) + (already ? -1 : 1)) };
    return u;
  });
  saveUsers(updated);
  return { users: updated, me: updated.find((u) => u.id === meId) };
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
}