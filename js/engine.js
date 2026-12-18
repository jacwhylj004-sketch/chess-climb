// Stockfish 19 (lite, single-threaded WebAssembly) running in a background worker, so the screen never freezes.
// One engine is shared by the whole app. Jobs run one at a time; a new urgent job stops the one running.

import { Chess } from '../vendor/chess.js';
const WORKER = 'vendor/stockfish-19-lite-single.js';

// True if the position is legal and the side that has just moved is not in check.
export function safeFen(fen) {
  try {
    const c = new Chess(fen);
    if (c.isGameOver()) return !c.isCheckmate() && !c.isStalemate() ? true : false;
    const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-';
    return !new Chess(p.join(' ')).inCheck();
  } catch (e) { return false; }
}

class Engine {
  constructor() {
    this.worker = null; this.ready = null; this.queue = Promise.resolve(); this.current = null; this.listeners = [];
  }

  start() {
    if (this.ready) return this.ready;
    this.ready = new Promise((resolve, reject) => {
      try { this.worker = new Worker(WORKER); } catch (e) { reject(e); return; }
      this.worker.onmessage = e => { const line = typeof e.data === 'string' ? e.data : String(e.data); for (const l of this.listeners.slice()) l(line); };
      this.worker.onerror = e => reject(e);
      const t = setTimeout(() => reject(new Error('The chess engine did not start.')), 20000);
      this.waitFor('uciok', () => {
        this.send('setoption name Hash value 32');
        this.send('setoption name UCI_ShowWDL value false');
        this.waitFor('readyok', () => { clearTimeout(t); resolve(); });
        this.send('isready');
      });
      this.send('uci');
    });
    // If it ever fails to start, forget the failed try, so the next move or hint starts it afresh.
    this.ready.catch(() => { if (this.worker) this.worker.terminate(); this.worker = null; this.ready = null; this.listeners = []; });
    return this.ready;
  }

  send(cmd) { this.worker.postMessage(cmd); }
  waitFor(prefix, fn) {
    const l = line => { if (line.startsWith(prefix)) { this.listeners.splice(this.listeners.indexOf(l), 1); fn(line); } };
    this.listeners.push(l);
  }

  /**
   * Analyses a position. opts: depth, movetime (ms), multipv, elo (play at a limited strength), skill (0-20),
   * urgent (stop whatever is running first), onInfo(lines) for live updates.
   * Resolves to {bestmove, lines:[{pv:[uci], cp, mate, depth}]} with scores from the side to move's point of view.
   */
  analyse(fen, opts = {}) {
    if (opts.urgent && this.current) this.send('stop');
    const job = this.queue.then(() => this.run(fen, opts));
    this.queue = job.catch(() => {});
    return job;
  }

  async run(fen, opts) {
    await this.start();
    // Stockfish stops working altogether if given an impossible position, so those are never sent.
    if (!safeFen(fen)) return { bestmove: null, lines: [] };
    return new Promise(resolve => {
      const multipv = opts.multipv || 1;
      const lines = [];
      this.current = { fen };
      const l = line => {
        if (line.startsWith('info') && line.includes(' pv ')) {
          const get = k => { const m = line.match(new RegExp(` ${k} (-?\\d+)`)); return m ? +m[1] : undefined; };
          const idx = (get('multipv') || 1) - 1;
          const mate = get('score mate'), cp = get('score cp');
          if (line.includes('lowerbound') || line.includes('upperbound')) return;
          lines[idx] = { depth: get('depth'), cp: mate === undefined ? cp : undefined, mate, pv: line.split(' pv ')[1].trim().split(' ') };
          if (opts.onInfo) opts.onInfo(lines.filter(Boolean));
        } else if (line.startsWith('bestmove')) {
          this.listeners.splice(this.listeners.indexOf(l), 1);
          this.current = null;
          const best = line.split(' ')[1];
          resolve({ bestmove: best === '(none)' ? null : best, lines: lines.filter(Boolean) });
        }
      };
      this.listeners.push(l);
      this.send(`setoption name MultiPV value ${multipv}`);
      if (opts.elo) {
        this.send('setoption name UCI_LimitStrength value true');
        this.send(`setoption name UCI_Elo value ${opts.elo}`);
      } else this.send('setoption name UCI_LimitStrength value false');
      this.send(`setoption name Skill Level value ${opts.skill ?? 20}`);
      this.send(`position fen ${fen}`);
      const go = ['go'];
      if (opts.depth) go.push('depth', opts.depth);
      if (opts.movetime) go.push('movetime', opts.movetime);
      if (opts.nodes) go.push('nodes', opts.nodes);
      if (go.length === 1) go.push('depth', 12);
      this.send(go.join(' '));
    });
  }

  stop() { if (this.current) this.send('stop'); }
  newGame() { this.queue = this.queue.then(async () => { await this.start(); this.send('ucinewgame'); }).catch(() => {}); }
}

export const engine = new Engine();

// Chance of winning (0-100) for a score in centipawns, from Lichess's published formula.
export const winPct = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
// A score as one number in centipawns, with mates turned into very large values.
export const scoreCp = l => l.mate !== undefined ? (l.mate > 0 ? 10000 - l.mate * 10 : -10000 - l.mate * 10) : l.cp;
// Lichess's accuracy for one move, from the drop in winning chances.
export const moveAccuracy = drop => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.max(0, drop)) - 3.1669));
export const evalText = l => l.mate !== undefined ? (l.mate > 0 ? '#' : '#-') + Math.abs(l.mate) : (l.cp > 0 ? '+' : '') + (l.cp / 100).toFixed(1);
