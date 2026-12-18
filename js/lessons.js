// Plays one lesson, step by step, and scores it with up to three stars.
import { Chessground } from '../vendor/chessground.js';
import { Board, pieceDests, staticBoard } from './board.js';
import { runExercise, runPlayout } from './exercise.js';
import { pick, markSeen } from './puzzledb.js';
import { addCard } from './srs.js';
import { show, trainLayout, scrollPage, progressBar } from './ui.js';
import { h, rich, store, award, sound, sleep, startTiming, stopTiming, clamp } from './util.js';
import { $ } from './util.js';

export async function openLesson(lesson, back, from = 0) {
  const steps = lesson.steps;
  let mistakes = 0, perfectSteps = 0, scored = 0;
  show(lesson.title, back);
  startTiming('lesson');
  for (let i = from; i < steps.length; i++) {
    const s = steps[i];
    const view = frame(lesson, i, steps.length);
    const r = await runStep(s, view, lesson);
    if (r === 'quit') return;
    if (r && r.scored) { scored++; if (!r.mistakes) perfectSteps++; mistakes += r.mistakes || 0; }
    if (r && r.wait !== false) await continueButton(view);
  }
  stopTiming();
  const ratio = scored ? perfectSteps / scored : 1;
  const stars = ratio >= .85 && mistakes <= 1 ? 3 : ratio >= .5 ? 2 : 1;
  const prev = store.data.lessons[lesson.id];
  const firstTime = !prev;
  store.data.lessons[lesson.id] = { stars: Math.max(stars, prev ? prev.stars : 0), at: Date.now() };
  const xp = (firstTime ? 15 : 5) + stars * 5;
  award('lessons', xp);
  $('#main').replaceChildren();
  sound('win');
  scrollPage(h('div', { class: 'done-card' },
    h('div', { class: 'big-stars' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
    h('h2', {}, `${lesson.title}: complete!`),
    h('p', {}, mistakes ? `${mistakes} mistake${mistakes > 1 ? 's' : ''}. Mistakes are how you learn: the positions you missed come back in your reviews.` : 'No mistakes. Excellent!'),
    h('p', { class: 'xp' }, `+${xp} XP`),
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: back }, 'Continue'), stars < 3 ? h('button', { onclick: () => openLesson(lesson, back) }, 'Try again for 3 stars') : null)));
}

// A fresh screen for each step, with the lesson's progress bar.
function frame(lesson, i, n) {
  $('#main').replaceChildren();
  const v = trainLayout();
  v.side.prepend(h('div', { class: 'lesson-top' }, progressBar(i / n), h('small', {}, `${lesson.unit ? lesson.unit.title + ' · ' : ''}step ${i + 1} of ${n}`)));
  return v;
}
function continueButton(v) {
  return new Promise(res => {
    const b = h('button', { class: 'primary wide', onclick: () => res() }, 'Continue');
    v.footer.replaceChildren(b);
    b.focus();
  });
}

async function runStep(s, v, lesson) {
  if (s.text) v.text.replaceChildren(rich(s.text));
  switch (s.t) {
    case 'info': {
      if (s.fen) {
        staticBoard(v.host, s.fen, { orientation: s.orientation, arrows: s.arrows });
      } else v.root.classList.add('textonly');
      return { scored: false };
    }
    case 'quiz': return quiz(s, v);
    case 'tap': return tap(s, v);
    case 'stars': return stars(s, v);
    case 'move': {
      const r = await runExercise({ fen: s.fen, line: s.line, goal: s.goal, accept: s.accept, wrongWhy: s.wrongWhy, orientation: s.orientation, note: s.note }, v);
      if (!r.solved || r.mistakes) addCard({ id: 'l:' + lesson.id + ':' + s.fen, kind: 'puzzle', fen: s.fen, line: s.line, goal: s.goal, accept: s.accept, title: lesson.title, text: s.text.replace(/\*\*/g, '') });
      return { scored: true, mistakes: r.solved ? r.mistakes : Math.max(1, r.mistakes) };
    }
    case 'play': {
      v.actions.append();
      const skip = h('button', { onclick: () => skipRes && skipRes({ scored: true, mistakes: 2 }) }, 'Skip for now');
      let skipRes;
      v.footer.replaceChildren(skip);
      const r = await Promise.race([runPlayout(s, v), new Promise(res => { skipRes = res; })]);
      v.footer.replaceChildren();
      return r.solved ? { scored: true, mistakes: 0 } : r;
    }
    case 'puzzles': return puzzles(s, v, lesson);
  }
  return { scored: false };
}

function quiz(s, v) {
  return new Promise(res => {
    if (s.fen) staticBoard(v.host, s.fen, { orientation: s.orientation });
    else v.root.classList.add('textonly');
    v.text.append(h('p', { class: 'question' }, s.q));
    let tries = 0;
    const buttons = s.options.map((o, i) => h('button', { class: 'option', onclick: () => {
      tries++;
      if (i === s.answer) {
        buttons.forEach(b => { b.disabled = true; }); buttons[i].classList.add('right');
        sound('good');
        v.feedback.className = 'feedback good'; v.feedback.replaceChildren(h('b', {}, 'Correct! '), s.explain || '');
        res({ scored: true, mistakes: tries - 1 });
      } else {
        buttons[i].classList.add('wrong'); buttons[i].disabled = true; sound('bad');
        v.feedback.className = 'feedback bad'; v.feedback.replaceChildren(h('b', {}, 'Not quite. '), 'Try again.');
        if (tries >= 2) { buttons[s.answer].classList.add('right'); buttons.forEach(b => { b.disabled = true; }); v.feedback.replaceChildren(h('b', {}, 'The answer: '), s.explain || s.options[s.answer]); res({ scored: true, mistakes: 2 }); }
      }
    } }, o));
    v.actions.replaceChildren(h('div', { class: 'options' }, ...buttons));
  });
}

function tap(s, v) {
  return new Promise(res => {
    const want = new Set(s.answer), chosen = new Set();
    let mistakes = 0, finished = false;
    const wrap = h('div', { class: 'board-wrap theme-' + store.data.opts.theme }); const el = h('div', { class: 'cg-host' }); wrap.append(el); v.host.append(wrap);
    const paint = (extra = []) => cg.setAutoShapes([...[...chosen].map(sq => ({ orig: sq, brush: want.has(sq) ? 'green' : 'red' })), ...extra]);
    const cg = Chessground(el, { fen: s.fen, viewOnly: false, movable: { color: undefined }, draggable: { enabled: false }, coordinates: true, events: { select: sq => {
      if (finished) return;
      cg.selectSquare(null);
      if (want.size === 1) {
        if (want.has(sq)) { finished = true; chosen.add(sq); paint(); sound('good'); v.feedback.className = 'feedback good'; v.feedback.textContent = 'Correct!'; res({ scored: true, mistakes }); }
        else { mistakes++; sound('bad'); v.feedback.className = 'feedback bad'; v.feedback.textContent = `That is ${sq}. Try again.`; if (mistakes >= 3) { finished = true; paint([{ orig: [...want][0], brush: 'green' }]); v.feedback.textContent = `Here it is: ${[...want][0]}.`; res({ scored: true, mistakes }); } }
        return;
      }
      if (chosen.has(sq)) chosen.delete(sq); else chosen.add(sq);
      paint();
    } } });
    if (want.size > 1) {
      const check = h('button', { class: 'primary', onclick: () => {
        const missing = [...want].filter(x => !chosen.has(x)), extra = [...chosen].filter(x => !want.has(x));
        if (!missing.length && !extra.length) { finished = true; check.remove(); sound('good'); v.feedback.className = 'feedback good'; v.feedback.textContent = 'All correct!'; res({ scored: true, mistakes }); return; }
        mistakes++; sound('bad');
        v.feedback.className = 'feedback bad';
        v.feedback.textContent = `${missing.length ? `${missing.length} missing` : ''}${missing.length && extra.length ? ', ' : ''}${extra.length ? `${extra.length} wrong (red)` : ''}. ${mistakes >= 2 ? 'The answer is shown in blue.' : 'Try again.'}`;
        if (mistakes >= 2) { finished = true; check.remove(); paint(missing.map(sq => ({ orig: sq, brush: 'blue' }))); res({ scored: true, mistakes }); }
      } }, 'Check');
      v.actions.replaceChildren(check);
    }
  });
}

// Collect the stars: one piece, no kings, so the rules of check do not get in the way.
function stars(s, v) {
  return new Promise(res => {
    const blocks = new Set(s.blocks || []);
    let at = s.from, moves = 0; const left = new Set(s.stars);
    const fenOf = () => {
      const rows = [];
      for (let r = 8; r >= 1; r--) {
        let row = '', empty = 0;
        for (let f = 0; f < 8; f++) {
          const sq = String.fromCharCode(97 + f) + r;
          const ch = sq === at ? s.piece.toUpperCase() : blocks.has(sq) ? 'P' : null;
          if (ch) { if (empty) row += empty; empty = 0; row += ch; } else empty++;
        }
        rows.push(row + (empty || ''));
      }
      return rows.join('/');
    };
    const wrap = h('div', { class: 'board-wrap theme-' + store.data.opts.theme }); const el = h('div', { class: 'cg-host' }); wrap.append(el); v.host.append(wrap);
    const dests = () => new Map([[at, pieceDests(s.piece, at, blocks)]]);
    const counter = h('span', { class: 'counter' }, '');
    const paint = () => { cg.setAutoShapes([...left].map(sq => ({ orig: sq, customSvg: { html: STAR } }))); counter.textContent = `Moves: ${moves} (best: ${s.par})`; };
    const cg = Chessground(el, { fen: fenOf(), coordinates: true, movable: { free: false, color: 'white', dests: dests(), showDests: true, events: { after: (o, d) => {
      at = d; moves++; left.delete(d); sound('move');
      if (!left.size) {
        cg.set({ movable: { color: undefined, dests: new Map() } }); paint();
        const perfect = moves <= s.par;
        sound(perfect ? 'win' : 'good');
        v.feedback.className = 'feedback good';
        v.feedback.textContent = perfect ? `All stars in ${moves} moves. Perfect!` : `All stars in ${moves} moves. It can be done in ${s.par}.`;
        res({ scored: true, mistakes: perfect ? 0 : 1 });
        return;
      }
      cg.set({ fen: fenOf(), turnColor: 'white', movable: { color: 'white', dests: dests() } });
      paint();
    } } } });
    const again = h('button', { onclick: () => { at = s.from; moves = 0; s.stars.forEach(x => left.add(x)); cg.set({ fen: fenOf(), movable: { color: 'white', dests: dests() } }); paint(); v.feedback.textContent = ''; } }, 'Start again');
    v.actions.replaceChildren(counter, again);
    paint();
  });
}

const STAR = '<polygon points="50,12 61,38 89,40 67,58 74,86 50,71 26,86 33,58 11,40 39,38" fill="#ffd166" stroke="#b8860b" stroke-width="3"/>';

async function puzzles(s, v, lesson) {
  const target = clamp(store.data.puzzle.rating, (s.max || 1500) - 600, s.max || 1500);
  let mistakes = 0, done = 0, solvedClean = 0;
  for (let n = 0; n < s.count; n++) {
    const p = await pick({ min: Math.max(300, target - 250), max: Math.min(s.max || 3000, target + 150), themes: s.themes });
    if (!p) {
      if (!n) { v.feedback.textContent = 'The puzzle collection is not installed yet, so this step is skipped.'; return { scored: false }; }
      break;
    }
    $('#main').replaceChildren();
    const w = trainLayout();
    w.side.prepend(h('div', { class: 'lesson-top' }, progressBar(n / s.count), h('small', {}, `${lesson.title} · puzzle ${n + 1} of ${s.count}`)));
    const turn = p.fen.split(' ')[1] === 'w' ? 'Black' : 'White';
    w.text.replaceChildren(rich(s.text || ''), h('p', { class: 'question' }, `${turn} to move.`), h('small', { class: 'dim' }, `Puzzle rating ${p.rating}`));
    const r = await runExercise({ fen: p.fen, line: p.moves, opponentFirst: true }, w);
    markSeen(p.id); done++;
    if (r.solved && !r.mistakes) solvedClean++;
    else addCard({ id: 'p:' + p.id, kind: 'puzzle', fen: p.fen, line: p.moves, opponentFirst: true, title: 'Puzzle ' + p.id, text: 'Find the best move.' });
    mistakes += r.solved ? r.mistakes : Math.max(1, r.mistakes);
    award('puzzles', 2);
    if (n < s.count - 1) await continueButton(w);
    else { v.footer = w.footer; await continueButton(w); }
  }
  return { scored: done > 0, mistakes: mistakes > 0 ? Math.ceil(mistakes / 2) : 0, wait: false };
}
