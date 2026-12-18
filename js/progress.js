// Progress: ratings over time, streak, how your training time is split, and what your mistakes have in common.
import { ALL_LESSONS } from './course.js';
import { ADVICE } from './review.js';
import { THEMES } from './puzzledb.js';
import { show, scrollPage } from './ui.js';
import { h, store, streak, dayKey, goalMet } from './util.js';

// What the evidence suggests for an improving player (see the build document): far more reviewing and learning,
// and less pure playing, than most people do. Shares of training time.
export const TARGET = { lesson: .25, puzzle: .25, play: .25, review: .2, opening: .05 };
const NAMES = { lesson: 'Lessons and endgames', puzzle: 'Puzzles', play: 'Playing', review: 'Reviewing games and mistakes', opening: 'Openings' };

export function progressPage(back) {
  show('Progress', back);
  const d = store.data;
  const t = { ...d.time }; t.lesson = (t.lesson || 0) + (t.endgame || 0); delete t.endgame;
  const total = Object.values(t).reduce((a, b) => a + b, 0);
  const lessonsDone = ALL_LESSONS.filter(l => d.lessons[l.id]).length;
  const st = d.stats || { games: 0, kinds: {}, phases: {}, acc: [] };
  const themes = Object.entries(d.puzzle.themes).filter(([, s]) => s.n >= 3).map(([k, s]) => [k, s.ok / s.n, s.n]).sort((a, b) => a[1] - b[1]);

  // Last 8 weeks of days
  const cal = h('div', { class: 'calendar' });
  const day = new Date(); day.setDate(day.getDate() - 55);
  for (let i = 0; i < 56; i++) { const k = dayKey(day); const x = d.days[k]; cal.append(h('i', { class: goalMet(k) ? (x && x.frozen ? 'frozen' : 'met') : x && x.min > 1 ? 'some' : '', title: k })); day.setDate(day.getDate() + 1); }

  scrollPage(
    h('div', { class: 'cards' },
      stat('Streak', `${streak()} 🔥`, `${d.freezes || 0} streak freeze${d.freezes === 1 ? '' : 's'} saved. Earn one each week you meet your goal 5 times.`),
      stat('Puzzle rating', Math.round(d.puzzle.rating), `${d.puzzle.n} rated puzzles`),
      stat('Playing rating', d.play.rating, `${d.play.n} rated games. A rough guide from games against the bots.`),
      stat('Lessons', `${lessonsDone} / ${ALL_LESSONS.length}`, `${d.xp} XP in total`)),
    h('h2', {}, 'Ratings'),
    h('div', { class: 'cards' }, chart('Puzzles', d.puzzle.history || []), chart('Games', d.play.history || [])),
    h('h2', {}, 'Last 8 weeks'), cal, h('small', { class: 'hint' }, 'Green: goal met. Blue: saved by a freeze. Dim: some training.'),
    h('h2', {}, 'How you spend your training time'),
    total < 5 ? h('p', { class: 'hint' }, 'Train for a while and this fills in.') : h('div', { class: 'split' }, ...Object.keys(TARGET).map(k => {
      const share = (t[k] || 0) / total;
      return h('div', { class: 'srow' }, h('span', {}, NAMES[k]), h('div', { class: 'sbar' }, h('i', { style: { width: Math.round(share * 100) + '%' } }), h('u', { style: { left: Math.round(TARGET[k] * 100) + '%' } })), h('small', {}, `${Math.round(share * 100)}% (aim ~${Math.round(TARGET[k] * 100)}%)`));
    })),
    h('p', { class: 'hint' }, 'A study of 44,000 players found that reviewing your games and learning from lessons raised ratings several times faster per hour than just playing more games. The white marks show a balanced split.'),
    h('h2', {}, 'Your mistakes in reviewed games'),
    st.games ? h('div', { class: 'split' }, ...Object.entries(st.kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => h('div', { class: 'srow' }, h('span', {}, (ADVICE[k] || [k])[0]), h('b', {}, n), h('small', {}, (ADVICE[k] || ['', ''])[1]))),
      h('p', { class: 'hint' }, `By phase: opening ${st.phases.opening || 0}, middlegame ${st.phases.middlegame || 0}, endgame ${st.phases.endgame || 0}. Average accuracy of your last 10 games: ${avg(st.acc.slice(-10).map(x => x[1]))}%.`))
      : h('p', { class: 'hint' }, 'Review a game to see what your mistakes have in common.'),
    h('h2', {}, 'Puzzle themes'),
    themes.length ? h('div', { class: 'split' }, ...themes.map(([k, r, n]) => h('div', { class: 'srow' }, h('span', {}, (THEMES[k] || [k])[0]), h('div', { class: 'sbar' }, h('i', { style: { width: Math.round(r * 100) + '%' } })), h('small', {}, `${Math.round(r * 100)}% of ${n}`))))
      : h('p', { class: 'hint' }, 'Solve some rated puzzles to see your strong and weak themes.'));
}
const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : '–';
function stat(title, big, small) { return h('div', { class: 'card big' }, h('b', {}, title), h('span', { class: 'num' }, big), h('small', {}, small)); }

function chart(title, pts) {
  const box = h('div', { class: 'card chart' }, h('b', {}, title));
  if (pts.length < 2) { box.append(h('small', {}, 'Not enough results yet.')); return box; }
  const W = 320, H = 110, ys = pts.map(p => p[1]);
  const lo = Math.min(...ys) - 20, hi = Math.max(...ys) + 20;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'rchart');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', pts.map((p, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1) * (W - 40) + 36).toFixed(1)},${(H - 8 - (p[1] - lo) / (hi - lo) * (H - 16)).toFixed(1)}`).join(' '));
  svg.append(path);
  for (const [v, y] of [[hi - 20, 14], [lo + 20, H - 6]]) { const t = document.createElementNS(ns, 'text'); t.setAttribute('x', 0); t.setAttribute('y', y); t.textContent = Math.round(v); svg.append(t); }
  box.append(svg, h('small', {}, `Now ${ys[ys.length - 1]} · best ${Math.max(...ys)}`));
  return box;
}
