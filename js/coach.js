// The coach: judges moves with Stockfish and explains, in plain words, what a mistake allows or what was missed.
import { engine, winPct, scoreCp, evalText } from './engine.js';
import { Chess, parseUci } from './board.js';
import { PIECE_NAME, PIECE_VALUE } from './util.js';

// Mover's view: chance of winning after a position's best line, where the line's score is for the side to move.
const pctFor = (line, sideToMoveIsMover) => line ? (sideToMoveIsMover ? winPct(scoreCp(line)) : 100 - winPct(scoreCp(line))) : 50;

export function sanOf(fen, uci) {
  try { const c = new Chess(fen); return c.move(parseUci(uci)).san; } catch (e) { return uci; }
}
export function sanLine(fen, pv, n = 6) {
  const c = new Chess(fen), out = [];
  for (const u of pv.slice(0, n)) { try { out.push(c.move(parseUci(u)).san); } catch (e) { break; } }
  return out;
}

/**
 * How good was a move? Returns {drop (0-100, chance of winning lost), cls ('best'|'good'|'inaccuracy'|'mistake'|'blunder'),
 * best (uci), bestSan, before (analysis before), after (analysis after), mate (true if the move mates)}.
 */
export async function judge(fen, uci, depth = 12, before) {
  before ||= await engine.analyse(fen, { depth });
  const c = new Chess(fen);
  let m; try { m = c.move(parseUci(uci)); } catch (e) { return null; }
  const b = before.lines[0];
  const pBefore = pctFor(b, true);
  if (c.isCheckmate()) return { drop: 0, cls: 'best', best: before.bestmove, bestSan: sanOf(fen, before.bestmove), before, after: null, mate: true, san: m.san };
  let pAfter;
  let after = null;
  if (c.isStalemate() || c.isDraw()) pAfter = 50;
  else { after = await engine.analyse(c.fen(), { depth }); pAfter = pctFor(after.lines[0], false); }
  const drop = before.bestmove === uci ? 0 : Math.max(0, pBefore - pAfter);
  return { drop, cls: classify(drop, before.bestmove === uci), best: before.bestmove, bestSan: sanOf(fen, before.bestmove), before, after, san: m.san, pBefore, pAfter };
}

// The same cut-offs Lichess uses: a loss of 5, 10 and 15 points of winning chance.
export function classify(drop, isBest) {
  if (isBest || drop < 2) return 'best';
  if (drop < 5) return 'good';
  if (drop < 10) return 'inaccuracy';
  if (drop < 15) return 'mistake';
  return 'blunder';
}
export const CLASS_WORD = { best: 'Best move', good: 'Good move', inaccuracy: 'Inaccuracy', mistake: 'Mistake', blunder: 'Blunder' };

// Material change for `color` after playing a line from a position (pawn = 1).
function materialAfter(fen, pv, plies, color) {
  const c = new Chess(fen);
  const count = () => { let s = 0; for (const row of c.board()) for (const p of row) if (p) s += (p.color === color ? 1 : -1) * PIECE_VALUE[p.type]; return s; };
  const start = count(); const caps = [];
  for (const u of pv.slice(0, plies)) {
    let m; try { m = c.move(parseUci(u)); } catch (e) { break; }
    if (m.captured) caps.push({ by: m.color, piece: m.captured, sq: m.to, san: m.san });
    if (m.promotion) caps.push({ by: m.color, promo: true, san: m.san });
  }
  // Only count up to a quiet point: if the last move was a capture, the reply may recapture, so look one more.
  return { change: count() - start, caps };
}

/**
 * Plain-words explanation of a move that lost winning chances. j is the result of judge().
 */
export function explain(fen, uci, j) {
  if (!j) return '';
  const mover = new Chess(fen).turn();
  const afterFen = (() => { const c = new Chess(fen); c.move(parseUci(uci)); return c.fen(); })();
  const best = j.before && j.before.lines[0];
  const reply = j.after && j.after.lines[0];
  const bits = [];
  // Mates first: the biggest things to see.
  if (reply && reply.mate !== undefined && reply.mate > 0) {
    const line = sanLine(afterFen, reply.pv, Math.min(reply.mate * 2 - 1, 5));
    bits.push(reply.mate === 1 ? `This lets them checkmate you with ${line[0]}.` : `This allows a forced checkmate in ${reply.mate}, starting ${line[0]}.`);
  } else if (best && best.mate !== undefined && best.mate > 0 && !(reply && reply.mate !== undefined && reply.mate < 0)) {
    bits.push(best.mate === 1 ? `You had checkmate in one: ${j.bestSan}.` : `You had a forced checkmate in ${best.mate}, starting ${j.bestSan}.`);
  } else {
    // What the move loses: the opponent's best reply line, a few moves deep.
    if (reply && reply.pv) {
      const lost = materialAfter(afterFen, reply.pv, 4, mover);
      const theirCap = lost.caps.find(c => c.by !== mover && c.piece);
      if (lost.change <= -2 && theirCap) {
        const moved = parseUci(uci).to;
        bits.push(theirCap.sq === moved && lost.caps[0] === theirCap
          ? `Your ${PIECE_NAME[theirCap.piece]} on ${moved} can be taken: ${theirCap.san}.`
          : `After ${sanLine(afterFen, reply.pv, 1)[0]} you lose your ${PIECE_NAME[theirCap.piece]}${lost.change <= -4 && theirCap.piece === 'p' ? ' and more' : ''}.`);
      }
    }
    // What was missed: the best line's material gain.
    if (best && best.pv) {
      const gain = materialAfter(fen, best.pv, 4, mover);
      const myCap = gain.caps.filter(c => c.by === mover && c.piece).sort((a, b) => PIECE_VALUE[b.piece] - PIECE_VALUE[a.piece])[0];
      if (gain.change >= 2 && myCap) bits.push(`${j.bestSan} wins ${a(PIECE_NAME[myCap.piece])}.`);
      else if (gain.caps.some(c => c.by === mover && c.promo)) bits.push(`${j.bestSan} gets a pawn through to promote.`);
    }
    if (!bits.length) bits.push(`${j.bestSan} was stronger.`);
  }
  return bits.join(' ');
}
const a = word => (/^[aeiou]/.test(word) ? 'an ' : 'a ') + word;

// What does the opponent threaten right now? (Their best move if it were their turn.) Returns {uci, san, text} or null.
export async function threat(fen, depth = 10) {
  const c = new Chess(fen);
  if (c.inCheck()) return null;
  const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-';
  const flipped = p.join(' ');
  let fc; try { fc = new Chess(flipped); } catch (e) { return null; }
  const base = await engine.analyse(fen, { depth: 8 });
  const r = await engine.analyse(flipped, { depth });
  if (!r.bestmove || !r.lines[0] || !base.lines[0]) return null;
  // Compare how good their move would be with how things stand: only real threats are reported.
  const theirNow = 100 - winPct(scoreCp(base.lines[0]));
  const theirIfFree = winPct(scoreCp(r.lines[0]));
  if (theirIfFree - theirNow < 8) return null;
  const san = sanOf(flipped, r.bestmove);
  const m = fc.move(parseUci(r.bestmove));
  let text = `They threaten ${san}`;
  if (r.lines[0].mate === 1) text += ', checkmate';
  else if (m.captured) text += `, taking your ${PIECE_NAME[m.captured]}`;
  return { uci: r.bestmove, san, text: text + '.' };
}

export { evalText };
