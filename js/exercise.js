// Solving positions: used by lessons, puzzles, mistake reviews and opening drills.
import { Board, Chess, colorName, parseUci, uciOf } from './board.js';
import { judge, explain } from './coach.js';
import { engine, winPct, scoreCp } from './engine.js';
import { h, sound, sleep } from './util.js';

/**
 * ex: {fen, line:[uci], opponentFirst, goal ('mate'|'check'|'good'|'rule'), accept:[uci], wrongWhy:{uci:text}, orientation, note}
 * ui: {host (board element), feedback (element), actions (element)}
 * Resolves to {solved, mistakes, shown}.
 */
export function runExercise(ex, ui) {
  return new Promise(resolve => {
    const start = new Chess(ex.fen);
    const firstMover = start.turn();
    const userColor = ex.opponentFirst ? (firstMover === 'w' ? 'b' : 'w') : firstMover;
    const line = ex.line || [];
    let idx = 0, mistakes = 0, busy = false, finished = false, hintLevel = 0;
    const board = new Board(ui.host, {
      fen: ex.fen, orientation: ex.orientation || colorName(userColor), movable: null,
      onMove: move => onUser(move),
    });
    const say = (text, cls = '') => { ui.feedback.className = 'feedback ' + cls; ui.feedback.replaceChildren(...[].concat(text).filter(x => x !== null && x !== undefined)); };
    const hintBtn = h('button', { onclick: hint }, 'Hint');
    const showBtn = h('button', { onclick: showSolution, hidden: true }, 'Show me');
    ui.actions.replaceChildren(hintBtn, showBtn);

    function userTurn() { board.setMovable(colorName(userColor)); }
    async function begin() {
      if (ex.opponentFirst && line.length) {
        board.setMovable(null);
        await sleep(650);
        board.play(line[0]); idx = 1;
      }
      userTurn();
    }
    begin();

    async function onUser(move) {
      if (busy || finished) return;
      const uci = uciOf(move);
      const expected = line[idx];
      const firstUserMove = idx === (ex.opponentFirst ? 1 : 0);
      const mated = board.chess.isCheckmate();
      let ok = uci === expected || mated
        || (firstUserMove && (ex.accept || []).includes(uci))
        || (ex.goal === 'check' && board.chess.inCheck());
      let alternative = ok && uci !== expected;
      if (!ok && ex.goal === 'good' && firstUserMove) {
        busy = true; board.setMovable(null); say('Checking your move…');
        const before = new Chess(board.fen); before.undo();
        const fenBefore = (() => { const c = new Chess(ex.fen); for (const u of line.slice(0, idx)) c.move(parseUci(u)); return c.fen(); })();
        const j = await judge(fenBefore, uci, 12);
        busy = false;
        if (j && j.drop < 6) { ok = true; alternative = true; }
      }
      if (ok) {
        sound('good');
        if (alternative || idx + 1 >= line.length) return done(true, alternative && !mated ? 'Good move!' : null);
        idx++;
        say('Correct! Keep going…', 'good');
        board.setMovable(null);
        await sleep(450);
        board.play(line[idx]); idx++;
        if (idx >= line.length) return done(true);
        userTurn();
        return;
      }
      // Wrong: explain why, then put the move back.
      mistakes++;
      busy = true; board.setMovable(null); sound('bad');
      let why = (ex.wrongWhy || {})[uci];
      if (!why) {
        say('Not quite. Thinking about why…', 'bad');
        const fenBefore = (() => { const c = new Chess(ex.fen); for (const u of line.slice(0, idx)) c.move(parseUci(u)); return c.fen(); })();
        try { const j = await judge(fenBefore, uci, 11); why = j && j.drop > 5 ? explainWrong(fenBefore, uci, j) : 'That is not bad, but there is something better here.'; }
        catch (e) { why = 'Not this one.'; }
      }
      say([h('b', {}, 'Not this one. '), why], 'bad');
      await sleep(1300);
      board.undo();
      busy = false;
      if (mistakes >= 2) showBtn.hidden = false;
      userTurn();
    }

    function explainWrong(fen, uci, j) {
      const text = explain(fen, uci, j);
      // In an exercise, do not give the answer away in the explanation.
      return text.replace(new RegExp(`${escapeRe(j.bestSan)} (was stronger|wins [^.]*|gets [^.]*)\\.`), '').replace(/starting [^.]*\./, '.').replace(/ checkmate in one: [^.]*\./, ' a checkmate in one.').replace(/, starting [^.]*/, '').trim() || 'There is something stronger. Look for checks, captures and threats.';
    }

    function hint() {
      if (finished || idx >= line.length) return;
      const m = parseUci(line[idx]);
      hintLevel++;
      if (hintLevel === 1) { board.shapes([{ sq: m.from, color: 'green' }]); say('Hint: this piece moves.', ''); }
      else board.shapes([{ from: m.from, to: m.to, color: 'green' }]);
    }

    async function showSolution() {
      if (finished) return;
      finished = true; board.setMovable(null);
      for (; idx < line.length; idx++) {
        const m = parseUci(line[idx]);
        board.shapes([{ from: m.from, to: m.to, color: 'blue' }]);
        await sleep(700);
        board.play(line[idx]);
      }
      board.shapes([]);
      end({ solved: false, mistakes, shown: true }, 'This was the answer. It will come back later so you can try again.');
    }

    function done(solved, msg) {
      if (finished) return; finished = true;
      board.setMovable(null);
      end({ solved, mistakes, shown: false }, msg || (mistakes ? 'Solved.' : 'Correct!'));
    }
    function end(result, text) {
      board.shapes([]);
      say([h('b', {}, text), ex.note ? h('p', {}, ex.note) : null], result.solved ? 'good' : '');
      hintBtn.hidden = true; showBtn.hidden = true;
      if (result.solved && !result.mistakes) sound('win');
      resolve(Object.assign(result, { board }));
    }
  });
}
const escapeRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Play a position out against Stockfish. ex: {fen, goal: 'mate'|'promote'|'hold', moves, orientation}
 * Resolves {solved}.
 */
export function runPlayout(ex, ui) {
  return new Promise(resolve => {
    const start = new Chess(ex.fen);
    const userColor = start.turn();
    let userMoves = 0, finished = false;
    const board = new Board(ui.host, { fen: ex.fen, orientation: ex.orientation || colorName(userColor), movable: colorName(userColor), onMove: m => onUser(m) });
    const say = (t, cls = '') => { ui.feedback.className = 'feedback ' + cls; ui.feedback.replaceChildren(...[].concat(t).filter(x => x !== null && x !== undefined)); };
    const goalText = ex.goal === 'mate' ? `Checkmate within ${ex.moves} moves.` : ex.goal === 'promote' ? `Promote safely within ${ex.moves} moves.` : `Hold the draw for ${ex.moves} moves.`;
    const counter = h('span', {}, '');
    const paint = () => { counter.textContent = `Move ${userMoves} of ${ex.moves}`; };
    paint();
    const restart = h('button', { onclick: () => { finished = true; board.destroy(); resolve(runPlayout(ex, ui)); } }, 'Start again');
    ui.actions.replaceChildren(counter, restart);
    say(goalText);

    async function onUser(move) {
      if (finished) return;
      userMoves++; paint();
      board.setMovable(null);
      const c = board.chess;
      if (c.isCheckmate()) return end(ex.goal !== 'hold' || true, 'Checkmate! Well done.');
      if (c.isStalemate()) return end(ex.goal === 'hold', ex.goal === 'hold' ? 'Stalemate: a draw. You held!' : 'Stalemate! The game is a draw. Always leave the king a move.');
      if (c.isDraw()) return end(ex.goal === 'hold', ex.goal === 'hold' ? 'Draw. You held!' : 'That is a draw. Try again.');
      if (ex.goal === 'promote' && move.promotion) {
        const r = await engine.analyse(c.fen(), { depth: 12 });
        const ok = r.lines[0] && -scoreCp(r.lines[0]) >= 400;
        return end(ok, ok ? 'Promoted, and the win is safe. Well done!' : 'You promoted, but it is no longer winning. Try again.');
      }
      if (ex.goal === 'hold' && userMoves >= ex.moves) {
        const r = await engine.analyse(c.fen(), { depth: 12 });
        const ok = !r.lines[0] || -scoreCp(r.lines[0]) > -200;
        return end(ok, ok ? `You held for ${ex.moves} moves. Draw!` : 'The position slipped away. Try again.');
      }
      if (ex.goal !== 'hold' && userMoves >= ex.moves) return end(false, 'Out of moves. Try again: use the method from the lesson.');
      say('Stockfish is thinking…');
      const r = await engine.analyse(c.fen(), { depth: 14, movetime: 900 });
      if (finished) return;
      if (!r.bestmove) return end(false, 'Game over.');
      board.play(r.bestmove);
      if (c.isCheckmate()) return end(false, 'You were checkmated.');
      if (c.isDraw()) return end(ex.goal === 'hold', ex.goal === 'hold' ? 'Draw. You held!' : 'That is a draw. Try again.');
      // Has the win (or the draw) slipped away?
      const r2 = await engine.analyse(c.fen(), { depth: 12 });
      const mine = r2.lines[0] ? scoreCp(r2.lines[0]) : 0;
      if (ex.goal !== 'hold' && mine < 150) return end(false, 'The win has slipped away. Try again.');
      if (ex.goal === 'hold' && mine < -350) return end(false, 'That lets White win. Try again: keep your rook active.');
      say(goalText);
      board.setMovable(colorName(userColor));
    }
    function end(ok, text) {
      finished = true; board.setMovable(null);
      say(h('b', {}, text), ok ? 'good' : 'bad');
      sound(ok ? 'win' : 'bad');
      if (ok) { restart.remove(); resolve({ solved: true, board }); }
    }
  });
}
