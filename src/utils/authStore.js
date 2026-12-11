const USERS_KEY = "gaumartive_users_v1";
const SESSION_KEY = "gaumartive_session_v1";

export const FACULTIES = [
  { id: "informatics", ge: "ინფორმატიკა და ინჟინერია (Digital Tech & AI)", en: "Informatics & Engineering (Digital Tech & AI)" },
  { id: "business", ge: "ბიზნესის სკოლა", en: "Business School" },
  { id: "law", ge: "სამართლის, სოციალური მეცნიერებების და დიპლომატიის სკოლა", en: "Law, Social Sciences & Diplomacy" },
  { id: "humanities", ge: "ჰუმანიტარულ მეცნიერებათა და ლიბერალური განათლების სკოლა", en: "Humanities & Liberal Arts" },
  { id: "medicine", ge: "მედიცინის სკოლა", en: "Medical School" },
];

export const AVATAR_COLORS = ["#7c3aed", "#ff4d6d", "#2563eb", "#10b981", "#f59e0b", "#ec4899"];

const SEED_PEERS = [
  {
    id: "peer_1",
    name: "Nino Beridze",
    email: "n.beridze@gau.edu.ge",
    faculty: "informatics",
    semester: 2,
    bio: "Python, Data Structures & too much iced americano.",
    status: "Grinding Midterms",
    avatarColor: "#7c3aed",
    gpa: 3.72,
    ects: 68,
    classesCount: 6,
    kudos: 14,
    joinedAt: "2026-09-15",
  },
  {
    id: "peer_2",
    name: "Giorgi Kapanadze",
    email: "g.kapanadze@gau.edu.ge",
    faculty: "business",
    semester: 4,
    bio: "Finance major. Always down for group study at GAU library.",
    status: "Finals Mode",
    avatarColor: "#2563eb",
    gpa: 3.45,
    ects: 132,
    classesCount: 5,
    kudos: 9,
    joinedAt: "2026-09-20",
  },
  {
    id: "peer_3",
    name: "Mariam Lomidze",
    email: "m.lomidze@gau.edu.ge",
    faculty: "informatics",
    semester: 1,
    bio: "First semester Digital Tech & AI. Surviving Calculus I.",
    status: "Learning React",
    avatarColor: "#ff4d6d",
    gpa: 3.85,
    ects: 16,
    classesCount: 5,
    kudos: 21,
    joinedAt: "2026-10-02",
  },
  {
    id: "peer_4",
    name: "Luka Maisuradze",
    email: "l.maisuradze@gau.edu.ge",
    faculty: "law",
    semester: 2,
    bio: "International Law & debate club.",
    status: "Coffee Break",
    avatarColor: "#10b981",
    gpa: 3.18,
    ects: 95,
    classesCount: 4,
    kudos: 7,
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

export function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* fallback */ }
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
    id: "u_" + Date.now(),
    name: name.trim(),
    email: cleanEmail,
    password,
    faculty: "",
    semester: null,
    onboarded: false,
    bio: "",
    status: "Studying",
    avatarColor: AVATAR_COLORS[users.length % AVATAR_COLORS.length],
    following: [],
    kudosGiven: [],
    kudos: 1,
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
  const next = users.map((u) => (u.id === userId ? { ...u, ...patch } : u));
  saveUsers(next);
  return next.find((u) => u.id === userId) || null;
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