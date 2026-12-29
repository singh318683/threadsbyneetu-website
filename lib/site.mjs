import crypto from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const dataFile = path.join(root, "data", "waitlist.json");

const databaseUrl = process.env.DATABASE_URL?.trim() || "";
const published = Boolean(process.env.CURSOR_APP_ID);
const adminPassword = process.env.WAITLIST_ADMIN_PASSWORD?.trim() || "";

const pool = databaseUrl
  ? new pg.Pool({
      connectionString: databaseUrl,
      ssl:
        databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1")
          ? false
          : { rejectUnauthorized: false },
      max: 4,
    })
  : null;

const attempts = new Map();

function json(status, data, headers = {}) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function originOf(request) {
  const url = new URL(request.url);
  const proto = String(request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "") || "http")
    .split(",")[0]
    .trim();
  const host = String(request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host)
    .split(",")[0]
    .trim();
  return `${proto}://${host}`;
}

function clientIp(request) {
  const forwarded = String(request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  return forwarded || "unknown";
}

function limited(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (attempts.get(ip) || []).filter((time) => now - time < windowMs);
  if (recent.length >= 8) {
    attempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  attempts.set(ip, recent);
  return false;
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cleanName(value) {
  const name = String(value || "").trim().replace(/\s+/g, " ");
  if (!name) return null;
  return name.slice(0, 80);
}

async function readBody(request, limit = 8000) {
  const raw = await request.text();
  if (raw.length > limit) {
    const error = new Error("too large");
    error.status = 413;
    throw error;
  }
  return raw;
}

function parseBody(request, raw) {
  const type = String(request.headers.get("content-type") || "");
  if (type.includes("application/json")) {
    return raw ? JSON.parse(raw) : {};
  }
  const params = new URLSearchParams(raw);
  return Object.fromEntries(params.entries());
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) {
    crypto.timingSafeEqual(left, left);
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

function signSession(expires) {
  const payload = String(expires);
  const sig = crypto.createHmac("sha256", adminPassword).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function sessionOk(request) {
  if (!adminPassword) return false;
  const cookie = String(request.headers.get("cookie") || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("waitlist_admin="));
  if (!cookie) return false;
  const value = decodeURIComponent(cookie.slice("waitlist_admin=".length));
  const [expires, sig] = value.split(".");
  if (!expires || !sig) return false;
  if (Number(expires) < Date.now()) return false;
  const expected = crypto.createHmac("sha256", adminPassword).update(expires).digest("hex");
  return safeEqual(sig, expected);
}

function cookieHeader(request, value, maxAge) {
  const proto = String(request.headers.get("x-forwarded-proto") || "").split(",")[0].trim();
  const secure = proto === "https" ? "; Secure" : "";
  return `waitlist_admin=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

async function ensureLocalStore() {
  await mkdir(path.dirname(dataFile), { recursive: true });
  try {
    await stat(dataFile);
  } catch {
    await writeFile(dataFile, "[]\n");
  }
}

async function readLocal() {
  await ensureLocalStore();
  const raw = await readFile(dataFile, "utf8");
  const rows = JSON.parse(raw);
  return Array.isArray(rows) ? rows : [];
}

async function writeLocal(rows) {
  await ensureLocalStore();
  await writeFile(dataFile, `${JSON.stringify(rows, null, 2)}\n`);
}

async function saveSignup({ email, name }) {
  if (pool) {
    await pool.query(
      `insert into waitlist_signups (email, name)
       values ($1, $2)
       on conflict (email) do update
         set name = coalesce(excluded.name, waitlist_signups.name)`,
      [email, name],
    );
    return;
  }
  if (published) {
    const error = new Error("database unavailable");
    error.status = 503;
    throw error;
  }
  const rows = await readLocal();
  const existing = rows.find((row) => row.email === email);
  if (existing) {
    if (name) existing.name = name;
  } else {
    rows.push({ email, name, created_at: new Date().toISOString() });
  }
  await writeLocal(rows);
}

async function listSignups() {
  if (pool) {
    const result = await pool.query(
      `select email, name, created_at
         from waitlist_signups
        order by created_at desc`,
    );
    return result.rows.map((row) => ({
      email: row.email,
      name: row.name,
      created_at: new Date(row.created_at).toISOString(),
    }));
  }
  if (published) {
    const error = new Error("database unavailable");
    error.status = 503;
    throw error;
  }
  const rows = await readLocal();
  return rows
    .slice()
    .reverse()
    .map((row) => ({
      email: row.email,
      name: row.name || null,
      created_at: row.created_at,
    }));
}

function csvEscape(value) {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export async function serveHtml(request, file, { noindex = false } = {}) {
  const raw = await readFile(path.join(publicDir, file), "utf8");
  const html = raw.replaceAll("{{ORIGIN}}", originOf(request));
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      ...(noindex ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
    },
  });
}

export function health() {
  return json(200, {
    ok: true,
    database: pool ? "postgres" : published ? "missing" : "local",
  });
}

export async function handleWaitlist(request) {
  const ip = clientIp(request);
  if (limited(ip)) {
    return json(429, { ok: false, error: "Please wait a few minutes and try again." });
  }
  let body;
  try {
    body = parseBody(request, await readBody(request));
  } catch (error) {
    return json(error.status || 400, { ok: false, error: "Please check the form and try again." });
  }

  if (String(body.company || "").trim()) {
    return json(200, { ok: true });
  }

  const email = normalizeEmail(body.email);
  const name = cleanName(body.name);
  if (!validEmail(email)) {
    return json(400, { ok: false, error: "Please enter a valid email address." });
  }

  try {
    await saveSignup({ email, name });
  } catch (error) {
    console.error("waitlist save failed", error);
    return json(error.status || 500, {
      ok: false,
      error: "The waitlist is briefly unavailable. Please try again shortly.",
    });
  }

  const wantsHtml =
    String(request.headers.get("accept") || "").includes("text/html") &&
    !String(request.headers.get("content-type") || "").includes("application/json");
  if (wantsHtml) {
    return new Response(null, { status: 303, headers: { Location: "/?joined=1#waitlist" } });
  }
  return json(200, { ok: true });
}

export function adminSession(request) {
  return json(200, {
    ok: true,
    configured: Boolean(adminPassword),
    signedIn: sessionOk(request),
  });
}

export async function handleAdminLogin(request) {
  if (!adminPassword) {
    return json(503, {
      ok: false,
      error: "The waitlist password has not been set yet.",
    });
  }
  let body;
  try {
    body = parseBody(request, await readBody(request));
  } catch {
    return json(400, { ok: false, error: "Please try again." });
  }
  if (!safeEqual(String(body.password || ""), adminPassword)) {
    return json(401, { ok: false, error: "That password did not match." });
  }
  const expires = Date.now() + 7 * 24 * 60 * 60 * 1000;
  return json(200, { ok: true }, { "Set-Cookie": cookieHeader(request, signSession(expires), 7 * 24 * 60 * 60) });
}

export function handleAdminLogout(request) {
  return json(200, { ok: true }, { "Set-Cookie": cookieHeader(request, "", 0) });
}

export async function handleAdminSignups(request) {
  if (!sessionOk(request)) {
    return json(401, { ok: false, error: "Please sign in." });
  }
  const signups = await listSignups();
  return json(200, { ok: true, count: signups.length, signups });
}

export async function handleAdminCsv(request) {
  if (!sessionOk(request)) {
    return new Response("Please sign in.", {
      status: 401,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const signups = await listSignups();
  const lines = ["email,name,created_at"];
  for (const row of signups) {
    lines.push([csvEscape(row.email), csvEscape(row.name), csvEscape(row.created_at)].join(","));
  }
  return new Response(`${lines.join("\n")}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="threads-by-neetu-waitlist.csv"',
      "Cache-Control": "no-store",
    },
  });
}
