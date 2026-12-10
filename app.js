/* CENTR — shared behaviour (menu, carousels, copy, brief → WhatsApp, logistics estimator) */
{
const WA = '33775758121';

/* mobile menu */
const menuBtn = document.getElementById('menu-btn'), menu = document.getElementById('mobile-menu');
if (menuBtn && menu) {
  menuBtn.addEventListener('click', () => {
    const open = menu.hidden; menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', false); }));
}

/* carousel dots */
document.querySelectorAll('.dots[data-for]').forEach(dots => {
  const rail = document.getElementById(dots.dataset.for); if (!rail) return;
  const n = rail.children.length; dots.innerHTML = '<i></i>'.repeat(n);
  const upd = () => {
    const w = rail.children[0] ? rail.children[0].getBoundingClientRect().width : 1;
    const i = Math.min(n - 1, Math.round(rail.scrollLeft / (w + 10)));
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i));
  };
  rail.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); upd();
});

/* copy buttons */
function selectText(el) { if (!el) return; const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
document.querySelectorAll('.copy[data-copy]').forEach(btn => btn.addEventListener('click', () => {
  const v = btn.dataset.copy, el = btn.previousElementSibling, label = btn.textContent;
  const done = () => { btn.textContent = 'Copié'; setTimeout(() => btn.textContent = label, 1600); };
  try { navigator.clipboard.writeText(v).then(done).catch(() => selectText(el)); } catch (e) { selectText(el); }
}));

/* brief forms → prefilled WhatsApp message */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
document.querySelectorAll('form[data-brief]').forEach(form => {
  const out = form.querySelector('.form-out');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.querySelector('[name="nom"]');
    if (name && !name.value.trim()) { out.textContent = 'Indiquez votre nom et votre société pour préparer la demande.'; name.focus(); return; }
    const lines = [`Bonjour CENTR,`, ``, `Demande : ${form.dataset.brief}`];
    form.querySelectorAll('.chips').forEach(c => {
      const v = [...c.querySelectorAll('input:checked')].map(i => i.value);
      if (v.length) lines.push(`${c.dataset.k || 'Besoin'} : ${v.join(', ')}`);
    });
    form.querySelectorAll('[data-k]').forEach(f => { if (f.value.trim()) lines.push(`${f.dataset.k} : ${f.value.trim()}`); });
    const txt = lines.join('\n');
    const url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(txt);
    out.innerHTML = 'Demande prête. <a href="' + esc(url) + '" target="_blank" rel="noopener">Envoyer sur WhatsApp →</a> ou <button type="button" class="copy" id="copy-brief-' + form.id + '">Copier le texte</button> pour l’envoyer à contact@centrsupply.com.';
    const cb = out.querySelector('button');
    cb.addEventListener('click', () => {
      try { navigator.clipboard.writeText(txt).then(() => cb.textContent = 'Copié').catch(() => {}); } catch (e) {}
    });
  });
});

/* preselect subject on contact page from #hash */
const subj = document.getElementById('c-sujet');
if (subj) {
  const map = { logistique: 'Logistique', 'import-export': 'Import-export', catalogue: 'Catalogue pro', autre: 'Autre' };
  const apply = () => { const h = location.hash.replace('#', ''); if (map[h]) { subj.value = map[h]; subj.dispatchEvent(new Event('change')); } };
  apply(); window.addEventListener('hashchange', apply);
}

/* theme toggle */
const tb = document.getElementById('theme-btn');
if (tb) tb.addEventListener('click', () => {
  const root = document.documentElement;
  const cur = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('centr-theme', next); } catch (e) {}
});

/* live order feed (home) */
const feed = document.getElementById('feed');
if (feed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const pool = [
    ['#2483 · Shopify', '3 articles · Mondial Relay', 'Expédiée'],
    ['#2484 · TikTok Shop', '1 article · Colis Privé', 'En prépa'],
    ['Arrivage · 14 cartons', 'Compté · photo envoyée', 'En stock'],
    ['#2485 · WooCommerce', '2 articles · Chronopost', 'Expédiée'],
    ['Retour #319', 'Contrôlé · revendable', 'Remis en stock'],
    ['#2486 · Shopify', 'Coffret cadeau · kitting', 'En prépa'],
    ['Palette B2B · Lyon', '12 cartons · filmée', 'Partie']
  ];
  let i = 0, n = 48;
  setInterval(() => {
    const [t, s2, st] = pool[i++ % pool.length];
    const el = document.createElement('div');
    el.className = 'ord new';
    el.innerHTML = '<b></b><span class="st"></span><small></small>';
    el.querySelector('b').textContent = t; el.querySelector('.st').textContent = st; el.querySelector('small').textContent = s2;
    feed.prepend(el);
    while (feed.children.length > 4) feed.lastElementChild.remove();
    const c = document.getElementById('feed-n'); if (c) c.textContent = (++n) + ' commandes';
  }, 2600);
}

/* transport evaluation summary */
const trf = document.getElementById('f-tr');
if (trf) {
  const g = id => document.getElementById(id);
  const chk = k => [...trf.querySelectorAll(`.chips[data-k="${k}"] input:checked`)].map(i => i.value);
  const upd = () => {
    const pal = +g('tr-pal').value || 0, colis = +g('tr-colis').value || 0, w = g('tr-w').selectedIndex;
    const cons = chk('Contraintes'), need = chk('Type de besoin');
    let veh = 'Véhicule léger, petits colis';
    if (pal >= 4 || w === 3) veh = 'Porteur avec hayon';
    else if (pal >= 1 || w === 2) veh = 'Utilitaire 12 à 20 m³';
    else if (colis > 15 || w === 1) veh = 'Utilitaire léger';
    if (cons.includes('Hayon nécessaire') && !/hayon/.test(veh)) veh += ' + hayon';
    g('s-veh').textContent = veh; g('tr-prof').value = veh;
    g('s-need').textContent = need.join(', ') || 'À préciser';
    const a = g('tr-from').value.trim(), b = g('tr-to').value.trim();
    g('s-route').textContent = a || b ? `${a || '?'} → ${b || '?'}` : 'À préciser';
    g('s-freq').textContent = g('tr-freq').value;
    const vol = []; if (colis) vol.push(colis + ' colis'); if (pal) vol.push(pal + ' palette' + (pal > 1 ? 's' : '')); vol.push(g('tr-w').value.toLowerCase());
    g('s-vol').textContent = colis || pal ? vol.join(' · ') : g('tr-w').value;
    g('s-cons').textContent = cons.join(', ') || 'Aucune';
  };
  trf.addEventListener('input', upd); trf.addEventListener('change', upd); upd();
}

/* globe: Normandie → the world */
document.querySelectorAll('canvas.globe').forEach(cv => {
  const ctx = cv.getContext('2d'); if (!ctx) return;
  const D = Math.PI / 180, HOME = [49.19, -0.31];
  const CITIES = [[31.2,121.5],[22.5,114.1],[41.0,29.0],[25.2,55.3],[33.6,-7.6],[40.7,-74.0],[-23.5,-46.6],[6.5,3.4],[19.1,72.9],[1.35,103.8],[35.7,139.7],[-33.9,151.2],[45.5,-73.6],[34.0,-118.2],[52.5,13.4],[40.4,-3.7],[-26.2,28.0],[19.4,-99.1]];
  const N = 1100, pts = [];
  for (let i = 0; i < N; i++) { const y = 1 - (i + .5) * 2 / N, r = Math.sqrt(1 - y * y), th = i * 2.39996; pts.push([Math.asin(y) / D, Math.atan2(Math.sin(th) * r, Math.cos(th) * r) / D]); }
  const slerp = (a, b, t) => {
    const la1 = a[0] * D, lo1 = a[1] * D, la2 = b[0] * D, lo2 = b[1] * D;
    const v1 = [Math.cos(la1) * Math.cos(lo1), Math.cos(la1) * Math.sin(lo1), Math.sin(la1)], v2 = [Math.cos(la2) * Math.cos(lo2), Math.cos(la2) * Math.sin(lo2), Math.sin(la2)];
    const dot = Math.min(1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]), om = Math.acos(dot) || 1e-6;
    const k1 = Math.sin((1 - t) * om) / Math.sin(om), k2 = Math.sin(t * om) / Math.sin(om);
    const v = [k1 * v1[0] + k2 * v2[0], k1 * v1[1] + k2 * v2[1], k1 * v1[2] + k2 * v2[2]];
    return [Math.atan2(v[2], Math.hypot(v[0], v[1])) / D, Math.atan2(v[1], v[0]) / D];
  };
  const arcs = CITIES.map(c => Array.from({ length: 49 }, (_, i) => slerp(HOME, c, i / 48)));
  let W = 0, H = 0, dpr = 1, rot = -20;
  const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; };
  const ro = new ResizeObserver(() => { size(); draw(performance.now()); }); ro.observe(cv);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const proj = (lat, lon, R, cx, cy, lift) => {
    const p = lat * D, l = (lon - rot) * D, t = 28 * D;
    const cosc = Math.sin(t) * Math.sin(p) + Math.cos(t) * Math.cos(p) * Math.cos(l);
    const k = R * (lift || 1);
    return [cx + k * Math.cos(p) * Math.sin(l), cy - k * (Math.cos(t) * Math.sin(p) - Math.sin(t) * Math.cos(p) * Math.cos(l)), cosc];
  };
  function draw(now) {
    if (!W) return;
    const cs = getComputedStyle(cv), ink = cs.getPropertyValue('--ink').trim() || '#0E1410', lime = cs.getPropertyValue('--lime').trim() || '#D7FF3B', acc = cs.getPropertyValue('--accent').trim() || lime;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const R = Math.min(W, H) * .42, cx = W / 2, cy = H / 2;
    const g = ctx.createRadialGradient(cx - R * .3, cy - R * .4, R * .1, cx, cy, R);
    g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(0,0,0,.06)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.strokeStyle = ink; ctx.globalAlpha = .12; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    for (const [la, lo] of pts) { const [x, y, c] = proj(la, lo, R, cx, cy); if (c > 0) { ctx.globalAlpha = .08 + c * .28; ctx.fillRect(x - .9, y - .9, 1.8, 1.8); } }
    ctx.globalAlpha = 1;
    const t = (now / 2600) % 1;
    arcs.forEach((a, ai) => {
      ctx.beginPath(); let on = false;
      a.forEach(([la, lo], i) => { const lift = 1 + .16 * Math.sin(Math.PI * i / 48); const [x, y, c] = proj(la, lo, R, cx, cy, lift); if (c > -.05) { on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } else on = false; });
      ctx.strokeStyle = acc; ctx.globalAlpha = .55; ctx.lineWidth = 1.4; ctx.stroke(); ctx.globalAlpha = 1;
      const k = (t + ai / arcs.length) % 1, idx = Math.floor(k * 48), [la, lo] = a[idx];
      const [x, y, c] = proj(la, lo, R, cx, cy, 1 + .16 * Math.sin(Math.PI * idx / 48));
      if (c > 0) { ctx.fillStyle = lime; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); }
      const e = a[48], [ex, ey, ec] = proj(e[0], e[1], R, cx, cy);
      if (ec > 0) { ctx.fillStyle = ink; ctx.globalAlpha = .75; ctx.beginPath(); ctx.arc(ex, ey, 2.4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    });
    const [hx, hy, hc] = proj(HOME[0], HOME[1], R, cx, cy);
    if (hc > 0) {
      const pulse = (now / 1400) % 1;
      ctx.strokeStyle = lime; ctx.globalAlpha = 1 - pulse; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 5 + pulse * 16, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = lime; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  size();
  if (still) { rot = 10; draw(0); }
  else { const loop = now => { rot = -35 + Math.sin(now / 9000) * 70; draw(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
});

/* gallery arrows */
document.querySelectorAll('[data-gal]').forEach(b => b.addEventListener('click', () => {
  const g = document.getElementById(b.dataset.gal); if (!g) return;
  const w = g.children[0] ? g.children[0].getBoundingClientRect().width + 20 : 300;
  g.scrollBy({ left: w * (+b.dataset.dir), behavior: 'smooth' });
}));

/* tabs (quote module) */
document.querySelectorAll('[role="tablist"]').forEach(list => {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const show = t => tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on; });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; show(n); n.focus(); } });
  });
});

const fmt = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const $ = id => document.getElementById(id);

/* quick estimate (home) */
if ($('q-orders')) {
  const q = () => { const o = +$('q-orders').value; $('q-out').textContent = o.toLocaleString('fr-FR'); const t = o * (0.79 + 0.30); $('q-total').textContent = fmt(t); $('q-per').textContent = 'par mois · soit ' + fmt(0.79 + 0.30) + ' / commande'; };
  $('q-orders').addEventListener('input', q); q();
}

/* logistics estimator */
const calc = $('calc');
if (calc) {
  const P = { prep: 0.79, item: 0.10, pack: 0.30, ret: 2, pal: 14, bac: 2, rec: 0.50 };
  const num = (id, max) => Math.min(max, Math.max(0, +$(id).value || 0));
  const run = () => {
    const o = num('k-orders', 100000), it = num('k-items', 20), r = num('k-returns', 100), pal = num('k-pal', 500), bac = num('k-bacs', 500), ct = num('k-cartons', 10000);
    const own = $('k-pack').checked;
    $('v-orders').textContent = o.toLocaleString('fr-FR'); $('v-items').textContent = it; $('v-returns').textContent = r + ' %';
    const rows = [
      ['Préparation', o * P.prep],
      ['Articles en plus', o * Math.max(0, it - 3) * P.item],
      ['Emballage', own ? 0 : o * P.pack],
      ['Retours', Math.round(o * r / 100) * P.ret],
      ['Stockage', pal * P.pal + bac * P.bac],
      ['Réception', ct * P.rec]
    ];
    const tot = rows.reduce((s, x) => s + x[1], 0);
    $('c-total').textContent = fmt(tot);
    $('c-per').textContent = o ? 'soit ' + fmt(tot / o) + ' par commande' : '—';
    $('c-hours').textContent = o ? Math.round(o * 3 / 60) + ' h' : '0 h';
    $('c-rows').innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${fmt(v)}</b></div>`).join('');
  };
  calc.addEventListener('input', run); run();
}
}
