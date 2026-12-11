const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const os = require('os');

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'ui-review', 'after');
fs.mkdirSync(OUT_DIR, { recursive: true });
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + '.html')) {
        filePath = filePath + '.html';
      }
      if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not Found'); return; }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

const PAGES = [
  { key: 'styleguide', url: '/ui-review/styleguide.html' },
  { key: 'home', url: '/index.html' },
  { key: 'delhi-station', url: '/delhi-metro/stations/rajiv-chowk.html' },
  { key: 'delhi-route', url: '/delhi-metro/routes/adarsh-nagar-to-aiims.html' },
  { key: 'rrts-route', url: '/routes/anand-vihar-to-duhai.html' },
  { key: 'bengaluru-route', url: '/bengaluru-metro/routes/baiyappanahalli-to-indiranagar.html' },
  { key: 'blog-post', url: '/blog/agra-metro-guide-2026-route-opening-status-fares-and-timings.html' }
];

const VIEWPORTS = [
  { width: 375, height: 812, mobile: true, dpr: 2 },
  { width: 768, height: 1024, mobile: true, dpr: 2 },
  { width: 1280, height: 800, mobile: false, dpr: 1 }
];

async function main() {
  const { server, port } = await startServer();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mgi-after-'));
  const debugPort = 9237;
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`, '--no-first-run', '--no-default-browser-check', 'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const metricsReport = [];
  const cdpAudit = [];
  let ws;
  try {
    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 200));
      try {
        const resp = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
        const list = await resp.json();
        const page = list.find(t => t.type === 'page');
        if (page && page.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
      } catch {}
    }
    if (!wsUrl) throw new Error('Chrome CDP not ready');

    ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    let msgId = 0;
    const pending = new Map();
    ws.addEventListener('message', (ev) => {
      const data = JSON.parse(ev.data);
      if (data.id && pending.has(data.id)) {
        const { res, rej } = pending.get(data.id);
        pending.delete(data.id);
        if (data.error) rej(new Error(JSON.stringify(data.error)));
        else res(data.result);
      }
    });
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = ++msgId;
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Performance.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: `
        window.__mgiCLS = 0;
        window.__mgiLCP = 0;
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.__mgiCLS += entry.value;
            }
          }).observe({ type: 'layout-shift', buffered: true });
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length) window.__mgiLCP = entries[entries.length - 1].startTime;
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        } catch {}
      `
    });

    for (const p of PAGES) {
      for (const vp of VIEWPORTS) {
        await send('Emulation.setDeviceMetricsOverride', {
          width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile
        });
        await send('Page.navigate', { url: `http://127.0.0.1:${port}${p.url}` });
        await new Promise(r => setTimeout(r, 1200));

        const evalRes = await send('Runtime.evaluate', {
          expression: `(() => {
            const docEl = document.documentElement;
            const body = document.body;
            const sw = Math.max(docEl.scrollWidth, body ? body.scrollWidth : 0);
            const iw = window.innerWidth;
            const sh = Math.max(docEl.scrollHeight, body ? body.scrollHeight : 0);
            const nav = performance.getEntriesByType('navigation')[0];
            const paints = performance.getEntriesByType('paint');
            const fcp = (paints.find(x => x.name === 'first-contentful-paint') || {}).startTime || 0;
            const res = performance.getEntriesByType('resource');
            const cssReqs = res.filter(r => r.initiatorType === 'link' || r.name.includes('.css')).length;
            const smallTargets = [...document.querySelectorAll('a,button,summary,input,select')].filter(el => {
              // Exclude inline prose links inside paragraphs/list prose
              const inProse = el.tagName === 'A' && (el.closest('p') || (el.closest('li') && !el.closest('.blog-toc-list') && !el.closest('.mgi-list')));
              if (inProse) return false;
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44);
            }).length;
            return {
              scrollWidth: sw,
              innerWidth: iw,
              horizontalOverflow: sw > iw,
              scrollHeight: sh,
              smallTargets,
              fcpMs: Math.round(fcp),
              lcpMs: Math.round(window.__mgiLCP || 0),
              cls: Number((window.__mgiCLS || 0).toFixed(4)),
              domInteractiveMs: nav ? Math.round(nav.domInteractive) : 0,
              domNodes: document.querySelectorAll('*').length,
              cssRequests: cssReqs
            };
          })()`,
          returnByValue: true
        });
        const v = evalRes.result.value;
        const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
        const fileName = `${p.key}--${vp.width}.png`;
        fs.writeFileSync(path.join(OUT_DIR, fileName), Buffer.from(shot.data, 'base64'));
        metricsReport.push({ page: p.key, url: p.url, viewport: vp.width, file: fileName, ...v });
        if (vp.width === 375) cdpAudit.push({ page: p.key, url: p.url, ...v });
        console.log(`${fileName}: overflow=${v.horizontalOverflow} (${v.scrollWidth}/${v.innerWidth}), smallTargets=${v.smallTargets}, CLS=${v.cls}, FCP=${v.fcpMs}ms`);
      }
    }
    fs.writeFileSync(path.join(OUT_DIR, 'metrics.json'), JSON.stringify(metricsReport, null, 2));
    fs.writeFileSync(path.join(OUT_DIR, 'cdp-audit.json'), JSON.stringify(cdpAudit, null, 2));
  } finally {
    if (ws) try { ws.close(); } catch {}
    chrome.kill();
    await new Promise(r => setTimeout(r, 500));
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => { console.error(err); process.exit(1); });
