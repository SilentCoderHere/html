document.querySelector('.toran').innerHTML = '<i></i>'.repeat(Math.ceil(innerWidth / 24));

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const toDate = s => new Date(s + 'T00:00:00');
const fmt = (d, o) => d.toLocaleDateString('en-IN', o);

try {
  const { allFestivals } = await import('https://esm.sh/@aryanjsx/indian-festivals@1.0.1');
  const today = iso(new Date());
  const items = allFestivals
    .flatMap(f => Object.values(f.dates || {}).map(date => ({ f, date: String(date).slice(0, 10) })))
    .filter(x => !isNaN(toDate(x.date)))
    .sort((a, b) => a.date.localeCompare(b.date));
  const away = d => Math.round((toDate(d) - toDate(today)) / 864e5);
  const rel = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 0 ? `In ${n} days` : `${-n} days ago`;
  const addOptions = (id, values) => values.forEach(v => $(id).add(new Option(v, v)));
  addOptions('religion', [...new Set(items.map(x => x.f.religion))].sort());
  let view = 'upcoming';

  function render() {
    const q = $('q').value.trim().toLowerCase(), r = $('religion').value;
    const from = $('from').value, to = $('to').value;
    $('range').classList.toggle('on', view === 'range');
    if (view === 'range' && from && to && from > to) {
      $('count').textContent = 'The "From" date is after the "To" date. Swap them to see results.';
      $('list').innerHTML = '';
      return;
    }
    const found = items.filter(({ f, date }) =>
      (!r || f.religion === r) &&
      (!q || [f.name, ...(f.alternateNames || [])].join(' ').toLowerCase().includes(q)) &&
      (view !== 'upcoming' || date >= today) && (view !== 'past' || date < today) &&
      (view !== 'range' || ((!from || date >= from) && (!to || date <= to))));
    if (view === 'past') found.reverse();
    $('count').textContent = found.length ? `${found.length} festival dates` : 'No festivals match. Try another date range or search.';
    $('list').innerHTML = found.map(({ f, date }, i) => {
      const d = toDate(date);
      return `<article class="festival-card ${date < today ? 'past' : ''}" style="animation-delay:${Math.min(i, 8) * 50}ms">
        <div class="card-body">
          <div class="date-col">
            <div class="day">${d.getDate()}</div>
            <small>${fmt(d, { month: 'short' })}<br>${d.getFullYear()}</small>
          </div>
          <div class="info">
            <h2 class="festival-name">${esc(f.name)}</h2>
            <span class="badge">${esc(f.religion)}</span> <small>${rel(away(date))}</small>
            <details class="about">
              <summary>About this festival</summary>
              <p>${esc(f.description || 'No description available.')}</p>
            </details>
          </div>
        </div>
      </article>`;
    }).join('');
  }

  function renderNext() {
    const r = $('religion').value, hero = $('next');
    const next = items.find(x => x.date >= today && (!r || x.f.religion === r));
    hero.innerHTML = next
      ? `<div class="flame"></div>
         <div class="hero-label">Next ${r ? esc(r) + ' ' : ''}festival</div>
         <b>${rel(away(next.date))}</b>
         <h2>${esc(next.f.name)}</h2>
         <div class="hero-date">${fmt(toDate(next.date), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>`
      : 'No upcoming dates for this selection.';
    hero.style.animation = 'none';
    hero.offsetWidth;
    hero.style.animation = '';
  }

  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => {
    view = b.dataset.view;
    document.querySelectorAll('[data-view]').forEach(x => x.setAttribute('aria-pressed', x === b));
    render();
  });
  ['q', 'from', 'to'].forEach(id => $(id).oninput = render);
  $('religion').onchange = () => { renderNext(); render(); };
  renderNext();
  render();
} catch (e) {
  console.error(e);
  $('next').textContent = 'Festival data could not load. Check your internet connection and reload.';
}