'use strict';
const $ = (id) => document.getElementById(id);
const HE_FONT = getComputedStyle(document.documentElement).getPropertyValue('--he').trim();

/* ---------- progress (localStorage) ---------- */
const STORE = 'aleph-bet-progress-v1';
let progress = {};
try { progress = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { progress = {}; }
const stat = (ch) => (progress[ch] ||= { n: 0, c: 0, wn: 0, wc: 0 });
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(progress)); } catch {} };
function record(ch, ok, writing) {
  const s = stat(ch);
  if (writing) { s.wn++; if (ok) s.wc++; } else { s.n++; if (ok) s.c++; }
  save();
}
// Weak/new letters are picked more often.
function pickWeighted(pool, avoid, writing) {
  const w = pool.map((l) => {
    if (l.ch === avoid && pool.length > 1) return 0;
    const s = stat(l.ch), n = writing ? s.wn : s.n, c = writing ? s.wc : s.c;
    return n === 0 ? 2.5 : 0.4 + 2.6 * (1 - c / n);
  });
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const byCh = Object.fromEntries(ALL.map((l) => [l.ch, l]));

/* ---------- tabs ---------- */
function show(view) {
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.view === view));
  document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== 'view-' + view));
  if (view === 'learn') renderChart();
  if (view === 'quiz' && !quiz.cur) nextQuestion();
  if (view === 'write') { if (!write.cur) nextWrite(); else resizePad(); }
  location.hash = view;
}
$('tabs').addEventListener('click', (e) => { if (e.target.dataset.view) show(e.target.dataset.view); });

/* ---------- learn ---------- */
let selected = 'א';
function renderChart() {
  const chart = $('chart');
  chart.innerHTML = '';
  for (const l of ALL) {
    const s = stat(l.ch), acc = s.n ? s.c / s.n : null;
    const b = document.createElement('button');
    b.className = 'cell' + (l.isFinal ? ' fin' : '') + (l.ch === selected ? ' sel' : '');
    b.lang = 'he';
    b.innerHTML = `${l.ch}<small>${l.name.replace('Final ', 'fin. ')}</small>`;
    if (acc !== null) b.style.background = `hsl(${Math.round(acc * 120)} 55% ${88 - 8 * (s.n > 4)}%)`;
    b.onclick = () => { selected = l.ch; renderChart(); };
    chart.appendChild(b);
  }
  const l = byCh[selected], s = stat(l.ch);
  const fin = l.final ? `<p>Final form: <span class="he" style="font-size:1.6rem">${l.final}</span></p>` : '';
  $('detail').innerHTML = `
    <div class="big" lang="he">${l.ch}</div>
    <h2>${l.name}</h2>
    <p>Sound: <b>${l.sound}</b></p>${fin}
    ${l.note ? `<p>${l.note}</p>` : ''}
    <p>${s.n ? `Identified ${s.c}/${s.n} correctly` : 'Not practised yet'}${s.wn ? ` · Writing ${s.wc}/${s.wn}` : ''}</p>`;
}

/* ---------- quiz ---------- */
const quiz = { cur: null, mode: 'l2n', answered: false, ok: 0, total: 0, streak: 0 };
const quizPool = () => ALL.filter((l) => $('quiz-final').checked || !l.isFinal);

function distractors(target, pool, k) {
  const near = CONFUSABLE.filter((g) => g.includes(target.ch)).flat().filter((c) => c !== target.ch);
  const out = [];
  for (const c of shuffle([...new Set(near)])) {
    const l = byCh[c];
    if (l && pool.includes(l) && out.length < 2) out.push(l);   // up to two look-alikes
  }
  for (const l of shuffle(pool.filter((x) => x !== target && !out.includes(x)))) { if (out.length < k) out.push(l); }
  return out;
}

function nextQuestion() {
  const pool = quizPool();
  const target = pickWeighted(pool, quiz.cur && quiz.cur.target.ch, false);
  const dir = quiz.mode === 'mix' ? (Math.random() < 0.5 ? 'l2n' : 'n2l') : quiz.mode;
  const opts = shuffle([target, ...distractors(target, pool, 3)]);
  quiz.cur = { target, dir, opts };
  quiz.answered = false;
  $('quiz-prompt').innerHTML = dir === 'l2n'
    ? `<span class="he" lang="he">${target.ch}</span>`
    : `<span>${target.name}</span>`;
  const box = $('quiz-options');
  box.innerHTML = '';
  opts.forEach((o, i) => {
    const b = document.createElement('button');
    if (dir === 'n2l') { b.className = 'he-opt'; b.lang = 'he'; b.textContent = o.ch; } else b.textContent = `${i + 1}. ${o.name}`;
    b.onclick = () => answer(o, b);
    box.appendChild(b);
  });
  $('quiz-feedback').textContent = '';
  $('quiz-next').hidden = true;
  updateQuizScore();
}

function answer(opt, btn) {
  if (quiz.answered) return;
  quiz.answered = true;
  const t = quiz.cur.target, ok = opt === t;
  record(t.ch, ok, false);
  quiz.total++; if (ok) { quiz.ok++; quiz.streak++; } else quiz.streak = 0;
  [...$('quiz-options').children].forEach((b, i) => {
    b.disabled = true;
    if (quiz.cur.opts[i] === t) b.classList.add('right');
  });
  if (!ok) btn.classList.add('wrong');
  $('quiz-feedback').innerHTML = (ok ? '✓ Correct! ' : '✗ ') +
    `<span class="he" lang="he">${t.ch}</span> is <b>${t.name}</b> (${t.sound})` + (t.note && !ok ? `<br><small>${t.note}</small>` : '');
  $('quiz-next').hidden = false;
  $('quiz-next').focus();
  updateQuizScore();
}
const updateQuizScore = () => ($('quiz-score').textContent = quiz.total ? `${quiz.ok}/${quiz.total} · streak ${quiz.streak}` : '');
$('quiz-next').onclick = nextQuestion;
$('quiz-mode').onchange = (e) => { quiz.mode = e.target.value; nextQuestion(); };
$('quiz-final').onchange = nextQuestion;

document.addEventListener('keydown', (e) => {
  if ($('view-quiz').hidden) return;
  if (e.key >= '1' && e.key <= '4' && !quiz.answered) {
    const b = $('quiz-options').children[+e.key - 1];
    if (b) b.click();
  } else if (e.key === 'Enter' && quiz.answered) nextQuestion();
});

/* ---------- write ---------- */
const write = { cur: null, strokes: [], drawing: false, checked: false, ok: 0, total: 0 };
const pad = $('pad'), ctx = pad.getContext('2d');
const writePool = () => ALL.filter((l) => $('write-final').checked || !l.isFinal);

function resizePad() {
  const r = pad.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  pad.width = Math.round(r.width * dpr); pad.height = Math.round(r.height * dpr);
  redraw();
}
function drawStrokes(c, size, strokes, color) {
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = size * 0.05;
  for (const s of strokes) {
    if (s.length === 1) { c.beginPath(); c.arc(s[0].x * size, s[0].y * size, c.lineWidth / 2, 0, 7); c.fill(); continue; }
    c.beginPath();
    s.forEach((p, i) => (i ? c.lineTo(p.x * size, p.y * size) : c.moveTo(p.x * size, p.y * size)));
    c.stroke();
  }
}
function redraw() {
  ctx.clearRect(0, 0, pad.width, pad.height);
  drawStrokes(ctx, pad.width, write.strokes, '#1f2430');
}
const pt = (e) => { const r = pad.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
pad.addEventListener('pointerdown', (e) => {
  if (write.checked) return;
  pad.setPointerCapture(e.pointerId);
  write.drawing = true;
  write.strokes.push([pt(e)]);
  redraw();
});
pad.addEventListener('pointermove', (e) => {
  if (!write.drawing) return;
  for (const ev of (e.getCoalescedEvents ? e.getCoalescedEvents() : [e])) write.strokes[write.strokes.length - 1].push(pt(ev));
  redraw();
});
['pointerup', 'pointercancel'].forEach((t) => pad.addEventListener(t, () => (write.drawing = false)));
window.addEventListener('resize', () => { if (!$('view-write').hidden) resizePad(); });

function nextWrite() {
  const l = pickWeighted(writePool(), write.cur && write.cur.ch, true);
  write.cur = l; write.strokes = []; write.checked = false;
  $('write-prompt').innerHTML = `Write <b>${l.name}</b> <small>(${l.sound})</small>`;
  $('guide').textContent = l.ch;
  $('w-result').hidden = true;
  $('w-check').disabled = false;
  resizePad();
  updateWriteScore();
}
const updateWriteScore = () => ($('write-score').textContent = write.total ? `${write.ok}/${write.total} looked good` : '');
$('w-undo').onclick = () => { if (!write.checked) { write.strokes.pop(); redraw(); } };
$('w-clear').onclick = () => { if (!write.checked) { write.strokes = []; redraw(); } else nextWriteSame(); };
function nextWriteSame() { const l = write.cur; write.cur = null; write.strokes = []; write.checked = false; write.cur = l; $('w-result').hidden = true; $('w-check').disabled = false; resizePad(); }
$('w-next').onclick = nextWrite;
$('w-next2').onclick = nextWrite;
$('write-final').onchange = nextWrite;
$('write-guide').onchange = (e) => $('guide').classList.toggle('off', !e.target.checked);

/* ---- shape comparison ---- */
const R = 256, G = 128;   // working resolution, comparison grid
function newCanvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function bbox(c) {
  const n = c.width, d = c.getContext('2d').getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 40) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
function toMask(c) {
  const s = newCanvas(G); s.getContext('2d').drawImage(c, 0, 0, G, G);
  const d = s.getContext('2d').getImageData(0, 0, G, G).data, m = new Uint8Array(G * G);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 60 ? 1 : 0;
  return m;
}
function dilate(m, r) {
  const tmp = new Uint8Array(m.length), out = new Uint8Array(m.length);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    let v = 0; for (let k = Math.max(0, x - r); k <= Math.min(G - 1, x + r) && !v; k++) v = m[y * G + k];
    tmp[y * G + x] = v;
  }
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    let v = 0; for (let k = Math.max(0, y - r); k <= Math.min(G - 1, y + r) && !v; k++) v = tmp[k * G + x];
    out[y * G + x] = v;
  }
  return out;
}
function compare() {
  const user = newCanvas(R);
  drawStrokes(user.getContext('2d'), R, write.strokes, '#000');
  const ref = newCanvas(R), rc = ref.getContext('2d');
  rc.fillStyle = '#000'; rc.textAlign = 'center'; rc.textBaseline = 'middle';
  rc.font = `${R * 0.62}px ${HE_FONT}`;
  rc.fillText(write.cur.ch, R / 2, R / 2);
  const rb = bbox(ref), ub = bbox(user);
  if (!rb || !ub) return null;
  // Align the drawing onto the model: centre it, and allow ±50% size slack before penalising.
  const s = Math.min(1.5, Math.max(1 / 1.5, Math.max(rb.w, rb.h) / Math.max(ub.w, ub.h)));
  const al = newCanvas(R), ac = al.getContext('2d');
  ac.translate(rb.cx, rb.cy); ac.scale(s, s); ac.translate(-ub.cx, -ub.cy); ac.drawImage(user, 0, 0);
  const um = toMask(al), rm = toMask(ref), ud = dilate(um, 7), rd = dilate(rm, 7);
  let u = 0, uOk = 0, r = 0, rOk = 0;
  for (let i = 0; i < um.length; i++) {
    if (um[i]) { u++; uOk += rd[i]; }
    if (rm[i]) { r++; rOk += ud[i]; }
  }
  const p = uOk / u, q = rOk / r, f = p + q ? (2 * p * q) / (p + q) : 0;
  return { f, um, rm };
}
function paintCompare(um, rm) {
  const c = $('cmp').getContext('2d'), img = c.createImageData(G, G);
  for (let i = 0; i < um.length; i++) {
    const [r, g, b] = um[i] && rm[i] ? [47, 133, 90] : um[i] ? [43, 111, 212] : rm[i] ? [224, 122, 47] : [255, 255, 255];
    img.data.set([r, g, b, 255], i * 4);
  }
  c.putImageData(img, 0, 0);
}
$('w-check').onclick = () => {
  if (!write.strokes.length) { $('w-msg').textContent = ''; alert('Draw the letter first.'); return; }
  const res = compare();
  if (!res) return;
  write.checked = true; $('w-check').disabled = true;
  const good = res.f >= 0.6, pct = Math.round(res.f * 100);
  record(write.cur.ch, good, true);
  write.total++; if (good) write.ok++;
  paintCompare(res.um, res.rm);
  $('w-msg').textContent = (res.f >= 0.75 ? '★ Excellent! ' : good ? '✓ Good. ' : res.f >= 0.45 ? '~ Close — try again. ' : '✗ Not quite. ') + `Match ${pct}%`;
  $('w-result').hidden = false;
  updateWriteScore();
};

/* ---------- reset / init ---------- */
$('reset').onclick = () => { if (confirm('Erase all saved progress?')) { progress = {}; save(); renderChart(); quiz.ok = quiz.total = quiz.streak = 0; write.ok = write.total = 0; updateQuizScore(); updateWriteScore(); } };
const start = location.hash.slice(1);
show(['learn', 'quiz', 'write'].includes(start) ? start : 'learn');
