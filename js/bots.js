// The computer opponents. The weakest ones are made from Stockfish's list of candidate moves, choosing worse moves
// on purpose in a human way (more often when the difference looks small, and now and then a plain oversight).
// From about 1320 up, Stockfish's own strength limit is used. All ratings are rough guides, not exact.
import { engine, scoreCp } from './engine.js';
import { Chess } from './board.js';

export const BOTS = [
  { id: 1, name: 'Pip', elo: 250, about: 'Just learned how the pieces move. Leaves pieces hanging all the time.', temp: 700, oops: .45, depth: 4 },
  { id: 2, name: 'Rookie Rae', elo: 400, about: 'Takes free pieces when it sees them, but often misses threats.', temp: 420, oops: .25, depth: 5 },
  { id: 3, name: 'Benny', elo: 550, about: 'Knows the basics. Still blunders a piece most games.', temp: 300, oops: .16, depth: 6 },
  { id: 4, name: 'Clara', elo: 700, about: 'Sees simple forks and checks. Makes one or two big mistakes a game.', temp: 210, oops: .1, depth: 7 },
  { id: 5, name: 'Dev', elo: 850, about: 'Develops pieces and castles. Misses two-move tactics.', temp: 150, oops: .065, depth: 8 },
  { id: 6, name: 'Esme', elo: 1000, about: 'A solid club beginner. Punishes pieces left hanging.', temp: 105, oops: .04, depth: 9 },
  { id: 7, name: 'Felix', elo: 1150, about: 'Plays sensible chess and spots most one-move tactics.', temp: 70, oops: .025, depth: 10 },
  { id: 8, name: 'Grace', elo: 1320, about: 'Stockfish at its lowest set strength.', uci: 1320 },
  { id: 9, name: 'Hugo', elo: 1500, about: 'A strong casual player.', uci: 1500 },
  { id: 10, name: 'Iris', elo: 1700, about: 'A good club player.', uci: 1700 },
  { id: 11, name: 'Jonas', elo: 1900, about: 'A strong club player.', uci: 1900 },
  { id: 12, name: 'Kai', elo: 2100, about: 'Expert strength.', uci: 2100 },
  { id: 13, name: 'Lena', elo: 2300, about: 'Master strength.', uci: 2300 },
  { id: 14, name: 'Grandmaster Gus', elo: 2500, about: 'Grandmaster strength.', uci: 2500 },
  { id: 15, name: 'Stockfish 19', elo: 3000, about: 'Full strength on this tablet. Not meant to be beaten.', full: true },
];

// Chooses the computer's move. Returns UCI text.
export async function botMove(bot, fen) {
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  if (legal.length === 1) return legal[0].lan;
  if (bot.full) return (await engine.analyse(fen, { movetime: 1500, depth: 22 })).bestmove;
  if (bot.uci) return (await engine.analyse(fen, { elo: bot.uci, movetime: 600 + Math.random() * 600 })).bestmove;

  // A plain oversight: any legal move, slightly favouring captures and checks as a beginner would.
  if (Math.random() < bot.oops) {
    const weights = legal.map(m => 1 + (m.captured ? 2 : 0) + (m.san.includes('+') ? 1 : 0));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < legal.length; i++) { r -= weights[i]; if (r <= 0) return legal[i].lan; }
  }
  const res = await engine.analyse(fen, { depth: bot.depth, multipv: Math.min(8, legal.length) });
  const lines = res.lines.filter(l => l.pv && l.pv.length);
  if (!lines.length) return res.bestmove || legal[0].lan;
  // Never miss a mate in one: even beginners spot those most of the time.
  if (lines[0].mate === 1 && Math.random() < .85) return lines[0].pv[0];
  const best = scoreCp(lines[0]);
  const w = lines.map(l => Math.exp(-(best - scoreCp(l)) / bot.temp));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lines.length; i++) { r -= w[i]; if (r <= 0) return lines[i].pv[0]; }
  return lines[0].pv[0];
}

// Elo expected score and update. K is larger while there are few games, so the estimate settles quickly.
export function eloUpdate(rating, opp, score, n) {
  const k = n < 10 ? 60 : n < 30 ? 40 : 24;
  const exp = 1 / (1 + Math.pow(10, (opp - rating) / 400));
  return Math.round(rating + k * (score - exp));
}
