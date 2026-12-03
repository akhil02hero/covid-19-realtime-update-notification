const API = 'https://disease.sh/v3/covid-19';
const REFRESH_MS = 5 * 60 * 1000;
const $ = id => document.getElementById(id);
const fmt = n => (n ?? 0).toLocaleString();
let days = 30, countries = [];

const sel = () => localStorage.getItem('country') || 'all';
async function get(path) {
  const r = await fetch(API + path);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

function renderCards(d) {
  const items = [
    ['Total cases', d.cases, d.todayCases],
    ['Active', d.active],
    ['Recovered', d.recovered, d.todayRecovered],
    ['Deaths', d.deaths, d.todayDeaths],
    ['Tests', d.tests],
  ];
  $('cards').innerHTML = items.map(([l, v, t]) =>
    `<div class="card"><div class="l">${l}</div><div class="v">${fmt(v)}</div>` +
    `<div class="d">${t ? '+' + fmt(t) + ' today' : '&nbsp;'}</div></div>`).join('');
}

function renderChart(series) {
  const el = $('chart');
  if (!series.length) { el.textContent = 'No history available.'; return; }
  const max = Math.max(...series, 1), w = 600, h = 160, bw = w / series.length;
  const bars = series.map((v, i) => {
    const bh = (v / max) * h;
    return `<rect x="${i * bw + 1}" y="${h - bh}" width="${Math.max(bw - 2, 1)}" height="${bh}" rx="2" fill="var(--ac)"><title>${fmt(v)}</title></rect>`;
  }).join('');
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img">${bars}</svg>`;
}

async function loadHistory(c) {
  try {
    const data = await get(`/historical/${c === 'all' ? 'all' : encodeURIComponent(c)}?lastdays=${days + 1}`);
    const cases = Object.values(data.timeline ? data.timeline.cases : data.cases || {});
    renderChart(cases.slice(1).map((v, i) => Math.max(v - cases[i], 0)));
  } catch { renderChart([]); }
}

function notifyChange(name, d) {
  const key = 'last:' + name, prev = JSON.parse(localStorage.getItem(key) || 'null');
  localStorage.setItem(key, JSON.stringify({ cases: d.cases, deaths: d.deaths }));
  if (!prev || Notification.permission !== 'granted') return;
  if (d.cases === prev.cases && d.deaths === prev.deaths) return;
  const body = `Cases: ${fmt(d.cases)} (${d.cases - prev.cases >= 0 ? '+' : ''}${fmt(d.cases - prev.cases)})\nDeaths: ${fmt(d.deaths)} (${d.deaths - prev.deaths >= 0 ? '+' : ''}${fmt(d.deaths - prev.deaths)})`;
  const opts = { body, icon: 'icon.svg', tag: 'covid-' + name };
  navigator.serviceWorker?.ready.then(r => r.showNotification(`COVID-19 update: ${name}`, opts))
    .catch(() => new Notification(`COVID-19 update: ${name}`, opts));
}

async function refresh() {
  const c = sel();
  try {
    const d = await get(c === 'all' ? '/all' : `/countries/${encodeURIComponent(c)}`);
    renderCards(d);
    $('status').textContent = `${c === 'all' ? 'Worldwide' : c} · updated ${new Date(d.updated).toLocaleString()} · checked ${new Date().toLocaleTimeString()}`;
    notifyChange(c === 'all' ? 'Worldwide' : c, d);
  } catch {
    $('status').textContent = 'Could not load data. Check your connection; will retry automatically.';
  }
  loadHistory(c);
}

function renderTop() {
  const top = [...countries].sort((a, b) => b.cases - a.cases).slice(0, 10);
  $('top').innerHTML = top.map(c =>
    `<div class="row" data-c="${c.country}"><span>${c.country}</span><span>${fmt(c.cases)}</span></div>`).join('');
}

function setCountry(c) {
  localStorage.setItem('country', c);
  $('country').value = c;
  refresh();
}

function updateNotifyBtn() {
  const b = $('notify');
  if (!('Notification' in window)) { b.hidden = true; return; }
  b.textContent = Notification.permission === 'granted' ? '🔔 Notifications on' : '🔔 Enable notifications';
  b.disabled = Notification.permission === 'denied';
  if (b.disabled) b.title = 'Blocked in browser settings';
}

(async function init() {
  $('country').addEventListener('change', e => setCountry(e.target.value));
  $('top').addEventListener('click', e => { const r = e.target.closest('.row'); if (r) setCountry(r.dataset.c); });
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.seg button').forEach(x => x.classList.remove('on'));
    b.classList.add('on'); days = +b.dataset.days; loadHistory(sel());
  }));
  $('notify').addEventListener('click', async () => { await Notification.requestPermission(); updateNotifyBtn(); refresh(); });
  updateNotifyBtn();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  try {
    countries = await get('/countries');
    $('country').insertAdjacentHTML('beforeend', countries.map(c => c.country).sort()
      .map(n => `<option>${n}</option>`).join(''));
    $('country').value = sel();
    renderTop();
  } catch {}
  refresh();
  setInterval(refresh, REFRESH_MS);
})();
