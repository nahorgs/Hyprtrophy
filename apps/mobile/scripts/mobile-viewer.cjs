// Local development shell only. The app keeps its own storage and Expo Fast Refresh.
const { createServer } = require('node:http');
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>HypertrophyIQ · Mobile viewer</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#ecebed;color:#24232b;font:15px system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:16px;padding:16px}
header{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px}h1{font-size:17px;margin:0}label{display:flex;align-items:center;gap:8px}select,button,a{font:inherit;min-height:44px;padding:8px 12px}button,select{background:white;border:1px solid #777;border-radius:8px}a{color:#800000}a:focus-visible,button:focus-visible,select:focus-visible{outline:3px solid #800000;outline-offset:3px}
p{margin:0;font-size:13px;color:#555}iframe{display:block;width:430px;max-width:calc(100vw - 32px);height:min(932px,calc(100dvh - 146px));min-height:320px;border:8px solid #24232b;border-radius:30px;background:#fff}
</style><header><h1>HypertrophyIQ</h1><label>Phone width<select id="size"><option value="320">Small · 320px</option><option value="390">Standard · 390px</option><option value="430" selected>Large · 430px</option></select></label><button id="reload">Reload app</button><a href="http://localhost:8099/" target="_blank" rel="noopener">Open app</a></header>
<p>Live development preview · edits refresh automatically · responsive web, not an iPhone simulator</p>
<iframe id="app" title="HypertrophyIQ interactive mobile preview" src="http://localhost:8099/"></iframe>
<script>const app=document.getElementById('app');document.getElementById('size').addEventListener('change',e=>{app.style.width=e.target.value+'px'});document.getElementById('reload').addEventListener('click',()=>{app.src=app.src});</script></html>`;
createServer((request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-src http://localhost:8099; frame-ancestors 'none'; base-uri 'none'");
  if (request.url !== '/') { response.writeHead(404).end('Not found'); return; }
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
}).listen(8101, '127.0.0.1', () => console.log('Mobile viewer: http://127.0.0.1:8101/ (Expo must run on localhost:8099)'));
