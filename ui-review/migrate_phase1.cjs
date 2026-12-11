const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();

const TI_ICON_MAP = {
  'ti-ticket': 'ticket',
  'ti-clock': 'clock',
  'ti-clock-hour3': 'clock',
  'ti-map-pin': 'map-pin',
  'ti-arrows-exchange': 'interchange',
  'ti-elevator': 'elevator',
  'ti-stairs': 'stairs',
  'ti-door-exit': 'gate',
  'ti-help-circle': 'help-circle',
  'ti-train': 'train',
  'ti-building-bridge': 'station',
  'ti-parking': 'parking',
  'ti-bus': 'bus',
  'ti-car': 'auto',
  'ti-wheelchair': 'accessibility',
  'ti-accessible': 'accessibility',
  'ti-info-circle': 'info',
  'ti-alert-triangle': 'warning',
  'ti-shield-check': 'shield',
  'ti-shield': 'shield',
  'ti-droplet': 'droplet',
  'ti-first-aid-kit': 'heart-pulse',
  'ti-tools-kitchen-2': 'utensils',
  'ti-wash': 'restroom',
  'ti-toilet-paper': 'restroom',
  'ti-camera-off': 'camera-off',
  'ti-leaf': 'leaf',
  'ti-trees': 'leaf',
  'ti-phone': 'phone',
  'ti-luggage': 'luggage',
  'ti-chevron-down': 'chevron-down',
  'ti-currency-rupee': 'fare',
  'ti-gas-station': 'leaf',
  'ti-bolt': 'leaf',
  'ti-car-off': 'leaf',
  'ti-sun': 'leaf',
  'ti-users': 'restroom',
  'ti-briefcase': 'luggage'
};

function svgIcon(id, size = 'sm', extraClass = '', ariaLabel = '') {
  const cls = ['mgi-icon', size === 'sm' ? 'mgi-icon--sm' : (size === 'lg' ? 'mgi-icon--lg' : ''), extraClass]
    .filter(Boolean).join(' ');
  const aria = ariaLabel ? `aria-label="${ariaLabel}" role="img"` : 'aria-hidden="true"';
  return `<svg class="${cls}" ${aria}><use href="/assets/icons/sprite.svg#${id}"></use></svg>`;
}

function buildHeader(rel) {
  const isHome = rel === 'index.html';
  const isNamo = rel.startsWith('namo-bharat/') || rel.startsWith('routes/');
  const isDelhi = rel.startsWith('delhi-metro/');
  const isBlr = rel.startsWith('bengaluru-metro/');
  const isBlog = rel.startsWith('blog/') || rel === 'blog.html';
  const cur = (cond) => (cond ? ' aria-current="page"' : '');
  return `<header class="mgi-header">
  <div class="mgi-header-inner">
    <a href="/" class="logo" aria-label="MetroGuideIndia Home">
      <span class="logo-icon" aria-hidden="true">${svgIcon('train', 'md')}</span>
      <span>MetroGuideIndia</span>
    </a>
    <nav class="mgi-nav-links" aria-label="Primary navigation">
      <a class="mgi-nav-link" href="/namo-bharat/"${cur(isNamo)}>Namo Bharat</a>
      <a class="mgi-nav-link" href="/delhi-metro/"${cur(isDelhi)}>Delhi Metro</a>
      <a class="mgi-nav-link" href="/bengaluru-metro/"${cur(isBlr)}>Bengaluru Metro</a>
      <a class="mgi-nav-link" href="/stations"${cur(rel.startsWith('stations'))}>Stations</a>
      <a class="mgi-nav-link" href="/blog"${cur(isBlog)}>Blog</a>
    </nav>
    <button class="mgi-menu-btn" type="button" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="mgi-mobile-nav">
      ${svgIcon('menu', 'md')}
    </button>
  </div>
  <nav class="mgi-mobile-drawer" id="mgi-mobile-nav" aria-label="Mobile navigation">
    <a href="/"${cur(isHome)}>Home</a>
    <a href="/namo-bharat/"${cur(isNamo)}>Namo Bharat RRTS</a>
    <a href="/delhi-metro/"${cur(isDelhi)}>Delhi Metro (DMRC)</a>
    <a href="/bengaluru-metro/"${cur(isBlr)}>Bengaluru Metro (BMRCL)</a>
    <a href="/stations">All Stations</a>
    <a href="/blog"${cur(isBlog)}>Transit Blog</a>
  </nav>
</header>`;
}

const MENU_SCRIPT = `<script>
(function () {
  var btn = document.querySelector('.mgi-menu-btn');
  var drawer = document.getElementById('mgi-mobile-nav');
  if (btn && drawer) {
    btn.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
  }
})();
</script>`;

function lineClassFromName(name) {
  const s = (name || '').toLowerCase();
  if (s.includes('yellow')) return 'line--delhi-yellow';
  if (s.includes('pink')) return 'line--delhi-pink';
  if (s.includes('blue')) return 'line--delhi-blue';
  if (s.includes('meerut')) return 'line--meerut-green';
  if (s.includes('namo') || s.includes('rrts')) return 'line--rrts';
  if (s.includes('purple')) return 'line--blr-purple';
  if (s.includes('green')) return 'line--blr-green';
  if (s.includes('rapid') || s.includes('gurugram')) return 'line--gurugram-rapid';
  return 'line--rrts';
}

function lineClassFromHex(hex) {
  const h = (hex || '').toLowerCase();
  if (h.includes('c0392b')) return 'line--rrts';
  if (h.includes('27764a')) return 'line--meerut-green';
  if (h.includes('f5a623') || h.includes('1a2a6c')) return 'line--delhi-yellow';
  if (h.includes('ed91c9') || h.includes('d91b5c')) return 'line--delhi-pink';
  if (h.includes('7b1fa2') || h.includes('6c2e9d') || h.includes('6f2dbd')) return 'line--blr-purple';
  if (h.includes('2e7d32')) return 'line--blr-green';
  if (h.includes('f57f17')) return 'line--blr-yellow';
  if (h.includes('004b87')) return 'line--gurugram-rapid';
  return 'line--delhi-blue';
}

function replaceIconsAndEmojis(html) {
  // Replace Tabler <i class="ti ..."></i>
  html = html.replace(/<i\s+class=["']ti\s+([^"']+)["'][^>]*><\/i>/gi, (_, classes) => {
    const tokens = classes.trim().split(/\s+/);
    const ti = tokens.find(t => t.startsWith('ti-') && TI_ICON_MAP[t]);
    const id = ti ? TI_ICON_MAP[ti] : 'info';
    return svgIcon(id, 'sm');
  });

  // Replace known UI emojis with matching SVG icons
  const emojiMap = [
    ['🚇', () => svgIcon('train', 'sm')],
    ['🚄', () => svgIcon('train', 'sm')],
    ['🚈', () => svgIcon('train', 'sm')],
    ['🚅', () => svgIcon('train', 'sm')],
    ['♿', () => svgIcon('accessibility', 'sm')],
    ['🎫', () => svgIcon('ticket', 'sm')],
    ['🌅', () => svgIcon('clock', 'sm')],
    ['🚌', () => svgIcon('bus', 'sm')],
    ['☀️', () => svgIcon('clock', 'sm')],
    ['☀', () => svgIcon('clock', 'sm')],
    ['🌆', () => svgIcon('clock', 'sm')],
    ['🌙', () => svgIcon('clock', 'sm')],
    ['🌃', () => svgIcon('clock', 'sm')],
    ['🆘', () => svgIcon('phone', 'sm')],
    ['⇄', () => svgIcon('swap', 'sm')],
    ['📍', () => svgIcon('map-pin', 'sm')],
    ['🕐', () => svgIcon('clock', 'sm')],
    ['📰', () => svgIcon('info', 'sm')],
    ['🔄', () => svgIcon('interchange', 'sm')],
    ['🔍', () => svgIcon('search', 'sm')],
    ['📅', () => svgIcon('calendar', 'sm')]
  ];
  for (const [emo, fn] of emojiMap) {
    if (html.includes(emo)) html = html.split(emo).join(fn());
  }
  return html;
}

function cleanHead(html) {
  // Remove inline <style>...</style> blocks in head
  html = html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, (headBlock) => {
    let h = headBlock;
    h = h.replace(/<style\b[^>]*>[\s\S]*?<\/style>\s*/gi, '');
    h = h.replace(/<link[^>]+href=["']\/css\/styles\.css[^"']*["'][^>]*>\s*/gi, '');
    h = h.replace(/<link[^>]+href=["']\/css\/blog\.css[^"']*["'][^>]*>\s*/gi, '');
    h = h.replace(/<link[^>]+href=["']https:\/\/cdn\.jsdelivr\.net\/npm\/@tabler\/icons-webfont[^"']*["'][^>]*>\s*/gi, '');
    h = h.replace(/<link[^>]+href=["']https:\/\/fonts\.googleapis\.com\/css2[^"']*["'][^>]*>\s*/gi, '');
    h = h.replace(/<link[^>]+href=["']\/assets\/css\/main\.css[^"']*["'][^>]*>\s*/gi, '');
    h = h.replace(/<\/head>/i, '  <link rel="stylesheet" href="/assets/css/main.css"/>\n</head>');
    return h;
  });
  return html;
}

function unifyHeaderAndFooter(html, rel) {
  // Replace <header class="site-header">...</header> or <nav class="nav">...</nav>
  const headerHtml = buildHeader(rel);
  if (/<header\s+class=["']site-header["'][\s\S]*?<\/header>/i.test(html)) {
    html = html.replace(/<header\s+class=["']site-header["'][\s\S]*?<\/header>/i, headerHtml);
  } else if (/<nav\s+class=["']nav["'][\s\S]*?<\/nav>/i.test(html)) {
    html = html.replace(/<nav\s+class=["']nav["'][\s\S]*?<\/nav>/i, headerHtml);
  } else {
    html = html.replace(/<body[^>]*>/i, (m) => `${m}\n${headerHtml}`);
  }

  // Unify footer classes while keeping exact links and copy
  html = html.replace(/<footer\b[^>]*>([\s\S]*?)<\/footer>/i, (_, inner) => {
    let f = inner;
    // Fix nearby stations box if present
    f = f.replace(/<div\s+style=["'][^"']*border:1px solid rgba\(255,255,255[^"']*["']>/gi, '<div class="mgi-nearby-box">');
    f = f.replace(/<div\s+style=["'][^"']*font-weight:700[^"']*["']>(Nearby Stations)<\/div>/gi, '<div class="mgi-nearby-title">$1</div>');
    f = f.replace(/<p\s+style=["'][^"']*color:rgba\(255,255,255[^"']*["']>/gi, '<p class="mgi-nearby-sub">');
    f = f.replace(/<ul\s+class=["']blog-ul["']\s+style=["'][^"']*["']>/gi, '<ul class="mgi-list">');
    f = f.replace(/\s+style=["'][^"']*["']/gi, '');
    if (!f.includes('class="site-footer-inner"') && !f.includes('class="wrap"')) {
      f = `<div class="site-footer-inner">${f}</div>`;
    }
    return `<footer class="mgi-footer">${f}</footer>`;
  });

  // Ensure menu toggle script is present once
  if (!html.includes('mgi-mobile-nav') || !html.includes("querySelector('.mgi-menu-btn')")) {
    html = html.replace(/<\/body>/i, `${MENU_SCRIPT}\n</body>`);
  }
  return html;
}

function fixGlobalSearchAndWrap(html) {
  // Fix premature </div> closing <div class="wrap"> before ROUTE_NEIGHBOR_LINKS / MGI_ROAD_COMPARE / global-search-section
  html = html.replace(
    /<\/div>[ \t\r\n]+(<!--\s*(?:ROUTE_NEIGHBOR_LINKS_START|MGI_ROAD_COMPARE_START)\s*-->|<section\s+id=["']global-search-section["'])/,
    '\n$1'
  );
  // Ensure <div class="wrap"> is closed right before </main> if we removed its premature closing </div>
  // Check by counting <div class="wrap" vs closing before </main>
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  if (mainMatch) {
    const mainInner = mainMatch[1];
    if (/^\s*<div\s+class=["']wrap["']/i.test(mainInner)) {
      const trimmedEnd = mainInner.trimEnd();
      if (!trimmedEnd.endsWith('</div>')) {
        html = html.replace(/<\/main>/i, '</div>\n</main>');
      } else {
        // Also verify if </section> or </p> sits outside .wrap — count div balance inside main
        const opens = (mainInner.match(/<div\b/gi) || []).length;
        const closes = (mainInner.match(/<\/div>/gi) || []).length;
        if (opens > closes) {
          html = html.replace(/<\/main>/i, '</div>\n</main>');
        }
      }
    }
  }

  // Replace #global-swap-btn inline svg with sprite svg
  html = html.replace(
    /(<button[^>]+id=["']global-swap-btn["'][^>]*>)[\s\S]*?(<\/button>)/gi,
    `$1${svgIcon('swap', 'sm')}$2`
  );
  return html;
}

function migrateIndexHtml(html) {
  html = html.replace(/<div class="sys-card" style="--accent:#0b63ce">/g, '<div class="sys-card mgi-card--corridor line--rrts">');
  html = html.replace(/<div class="sys-card" style="--accent:#cf1f2f">/g, '<div class="sys-card mgi-card--corridor line--delhi-pink">');
  html = html.replace(/<div class="sys-card" style="--accent:#6f2dbd">/g, '<div class="sys-card mgi-card--corridor line--blr-purple">');
  return html;
}

function migrateDelhiStation(html) {
  html = html.replace(/<div class="pr-grid" style="[^"]*">/g, '<div class="pr-grid line--delhi-blue">');
  html = html.replace(/<a ([^>]*)class="pr-card" style="[^"]*"/g, '<a $1class="pr-card line--delhi-blue"');
  html = html.replace(/<section style="margin-bottom:\d+px">/g, '<section class="mgi-section">');
  return html;
}

function migrateDelhiRoute(html) {
  // Keep #route-result visible via class
  html = html.replace(/<div id="route-result" style="display:block">/g, '<div id="route-result" class="is-open">');
  // Metric cards
  html = html.replace(/<div class="mgi-metric-grid" style="[^"]*">/g, '<div class="mgi-metric-grid">');
  html = html.replace(/<div class="mgi-metric-card" style="[^"]*">/g, '<div class="mgi-metric-card">');
  html = html.replace(/<div style="font-size:\.75rem;color:var\(--muted\);text-transform:uppercase;letter-spacing:\.06em;margin-bottom:4px">/g, '<div class="mgi-metric-lbl">');
  html = html.replace(/<div style="font-size:1rem;font-weight:700;color:var\(--text\)">/g, '<div class="mgi-metric-val">');

  // Sequence box
  html = html.replace(/<section class="mgi-route-sequence-box" style="[^"]*">/g, '<section class="mgi-route-sequence-box">');
  html = html.replace(/<div style="font-size:1rem;font-weight:800;color:#1a2a6c;margin-bottom:10px">/g, '<div class="mgi-seq-title">');
  html = html.replace(/<div style="font-size:\.84rem;color:var\(--muted\);margin-bottom:12px">/g, '<div class="mgi-seq-sub">');
  html = html.replace(/<div style="position:relative;padding-left:14px;border-left:3px solid #1a2a6c;margin-bottom:14px">/g, '<div class="mgi-seq-track line--delhi-blue">');
  html = html.replace(/<div style="display:flex;gap:10px;align-items:flex-start;position:relative;padding:8px 0"><span style="margin-top:4px;width:11px;height:11px;border-radius:50%;background:([^;]+);display:inline-block;flex-shrink:0"><\/span><div style="display:flex;flex-direction:column;gap:4px"><span style="font-weight:600">([^<]+)<\/span><span style="font-size:\.78rem;color:var\(--muted\)">([^<]+)<\/span>/g,
    (_, bg, stn, line) => {
      const lc = lineClassFromName(line) || lineClassFromHex(bg);
      return `<div class="mgi-seq-item ${lc}"><span class="mgi-seq-dot"></span><div class="mgi-seq-body"><span class="mgi-seq-name">${stn}</span><span class="mgi-seq-line">${line}</span>`;
    });
  html = html.replace(/<span style="font-size:\.75rem;color:#C84B31;font-weight:700">/g, '<span class="mgi-seq-xchange">');
  html = html.replace(/<span style="font-size:\.75rem;background:#eef2ff;color:#1a2a6c;padding:3px 8px;border-radius:999px;font-weight:700">/g, '<span class="mgi-badge mgi-badge--info">');
  html = html.replace(/<div style="font-size:\.88rem;font-weight:700;margin:8px 0">/g, '<div class="mgi-seq-title">');
  html = html.replace(/<div style="overflow-x:auto"><table style="[^"]*">/g, '<div class="mgi-scroll"><table class="mgi-tbl">');

  // Gate blocks & pills
  html = html.replace(/<div class="mgi-exit-card" style="[^"]*">/g, '<div class="mgi-gate-block">');
  html = html.replace(/<div style="font-weight:700;font-size:\.95rem;margin-bottom:10px">/g, '<div class="mgi-gate-title">');
  html = html.replace(/<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">/g, '<div class="mgi-pill-list">');
  html = html.replace(/<div style="display:flex;flex-wrap:wrap;gap:8px">/g, '<div class="mgi-pill-list">');
  html = html.replace(/<span style="background:#e8f0fe;[^"]*">/g, '<span class="mgi-badge mgi-badge--info">');
  html = html.replace(/<span style="background:#e6f9ed;[^"]*">/g, '<span class="mgi-badge mgi-badge--success">');
  html = html.replace(/<div style="font-size:\.85rem;color:var\(--muted\);margin-bottom:8px">/g, '<div class="mgi-landmarks">');

  // CTA box
  html = html.replace(/<div class="route-seo-box" style="margin-top:16px;border-left-color:#1a2a6c">/g, '<div class="route-seo-box mgi-cta-box">');
  html = html.replace(/<div class="route-seo-title" style="color:#1a2a6c">/g, '<div class="route-seo-title">');
  html = html.replace(/<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px">/g, '<div class="mgi-cta-actions">');
  html = html.replace(/<a href="https:\/\/www\.delhimetrorail\.com\/" rel="nofollow noopener" target="_blank"\s+style="display:inline-flex;[^"]*">/g,
    '<a href="https://www.delhimetrorail.com/" rel="nofollow noopener" target="_blank" class="mgi-btn mgi-btn--primary">');

  // Peak crowd cards & helpline
  html = html.replace(/<div class="mgi-peak-section" style="[^"]*">/g, '<div class="mgi-section">');
  html = html.replace(/<div style="font-weight:700;font-size:\.95rem;margin-bottom:12px">/g, '<div class="mgi-gate-title">');
  html = html.replace(/<div style="display:grid;grid-template-columns:repeat\(auto-fit,minmax\(130px,1fr\)\);gap:10px;margin-bottom:16px">/g, '<div class="mgi-crowd-grid">');
  html = html.replace(/<div style="background:#e6f9ed;border-radius:10px;padding:14px 12px;text-align:center">/g, '<div class="mgi-crowd-card mgi-crowd-card--low">');
  html = html.replace(/<div style="background:#fde8e8;border-radius:10px;padding:14px 12px;text-align:center">/g, '<div class="mgi-crowd-card mgi-crowd-card--high">');
  html = html.replace(/<div style="background:#fef9e7;border-radius:10px;padding:14px 12px;text-align:center">/g, '<div class="mgi-crowd-card mgi-crowd-card--moderate">');
  html = html.replace(/<div style="font-weight:700;font-size:\.87rem;margin:4px 0">/g, '<div class="mgi-crowd-head">');
  html = html.replace(/<div style="font-size:\.78rem;color:var\(--muted\)">/g, '<div class="mgi-crowd-hours">');
  html = html.replace(/<div style="font-size:\.82rem;font-weight:700;color:[^;]+;margin-top:4px">/g, '<div class="mgi-crowd-level">');
  html = html.replace(/<div style="background:#f0f4ff;border:1px solid #c7d4f5;border-radius:10px;padding:14px 16px;display:flex;align-items:center;gap:12px">/g, '<div class="mgi-helpline-box">');
  html = html.replace(/<div style="font-weight:700;font-size:\.9rem">/g, '<div class="mgi-helpline-title">');
  html = html.replace(/<div style="font-size:\.88rem;color:var\(--muted\)">/g, '<div class="mgi-helpline-desc">');

  // Road compare
  html = html.replace(/<section class="mgi-road-vs-metro" style="[^"]*">/g, '<section class="mgi-road-vs-metro mgi-cta-box">');
  html = html.replace(/<div style="font-size:1rem;font-weight:800;color:#1a2a6c;margin-bottom:8px">/g, '<div class="mgi-seq-title">');
  html = html.replace(/<div style="display:grid;grid-template-columns:repeat\(auto-fit,minmax\(180px,1fr\)\);gap:10px">/g, '<div class="mgi-road-grid">');
  html = html.replace(/<div style="background:#f8f9ff;border:1px solid #e8ebfb;border-radius:10px;padding:12px">/g, '<div class="mgi-road-box">');
  html = html.replace(/<div style="background:#fff7f4;border:1px solid #f3d8cf;border-radius:10px;padding:12px">/g, '<div class="mgi-road-box mgi-road-box--alt">');
  html = html.replace(/<div style="font-size:\.76rem;color:var\(--muted\);text-transform:uppercase;letter-spacing:\.05em">/g, '<div class="mgi-road-lbl">');
  html = html.replace(/<div style="font-weight:800;font-size:1\.05rem;color:#[^"]+">/g, '<div class="mgi-road-val">');

  // FAQ buttons & icon (prevent JS from wiping SVG with ＋/－)
  html = html.replace(/<section class="mgi-faq-wrap"([^>]*)style="[^"]*"/g, '<section class="mgi-faq-wrap"$1');
  html = html.replace(/<div style="font-weight:700;font-size:1\.05rem;margin-bottom:14px">/g, '<div class="mgi-gate-title">');
  html = html.replace(/<span class="mgi-faq-icon"[^>]*>＋<\/span>/g, `<span class="mgi-faq-icon">${svgIcon('chevron-down', 'sm')}</span>`);
  html = html.replace(/this\.querySelector\(['"]\.mgi-faq-icon['"]\)\.textContent=expanded\?'＋':'－';/g, '');
  return html;
}

function migrateRrtsRoute(html) {
  html = html.replace(/<div id="route-result" style="display:block">/g, '<div id="route-result" class="is-open">');
  // Map step rail colors
  html = html.replace(/<div class="rail-dot ([^"]+)" style="--dc:([^"]+)">/g, (_, cls, hex) => `<div class="rail-dot ${cls} ${lineClassFromHex(hex)}">`);
  html = html.replace(/<div class="rail-line" style="background:([^"]+)">/g, (_, hex) => `<div class="rail-line ${lineClassFromHex(hex)}">`);
  html = html.replace(/<span class="line-tag" style="[^"]*">([^<]+)<\/span>/g, (_, text) => `<span class="mgi-line-badge ${lineClassFromName(text)}">${text}</span>`);

  // Replace ti-chevron-down inside .mgi-faq-q
  html = html.replace(/<i class="ti ti-chevron-down mgi-chev"><\/i>/g, svgIcon('chevron-down', 'sm', 'mgi-chev'));

  // Essential read banner
  html = html.replace(
    /<div style="margin:36px 0;padding:24px;background:linear-gradient\(135deg,#fff,#fdf0ee\);[^"]*">/g,
    '<div class="mgi-essential-card">'
  );
  html = html.replace(/<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">/g, '<div class="mgi-essential-meta">');
  html = html.replace(/<span style="background:#c0392b;color:#fff;[^"]*">([^<]+)<\/span>/g, '<span class="mgi-badge mgi-badge--danger">$1</span>');
  html = html.replace(/<span style="font-size:12px;font-weight:700;color:#c0392b;[^"]*">([^<]+)<\/span>/g, '<span class="mgi-badge">$1</span>');
  html = html.replace(/<h3 style="margin:0 0 10px;[^"]*">/g, '<h3 class="mgi-essential-title">');
  html = html.replace(/<p style="margin:0;color:#5c4d3c;[^"]*">/g, '<p class="mgi-essential-copy">');
  return html;
}

function migrateBengaluruRoute(html) {
  html = html.replace(/<div class="meter"><i([^>]*)style="width:(\d+)%"([^>]*)><\/i><\/div>/g,
    '<div class="meter"><i$1class="mgi-w-$2"$3></i></div>');
  html = html.replace(/<div class="meter"><i class="hi" style="width:(\d+)%"><\/i><\/div>/g,
    '<div class="meter"><i class="hi mgi-w-$1"></i></div>');
  html = html.replace(/<div class="s([^"]*)" style="--line-color:([^"]+)">/g,
    (_, extra, hex) => `<div class="s${extra} ${lineClassFromHex(hex)}">`);
  return html;
}

function stripRemainingInlineStyles(html) {
  // Strip any remaining style="..." attributes from HTML tags (NOT inside <script>...</script>)
  const parts = html.split(/(<script\b[\s\S]*?<\/script>)/gi);
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      parts[i] = parts[i].replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
    }
  }
  return parts.join('');
}

function migrateFile(rel) {
  const full = path.join(ROOT, rel);
  let html = fs.readFileSync(full, 'utf8');

  html = cleanHead(html);
  html = unifyHeaderAndFooter(html, rel);
  html = fixGlobalSearchAndWrap(html);
  html = replaceIconsAndEmojis(html);

  if (rel === 'index.html') html = migrateIndexHtml(html);
  else if (rel.startsWith('delhi-metro/stations/')) html = migrateDelhiStation(html);
  else if (rel.startsWith('delhi-metro/routes/')) html = migrateDelhiRoute(html);
  else if (rel.startsWith('routes/')) html = migrateRrtsRoute(html);
  else if (rel.startsWith('bengaluru-metro/routes/')) html = migrateBengaluruRoute(html);

  html = stripRemainingInlineStyles(html);
  fs.writeFileSync(full, html, 'utf8');
}

const BATCHES = {
  a: ['index.html'],
  b: [
    'delhi-metro/stations/rajiv-chowk.html',
    'delhi-metro/stations/kashmere-gate.html',
    'delhi-metro/stations/new-delhi.html'
  ],
  c: [
    'delhi-metro/routes/adarsh-nagar-to-aiims.html',
    'delhi-metro/routes/botanical-garden-to-rajiv-chowk.html',
    'delhi-metro/routes/rajiv-chowk-to-kashmere-gate.html'
  ],
  d: [
    'routes/anand-vihar-to-duhai.html',
    'bengaluru-metro/routes/baiyappanahalli-to-indiranagar.html'
  ],
  e: [
    'blog/agra-metro-guide-2026-route-opening-status-fares-and-timings.html'
  ]
};

const arg = process.argv[2] || 'all';
const targets = arg === 'all'
  ? Object.values(BATCHES).flat()
  : (BATCHES[arg] || [arg]);

for (const rel of targets) {
  migrateFile(rel);
  console.log('Migrated:', rel);
}
