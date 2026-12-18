// Small helpers shared by every screen: building elements, saved progress, toasts, sounds and dates.
export const $ = s => document.querySelector(s);

export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v; // only ever used with the app's own text
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false).map(k => typeof k === 'number' ? String(k) : k));
  return e;
}

// Lets lesson text use **bold** and line breaks without writing HTML.
export function rich(text) {
  const out = h('div', { class: 'rich' });
  for (const para of String(text).split(/\n\n+/)) {
    const p = h('p');
    String(para).split(/(\*\*[^*]+\*\*)/).forEach(part => {
      if (part.startsWith('**') && part.endsWith('**')) p.append(h('b', {}, part.slice(2, -2)));
      else part.split('\n').forEach((line, i) => { if (i) p.append(h('br')); p.append(line); });
    });
    out.append(p);
  }
  return out;
}

const KEY = 'chessclimb';
const DEFAULT_OPTS = {
  sound: true, coords: true, theme: 'brown', animation: true, warnBlunders: true, showThreats: false,
  dailyMinutes: 20, reviewDepth: 13, autoQueen: false,
};
export const store = {
  data: (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })(),
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); }
    catch (e) { // storage full: drop the oldest saved games, which are the largest part
      if (this.data.games && this.data.games.length > 20) { this.data.games = this.data.games.slice(-20); localStorage.setItem(KEY, JSON.stringify(this.data)); }
    }
  },
};
const d = store.data;
d.v ||= 1;
d.xp ||= 0;
d.days ||= {};        // day -> {xp, min, puzzles, lessons, games, reviews}
d.lessons ||= {};     // lesson id -> {stars, at}
d.puzzle ||= { rating: 800, n: 0, recent: [], themes: {}, streakBest: 0 };
d.srs ||= {};         // card id -> card (mistakes from games, missed puzzles, opening lines)
d.games ||= [];
d.bots ||= {};
d.play ||= { rating: 600, n: 0 };
d.openings ||= {};
d.endgames ||= {};
d.time ||= { lesson: 0, puzzle: 0, play: 0, review: 0, opening: 0, endgame: 0 };
d.freezes ??= 1;
d.opts = Object.assign({}, DEFAULT_OPTS, d.opts || {});
store.save();

export const dayKey = (t = new Date()) => {
  const x = new Date(t);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export function today() { return d.days[dayKey()] ||= { xp: 0, min: 0, puzzles: 0, lessons: 0, games: 0, reviews: 0 }; }

// Records what was done today. XP is weighted towards the activities that help most (lessons and reviewing games).
export function award(kind, xp, count = 1) {
  const t = today();
  t.xp += xp; d.xp += xp;
  if (kind in t) t[kind] += count;
  store.save();
  updateStreakUse();
}

// A streak counts days on which the daily goal was met. A freeze (one is earned each week the goal is met 5 times)
// covers one missed day, so a single bad day does not wipe out weeks of work.
export function goalMet(day) { const t = d.days[day]; return !!t && (t.min >= d.opts.dailyMinutes || t.xp >= 50 || t.frozen); }
function updateStreakUse() {
  const t = today();
  if (!t.goalDone && goalMet(dayKey())) {
    t.goalDone = true;
    // count goals met in the last 7 days to earn a freeze (at most 2 kept)
    let met = 0; const x = new Date();
    for (let i = 0; i < 7; i++) { if (goalMet(dayKey(x))) met++; x.setDate(x.getDate() - 1); }
    if (met >= 5 && (d.freezeWeek || '') !== weekKey()) { d.freezeWeek = weekKey(); d.freezes = Math.min(2, (d.freezes || 0) + 1); }
    store.save();
    toast('Daily goal reached. Well done!');
  }
}
function weekKey() { const x = new Date(); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return dayKey(x); }
export function streak() {
  const x = new Date();
  if (!goalMet(dayKey(x))) x.setDate(x.getDate() - 1);
  let n = 0;
  while (goalMet(dayKey(x))) { n++; x.setDate(x.getDate() - 1); }
  return n;
}
// Called at start-up: uses a freeze for yesterday if it was missed but the day before was kept.
export function applyFreeze() {
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yk = dayKey(y); const b = new Date(y); b.setDate(b.getDate() - 1);
  if (!goalMet(yk) && goalMet(dayKey(b)) && d.freezes > 0) {
    d.days[yk] = Object.assign(d.days[yk] || { xp: 0, min: 0, puzzles: 0, lessons: 0, games: 0, reviews: 0 }, { frozen: true });
    d.freezes--; store.save();
    setTimeout(() => toast('A streak freeze kept your streak safe yesterday.'), 1500);
  }
}

// Time spent on each kind of training, counted only while the app is in front and being used.
let timing = null, lastTouch = Date.now();
addEventListener('pointerdown', () => { lastTouch = Date.now(); }, true);
export function startTiming(kind) { stopTiming(); timing = { kind, t: Date.now() }; }
export function stopTiming() {
  if (!timing) return;
  const ms = Math.min(Date.now() - timing.t, Date.now() - lastTouch + 120000); // idle more than 2 minutes is not counted
  if (ms > 0) {
    const min = ms / 60000;
    d.time[timing.kind] = (d.time[timing.kind] || 0) + min;
    today().min += min;
    store.save(); updateStreakUse();
  }
  timing = null;
}
setInterval(() => { if (timing) { const k = timing.kind; stopTiming(); startTiming(k); } }, 30000);
document.addEventListener('visibilitychange', () => { if (document.hidden && timing) { const k = timing.kind; stopTiming(); timing = { kind: k, t: Date.now(), paused: true }; } else if (!document.hidden && timing) timing.t = Date.now(); });

let toastTimer;
export function toast(text, ms = 3200) {
  const t = $('#toast'); if (!t) return;
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// Short sounds made on the fly, so no sound files are needed.
let audio;
export function sound(kind) {
  if (!d.opts.sound) return;
  try {
    audio ||= new AudioContext();
    const now = audio.currentTime;
    const tone = (f, t0, dur, vol = .18, type = 'sine') => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, now + t0); g.gain.exponentialRampToValueAtTime(.001, now + t0 + dur);
      o.connect(g).connect(audio.destination); o.start(now + t0); o.stop(now + t0 + dur + .02);
    };
    if (kind === 'move') tone(520, 0, .07, .16, 'triangle');
    else if (kind === 'capture') { tone(300, 0, .09, .22, 'square'); tone(220, .03, .08, .12, 'triangle'); }
    else if (kind === 'check') { tone(740, 0, .08, .15); tone(880, .08, .1, .15); }
    else if (kind === 'good') { tone(660, 0, .1); tone(880, .1, .16); }
    else if (kind === 'bad') { tone(220, 0, .18, .18, 'sawtooth'); }
    else if (kind === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .11, .2)); }
  } catch (e) { /* no sound available */ }
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const PIECE_NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
