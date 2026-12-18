// Puzzles: rated training at your level, by theme, a streak mode, and reviews of what you got wrong.
import { runExercise } from './exercise.js';
import { pick, markSeen, loadIndex, THEMES, byId } from './puzzledb.js';
import { addCard, grade, dueCards } from './srs.js';
import { show, trainLayout, scrollPage } from './ui.js';
import { h, store, award, startTiming, stopTiming, rich } from './util.js';
import { $ } from './util.js';

const P = () => store.data.puzzle;
// Theme names for display: the known ones, or the Lichess tag split into words ("bishopEndgame" → "bishop endgame").
export const themeName = t => (THEMES[t] || [t.replace(/([A-Z0-9])/g, ' $1').toLowerCase().replace(/^./, c => c.toUpperCase())])[0];

export async function puzzleHub(back) {
  show('Puzzles', back);
  const idx = await loadIndex();
  const due = dueCards().filter(c => c.kind !== 'opening').length;
  const themeStats = P().themes;
  const weak = Object.entries(themeStats).filter(([, s]) => s.n >= 5).map(([t, s]) => [t, s.ok / s.n]).sort((a, b) => a[1] - b[1]).slice(0, 3);
  scrollPage(
    !idx.total ? h('div', { class: 'intro warn' }, 'The puzzle collection has not been installed yet. Lessons that use it skip those steps. It arrives with an update.') : null,
    h('div', { class: 'cards' },
      h('button', { class: 'card big', onclick: () => rated(back) }, h('b', {}, 'Rated puzzles'), h('span', { class: 'num' }, Math.round(P().rating)), h('small', {}, `Your puzzle rating. Puzzles come at your level and get harder as you improve. ${P().n} solved so far.`)),
      h('button', { class: 'card big' + (due ? ' next' : ''), onclick: () => review(back) }, h('b', {}, 'Review mistakes'), h('span', { class: 'num' }, due), h('small', {}, 'Positions you got wrong, from puzzles, lessons and your own games. They come back after 1, 3, 7, 16 days until you know them.')),
      h('button', { class: 'card big', onclick: () => streakMode(back) }, h('b', {}, 'Puzzle streak'), h('span', { class: 'num' }, P().streakBest || 0), h('small', {}, 'Puzzles get harder each time. One mistake ends the run. Your best run is shown.'))),
    weak.length ? h('div', { class: 'intro' }, h('b', {}, 'Your weakest themes: '), weak.map(([t, r]) => `${(THEMES[t] || [t])[0]} (${Math.round(r * 100)}%)`).join(', '), '. Practising these will help most.') : null,
    h('h2', {}, 'Practise a theme'),
    h('div', { class: 'grid' }, ...Object.entries(THEMES).filter(([t]) => !idx.themes || idx.themes[t]).map(([t, [name, about]]) => {
      const s = themeStats[t];
      return h('button', { class: 'card', onclick: () => rated(back, t) }, h('b', {}, name), h('small', {}, about), h('small', { class: 'stat' }, s ? `${s.ok}/${s.n} right` : ''));
    })));
}

function update(p, solved) {
  const st = P();
  const k = st.n < 20 ? 40 : st.n < 100 ? 24 : 16;
  const exp = 1 / (1 + Math.pow(10, (p.rating - st.rating) / 400));
  const before = st.rating;
  st.rating = Math.max(100, st.rating + k * ((solved ? 1 : 0) - exp));
  st.n++;
  for (const t of p.themes) { const s = st.themes[t] ||= { ok: 0, n: 0 }; s.n++; if (solved) s.ok++; }
  (st.history ||= []).push([Date.now(), Math.round(st.rating)]);
  if (st.history.length > 500) st.history.shift();
  store.save();
  return Math.round(st.rating - before);
}

async function rated(back, theme) {
  show(theme ? (THEMES[theme] || [theme])[0] : 'Rated puzzles', () => puzzleHub(back));
  startTiming('puzzle');
  for (;;) {
    const p = await pick({ rating: P().rating, themes: theme ? [theme] : [] });
    $('#main').replaceChildren();
    if (!p) { scrollPage(h('div', { class: 'intro' }, 'No puzzles available. The collection arrives with an update.')); return; }
    const v = trainLayout();
    const turn = p.fen.split(' ')[1] === 'w' ? 'Black' : 'White';
    window.__lastPuzzle = p; // read by the PC test scripts
    v.text.replaceChildren(h('p', { class: 'question' }, `${turn} to move. Find the best move.`), h('small', { class: 'dim' }, `Your rating ${Math.round(P().rating)} · puzzle ${p.rating}`));
    const r = await runExercise({ fen: p.fen, line: p.moves, opponentFirst: true }, v);
    markSeen(p.id);
    const clean = r.solved && !r.mistakes;
    const change = update(p, clean);
    award('puzzles', clean ? 3 : 1);
    if (!clean) addCard({ id: 'p:' + p.id, kind: 'puzzle', fen: p.fen, line: p.moves, opponentFirst: true, title: 'Puzzle', text: 'Find the best move.' });
    v.feedback.append(h('p', { class: change >= 0 ? 'good' : 'bad' }, `Rating ${change >= 0 ? '+' : ''}${change} → ${Math.round(P().rating)}`),
      h('small', { class: 'dim' }, 'Themes: ' + p.themes.map(themeName).join(', ')));
    const next = await new Promise(res => v.footer.replaceChildren(h('button', { class: 'primary wide', onclick: () => res(true) }, 'Next puzzle'), h('button', { onclick: () => res(false) }, 'Stop')));
    if (!next) { stopTiming(); return puzzleHub(back); }
  }
}

async function streakMode(back) {
  show('Puzzle streak', () => puzzleHub(back));
  startTiming('puzzle');
  let n = 0; const used = new Set();
  for (;;) {
    const target = 500 + n * 60;
    const p = await pick({ min: target - 60, max: target + 60, avoid: used });
    if (!p) break;
    used.add(p.id);
    $('#main').replaceChildren();
    const v = trainLayout();
    v.text.replaceChildren(h('p', { class: 'question' }, `Streak: ${n}`), h('small', { class: 'dim' }, `Puzzle rating ${p.rating}. One mistake ends the run.`));
    const r = await runExercise({ fen: p.fen, line: p.moves, opponentFirst: true }, v);
    markSeen(p.id);
    if (!r.solved || r.mistakes) {
      addCard({ id: 'p:' + p.id, kind: 'puzzle', fen: p.fen, line: p.moves, opponentFirst: true, title: 'Puzzle', text: 'Find the best move.' });
      const best = P().streakBest || 0;
      if (n > best) { P().streakBest = n; store.save(); }
      award('puzzles', n);
      v.feedback.append(h('p', {}, h('b', {}, `Run over: ${n} solved.`), n > best ? ' A new best!' : ` Best: ${best}.`));
      await new Promise(res => v.footer.replaceChildren(h('button', { class: 'primary wide', onclick: res }, 'Back')));
      stopTiming();
      return puzzleHub(back);
    }
    n++;
    await new Promise(res => setTimeout(res, 700));
  }
}

// Reviews every due card (except opening lines, which have their own trainer).
export async function review(back) {
  show('Review mistakes', () => puzzleHub(back));
  startTiming('review');
  const cards = dueCards().filter(c => c.kind !== 'opening');
  if (!cards.length) { scrollPage(h('div', { class: 'intro' }, h('b', {}, 'Nothing to review right now. '), 'Positions you get wrong in puzzles, lessons and games come back here, spaced out over days so they stick.')); return; }
  let i = 0, right = 0;
  for (const c of cards) {
    i++;
    $('#main').replaceChildren();
    const v = trainLayout();
    v.text.replaceChildren(h('small', { class: 'dim' }, `Review ${i} of ${cards.length}${c.kind === 'mistake' ? ' · from your game' : ''}`), rich(c.text || 'Find the best move.'));
    const r = await runExercise({ fen: c.fen, line: c.line, opponentFirst: c.opponentFirst, goal: c.goal || (c.kind === 'mistake' ? 'good' : undefined), accept: c.accept, orientation: c.orientation }, v);
    const ok = r.solved && !r.mistakes;
    grade(c.id, ok); if (ok) right++;
    award('reviews', ok ? 4 : 2);
    if (c.kind === 'mistake' && c.why) v.feedback.append(h('p', { class: 'dim' }, 'In your game: ' + c.why));
    const next = await new Promise(res => v.footer.replaceChildren(h('button', { class: 'primary wide', onclick: () => res(true) }, i < cards.length ? 'Next' : 'Finish'), h('button', { onclick: () => res(false) }, 'Stop')));
    if (!next) break;
  }
  stopTiming();
  $('#main').replaceChildren();
  scrollPage(h('div', { class: 'done-card' }, h('h2', {}, 'Review done'), h('p', {}, `${right} right first time.`), h('button', { class: 'primary', onclick: () => puzzleHub(back) }, 'Back to puzzles')));
}
export { byId };
