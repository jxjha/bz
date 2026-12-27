/* Local copy of the live setup: static files, the /api functions and vercel.json's
   redirect and rewrites. Reads .env. Run: npm run dev */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch (e) { /* no .env: use the environment */ }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
const ADMIN_HEADERS = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).headers.find(h => h.source.startsWith('/admin')).headers;
const API = ['play', 'staff', 'admin', 'icon'];
const ICON = /^\/icon-(192|180|512|maskable-512)\.png$/;

function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const icon = ICON.exec(url.pathname), api = icon ? 'icon' : (/^\/api\/(\w+)$/.exec(url.pathname) || [])[1];
  if (api && API.includes(api)) {
    if (api === 'icon') {
      req.query = { icon: icon ? icon[1].replace('-512', '') : url.searchParams.get('icon') };
      res.status = c => { res.statusCode = c; return res; }; res.send = b => res.end(b);
    }
    return require(path.join(ROOT, 'api', api + '.js'))(req, res);
  }
  if (url.pathname === '/' && !url.searchParams.has('classic')) { res.writeHead(307, { Location: '/demo/' + url.search }); return res.end(); }
  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  const hidden = path.relative(ROOT, file).split(path.sep).some(p => p.startsWith('.') || p === 'node_modules');
  if (!file.startsWith(ROOT) || hidden) { res.writeHead(404); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.pathname.endsWith('/')) { res.writeHead(308, { Location: url.pathname + '/' + url.search }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  fs.readFile(file, (e, data) => {
    if (e) { res.writeHead(404); return res.end('Not found'); }
    if (/^\/admin(\/|$)/.test(url.pathname)) for (const h of ADMIN_HEADERS) res.setHeader(h.key, h.value);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(data);
  });
}
module.exports = () => http.createServer(handler);
if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  module.exports().listen(port, () => console.log(`Game  http://localhost:${port}/demo/\nAdmin http://localhost:${port}/admin/`));
}
