import crypto from "node:crypto";

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), "utf8");
  return buf.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function base64UrlDecode(str) {
  const pad = 4 - (str.length % 4);
  const normalized = str.replace(/-/g, "+").replace(/_/g, "/") + (pad < 4 ? "=".repeat(pad) : "");
  return Buffer.from(normalized, "base64").toString("utf8");
}

export function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(plainPassword), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, originalHex] = storedHash.split(":");
  const derivedBuf = crypto.scryptSync(String(plainPassword), salt, 64);
  const originalBuf = Buffer.from(originalHex, "hex");
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

export function createAuthService({ db, jwtSecret, jwtExpiresInSec = 60 * 60 * 24 * 7 }) {
  function signToken(payload) {
    const nowSec = Math.floor(Date.now() / 1000);
    const fullPayload = {
      ...payload,
      iat: nowSec,
      exp: nowSec + jwtExpiresInSec
    };
    const headerPart = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payloadPart = base64UrlEncode(JSON.stringify(fullPayload));
    const sig = crypto
      .createHmac("sha256", jwtSecret)
      .update(`${headerPart}.${payloadPart}`)
      .digest();
    return `${headerPart}.${payloadPart}.${base64UrlEncode(sig)}`;
  }

  function verifyToken(token) {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerPart, payloadPart, sigPart] = parts;
    const expectedSig = base64UrlEncode(
      crypto.createHmac("sha256", jwtSecret).update(`${headerPart}.${payloadPart}`).digest()
    );
    const sigBuf = Buffer.from(sigPart);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const payload = JSON.parse(base64UrlDecode(payloadPart));
      if (!payload.sub || !payload.exp || Math.floor(Date.now() / 1000) > payload.exp) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  function formatUserRow(row, prefsRow) {
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      primaryTrack: row.primary_track,
      role: row.role,
      createdAt: row.created_at,
      preferences: prefsRow
        ? {
            theme: prefsRow.theme,
            selectedDateRange: prefsRow.selected_date_range,
            selectedCategory: prefsRow.selected_category,
            showWelcomeMessage: Boolean(prefsRow.show_welcome_message)
          }
        : {
            theme: "light",
            selectedDateRange: "all",
            selectedCategory: "all",
            showWelcomeMessage: true
          }
    };
  }

  function getUserWithPrefs(userId) {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
    if (!user) return null;
    const prefs = db.prepare("SELECT * FROM user_preferences WHERE user_id = ?").get(userId);
    return formatUserRow(user, prefs);
  }

  return {
    hashPassword,
    verifyPassword,
    verifyToken,

    register({ displayName, email, password, primaryTrack = "Accounting & Finance" }) {
      const cleanEmail = String(email || "").trim().toLowerCase();
      const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(cleanEmail);
      if (existing) {
        const err = new Error("An account with this email already exists.");
        err.status = 409;
        err.code = "EMAIL_EXISTS";
        err.isPublic = true;
        throw err;
      }

      const cleanName = String(displayName || "").trim().slice(0, 50) || "Student";
      const cleanTrack = String(primaryTrack || "Accounting & Finance").trim().slice(0, 60);
      const now = new Date().toISOString();
      const passwordHash = hashPassword(password);

      const res = db
        .prepare(
          "INSERT INTO users (email, password_hash, display_name, primary_track, role, created_at, updated_at) VALUES (?, ?, ?, ?, 'student', ?, ?)"
        )
        .run(cleanEmail, passwordHash, cleanName, cleanTrack, now, now);

      const userId = Number(res.lastInsertRowid);
      db.prepare(
        "INSERT INTO user_preferences (user_id, theme, selected_date_range, selected_category, show_welcome_message, updated_at) VALUES (?, 'light', 'all', 'all', 1, ?)"
      ).run(userId, now);

      const user = getUserWithPrefs(userId);
      const token = signToken({ sub: userId, email: user.email, role: user.role });
      return { user, token };
    },

    login({ email, password }) {
      const cleanEmail = String(email || "").trim().toLowerCase();
      const row = db.prepare("SELECT * FROM users WHERE email = ?").get(cleanEmail);
      if (!row || !verifyPassword(password, row.password_hash)) {
        const err = new Error("Invalid email or password.");
        err.status = 401;
        err.code = "INVALID_CREDENTIALS";
        err.isPublic = true;
        throw err;
      }
      const user = getUserWithPrefs(row.id);
      const token = signToken({ sub: row.id, email: row.email, role: row.role });
      return { user, token };
    },

    getUserById(userId) {
      return getUserWithPrefs(userId);
    },

    updateProfile(userId, { displayName, primaryTrack, preferences } = {}) {
      const cur = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
      if (!cur) {
        const err = new Error("User not found.");
        err.status = 404;
        err.code = "NOT_FOUND";
        err.isPublic = true;
        throw err;
      }
      const now = new Date().toISOString();
      const nextName =
        displayName !== undefined
          ? String(displayName).trim().slice(0, 50) || cur.display_name
          : cur.display_name;
      const nextTrack =
        primaryTrack !== undefined
          ? String(primaryTrack).trim().slice(0, 60) || cur.primary_track
          : cur.primary_track;

      db.prepare("UPDATE users SET display_name = ?, primary_track = ?, updated_at = ? WHERE id = ?").run(
        nextName,
        nextTrack,
        now,
        userId
      );

      if (preferences && typeof preferences === "object") {
        const curPrefs = db.prepare("SELECT * FROM user_preferences WHERE user_id = ?").get(userId) || {};
        const nextTheme = ["light", "dark"].includes(preferences.theme)
          ? preferences.theme
          : curPrefs.theme || "light";
        const nextRange = ["7d", "30d", "90d", "all"].includes(preferences.selectedDateRange)
          ? preferences.selectedDateRange
          : curPrefs.selected_date_range || "all";
        const nextCat =
          typeof preferences.selectedCategory === "string"
            ? preferences.selectedCategory
            : curPrefs.selected_category || "all";
        const nextWelcome =
          typeof preferences.showWelcomeMessage === "boolean"
            ? preferences.showWelcomeMessage
              ? 1
              : 0
            : curPrefs.show_welcome_message ?? 1;

        db.prepare(
          `INSERT INTO user_preferences (user_id, theme, selected_date_range, selected_category, show_welcome_message, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             theme = excluded.theme,
             selected_date_range = excluded.selected_date_range,
             selected_category = excluded.selected_category,
             show_welcome_message = excluded.show_welcome_message,
             updated_at = excluded.updated_at`
        ).run(userId, nextTheme, nextRange, nextCat, nextWelcome, now);
      }

      return getUserWithPrefs(userId);
    }
  };
}
