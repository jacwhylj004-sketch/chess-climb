// The puzzle collection: a selection from the Lichess puzzle database (CC0), split into files by rating so only
// the files near your level are read. Each puzzle: [id, fen, moves, rating, themes].
// As in Lichess, the FEN is the position before the opponent's move; the first move is theirs.
import { store, shuffle } from './util.js';

let index = null;
const files = new Map();

export async function loadIndex() {
  if (index) return index;
  try { index = await (await fetch('puzzles/index.json')).json(); }
  catch (e) { index = { bands: [], themes: {}, total: 0 }; }
  return index;
}
async function band(file) {
  if (!files.has(file)) files.set(file, fetch('puzzles/' + file).then(r => r.json()).then(rows => rows.map(toPuzzle)).catch(() => []));
  return files.get(file);
}
const toPuzzle = r => ({ id: r[0], fen: r[1], moves: r[2].split(' '), rating: r[3], themes: r[4].split(' ') });

/** Finds a puzzle near `rating` (widening the range if needed), optionally with any of `themes`, not seen lately. */
export async function pick({ rating, min, max, themes = [], avoid = new Set() } = {}) {
  const idx = await loadIndex();
  if (!idx.bands.length) return null;
  const seen = new Set(store.data.puzzle.recent || []);
  const lo = min ?? (rating - 120), hi = max ?? (rating + 120);
  const tries = min !== undefined ? [[lo, hi], [lo - 200, hi + 200]] : [[lo, hi], [lo - 150, hi + 150], [lo - 400, hi + 400], [0, 4000]];
  for (const [a, b] of tries) {
    const bands = idx.bands.filter(x => x.hi >= a && x.lo <= b);
    const pool = [];
    for (const x of shuffle(bands.slice())) {
      for (const p of await band(x.file)) {
        if (p.rating < a || p.rating > b || seen.has(p.id) || avoid.has(p.id)) continue;
        if (themes.length && !themes.some(t => p.themes.includes(t))) continue;
        pool.push(p);
      }
      if (pool.length > 40) break;
    }
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
  }
  return null;
}

export async function byId(id) {
  const idx = await loadIndex();
  for (const x of idx.bands) { const p = (await band(x.file)).find(q => q.id === id); if (p) return p; }
  return null;
}

export function markSeen(id) {
  const r = store.data.puzzle.recent ||= [];
  r.push(id); if (r.length > 3000) r.splice(0, r.length - 3000);
}

// Puzzle themes shown in the theme list, with short descriptions (names follow Lichess).
export const THEMES = {
  hangingPiece: ['Hanging piece', 'Something left undefended.'],
  fork: ['Fork', 'One piece attacks two.'],
  pin: ['Pin', 'A piece that cannot move without losing more.'],
  skewer: ['Skewer', 'Attack a big piece to win the one behind.'],
  discoveredAttack: ['Discovered attack', 'Move a piece to uncover an attack.'],
  doubleCheck: ['Double check', 'Check with two pieces at once.'],
  mateIn1: ['Mate in 1', 'Find the checkmate.'],
  mateIn2: ['Mate in 2', 'Two-move checkmates.'],
  mateIn3: ['Mate in 3', 'Three-move checkmates.'],
  backRankMate: ['Back-rank mate', 'Mate on the back rank.'],
  smotheredMate: ['Smothered mate', 'A knight mates a boxed-in king.'],
  capturingDefender: ['Remove the defender', 'Take the guard, win the piece.'],
  deflection: ['Deflection', 'Lure a defender away.'],
  attraction: ['Attraction', 'Lure a piece onto a bad square.'],
  trappedPiece: ['Trapped piece', 'A piece with nowhere to go.'],
  sacrifice: ['Sacrifice', 'Give material to win more.'],
  intermezzo: ['In-between move', 'A surprise move before the expected one.'],
  quietMove: ['Quiet move', 'A strong move that is not a check or capture.'],
  defensiveMove: ['Defence', 'Save the position.'],
  advancedPawn: ['Advanced pawn', 'Pawns about to promote.'],
  kingsideAttack: ['Kingside attack', 'Go for the king.'],
  opening: ['Opening', 'Tactics in the first moves.'],
  middlegame: ['Middlegame', 'Tactics in the middle of the game.'],
  endgame: ['Endgame', 'Few pieces left.'],
  pawnEndgame: ['Pawn endgame', 'Kings and pawns.'],
  rookEndgame: ['Rook endgame', 'The most common endgame.'],
  zugzwang: ['Zugzwang', 'Every move makes it worse.'],
  xRayAttack: ['X-ray', 'Attack through a piece.'],
  clearance: ['Clearance', 'Clear a square or line.'],
  interference: ['Interference', 'Block a defender.'],
  crushing: ['Crushing', 'Win decisively.'],
  long: ['Long puzzles', 'Three moves or more.'],
};
