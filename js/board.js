// The chessboard: Lichess's Chessground for the look and the dragging, chess.js for the rules.
import { Chessground } from '../vendor/chessground.js';
import { Chess } from '../vendor/chess.js';
import { h, store, sound } from './util.js';

export { Chess };
export const uciOf = m => m.from + m.to + (m.promotion || '');
export const parseUci = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
export const colorName = c => c === 'w' ? 'white' : 'black';

export function legalDests(chess) {
  const dests = new Map();
  for (const m of chess.moves({ verbose: true })) {
    if (!dests.has(m.from)) dests.set(m.from, []);
    dests.get(m.from).push(m.to);
  }
  return dests;
}

// Plays a move given as UCI text on a chess.js board. Returns the move, or null if it is not legal.
export function tryMove(chess, uci) {
  try { return chess.move(parseUci(uci)); } catch (e) { return null; }
}

export class Board {
  /**
   * opts: orientation ('white'|'black'), fen, movable ('white'|'black'|'both'|null),
   * onMove(move, board) called after the person makes a legal move (the move is already on the board).
   */
  constructor(el, opts = {}) {
    this.opts = opts;
    this.el = h('div', { class: 'board-wrap theme-' + store.data.opts.theme });
    this.cgEl = h('div', { class: 'cg-host' });
    this.el.append(this.cgEl);
    el.append(this.el);
    this.chess = new Chess(opts.fen || undefined);
    this.movableColor = opts.movable === undefined ? 'both' : opts.movable;
    this.cg = Chessground(this.cgEl, {
      fen: this.chess.fen(),
      orientation: opts.orientation || 'white',
      coordinates: store.data.opts.coords,
      animation: { enabled: store.data.opts.animation, duration: 220 },
      highlight: { lastMove: true, check: true },
      premovable: { enabled: false },
      draggable: { showGhost: true },
      drawable: { enabled: true, visible: true },
      movable: { free: false, showDests: true, events: { after: (o, d) => this.userMoved(o, d) } },
    });
    this.sync();
  }

  get fen() { return this.chess.fen(); }
  get turn() { return this.chess.turn(); }

  load(fen, lastMove) {
    this.chess = new Chess(fen);
    this.sync(lastMove);
  }

  // Shows the chess.js position on the board and sets who may move.
  sync(lastMove) {
    const turn = colorName(this.chess.turn());
    const can = this.movableColor === 'both' ? turn : this.movableColor === turn ? turn : undefined;
    this.cg.set({
      fen: this.chess.fen(),
      turnColor: turn,
      check: this.chess.inCheck() ? turn : false,
      lastMove: lastMove || undefined,
      movable: { color: can, dests: can && !this.locked ? legalDests(this.chess) : new Map() },
    });
  }

  setMovable(color) { this.movableColor = color; this.sync(this.cg.state.lastMove); }
  lock(on = true) { this.locked = on; this.sync(this.cg.state.lastMove); }
  orientation(o) { this.cg.set({ orientation: o }); }
  flip() { this.cg.toggleOrientation(); }

  async userMoved(from, to) {
    const piece = this.chess.get(from);
    let promotion;
    if (piece && piece.type === 'p' && (to[1] === '8' || to[1] === '1')) {
      promotion = store.data.opts.autoQueen ? 'q' : await this.choosePromotion(to, piece.color);
      if (!promotion) { this.sync(this.cg.state.lastMove); return; }
    }
    let move;
    try { move = this.chess.move({ from, to, promotion }); } catch (e) { move = null; }
    if (!move) { this.sync(this.cg.state.lastMove); return; }
    this.afterMove(move, true);
    if (this.opts.onMove) this.opts.onMove(move, this);
  }

  afterMove(move, byUser) {
    if (move.promotion || move.flags.includes('e') || move.flags.includes('k') || move.flags.includes('q') || !byUser) {
      // the board needs the full position for promotions, en passant and castling (and engine moves)
      this.cg.set({ fen: this.chess.fen() });
    }
    this.sync([move.from, move.to]);
    sound(this.chess.inCheck() ? 'check' : move.captured ? 'capture' : 'move');
  }

  // Plays a move for the computer or a scripted reply. Accepts UCI text or a move object.
  play(m) {
    const spec = typeof m === 'string' ? parseUci(m) : m;
    let move;
    try { move = this.chess.move(spec); } catch (e) { move = null; }
    if (!move) return null;
    this.cg.move(move.from, move.to);
    this.afterMove(move, false);
    return move;
  }

  undo() {
    const m = this.chess.undo();
    const hist = this.chess.history({ verbose: true });
    const last = hist[hist.length - 1];
    this.cg.set({ fen: this.chess.fen() });
    this.sync(last ? [last.from, last.to] : undefined);
    return m;
  }

  // shapes: [{from, to, color}] arrows or [{sq, color}] circles. Colours: green, red, blue, yellow.
  shapes(list = []) {
    this.cg.setAutoShapes(list.map(s => s.to ? { orig: s.from, dest: s.to, brush: s.color || 'green' } : { orig: s.sq, brush: s.color || 'green' }));
  }

  choosePromotion(square, color) {
    return new Promise(resolve => {
      const pieces = ['q', 'r', 'b', 'n'];
      const box = h('div', { class: 'promo' },
        h('div', { class: 'promo-inner' },
          h('b', {}, 'Promote to'),
          h('div', { class: 'promo-row' }, ...pieces.map(p => h('button', { class: `promo-btn cg-wrap`, onclick: () => { box.remove(); resolve(p); } },
            h('piece', { class: `${colorName(color)} ${{ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[p]}` })))),
          h('button', { onclick: () => { box.remove(); resolve(null); } }, 'Cancel')));
      this.el.append(box);
    });
  }

  destroy() { this.cg.destroy(); this.el.remove(); }
}

// Moves for a lone piece on an otherwise empty board (used by the first lessons, which have no kings).
export function pieceDests(type, sq, blocked = new Set()) {
  const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1, out = [];
  const add = (x, y) => { if (x >= 0 && x < 8 && y >= 0 && y < 8) { const s = String.fromCharCode(97 + x) + (y + 1); if (!blocked.has(s)) { out.push(s); return true; } } return false; };
  const slide = dirs => dirs.forEach(([dx, dy]) => { for (let i = 1; i < 8; i++) if (!add(f + dx * i, r + dy * i)) break; });
  const R = [[1, 0], [-1, 0], [0, 1], [0, -1]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (type === 'r') slide(R);
  if (type === 'b') slide(B);
  if (type === 'q') slide([...R, ...B]);
  if (type === 'k') [...R, ...B].forEach(([dx, dy]) => add(f + dx, r + dy));
  if (type === 'n') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([dx, dy]) => add(f + dx, r + dy));
  if (type === 'p') { add(f, r + 1); if (r === 1 && !blocked.has(String.fromCharCode(97 + f) + (r + 2)) && !blocked.has(String.fromCharCode(97 + f) + (r + 1))) add(f, r + 2); }
  return out;
}

// Material count from White's point of view (pawn = 1).
export function material(chess) {
  const v = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  let s = 0;
  for (const row of chess.board()) for (const p of row) if (p) s += (p.color === 'w' ? 1 : -1) * v[p.type];
  return s;
}

// A board that only shows a position (any position, even without kings), with optional arrows.
export function staticBoard(host, fen, { orientation = 'white', arrows = [] } = {}) {
  const wrap = h('div', { class: 'board-wrap theme-' + store.data.opts.theme }); const el = h('div', { class: 'cg-host' });
  wrap.append(el); host.append(wrap);
  const cg = Chessground(el, { fen: fen.split(' ')[0], orientation, viewOnly: true, coordinates: store.data.opts.coords,
    drawable: { enabled: false, visible: true, autoShapes: arrows.map(([from, to, color]) => ({ orig: from, dest: to, brush: color || 'green' })) } });
  return cg;
}
