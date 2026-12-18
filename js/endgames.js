// Endgame drills: must-know positions played out against full-strength Stockfish.
import { runPlayout } from './exercise.js';
import { show, scrollPage, trainLayout } from './ui.js';
import { h, store, award, rich, startTiming, stopTiming } from './util.js';
import { $ } from './util.js';

export const DRILLS = [
  { id: 'kqk', title: 'Queen mate', level: 'Beginner', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', moves: 20, text: 'Box the king in with the queen (a knight\'s move away), bring your king, then mate. Watch out for stalemate.' },
  { id: 'krrk', title: 'Two-rook ladder', level: 'Beginner', fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1', goal: 'mate', moves: 15, text: 'Rooks take turns checking and cutting off ranks. Keep them away from the king.' },
  { id: 'krk', title: 'Rook mate', level: 'Beginner', fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1', goal: 'mate', moves: 35, text: 'Cut the king off with the rook, bring your king up to face it (opposition), then check.' },
  { id: 'kpk1', title: 'King in front', level: 'Beginner', fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', goal: 'promote', moves: 30, text: 'Your king leads, the pawn follows. A king two squares in front of its pawn wins.' },
  { id: 'kpk2', title: 'Take the opposition', level: 'Improver', fen: '8/8/8/3k4/8/3K4/3P4/8 w - - 0 1', goal: 'promote', moves: 30, text: 'Win the fight of the kings: use the opposition (and a pawn move to waste time when needed).' },
  { id: 'kpkdef', title: 'Defend king and pawn', level: 'Improver', fen: '8/4k3/8/4PK2/8/8/8/8 b - - 0 1', goal: 'hold', moves: 15, orientation: 'black', text: 'You are Black. Keep the opposition and stay in front of the pawn. Retreat straight back, not to the side.' },
  { id: 'lucena', title: 'Lucena position', level: 'Club', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', goal: 'promote', moves: 30, text: 'Check the king away, put your rook on the 4th rank, walk out, and block the checks: build a bridge.' },
  { id: 'philidor', title: 'Philidor defence', level: 'Club', fen: '4k3/8/r7/4PK2/8/8/8/7R b - - 0 1', goal: 'hold', moves: 20, orientation: 'black', text: 'Keep your rook on the 6th rank. When the pawn reaches the 6th, go to the back and check from behind.' },
  { id: 'kbnk', title: 'Bishop and knight mate', level: 'Expert', fen: '8/8/8/4k3/8/8/8/2B1KN2 w - - 0 1', goal: 'mate', moves: 34, text: 'The hardest basic mate: drive the king to a corner of your bishop\'s colour. Strong players learn the "W" knight manoeuvre.' },
];

export function endgamesHub(back) {
  show('Endgames', back);
  scrollPage(
    h('div', { class: 'intro' }, 'Capablanca, a world champion, told beginners to study endgames first: with few pieces you learn what each one can do. These are the positions every player must know. Stockfish defends perfectly, so winning one is a real achievement.'),
    h('div', { class: 'grid' }, ...DRILLS.map(d => {
      const r = store.data.endgames[d.id];
      return h('button', { class: 'card' + (r ? ' done' : ''), onclick: () => drill(d, back) }, h('b', {}, d.title), h('small', {}, d.level), h('small', { class: 'stat' }, r ? `Done ${r.n} time${r.n > 1 ? 's' : ''}` : 'Not done yet'));
    })));
}

async function drill(d, back) {
  show(d.title, () => endgamesHub(back));
  startTiming('endgame');
  const v = trainLayout();
  v.text.replaceChildren(rich(d.text));
  const r = await runPlayout(d, v);
  stopTiming();
  if (r.solved) {
    const rec = store.data.endgames[d.id] ||= { n: 0 };
    rec.n++; rec.at = Date.now(); store.save();
    award('lessons', 15);
    v.footer.replaceChildren(h('button', { class: 'primary wide', onclick: () => endgamesHub(back) }, 'Back to endgames'), h('button', { onclick: () => drill(d, back) }, 'Again'));
  }
}
