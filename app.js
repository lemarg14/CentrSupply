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
    const needs = [...form.querySelectorAll('.chips input:checked')].map(i => i.value);
    if (needs.length) lines.push(`Besoin : ${needs.join(', ')}`);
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
