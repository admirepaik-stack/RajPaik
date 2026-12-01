// Static file server for rajpaik.com — no dependencies, run with `npm start`.
// Serves this folder with brotli/gzip compression, long-lived caching for versioned
// assets (?v=), revalidation for pages, security headers and the branded 404 page.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.avif': 'image/avif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.webmanifest', '.xml', '.txt', '.svg']);
// Never serve server files, dotfiles (.git, .htaccess …) or the design sources.
const BLOCKED = /(^|\/)(\.|node_modules\/|server\.js$|package(-lock)?\.json$|assets\/src\/|templates\/|AUDIT\.md$|README\.md$)/;

const cache = new Map(); // path -> { mtime, raw, br, gz }

function load(file) {
  const stat = fs.statSync(file);
  const hit = cache.get(file);
  if (hit && hit.mtime === stat.mtimeMs) return hit;
  const raw = fs.readFileSync(file);
  const entry = { mtime: stat.mtimeMs, raw, etag: '"' + stat.size.toString(36) + '-' + Math.floor(stat.mtimeMs).toString(36) + '"' };
  if (COMPRESSIBLE.has(path.extname(file).toLowerCase()) && raw.length > 1024) {
    entry.br = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } });
    entry.gz = zlib.gzipSync(raw, { level: 9 });
  }
  cache.set(file, entry);
  return entry;
}

function resolve(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0]); } catch (e) { return null; }
  if (p.includes('\0')) return null;
  if (p.endsWith('/')) p += 'index.html';
  const rel = path.posix.normalize(p).replace(/^\/+/, '');
  if (rel.startsWith('..') || BLOCKED.test(rel)) return null;
  const candidates = [rel];
  if (!path.extname(rel)) candidates.push(rel + '.html', rel + '/index.html'); // /about → about.html
  for (const c of candidates) {
    const file = path.join(ROOT, c);
    if (!file.startsWith(ROOT + path.sep)) return null;
    try { if (fs.statSync(file).isFile()) return file; } catch (e) { /* try next */ }
  }
  return null;
}

function send(req, res, file, status) {
  const ext = path.extname(file).toLowerCase();
  const entry = load(file);
  const headers = {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' || status === 404 ? 'public, max-age=0, must-revalidate'
      : ext === '.webmanifest' ? 'public, max-age=86400' : 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'ETag': entry.etag
  };
  if (status === 200 && req.headers['if-none-match'] === entry.etag) { res.writeHead(304, headers); return res.end(); }
  let body = entry.raw;
  if (entry.br) {
    headers['Vary'] = 'Accept-Encoding';
    const ae = req.headers['accept-encoding'] || '';
    if (/\bbr\b/.test(ae)) { body = entry.br; headers['Content-Encoding'] = 'br'; }
    else if (/\bgzip\b/.test(ae)) { body = entry.gz; headers['Content-Encoding'] = 'gzip'; }
  }
  headers['Content-Length'] = body.length;
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
}

// ---------- Contact form → email (Resend API). Disabled until RESEND_API_KEY is set. ----------
// Env: RESEND_API_KEY (required to enable), CONTACT_TO (default hello@rajpaik.com),
//      CONTACT_FROM (a sender on a domain verified in Resend, e.g. "Raj Paik Website <website@rajpaik.com>")
const CONTACT = {
  key: process.env.RESEND_API_KEY || "",
  to: process.env.CONTACT_TO || "hello@rajpaik.com",
  from: process.env.CONTACT_FROM || "Raj Paik Website <website@rajpaik.com>"
};
const hits = new Map(); // ip -> [timestamps], simple rate limit: 5 per 10 minutes
function limited(ip) {
  const now = Date.now(), win = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < win);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 5;
}
function json(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Length": Buffer.byteLength(body), "X-Content-Type-Options": "nosniff" });
  res.end(body);
}
function readBody(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > max) { reject(new Error("too_large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
async function handleContact(req, res) {
  if (req.method === "GET" && req.url.split("?")[0] === "/api/contact/status") return json(res, 200, { enabled: !!CONTACT.key });
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed." });
  if (!CONTACT.key) return json(res, 503, { error: "The contact form is not available right now. Please email hello@rajpaik.com." });
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  if (limited(ip)) return json(res, 429, { error: "Too many messages. Please try again later." });
  let d;
  try { d = JSON.parse(await readBody(req, 16 * 1024)); } catch (e) { return json(res, 400, { error: "Invalid request." }); }
  const clean = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, n);
  const f = { name: clean(d.name, 100), email: clean(d.email, 200), company: clean(d.company, 120), subject: clean(d.subject, 150).replace(/[\r\n]+/g, " "), message: clean(d.message, 5000) };
  // Spam traps: hidden "website" field filled, or submitted faster than a person could type. Quietly accept, send nothing.
  if (clean(d.website, 200) || Number(d.elapsed) < 3000) return json(res, 200, { ok: true });
  if (!f.name || !f.email || !f.subject || !f.message) return json(res, 422, { error: "Please fill in all required fields." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) return json(res, 422, { error: "Please enter a valid email address." });
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + CONTACT.key, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: CONTACT.from, to: [CONTACT.to], reply_to: f.email,
        subject: "Website enquiry: " + f.subject,
        text: "Name: " + f.name + "\nEmail: " + f.email + "\nCompany: " + (f.company || "-") + "\n\n" + f.message + "\n\n- Sent from the contact form on rajpaik.com"
      })
    });
    if (!r.ok) { console.error("Resend error", r.status, await r.text().catch(() => "")); return json(res, 502, { error: "The message could not be sent. Please email hello@rajpaik.com directly." }); }
    return json(res, 200, { ok: true });
  } catch (e) {
    console.error("Contact send failed", e);
    return json(res, 502, { error: "The message could not be sent. Please email hello@rajpaik.com directly." });
  }
}

// Clean URLs → existing pages (no duplicate content: these redirect, they do not serve copies)
const REDIRECTS = {
  "/ventures": "/#ventures", "/media": "/#media", "/contact": "/#contact", "/home": "/",
  "/ventures/admire-furniture": "/admire.html", "/ventures/admire": "/admire.html", "/admire": "/admire.html",
  "/ventures/digital-monarchy": "/digital-monarchy.html", "/digital-monarchy": "/digital-monarchy.html",
  "/about": "/about.html", "/insights": "/insights.html", "/privacy": "/privacy.html"
};

http.createServer((req, res) => {
  const host = String(req.headers.host || "");
  const https = req.headers["x-forwarded-proto"] === "https";
  if (https) res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  // One canonical host: www.rajpaik.com → rajpaik.com
  if (/^www\.rajpaik\.com(:\d+)?$/i.test(host)) { res.writeHead(301, { Location: "https://rajpaik.com" + req.url }); return res.end(); }
  if (req.url.startsWith("/api/contact")) return void handleContact(req, res).catch((e) => { console.error(e); if (!res.headersSent) json(res, 500, { error: "Server error." }); });
  const bare = req.url.split("?")[0].replace(/\/+$/, "") || "/";
  if (REDIRECTS[bare] && bare !== "/") { res.writeHead(301, { Location: REDIRECTS[bare] }); return res.end(); }
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, { Allow: "GET, HEAD" }); return res.end(); }
  try {
    const file = resolve(req.url);
    if (file) return send(req, res, file, 200);
    send(req, res, path.join(ROOT, '404.html'), 404);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Server error');
  }
}).listen(PORT, HOST, () => console.log(`rajpaik.com serving on http://${HOST}:${PORT}`));
