import crypto from "node:crypto";
import { rateLimit } from "express-rate-limit";

const SESSION_COOKIE = "mh_session";
const CSRF_COOKIE = "mh_csrf";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 10_000;
const sessions = new Map();

const cookieAttributes = ({ httpOnly = true, maxAgeSeconds = 86400 } = {}) => {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const httpOnlyAttribute = httpOnly ? "; HttpOnly" : "";
  return `Path=/; SameSite=Lax; Max-Age=${maxAgeSeconds}${httpOnlyAttribute}${secure}`;
};

export const parseCookies = (req) =>
  String(req.headers.cookie || "")
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((cookies, part) => {
      const separatorIndex = part.indexOf("=");
      if (separatorIndex === -1) return cookies;
      try {
        const name = decodeURIComponent(part.slice(0, separatorIndex));
        cookies[name] = decodeURIComponent(part.slice(separatorIndex + 1));
      } catch {
        // Ignore malformed cookie values instead of failing the request.
      }
      return cookies;
    }, {});

const appendCookie = (res, value) => {
  const existing = res.getHeader("Set-Cookie");
  const cookies = existing ? (Array.isArray(existing) ? existing : [existing]) : [];
  res.setHeader("Set-Cookie", [...cookies, value]);
};

const safeRole = (role) => {
  const normalized = String(role || "patient").toLowerCase();
  return ["patient", "donor", "admin", "user"].includes(normalized) ? normalized : "patient";
};

const purgeExpiredSessions = () => {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) sessions.delete(token);
  }
};

export const createSession = (res, user) => {
  purgeExpiredSessions();
  for (const [existingToken, session] of sessions.entries()) {
    if (String(session.userId) === String(user.userId)) sessions.delete(existingToken);
  }
  while (sessions.size >= MAX_SESSIONS) {
    sessions.delete(sessions.keys().next().value);
  }
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, {
    userId: user.userId,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    role: safeRole(user.role),
    blood_type: user.blood_type,
    rhesus: user.rhesus,
    expiresAt: Date.now() + SESSION_TTL_MS
  });
  appendCookie(
    res,
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieAttributes({ httpOnly: true })}`
  );
  return token;
};

export const getSession = (req) => {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
};

export const updateSession = (req, updates) => {
  const token = parseCookies(req)[SESSION_COOKIE];
  const session = token ? sessions.get(token) : null;
  if (!session) return null;
  const updated = {
    ...session,
    ...updates,
    role: updates.role ? safeRole(updates.role) : session.role,
    expiresAt: Date.now() + SESSION_TTL_MS
  };
  sessions.set(token, updated);
  req.session = updated;
  return updated;
};

export const destroySession = (req, res) => {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (token) sessions.delete(token);
  appendCookie(
    res,
    `${SESSION_COOKIE}=; ${cookieAttributes({ httpOnly: true, maxAgeSeconds: 0 })}`
  );
};

export const attachSession = (req, res, next) => {
  req.session = getSession(req);
  res.locals.session = req.session;
  next();
};

export const requireWebAuth = (allowedRoles = []) => (req, res, next) => {
  if (!req.session) {
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl || "/")}`);
  }
  if (allowedRoles.length && !allowedRoles.includes(req.session.role)) {
    return res.status(403).render("pages/error", {
      title: "Access denied",
      currentPath: req.path,
      message: "You do not have permission to view this page."
    });
  }
  return next();
};

export const requireApiAuth = (req, res, next) => {
  if (!req.session) return res.status(401).json({ message: "Authentication required" });
  req.authMethod = "session";
  return next();
};

const timingSafeMatch = (left, right) => {
  const leftBuffer = Buffer.from(String(left || ""));
  const rightBuffer = Buffer.from(String(right || ""));
  return leftBuffer.length === rightBuffer.length && crypto.timingSafeEqual(leftBuffer, rightBuffer);
};

export const requireAdminApi = (req, res, next) => {
  const configuredKey = process.env.ADMIN_API_KEY;
  const suppliedKey = req.get("x-admin-key");
  if (configuredKey && suppliedKey && timingSafeMatch(configuredKey, suppliedKey)) {
    req.authMethod = "api-key";
    return next();
  }
  if (req.session?.role === "admin") {
    req.authMethod = "session";
    return next();
  }
  return res.status(req.session ? 403 : 401).json({ message: "Administrator access required" });
};

export const requireSelfOrAdmin = (req, res, next) => {
  if (!req.session) return res.status(401).json({ message: "Authentication required" });
  const isAdmin = req.session.role === "admin";
  const isSelf = String(req.session.userId) === String(req.params.id);
  if (!isAdmin && !isSelf) return res.status(403).json({ message: "Access denied" });
  req.authMethod = "session";
  return next();
};

const newCsrfToken = () => crypto.randomBytes(32).toString("hex");

export const issueCsrfToken = (req, res, next) => {
  const cookies = parseCookies(req);
  let token = cookies[CSRF_COOKIE];
  if (!/^[a-f0-9]{64}$/.test(String(token || ""))) {
    token = newCsrfToken();
    appendCookie(res, `${CSRF_COOKIE}=${token}; ${cookieAttributes({ httpOnly: true })}`);
  }
  res.locals.csrfToken = token;
  next();
};

const csrfFailure = (req, res) => {
  const isApiRoute =
    req.originalUrl?.startsWith("/api/") || req.originalUrl?.startsWith("/auth/");

  if (isApiRoute || req.accepts(["html", "json"]) === "json") {
    return res.status(403).json({ error: "Invalid or missing CSRF token" });
  }
  return res.status(403).render("pages/error", {
    title: "Request rejected",
    currentPath: req.path,
    message: "Your form expired or could not be verified. Refresh the page and try again."
  });
};

export const verifyCsrf = (req, res, next) => {
  const cookieToken = parseCookies(req)[CSRF_COOKIE];
  const suppliedToken = req.body?._csrf || req.get("x-csrf-token");
  if (!cookieToken || !suppliedToken || !timingSafeMatch(cookieToken, suppliedToken)) {
    return csrfFailure(req, res);
  }
  return next();
};

export const verifyApiMutation = (req, res, next) => {
  if (req.authMethod === "api-key") return next();
  return verifyCsrf(req, res, next);
};

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: "Too many authentication attempts. Please try again later." }
});

export const registrationRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many registration attempts. Please try again later." }
});

export const _resetSecurityStateForTests = () => {
  sessions.clear();
  for (const key of ["127.0.0.1", "::1", "::ffff:127.0.0.1"]) {
    authRateLimiter.resetKey(key);
    registrationRateLimiter.resetKey(key);
  }
};
