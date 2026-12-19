// Home: today's plan, the learning path, and the way into every part of the app.
import { UNITS, ALL_LESSONS } from './course.js';
import { openLesson } from './lessons.js';
import { puzzleHub, review } from './puzzles.js';
import { playSetup, resumeGame, recommendedBot } from './play.js';
import { gamesList, openReview, ADVICE } from './review.js';
import { openingsHub, ALL_LINES } from './openings.js';
import { endgamesHub } from './endgames.js';
import { progressPage } from './progress.js';
import { settings, Updates } from './settings.js';
import { dueCards } from './srs.js';
import { show, scrollPage, goBack, modal } from './ui.js';
import { h, store, today, streak, applyFreeze } from './util.js';
import { engine } from './engine.js';
import { BOTS } from './bots.js';
import { loadIndex } from './puzzledb.js';

const d = store.data;
let homeTop = 0;

function nextLesson() { return ALL_LESSONS.find(l => !d.lessons[l.id]); }
function unlocked(lesson) {
  const i = ALL_LESSONS.indexOf(lesson);
  return i === 0 || !!d.lessons[ALL_LESSONS[i - 1].id] || !!d.lessons[lesson.id];
}

// A short daily plan built on the research: learn something, solve puzzles, review mistakes, play and review a game.
function plan() {
  const t = today();
  const items = [];
  const due = dueCards().filter(c => c.kind !== 'opening').length;
  const dueLines = ALL_LINES.filter(l => { const c = d.srs['o:' + l.id]; return c && c.due <= Date.now(); }).length;
  const unreviewed = d.games.slice().reverse().find(g => !g.review && g.moves.length >= 10);
  if (unreviewed) items.push({ done: false, label: `Review your game against ${unreviewed.botName}`, why: 'One of the best kinds of practice: learn from your own mistakes.', go: () => openReview(unreviewed, home) });
  if (due) items.push({ done: false, label: `Review ${due} position${due > 1 ? 's' : ''} you got wrong`, why: 'Spaced repetition makes the lessons stick.', go: () => review(home) });
  const nl = nextLesson();
  items.push({ done: t.lessons > 0, label: nl ? `Lesson: ${nl.title}` : 'Replay a lesson for 3 stars', why: nl ? nl.unit.title : 'Every lesson is complete!', go: () => nl ? openLesson(nl, home) : null });
  items.push({ done: t.puzzles >= 10, label: `Solve 10 puzzles (${Math.min(10, t.puzzles)}/10)`, why: 'Pattern recognition: the tactics you see in seconds in games.', go: () => puzzleHub(home) });
  if (dueLines) items.push({ done: false, label: `Drill ${dueLines} opening line${dueLines > 1 ? 's' : ''}`, why: 'Short and sound: ideas over memory.', go: () => openingsHub(home) });
  items.push({ done: t.games > 0, label: `Play a game against ${recommendedBot().name} (${recommendedBot().elo})`, why: 'Use what you learned, then review it.', go: () => playSetup(home) });
  return items;
}

// One piece of advice, picked from what your reviewed games and puzzles show.
function coachSays() {
  const st = d.stats;
  if (st && st.games >= 2) {
    const [k] = Object.entries(st.kinds).sort((a, b) => b[1] - a[1])[0] || [];
    if (k && ADVICE[k]) { const lesson = ALL_LESSONS.find(l => l.id === ADVICE[k][2]); return { text: `Your most common mistake in reviewed games: ${ADVICE[k][0].toLowerCase()}. ${ADVICE[k][1]}`, lesson }; }
  }
  const tips = [
    'Before every move: what does their last move threaten? Then: checks, captures, threats.',
    'Play slower games while you are learning: 15 minutes or more. You learn from thinking, not from rushing.',
    'Review every game, especially the ones you lose. Most improvement comes from your own mistakes.',
    'Do not just memorise openings. Develop, castle, take the centre, and keep your pieces safe.',
    'When you are winning, trade pieces and stay alert. Most won games are lost to one careless move.',
    'Little and often: 20 focused minutes a day beats a few hours once a week.',
  ];
  return { text: tips[new Date().getDate() % tips.length] };
}

export function home() {
  show('Chess Climb', null,
    h('button', { class: 'dotted' + (Updates.info && Updates.info.state === 'newer' ? ' dot' : ''), onclick: () => settings(home) }, '⚙ Settings'));
  const t = today();
  const goal = d.opts.dailyMinutes;
  const wrap = scrollPage();
  wrap.addEventListener('scroll', () => { homeTop = wrap.scrollTop; });

  const tiles = h('div', { class: 'tiles' },
    tile('🧩', 'Puzzles', `Rating ${Math.round(d.puzzle.rating)}`, () => puzzleHub(home)),
    tile('♟', 'Play', `Rating ${d.play.rating}`, () => d.current ? resumeGame(home) : playSetup(home)),
    tile('🔎', 'My games', `${d.games.length} played`, () => gamesList(home)),
    tile('📖', 'Openings', `${ALL_LINES.length} lines`, () => openingsHub(home)),
    tile('♔', 'Endgames', 'Must-know positions', () => endgamesHub(home)),
    tile('📈', 'Progress', `${d.xp} XP`, () => progressPage(home)));

  const top = h('div', { class: 'today' },
    h('div', { class: 'streak' }, h('b', {}, `${streak()}`), h('span', {}, '🔥 day streak')),
    h('div', { class: 'goal' }, h('small', {}, `Today: ${Math.round(t.min)} of ${goal} minutes · ${t.xp} XP`), h('div', { class: 'pbar' }, h('i', { style: { width: Math.min(100, t.min / goal * 100) + '%' } }))));

  const items = plan();
  const planCard = h('div', { class: 'plan' }, h('h2', {}, 'Today\'s training'),
    ...items.map(it => h('button', { class: 'planitem' + (it.done ? ' done' : ''), onclick: it.go }, h('span', { class: 'tick' }, it.done ? '✓' : '○'), h('span', {}, h('b', {}, it.label), h('small', {}, it.why)))));
  const coach = coachSays();
  const coachCard = h('div', { class: 'coach' }, h('span', { class: 'avatar' }, '♞'), h('div', {}, h('b', {}, 'Coach: '), coach.text, coach.lesson ? h('div', {}, h('button', { onclick: () => openLesson(coach.lesson, home) }, `Lesson: ${coach.lesson.title}`)) : null));
  const resume = d.current ? h('button', { class: 'resume', onclick: () => resumeGame(home) }, h('b', {}, 'Continue your game'), h('small', {}, `against ${(BOTS.find(b => b.id === d.current.bot) || { name: 'the computer' }).name}, ${d.current.moves.length} moves played`)) : null;

  wrap.append(...[top, resume, h('div', { class: 'homecols' }, h('div', {}, planCard, coachCard), tiles), h('h2', { class: 'section' }, 'Learning path'), path()].filter(Boolean));
  requestAnimationFrame(() => { wrap.scrollTop = homeTop; });
}

function tile(icon, title, sub, go) { return h('button', { class: 'tile', onclick: go }, h('span', { class: 'ticon' }, icon), h('b', {}, title), h('small', {}, sub)); }

// The Duolingo-style path: one row of lesson buttons per unit, unlocked in order.
function path() {
  const box = h('div', { class: 'path' });
  const next = nextLesson();
  for (const u of UNITS) {
    const done = u.lessons.filter(l => d.lessons[l.id]).length;
    const nodes = u.lessons.map((l, i) => {
      const rec = d.lessons[l.id];
      const open = unlocked(l);
      return h('button', { class: 'node' + (rec ? ' done' : '') + (l === next ? ' next' : '') + (open ? '' : ' locked'), style: { '--c': u.color, marginLeft: `${[0, 50, 90, 50, 0, -50, -90, -50][i % 8] + 90}px` },
        onclick: () => open ? openLesson(l, home) : modal('Jump ahead?', h('p', {}, 'This lesson is locked until you finish the ones before it. You can open it anyway if you already know the earlier material.'), [['Open it', () => openLesson(l, home), 'primary'], ['Cancel']]) },
        h('span', { class: 'nicon' }, rec ? l.icon : open ? l.icon : '🔒'),
        h('span', { class: 'nlabel' }, h('b', {}, l.title), h('small', {}, rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : l === next ? 'Start here' : '')));
    });
    box.append(h('div', { class: 'unit', style: { '--c': u.color } }, h('div', { class: 'unithead' }, h('b', {}, u.title), h('small', {}, `${done} of ${u.lessons.length} lessons`)), ...nodes));
  }
  return box;
}

// Android back button
window.appBack = () => goBack();

// Start-up
applyFreeze();
// For testing on the PC: #lesson=rook&step=3 opens a lesson at a step; #screen=puzzles opens a screen.
const hash = new URLSearchParams(location.hash.slice(1));
if (hash.get('lesson')) openLesson(ALL_LESSONS.find(l => l.id === hash.get('lesson')), home, +(hash.get('step') || 1) - 1);
else if (hash.get('screen')) ({ puzzles: () => puzzleHub(home), play: () => playSetup(home), openings: () => openingsHub(home), endgames: () => endgamesHub(home), progress: () => progressPage(home), settings: () => settings(home), games: () => gamesList(home) })[hash.get('screen')]();
else home();
loadIndex();
engine.start().catch(() => {});
if (window.AndroidApp) { window.AndroidApp.started(); Updates.check(); }
