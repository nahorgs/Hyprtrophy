const { createServer } = require('node:http');
const { resolve } = require('node:path');
const { existsSync } = require('node:fs');
const compression = require('compression')();
const serve = require('serve-static');

const root = resolve(process.argv[2] || 'dist');
const port = Number(process.env.PORT || 8081);
if (!existsSync(resolve(root, 'index.html'))) {
  throw new Error('Build the web app first with npm run build:web.');
}
const files = serve(root, { maxAge: '1h' });
const index = serve(root, { maxAge: 0, setHeaders: response => response.setHeader('Cache-Control', 'no-store') });
const pages = new Set(['/', '/activity', '/nutrition', '/history', '/workout', '/routine', '/settings', '/profile', '/account']);

createServer((request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Content-Security-Policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Bound and validate incoming URLs before Expo's query parser sees them.
  if (request.url.length > 4096) { response.writeHead(414).end('URL too long'); return; }
  try { decodeURIComponent(request.url); }
  catch { response.writeHead(400).end('Invalid URL'); return; }
  compression(request, response, () => {
    const path = request.url.split('?')[0].replace(/\/$/, '') || '/';
    if (pages.has(path)) {
      request.url = '/index.html';
      index(request, response, missing);
    } else {
      files(request, response, missing);
    }
  });
  function missing() {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log('Fitness preview ready at http://127.0.0.1:' + port + '/');
});
