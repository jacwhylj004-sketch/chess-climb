// Playing against the computer, with an optional coach (hints, take-backs and blunder warnings) for training games.
import { Board, Chess, colorName, uciOf } from './board.js';
import { BOTS, botMove, eloUpdate } from './bots.js';
import { engine } from './engine.js';
import { judge, explain, threat } from './coach.js';
import { show, scrollPage, modal } from './ui.js';
import { h, store, award, sound, sleep, startTiming, stopTiming, toast } from './util.js';
import { $ } from './util.js';
import { openReview } from './review.js';

const TIMES = [['none', 'No clock'], ['10+5', '10 min + 5 s'], ['15+10', '15 min + 10 s'], ['30+0', '30 min']];

export function recommendedBot() {
  const r = store.data.play.rating;
  // A slightly weaker opponent than you is best for learning to win cleanly; stronger ones teach you to defend.
  return BOTS.filter(b => !b.full).reduce((a, b) => Math.abs(b.elo - (r - 50)) < Math.abs(a.elo - (r - 50)) ? b : a);
}

export function playSetup(back) {
  show('Play the computer', back);
  const o = store.data.lastPlay ||= { bot: recommendedBot().id, color: 'random', mode: 'training', time: '15+10' };
  const rec = recommendedBot();
  const botList = h('div', { class: 'grid bots' });
  const paintBots = () => botList.replaceChildren(...BOTS.map(b => {
    const rec2 = store.data.bots[b.id];
    return h('button', { class: 'card bot' + (o.bot === b.id ? ' on' : '') + (b.id === rec.id ? ' next' : ''), onclick: () => { o.bot = b.id; paintBots(); } },
      h('b', {}, `${b.name} · ${b.elo}`), h('small', {}, b.about), h('small', { class: 'stat' }, (b.id === rec.id ? 'Suggested for you. ' : '') + (rec2 ? `You: ${rec2.w} won, ${rec2.d} drawn, ${rec2.l} lost` : '')));
  }));
  paintBots();
  const group = (key, list) => {
    const btns = list.map(([v, label]) => h('button', { onclick: () => { o[key] = v; paint(); } }, label));
    const paint = () => btns.forEach((b, i) => b.classList.toggle('on', o[key] === list[i][0]));
    paint();
    return h('span', { class: 'group' }, ...btns);
  };
  scrollPage(
    h('div', { class: 'intro' }, h('b', {}, 'Tip from the research: '), 'in a study of 44,213 online players, practice raised ratings more per hour than playing did. So ', h('b', {}, 'review every game'), ' you play: that turns it into practice. After each game the coach goes through it with you.'),
    h('h2', {}, 'Opponent'), botList,
    h('div', { class: 'opts' },
      h('div', { class: 'opt' }, h('b', {}, 'Your colour'), group('color', [['white', 'White'], ['black', 'Black'], ['random', 'Random']])),
      h('div', { class: 'opt' }, h('b', {}, 'Mode'), group('mode', [['training', 'Training (coach helps)'], ['rated', 'Rated (no help)']])),
      h('div', { class: 'opt' }, h('b', {}, 'Clock'), group('time', TIMES))),
    h('p', { class: 'hint' }, `Training games have hints, take-backs and warnings before blunders. Rated games count towards your playing rating (now ${store.data.play.rating}).`),
    h('button', { class: 'primary wide big', onclick: () => { store.save(); startGame({ ...o, color: o.color === 'random' ? (Math.random() < .5 ? 'white' : 'black') : o.color }, back); } }, 'Start game'));
}

export function resumeGame(back) {
  const g = store.data.current;
  if (!g) return playSetup(back);
  // The settings are passed on their own: a game that held itself could not be saved, and nothing after it would be kept.
  const { bot, color, mode, time } = g;
  startGame({ bot, color, mode, time }, back, g);
}

export function startGame(cfg, back, saved) {
  const bot = BOTS.find(b => b.id === cfg.bot) || BOTS[0];
  const training = cfg.mode === 'training';
  const me = cfg.color[0]; // 'w' or 'b'
  const game = saved || { id: Date.now().toString(36), bot: bot.id, color: cfg.color, mode: cfg.mode, time: cfg.time, moves: [], start: Date.now(), hints: 0, takebacks: 0,
    clock: cfg.time === 'none' ? null : { w: +cfg.time.split('+')[0] * 60000, b: +cfg.time.split('+')[0] * 60000, inc: +cfg.time.split('+')[1] * 1000 } };
  store.data.current = Object.assign(game, { cfg });
  store.save();
  show(`${bot.name} (${bot.elo})`, () => leaveGame(), h('button', { onclick: () => board.flip() }, 'Flip'));
  startTiming('play');
  engine.newGame();

  const host = h('div', { class: 'board-host' });
  const moveList = h('div', { class: 'movelist' });
  const coachIntro = training ? 'Training game: the coach will warn you before big mistakes.' : 'Rated game. Good luck!';
  const coachBox = h('div', { class: 'feedback' }, coachIntro);
  const clockMe = h('div', { class: 'clock' }), clockBot = h('div', { class: 'clock' });
  const status = h('div', { class: 'status' });
  const hintBtn = h('button', { onclick: hint, hidden: !training }, 'Hint');
  const threatBtn = h('button', { onclick: showThreat, hidden: !training }, 'Their threat?');
  const undoBtn = h('button', { onclick: takeBack, hidden: !training }, 'Take back');
  const resignBtn = h('button', { onclick: resign }, 'Resign');
  const drawBtn = h('button', { onclick: offerDraw }, 'Offer draw');
  const side = h('div', { class: 'side' },
    h('div', { class: 'player' }, h('b', {}, `${bot.name} (${bot.elo})`), clockBot),
    status, moveList, coachBox, h('div', { class: 'grow' }),
    h('div', { class: 'actions' }, hintBtn, threatBtn, undoBtn),
    h('div', { class: 'actions' }, drawBtn, resignBtn),
    h('div', { class: 'player' }, h('b', {}, 'You'), clockMe));
  $('#main').append(h('div', { class: 'train' }, h('div', { class: 'board-col' }, host), side));

  const board = new Board(host, { orientation: colorName(me), movable: null, onMove: m => userMoved(m) });
  for (const u of game.moves) board.chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  board.sync();
  let over = false, thinking = false, asking = false, hinted = null, tick = null, turnStart = 0, clockSide = null;
  paintMoves(); paintClocks();
  next();

  function next() {
    if (over) return;
    if (checkEnd()) return;
    if (board.turn === me) { board.setMovable(colorName(me)); status.textContent = 'Your move.'; startClock(); }
    else botTurn();
  }

  async function botTurn() {
    board.setMovable(null); thinking = true; status.textContent = `${bot.name} is thinking…`; startClock();
    const t0 = Date.now();
    const fen = board.fen;
    let u = null;
    try { u = await botMove(bot, fen); } catch (e) { u = null; }
    // Feel more natural: quick bots still take a moment.
    const wait = 450 + Math.random() * 700 - (Date.now() - t0);
    if (wait > 0) await sleep(wait);
    thinking = false;
    if (over || board.fen !== fen) return;
    if (!u) { toast('The engine could not move.'); return; }
    stopClock(true);
    const m = board.play(u);
    if (m) game.moves.push(uciOf(m));
    save(); paintMoves();
    next();
  }

  async function userMoved(move) {
    stopClock(true);
    board.shapes([]); coachBox.className = 'feedback'; coachBox.textContent = coachIntro; // a hint belongs to the position before this move
    const uci = uciOf(move);
    game.moves.push(uci);
    paintMoves();
    board.setMovable(null);
    if (training && store.data.opts.warnBlunders && !board.chess.isGameOver()) {
      status.textContent = 'Coach is checking your move…';
      const c = new Chess(); for (const u of game.moves.slice(0, -1)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const j = await judge(c.fen(), uci, 11);
      if (j && j.drop >= 15 && j.pBefore > 20) {
        const why = explain(c.fen(), uci, j);
        asking = true;
        const choice = await new Promise(res => {
          coachBox.className = 'feedback bad';
          coachBox.replaceChildren(h('b', {}, 'Careful! '), why || 'This move loses a lot.', h('div', { class: 'row' },
            h('button', { class: 'primary', onclick: () => res('back') }, 'Take it back'),
            h('button', { onclick: () => res('keep') }, 'Play it anyway')));
        });
        asking = false;
        coachBox.className = 'feedback';
        coachBox.textContent = choice === 'back' ? 'Good: look for checks, captures and threats, then try again.' : 'Played. We will look at it in the review.';
        if (choice === 'back') { game.takebacks++; board.undo(); game.moves.pop(); paintMoves(); save(); return next(); }
      }
    }
    save();
    next();
  }

  async function hint() {
    if (over || thinking || board.turn !== me) return;
    const fen = board.fen;
    coachBox.className = 'feedback';
    if (hinted && hinted.fen === fen) { // second tap: show the square too
      board.shapes([{ from: hinted.from, to: hinted.to, color: 'green' }]);
      coachBox.textContent = `Move it to ${hinted.to}. Before you do: can you see why?`;
      return;
    }
    game.hints++;
    coachBox.textContent = 'Thinking…';
    const r = await engine.analyse(fen, { depth: 14, urgent: true });
    if (!r.bestmove || board.fen !== fen) { coachBox.textContent = ''; return; }
    const from = r.bestmove.slice(0, 2);
    hinted = { fen, from, to: r.bestmove.slice(2, 4) };
    const piece = board.chess.get(from);
    board.shapes([{ sq: from, color: 'green' }]);
    coachBox.textContent = `Try moving your ${{ p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[piece.type]} on ${from}. (Tap Hint again for the square.)`;
  }

  async function showThreat() {
    if (over || board.turn !== me) return;
    coachBox.className = 'feedback'; coachBox.textContent = 'Looking…';
    const t = await threat(board.fen, 11);
    if (!t) { coachBox.textContent = 'No direct threat right now. Look for your own chances.'; return; }
    board.shapes([{ from: t.uci.slice(0, 2), to: t.uci.slice(2, 4), color: 'red' }]);
    coachBox.className = 'feedback bad'; coachBox.textContent = t.text;
  }

  function takeBack() {
    if (over || thinking || asking) return;
    board.shapes([]);
    const n = board.turn === me ? 2 : 1;
    if (game.moves.length < n) return;
    for (let i = 0; i < n; i++) { board.undo(); game.moves.pop(); }
    game.takebacks++;
    paintMoves(); save(); next();
  }

  function resign() {
    if (over) return;
    modal('Resign?', h('p', {}, 'The game will count as a loss.'), [['Yes, resign', () => finish(me === 'w' ? '0-1' : '1-0', 'resigned'), 'primary'], ['Keep playing']]);
  }
  async function offerDraw() {
    if (over || game.moves.length < 30) { toast(`${bot.name} declines: it is too early.`); return; }
    const r = await engine.analyse(board.fen, { depth: 12 });
    const s = r.lines[0] ? (board.turn === me ? -1 : 1) * (r.lines[0].cp ?? (r.lines[0].mate > 0 ? 1000 : -1000)) : 0;
    if (s <= 30) finish('1/2-1/2', 'agreed'); else toast(`${bot.name} declines the draw.`);
  }

  function checkEnd() {
    const c = board.chess;
    if (c.isCheckmate()) { finish(c.turn() === 'w' ? '0-1' : '1-0', 'checkmate'); return true; }
    if (c.isStalemate()) { finish('1/2-1/2', 'stalemate'); return true; }
    if (c.isInsufficientMaterial()) { finish('1/2-1/2', 'not enough pieces to mate'); return true; }
    if (c.isThreefoldRepetition()) { finish('1/2-1/2', 'repetition'); return true; }
    if (c.isDraw()) { finish('1/2-1/2', 'the fifty-move rule'); return true; }
    return false;
  }

  // Clocks
  function startClock() {
    if (!game.clock || over) return;
    clearInterval(tick); turnStart = Date.now();
    const side = clockSide = board.turn;
    tick = setInterval(() => {
      const left = game.clock[side] - (Date.now() - turnStart);
      paintClocks(side, left);
      if (left <= 0) { clearInterval(tick); game.clock[side] = 0; flag(side); }
    }, 200);
  }
  function stopClock(addInc) {
    if (!game.clock) return;
    clearInterval(tick);
    const side = clockSide;
    if (turnStart && side) { game.clock[side] -= Date.now() - turnStart; if (addInc && game.moves.length > 1) game.clock[side] += game.clock.inc; }
    turnStart = 0; paintClocks();
  }
  function flag(side) {
    // Running out of time loses, unless the other side cannot possibly mate.
    const c = board.chess, other = side === 'w' ? 'b' : 'w';
    const pieces = c.board().flat().filter(p => p && p.color === other && p.type !== 'k');
    const canMate = pieces.some(p => p.type !== 'b' && p.type !== 'n') || pieces.length >= 2;
    finish(canMate ? (side === 'w' ? '0-1' : '1-0') : '1/2-1/2', 'time');
  }
  function fmt(ms) { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function paintClocks(live, left) {
    if (!game.clock) { clockMe.hidden = clockBot.hidden = true; return; }
    const v = s => (live === s ? left : game.clock[s]);
    const bc = me === 'w' ? 'b' : 'w';
    clockMe.textContent = fmt(v(me)); clockBot.textContent = fmt(v(bc));
    clockMe.classList.toggle('low', v(me) < 30000); clockMe.classList.toggle('on', live === me); clockBot.classList.toggle('on', live === bc);
  }

  function paintMoves() {
    const hist = board.chess.history();
    const rows = [];
    for (let i = 0; i < hist.length; i += 2) rows.push(h('div', { class: 'mrow' }, h('i', {}, `${i / 2 + 1}.`), h('span', {}, hist[i]), h('span', {}, hist[i + 1] || '')));
    moveList.replaceChildren(...rows);
    moveList.scrollTop = moveList.scrollHeight;
  }
  function save() { store.data.current = game; store.save(); }

  function finish(result, reason) {
    if (over) return; over = true;
    clearInterval(tick); stopTiming();
    board.setMovable(null);
    const score = result === '1/2-1/2' ? .5 : (result === '1-0') === (me === 'w') ? 1 : 0;
    const rec = store.data.bots[bot.id] ||= { w: 0, d: 0, l: 0 };
    if (score === 1) rec.w++; else if (score === .5) rec.d++; else rec.l++;
    let ratingText = '';
    if (!training && game.moves.length >= 4) {
      const before = store.data.play.rating;
      store.data.play.rating = eloUpdate(before, bot.elo, score, store.data.play.n);
      store.data.play.n++;
      (store.data.play.history ||= []).push([Date.now(), store.data.play.rating]);
      const d = store.data.play.rating - before;
      ratingText = `Rating ${d >= 0 ? '+' : ''}${d} → ${store.data.play.rating}`;
    }
    const record = { id: game.id, date: Date.now(), bot: bot.id, botName: bot.name, botElo: bot.elo, color: me, mode: game.mode, result, reason, moves: game.moves.slice(), hints: game.hints, takebacks: game.takebacks, pgn: pgn(result) };
    store.data.games.push(record);
    if (store.data.games.length > 150) store.data.games.shift();
    store.data.current = null;
    award('games', 10);
    store.save();
    sound(score === 1 ? 'win' : score === 0 ? 'bad' : 'good');
    const title = score === 1 ? 'You won!' : score === .5 ? 'Draw' : `${bot.name} won`;
    status.textContent = `${title} (${reason}).`;
    modal(title, h('div', {}, h('p', {}, `${result} by ${reason}.`), ratingText ? h('p', { class: 'xp' }, ratingText) : null,
      h('p', {}, h('b', {}, 'Now review the game. '), 'Learning from your own mistakes is one of the best kinds of practice.')),
    [['Review with the coach', () => openReview(record, back), 'primary'], ['Rematch', () => startGame({ ...game.cfg, color: game.cfg.color }, back)], ['Done', back]]);
  }

  function pgn(result) {
    const c = new Chess(); for (const u of game.moves) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    c.setHeader('Event', game.mode === 'training' ? 'Training game' : 'Rated game');
    c.setHeader('Date', new Date().toISOString().slice(0, 10).replace(/-/g, '.'));
    c.setHeader('White', me === 'w' ? 'You' : `${bot.name} (${bot.elo})`);
    c.setHeader('Black', me === 'b' ? 'You' : `${bot.name} (${bot.elo})`);
    c.setHeader('Result', result);
    return c.pgn();
  }

  function leaveGame() {
    if (over) return back();
    clearInterval(tick); stopTiming();
    stopClock(false); save();
    toast('Game saved. Continue it from the home screen.');
    back();
  }
}
