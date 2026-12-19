// Game review: Stockfish goes through every move, the coach marks the mistakes, explains them in words,
// and turns your worst moments into positions to practise. Reviewing your own games is one of the training habits
// linked to improvement in the research behind this app (lessons are the other).
import { Board, Chess, parseUci } from './board.js';
import { engine, winPct, scoreCp, moveAccuracy, evalText } from './engine.js';
import { classify, explain, CLASS_WORD, sanOf } from './coach.js';
import { addCard } from './srs.js';
import { show, scrollPage, progressBar } from './ui.js';
import { h, store, award, startTiming, stopTiming } from './util.js';
import { $ } from './util.js';

const MARK = { inaccuracy: '?!', mistake: '?', blunder: '??' };

export function gamesList(back) {
  show('Your games', back);
  const games = store.data.games.slice().reverse();
  if (!games.length) { scrollPage(h('div', { class: 'intro' }, 'No games yet. Play the computer, then review the game here.')); return; }
  scrollPage(h('div', { class: 'list' }, ...games.map(g => {
    const me = g.color;
    const score = g.result === '1/2-1/2' ? 'Draw' : (g.result === '1-0') === (me === 'w') ? 'Won' : 'Lost';
    return h('button', { class: 'item', onclick: () => openReview(g, () => gamesList(back)) },
      h('b', {}, `${score} vs ${g.botName} (${g.botElo})`),
      h('small', {}, `${new Date(g.date).toLocaleDateString()} · ${Math.ceil(g.moves.length / 2)} moves · ${g.reason} · ${g.mode === 'rated' ? 'rated' : 'training'}`),
      h('small', { class: g.review ? 'good' : 'warn' }, g.review ? `Reviewed: accuracy ${g.review.acc}%` : 'Not reviewed yet'));
  })));
}

async function analyse(g, onProgress) {
  const depth = store.data.opts.reviewDepth || 13;
  const c = new Chess(); const fens = [c.fen()];
  for (const u of g.moves) { c.move(parseUci(u)); fens.push(c.fen()); }
  if (g.analysis && g.analysis.depth >= depth && g.analysis.s.length === g.moves.length + 1) return Object.assign({ fens }, g.analysis);
  const s = [], best = [];
  for (let i = 0; i < fens.length; i++) {
    const pos = new Chess(fens[i]);
    if (pos.isCheckmate()) { s.push({ mate: 0 }); best.push(null); }
    else if (pos.isStalemate() || pos.isInsufficientMaterial()) { s.push({ cp: 0 }); best.push(null); }
    else {
      const r = await engine.analyse(fens[i], { depth });
      const l = r.lines[0] || { cp: 0, pv: [] };
      s.push(l.mate !== undefined ? { mate: l.mate } : { cp: l.cp }); best.push(r.bestmove);
      (s[i]).pv = l.pv ? l.pv.slice(0, 6) : [];
    }
    onProgress((i + 1) / fens.length);
  }
  g.analysis = { depth, s, best }; // the positions themselves are worked out again from the moves, to save space
  return { depth, s, best, fens };
}

// Chance of winning for the side to move, with mate 0 (already mated) as a loss.
const pct = l => l.mate === 0 ? 0 : winPct(scoreCp(l));

function judgeAll(g, a) {
  const out = [];
  for (let i = 0; i < g.moves.length; i++) {
    const mover = i % 2 === 0 ? 'w' : 'b';
    const before = pct(a.s[i]), after = 100 - pct(a.s[i + 1]);
    const isBest = a.best[i] === g.moves[i];
    const drop = isBest ? 0 : Math.max(0, before - after);
    const cls = classify(drop, isBest);
    out.push({ i, mover, drop, cls, acc: moveAccuracy(drop), best: a.best[i], before, after });
  }
  return out;
}

function phaseOf(fen, ply) {
  const pieces = fen.split(' ')[0].replace(/[pPkK1-8/]/g, '').length;
  if (ply < 24 && pieces >= 12) return 'opening';
  if (pieces <= 6) return 'endgame';
  return 'middlegame';
}

export async function openReview(g, back) {
  show('Game review', back);
  startTiming('review');
  const bar = h('div', { class: 'pbar' }, h('i'));
  const wait = scrollPage(h('div', { class: 'intro' }, h('b', {}, 'Stockfish is going through your game…'), bar, h('small', {}, 'This takes about a second per move. You can keep the screen on.')));
  let a;
  try { a = await analyse(g, f => { bar.firstChild.style.width = Math.round(f * 100) + '%'; }); }
  catch (e) { wait.replaceChildren(h('div', { class: 'intro warn' }, 'The analysis did not work: ' + e.message)); return; }
  const moves = judgeAll(g, a);
  const mine = moves.filter(m => m.mover === g.color);
  const theirs = moves.filter(m => m.mover !== g.color);
  const accOf = list => {
    if (!list.length) return 100;
    const mean = list.reduce((s, m) => s + m.acc, 0) / list.length;
    const harm = list.length / list.reduce((s, m) => s + 1 / Math.max(1, m.acc), 0);
    return Math.round((mean + harm) / 2);
  };
  const counts = { inaccuracy: 0, mistake: 0, blunder: 0 };
  mine.forEach(m => { if (counts[m.cls] !== undefined) counts[m.cls]++; });

  // Explanations and practice cards for your mistakes.
  const keys = [];
  for (const m of mine) {
    if (m.cls !== 'mistake' && m.cls !== 'blunder') continue;
    const fen = a.fens[m.i];
    const j = { before: { lines: [a.s[m.i]] }, after: { lines: [a.s[m.i + 1]] }, bestSan: sanOf(fen, m.best) };
    m.why = explain(fen, g.moves[m.i], j);
    m.phase = phaseOf(fen, m.i);
    m.san = sanOf(fen, g.moves[m.i]);
    keys.push(m);
    if (m.best) addCard({ id: `g:${g.id}:${m.i}`, kind: 'mistake', fen, line: [m.best], goal: 'good', orientation: g.color === 'w' ? 'white' : 'black', why: `you played ${m.san}. ${m.why}`, text: `From your game against ${g.botName}. You went wrong here: find a better move.` });
  }
  const firstReview = !g.review;
  g.review = { acc: accOf(mine), oppAcc: accOf(theirs), counts, phases: keys.reduce((o, m) => (o[m.phase] = (o[m.phase] || 0) + 1, o), {}), kinds: tagKinds(keys) };
  if (firstReview) { award('reviews', 20); updateStats(g); }
  store.save();
  stopTiming(); startTiming('review');
  render(g, a, moves, keys, back);
}

// Sorts mistakes into kinds the coach can give advice on.
function tagKinds(keys) {
  const k = {};
  for (const m of keys) {
    const w = m.why || '';
    const kind = /checkmate/.test(w) && /allows|lets them/.test(w) ? 'allowedMate' : /You had (a forced )?checkmate/.test(w) ? 'missedMate'
      : /can be taken|you lose your/.test(w) ? 'hung' : /wins (a|an) /.test(w) ? 'missedWin' : 'positional';
    m.kind = kind; k[kind] = (k[kind] || 0) + 1;
  }
  return k;
}
function updateStats(g) {
  const st = store.data.stats ||= { games: 0, kinds: {}, phases: {}, acc: [] };
  st.games++;
  for (const [k, n] of Object.entries(g.review.kinds)) st.kinds[k] = (st.kinds[k] || 0) + n;
  for (const [k, n] of Object.entries(g.review.phases)) st.phases[k] = (st.phases[k] || 0) + n;
  st.acc.push([g.date, g.review.acc]); if (st.acc.length > 200) st.acc.shift();
}

export const ADVICE = {
  hung: ['Pieces left hanging', 'Run the safety check before every move: after my move, is anything left undefended?', 'blundercheck'],
  allowedMate: ['Allowed a checkmate', 'Before each move, ask what checks your opponent will have. Watch your back rank.', 'backrank'],
  missedMate: ['Missed a checkmate', 'Look at every check you have, every move. Mating patterns help you see them.', 'patterns'],
  missedWin: ['Missed a chance to win material', 'Look for captures and forks on every move: their pieces can be loose too.', 'fork'],
  positional: ['Weaker plans', 'When there is no tactic, improve your worst piece and keep your king safe.', 'activity'],
};

function render(g, a, moves, keys, back) {
  $('#main').replaceChildren();
  let ply = moves.length; // position shown: after this many moves
  const host = h('div', { class: 'board-host' });
  const info = h('div', { class: 'feedback' });
  const list = h('div', { class: 'movelist review' });
  const graph = evalGraph(a, moves, i => go(i));
  const r = g.review;
  const summary = h('div', { class: 'summary' },
    h('div', { class: 'acc' }, h('span', {}, h('b', {}, r.acc + '%'), h('small', {}, 'your accuracy')), h('span', {}, h('b', {}, r.oppAcc + '%'), h('small', {}, g.botName))),
    h('div', { class: 'counts' }, ['inaccuracy', 'mistake', 'blunder'].map(c => h('span', { class: 'c-' + c }, `${r.counts[c]} ${r.counts[c] === 1 ? c : { inaccuracy: 'inaccuracies', mistake: 'mistakes', blunder: 'blunders' }[c]}`))));
  const nav = h('div', { class: 'actions nav' },
    h('button', { onclick: () => go(0) }, '⏮'), h('button', { onclick: () => go(ply - 1) }, '◀'), h('button', { onclick: () => go(ply + 1) }, '▶'), h('button', { onclick: () => go(moves.length) }, '⏭'),
    h('button', { onclick: () => jumpKey(1) }, 'Next mistake'));
  const side = h('div', { class: 'side' }, summary, graph, list, info, nav);
  $('#main').append(h('div', { class: 'train review' }, h('div', { class: 'board-col' }, host), side));
  const board = new Board(host, { orientation: g.color === 'w' ? 'white' : 'black', movable: null });

  // Move list
  const cells = [];
  const c0 = new Chess();
  const sans = g.moves.map(u => c0.move(parseUci(u)).san);
  const rows = [];
  for (let i = 0; i < sans.length; i += 2) {
    const cell = k => { if (k >= sans.length) return h('span'); const m = moves[k]; const b = h('button', { class: 'mv c-' + m.cls, onclick: () => go(k + 1) }, sans[k] + (MARK[m.cls] || '')); cells[k] = b; return b; };
    rows.push(h('div', { class: 'mrow' }, h('i', {}, `${i / 2 + 1}.`), cell(i), cell(i + 1)));
  }
  list.replaceChildren(...rows);

  function go(p) {
    ply = Math.max(0, Math.min(moves.length, p));
    board.load(a.fens[ply], ply ? [g.moves[ply - 1].slice(0, 2), g.moves[ply - 1].slice(2, 4)] : undefined);
    board.setMovable(null);
    cells.forEach((c, k) => c && c.classList.toggle('on', k === ply - 1));
    if (cells[ply - 1]) cells[ply - 1].scrollIntoView({ block: 'nearest' });
    graph.mark(ply);
    if (!ply) { info.className = 'feedback'; info.textContent = 'The start. Tap a move or use the arrows.'; board.shapes([]); return; }
    const m = moves[ply - 1];
    const s = a.s[ply];
    const evalWhite = s.mate === 0 ? (ply % 2 ? '1-0' : '0-1') : evalText({ cp: s.cp !== undefined ? (ply % 2 ? -s.cp : s.cp) : undefined, mate: s.mate !== undefined ? (ply % 2 ? -s.mate : s.mate) : undefined });
    const yours = m.mover === g.color;
    const shapes = [];
    if (m.best && m.best !== g.moves[m.i] && m.cls !== 'best' && m.cls !== 'good') shapes.push({ from: m.best.slice(0, 2), to: m.best.slice(2, 4), color: 'green' });
    board.shapes(shapes);
    info.className = 'feedback ' + (m.cls === 'blunder' || m.cls === 'mistake' ? 'bad' : m.cls === 'inaccuracy' ? 'warn' : 'good');
    const bestSan = m.best ? sanOf(a.fens[m.i], m.best) : '';
    info.replaceChildren(
      h('b', {}, `${Math.floor(m.i / 2) + 1}${m.i % 2 ? '…' : '.'} ${sans[m.i]}: ${CLASS_WORD[m.cls]}`), h('small', { class: 'dim' }, `  eval ${evalWhite}`),
      m.why && yours ? h('p', {}, m.why) : (m.cls !== 'best' && m.cls !== 'good' && bestSan ? h('p', {}, `Better was ${bestSan} (green arrow).`) : null),
      yours && (m.cls === 'mistake' || m.cls === 'blunder') ? h('div', { class: 'row' }, h('button', { onclick: () => retry(m) }, 'Try this position again')) : null);
  }
  function jumpKey(dir) {
    const list2 = moves.filter(m => m.mover === g.color && (m.cls === 'mistake' || m.cls === 'blunder' || m.cls === 'inaccuracy'));
    const nextM = list2.find(m => m.i + 1 > ply) || list2[0];
    if (nextM) go(nextM.i + 1);
  }
  async function retry(m) {
    // Practise from the position before the mistake, here and now. It is also saved for spaced review.
    const { runExercise } = await import('./exercise.js');
    $('#main').replaceChildren();
    const { trainLayout } = await import('./ui.js');
    const v = trainLayout();
    v.text.replaceChildren(h('p', { class: 'question' }, 'Find a better move than the one you played.'));
    await runExercise({ fen: a.fens[m.i], line: [m.best], goal: 'good', orientation: g.color === 'w' ? 'white' : 'black' }, v);
    v.footer.replaceChildren(h('button', { class: 'primary wide', onclick: () => render(g, a, moves, keys, back) }, 'Back to the review'));
  }

  go(ply);
  // Coach summary
  const tips = Object.entries(g.review.kinds).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => ADVICE[k]).filter(Boolean);
  if (keys.length) {
    info.replaceChildren(h('b', {}, 'Coach: '), `You made ${keys.length} serious mistake${keys.length > 1 ? 's' : ''}. They are saved to your reviews. `,
      ...tips.map(t => h('p', {}, h('b', {}, t[0] + ': '), t[1])),
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => go(keys[0].i + 1) }, 'Show the first one')));
  } else {
    info.className = 'feedback good';
    info.replaceChildren(h('b', {}, 'Coach: '), 'No serious mistakes in this game. Well played! Look at the inaccuracies (?!) to find small improvements.');
  }
  graph.mark(ply);
}

// Win-chance graph: white above the middle, black below.
function evalGraph(a, moves, onPick) {
  const W = 300, H = 70, n = Math.max(1, moves.length);
  const pts = a.s.map((s, i) => { const p = pct(s); const white = i % 2 === 0 ? p : 100 - p; return [i / n * W, H - white / 100 * H]; });
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'graph');
  const area = document.createElementNS(svgNS, 'path');
  area.setAttribute('d', `M0,${H} ` + pts.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + ` L${W},${H} Z`);
  area.setAttribute('class', 'white-area'); svg.append(area);
  const mid = document.createElementNS(svgNS, 'line'); mid.setAttribute('x1', 0); mid.setAttribute('x2', W); mid.setAttribute('y1', H / 2); mid.setAttribute('y2', H / 2); mid.setAttribute('class', 'mid'); svg.append(mid);
  moves.forEach((m, i) => {
    if (m.cls !== 'mistake' && m.cls !== 'blunder') return;
    const d = document.createElementNS(svgNS, 'circle'); const [x, y] = pts[i + 1];
    d.setAttribute('cx', x); d.setAttribute('cy', y); d.setAttribute('r', 3); d.setAttribute('class', 'dot-' + m.cls); svg.append(d);
  });
  const cursor = document.createElementNS(svgNS, 'line'); cursor.setAttribute('y1', 0); cursor.setAttribute('y2', H); cursor.setAttribute('class', 'cursor'); svg.append(cursor);
  svg.addEventListener('click', e => { const r = svg.getBoundingClientRect(); onPick(Math.round((e.clientX - r.left) / r.width * n)); });
  const box = h('div', { class: 'graphbox' }); box.append(svg);
  box.mark = p => { const x = p / n * W; cursor.setAttribute('x1', x); cursor.setAttribute('x2', x); };
  return box;
}
