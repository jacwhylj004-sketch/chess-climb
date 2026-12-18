// Spaced repetition: positions you got wrong come back after 1 day, then 3, 7, 16, 35 days... until you know them.
// A miss sends a card back to the start. This is the method behind Anki and Chessable's MoveTrainer.
import { store } from './util.js';

const DAY = 86400000;
const STEPS = [1, 3, 7, 16, 35, 80, 180];

/** card: {id, kind: 'mistake'|'puzzle'|'opening', fen, line:[uci], orientation, note, title, goal} */
export function addCard(card) {
  const srs = store.data.srs;
  if (srs[card.id]) return srs[card.id];
  srs[card.id] = Object.assign({ step: 0, due: Date.now() + 10 * 60000, reps: 0, lapses: 0, added: Date.now() }, card);
  pruneCards();
  store.save();
  return srs[card.id];
}

export function grade(id, ok) {
  const c = store.data.srs[id]; if (!c) return;
  c.reps++;
  if (ok) { c.due = Date.now() + STEPS[Math.min(c.step, STEPS.length - 1)] * DAY; c.step++; }
  else { c.lapses++; c.step = 0; c.due = Date.now() + 10 * 60000; }
  // A card answered right at the longest interval is known: it retires.
  if (c.step > STEPS.length) delete store.data.srs[id];
  store.save();
}

export function dueCards(kind) {
  const now = Date.now();
  return Object.values(store.data.srs).filter(c => c.due <= now && (!kind || c.kind === kind)).sort((a, b) => a.due - b.due);
}
export const cardCount = kind => Object.values(store.data.srs).filter(c => !kind || c.kind === kind).length;

// Keeps the deck to a sensible size (oldest learned cards go first).
function pruneCards() {
  const all = Object.values(store.data.srs);
  if (all.length <= 600) return;
  all.sort((a, b) => (b.step - a.step) || (a.added - b.added));
  for (const c of all.slice(0, all.length - 600)) delete store.data.srs[c.id];
}
