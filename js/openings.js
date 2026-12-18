// A small, sound opening repertoire for improving players: classical, idea-based lines that lead to normal
// positions rather than traps. Learn each line, then drill it from memory with spaced repetition.
import { Board, Chess } from './board.js';
import { addCard, grade } from './srs.js';
import { show, scrollPage, trainLayout } from './ui.js';
import { h, store, award, sound, sleep, startTiming, stopTiming, rich } from './util.js';
import { $ } from './util.js';

export const REPERTOIRE = [
  { side: 'white', title: 'As White: 1.e4', lines: [
    { id: 'w-italian', name: 'Italian Game (Giuoco Piano)', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 h3',
      about: 'Develop quickly, aim the bishop at f7, and prepare d4 with c3. A slow, solid build-up that teaches every opening principle.',
      notes: { 3: 'Nf3 develops and attacks e5 at once.', 5: 'Bc4 points at f7, the weakest square near the black king.', 7: 'c3 prepares d4 to take the centre.', 11: 'Castle early: king safe, rook ready.', 17: 'h3 stops ...Bg4 pinning your knight.' } },
    { id: 'w-twoknights', name: 'Italian: Two Knights', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3',
      about: 'Against 3...Nf6, the quiet d3 protects e4 and keeps a healthy, flexible position.',
      notes: { 7: 'd3 protects the e4 pawn calmly.', 13: 'c3 makes room for the bishop to retreat and prepares d4.' } },
    { id: 'w-nd4', name: 'Italian: the ...Nd4 trick', moves: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4 exd4 c3',
      about: 'Black\'s 3...Nd4 sets a trap: 4.Nxe5? Qg5! hits the knight and g2. Just trade on d4 and play c3.',
      notes: { 7: 'Simply trade. Do not grab e5: 4.Nxe5? Qg5! is strong for Black.', 9: 'c3 opens the centre while Black has moved the same piece twice.' } },
    { id: 'w-petrov', name: 'Petrov Defence', moves: 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3',
      about: 'After 3.Nxe5, retreat before taking back on e4. Copying with 3...Nxe4? loses to Qe2.',
      notes: { 7: 'Retreat first. Black wins the pawn back, but your development is quicker.', 11: 'Develop with tempo against the knight on e4.' } },
    { id: 'w-philidor', name: 'Philidor Defence', moves: 'e4 e5 Nf3 d6 d4 exd4 Nxd4 Nf6 Nc3 Be7 Be2 O-O O-O',
      about: 'Against the passive 2...d6, take the centre with d4 and develop. You get more space.' },
    { id: 'w-sicilian', name: 'Sicilian: Alapin', moves: 'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 Be2',
      about: 'Against 1...c5, c3 prepares d4 and avoids the huge Open Sicilian theory. Simple development follows.',
      notes: { 3: 'c3 prepares d4 to build a big centre.' } },
    { id: 'w-sicilian2', name: 'Sicilian: Alapin with ...Nf6', moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3',
      about: 'If Black attacks e4 with the knight, push e5 and take space.' },
    { id: 'w-french', name: 'French Defence', moves: 'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6 Be3',
      about: 'Build the e5 pawn chain and support it with f4. Black attacks it with ...c5 and ...f6.' },
    { id: 'w-caro', name: 'Caro-Kann', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 Nf3 Nd7 h4 h6 h5 Bh7 Bd3 Bxd3 Qxd3',
      about: 'The classical main line: chase the bishop with your knight and h-pawn, gaining space.' },
    { id: 'w-scandi', name: 'Scandinavian', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2',
      about: 'Take on d5 and develop with tempo against the early black queen.' },
    { id: 'w-pirc', name: 'Pirc Defence', moves: 'e4 d6 d4 Nf6 Nc3 g6 Be3 Bg7 Qd2',
      about: 'Take the centre with two pawns, then Be3 and Qd2 to castle long and attack.' },
  ] },
  { side: 'black', title: 'As Black', lines: [
    { id: 'b-italian', name: 'Against the Italian', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
      about: 'Mirror White\'s healthy development: knights out, bishop to c5, castle.' },
    { id: 'b-evans', name: 'Against the Evans Gambit', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 d6',
      about: 'Take the gambit pawn, step back to a5, and keep the centre with ...d6.' },
    { id: 'b-ruy', name: 'Against the Ruy Lopez', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
      about: 'The main line: ask the bishop with ...a6, develop, and castle. 4.Bxc6 does not win a pawn yet: ...dxc6 is fine.' },
    { id: 'b-scotch', name: 'Against the Scotch', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5',
      about: 'Attack e4 with ...Nf6. After e5, pin the pawn with ...Qe7 and the knight is safe on d5.' },
    { id: 'b-vienna', name: 'Against the Vienna', moves: 'e4 e5 Nc3 Nf6 f4 d5',
      about: 'Strike back in the centre at once with ...d5.' },
    { id: 'b-qgd', name: 'Queen\'s Gambit Declined', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6',
      about: 'Hold the d5 point with ...e6, develop and castle. Very solid and played by world champions.' },
    { id: 'b-qgdx', name: 'QGD: Exchange', moves: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 O-O',
      about: 'After the exchange, support d5 with ...c6 and develop. Your light-squared bishop is free.' },
    { id: 'b-london', name: 'Against the London', moves: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3 O-O',
      about: 'Challenge the centre with ...c5 and offer to trade White\'s good bishop with ...Bd6.' },
    { id: 'b-english', name: 'Against the English', moves: 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6',
      about: 'Take the centre with ...e5 and ...d5: a reversed Sicilian where you have an extra move\'s worth of space.' },
    { id: 'b-reti', name: 'Against 1.Nf3', moves: 'Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3 O-O',
      about: 'Calm, central and solid. Develop and castle.' },
  ] },
];
export const ALL_LINES = REPERTOIRE.flatMap(r => r.lines.map(l => Object.assign(l, { side: r.side })));

export function lineUcis(line) {
  const c = new Chess(); return line.moves.split(' ').map(san => { const m = c.move(san); return m.lan; });
}
function status(line) {
  const c = store.data.srs['o:' + line.id];
  if (!c) return store.data.openings[line.id] ? ['learning', 'Learned'] : ['new', 'New'];
  if (c.due <= Date.now()) return ['due', 'Review due'];
  return c.step >= 3 ? ['known', 'Known'] : ['learning', 'Learning'];
}

export function openingsHub(back) {
  show('Openings', back);
  startTiming('opening');
  const due = ALL_LINES.filter(l => status(l)[0] === 'due');
  scrollPage(
    h('div', { class: 'intro' }, h('b', {}, 'How to use this: '), 'learn a line (the moves and the ideas), then drill it. It comes back for review after 1, 3, 7 and 16 days. Coaches agree that below about 1600, ', h('b', {}, 'opening principles and ideas'), ' matter far more than memorising long lines, so this repertoire is short and sound.'),
    due.length ? h('button', { class: 'primary wide', onclick: () => drillMany(due, back) }, `Review ${due.length} due line${due.length > 1 ? 's' : ''}`) : null,
    ...REPERTOIRE.map(r => h('div', {}, h('h2', {}, r.title), h('div', { class: 'grid' }, ...r.lines.map(l => {
      const [st, label] = status(l);
      return h('div', { class: 'card line st-' + st }, h('b', {}, l.name), h('small', {}, l.moves.split(' ').map((m, i) => (i % 2 ? '' : `${i / 2 + 1}.`) + m).join(' ')), h('small', { class: 'stat' }, label),
        h('div', { class: 'row' }, h('button', { onclick: () => learn(l, back) }, 'Learn'), h('button', { class: st === 'new' ? '' : 'primary', onclick: () => drillMany([l], back) }, 'Drill')));
    })))));
}

async function learn(line, back) {
  show(line.name, () => openingsHub(back));
  const v = trainLayout();
  const ucis = lineUcis(line);
  const sans = line.moves.split(' ');
  const board = new Board(v.host, { orientation: line.side, movable: null });
  let i = 0;
  v.text.replaceChildren(rich(line.about));
  const paint = () => {
    const note = (line.notes || {})[i];
    v.feedback.className = 'feedback';
    v.feedback.replaceChildren(h('b', {}, i ? `${Math.ceil(i / 2)}${i % 2 ? '.' : '…'} ${sans[i - 1]}` : 'Start'), note ? h('p', {}, note) : null);
  };
  const go = n => { i = Math.max(0, Math.min(ucis.length, n)); const c = new Chess(); for (const u of ucis.slice(0, i)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4) }); board.load(c.fen(), i ? [ucis[i - 1].slice(0, 2), ucis[i - 1].slice(2, 4)] : undefined); board.setMovable(null); paint(); };
  v.actions.replaceChildren(h('button', { onclick: () => go(0) }, '⏮'), h('button', { onclick: () => go(i - 1) }, '◀'), h('button', { class: 'primary', onclick: () => go(i + 1) }, '▶ Next move'), h('button', { onclick: () => go(ucis.length) }, '⏭'));
  v.footer.replaceChildren(h('button', { class: 'primary wide', onclick: () => { store.data.openings[line.id] = Date.now(); store.save(); drillMany([line], back); } }, 'I have it: drill it now'));
  go(0);
}

// Play your side of each line from memory; the app plays the other side.
async function drillMany(lines, back) {
  show('Opening drill', () => openingsHub(back));
  for (const line of lines) {
    $('#main').replaceChildren();
    const v = trainLayout();
    const ucis = lineUcis(line);
    const mine = line.side === 'white' ? 0 : 1;
    let errors = 0, i = 0;
    v.text.replaceChildren(h('p', { class: 'question' }, line.name), h('small', { class: 'dim' }, `Play the ${line.side} moves from memory.`));
    await new Promise(resolve => {
      const board = new Board(v.host, { orientation: line.side, movable: null, onMove: async m => {
        if (m.lan === ucis[i]) {
          i++; sound('good');
          if (i >= ucis.length) return resolve();
          board.setMovable(null); await sleep(350); board.play(ucis[i]); i++;
          if (i >= ucis.length) return resolve();
          board.setMovable(line.side);
        } else {
          errors++; sound('bad');
          v.feedback.className = 'feedback bad';
          v.feedback.replaceChildren(h('b', {}, 'Not in this line. '), `The repertoire move is shown by the arrow.${(line.notes || {})[i + 1] ? ' ' + line.notes[i + 1] : ''}`);
          board.setMovable(null); await sleep(900); board.undo();
          board.shapes([{ from: ucis[i].slice(0, 2), to: ucis[i].slice(2, 4), color: 'blue' }]);
          board.setMovable(line.side);
        }
      } });
      (async () => { if (mine === 1) { await sleep(400); board.play(ucis[0]); i = 1; } board.setMovable(line.side); })();
    });
    const ok = errors === 0;
    addCard({ id: 'o:' + line.id, kind: 'opening', line: line.id });
    grade('o:' + line.id, ok);
    store.data.openings[line.id] ||= Date.now();
    award('reviews', ok ? 4 : 2);
    v.feedback.className = 'feedback ' + (ok ? 'good' : '');
    v.feedback.replaceChildren(h('b', {}, ok ? 'Perfect!' : `Done with ${errors} slip${errors > 1 ? 's' : ''}.`), ' It will come back for review ', ok ? 'in a few days.' : 'soon.');
    await new Promise(res => v.footer.replaceChildren(h('button', { class: 'primary wide', onclick: res }, 'Next')));
  }
  stopTiming();
  openingsHub(back);
}
