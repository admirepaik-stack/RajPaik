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
const BLOCKED = /(^|\/)(\.|node_modules\/|server\.js$|package(-lock)?\.json$|assets\/src\/)/;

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

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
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
