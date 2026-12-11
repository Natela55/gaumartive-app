import { supabase } from "../lib/supabaseClient";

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
    return normalizeBilingual(field).includes(qNorm);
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

export function isValidGauEmail(email) {
  return /^[^\s@]+@gau\.edu\.ge$/i.test((email || "").trim());
}

export function clampSemester(sem) {
  return Math.min(MAX_SEMESTERS, Math.max(1, Number(sem) || 1));
}

export function isHiddenOwner(user) {
  if (!user) return false;
  return (
    user.hiddenOwner === true ||
    HIDDEN_OWNER_EMAILS.includes((user.email || "").trim().toLowerCase())
  );
}

function mapProfileRow(row, followingIds = []) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role || "student",
    hiddenOwner: HIDDEN_OWNER_EMAILS.includes((row.email || "").toLowerCase()),
    faculty: FACULTIES.some((f) => f.id === row.faculty) ? row.faculty : FACULTIES[0].id,
    semester: row.semester ?? 1,
    bio: row.bio || "",
    status: row.status || "Studying",
    avatarColor: row.avatar_color || AVATAR_COLORS[0],
    photo: row.photo_url || "",
    gpa: Number(row.gpa || 0),
    ects: Number(row.ects || 0),
    classesCount: Number(row.classes_count || 0),
    kudos: Number(row.kudos || 0),
    following: followingIds,
    onboarded: Boolean(row.onboarded),
  };
}

export function getFollowers(users, targetId) {
  return users.filter((u) => Array.isArray(u.following) && u.following.includes(targetId));
}

export function getFollowing(users, userId) {
  const user = users.find((u) => u.id === userId);
  if (!user || !Array.isArray(user.following)) return [];
  return users.filter((u) => user.following.includes(u.id));
}

export async function fetchAllProfilesWithFollows() {
  const [{ data: profiles, error: pErr }, { data: follows, error: fErr }] = await Promise.all([
    supabase.from("profiles").select("*").order("ects", { ascending: false }),
    supabase.from("follows").select("follower_id, following_id"),
  ]);

  if (pErr) throw pErr;
  if (fErr) throw fErr;

  const followingMap = new Map();
  for (const edge of follows || []) {
    const list = followingMap.get(edge.follower_id) || [];
    list.push(edge.following_id);
    followingMap.set(edge.follower_id, list);
  }

  return (profiles || []).map((row) => mapProfileRow(row, followingMap.get(row.id) || []));
}

export async function getCurrentUser() {
  const { data: sessionData } = await supabase.auth.getSession();
  const authUser = sessionData?.session?.user;
  if (!authUser) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .maybeSingle();

  if (error || !profile) return null;

  const { data: follows } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", authUser.id);

  return mapProfileRow(profile, (follows || []).map((f) => f.following_id));
}

export async function registerUser({ name, email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!name.trim()) return { error: "name_required" };
  if (!isValidGauEmail(cleanEmail)) return { error: "invalid_email" };
  if (!password || password.length < 6) return { error: "weak_password" };

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: { data: { full_name: name.trim() } },
  });

  if (error) {
    if (/already registered/i.test(error.message)) return { error: "email_exists" };
    return { error: error.message };
  }

  const authUser = data?.user;
  if (!authUser) return { error: "auth_failed" };

  const initialRow = {
    id: authUser.id,
    name: name.trim(),
    email: cleanEmail,
    role: "student",
    faculty: FACULTIES[0].id,
    semester: 1,
    bio: "",
    status: "Studying",
    avatar_color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    photo_url: "",
    onboarded: false,
  };

  const { data: inserted, error: insErr } = await supabase
    .from("profiles")
    .upsert(initialRow, { onConflict: "id" })
    .select()
    .single();

  if (insErr) return { error: insErr.message };
  return { user: mapProfileRow(inserted, []) };
}

export async function loginUser({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!isValidGauEmail(cleanEmail)) return { error: "invalid_email" };

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error) return { error: "invalid_credentials" };

  let profile = await getCurrentUser();

  // თუ Auth-ში უკვე დარეგისტრირდა, მაგრამ profiles-ში ჩანაწერი აკლდა, ავტომატურად შექმნის
  if (!profile && data?.user) {
    const fallbackRow = {
      id: data.user.id,
      name: data.user.user_metadata?.full_name || cleanEmail.split("@")[0],
      email: cleanEmail,
      role: "student",
      faculty: FACULTIES[0].id,
      semester: 1,
      bio: "",
      status: "Studying",
      avatar_color: AVATAR_COLORS[0],
      photo_url: "",
      onboarded: false,
    };

    const { data: created, error: insErr } = await supabase
      .from("profiles")
      .upsert(fallbackRow, { onConflict: "id" })
      .select()
      .single();

    if (insErr) return { error: insErr.message };
    profile = mapProfileRow(created, []);
  }

  if (!profile) return { error: "invalid_credentials" };
  return { user: profile };
}

export async function updateUser(userId, patch) {
  const dbPatch = { updated_at: new Date().toISOString() };
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.faculty !== undefined) dbPatch.faculty = patch.faculty;
  if (patch.semester !== undefined && patch.semester !== null) {
    dbPatch.semester = clampSemester(patch.semester);
  }
  if (patch.bio !== undefined) dbPatch.bio = patch.bio;
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.avatarColor !== undefined) dbPatch.avatar_color = patch.avatarColor;
  if (patch.photo !== undefined) dbPatch.photo_url = patch.photo;
  if (patch.onboarded !== undefined) dbPatch.onboarded = Boolean(patch.onboarded);
  if (patch.gpa !== undefined) dbPatch.gpa = Number(patch.gpa) || 0;
  if (patch.ects !== undefined) dbPatch.ects = Number(patch.ects) || 0;
  if (patch.classesCount !== undefined) dbPatch.classes_count = Number(patch.classesCount) || 0;
  if (patch.kudos !== undefined) dbPatch.kudos = Number(patch.kudos) || 0;

  const { data, error } = await supabase
    .from("profiles")
    .update(dbPatch)
    .eq("id", userId)
    .select()
    .single();

  if (error) throw error;

  const { data: follows } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", userId);

  return mapProfileRow(data, (follows || []).map((f) => f.following_id));
}

export async function syncUserAcademicStats(userId, stats) {
  if (!userId || !stats) return;
  await supabase
    .from("profiles")
    .update({
      gpa: Number(stats.gpa) || 0,
      ects: Number(stats.ects) || 0,
      classes_count: Number(stats.classCount) || 0,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);
}

export async function toggleFollowUser(meId, targetId) {
  if (!meId || !targetId || meId === targetId) return;

  const { data: existing } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", meId)
    .eq("following_id", targetId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("follows")
      .delete()
      .eq("follower_id", meId)
      .eq("following_id", targetId);
  } else {
    await supabase
      .from("follows")
      .insert({ follower_id: meId, following_id: targetId });
  }
}

export async function logoutUser() {
  await supabase.auth.signOut();
}