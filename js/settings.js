// Settings, including the Update button (handled by the Android part of the app, as in the other apps).
import { show, scrollPage, modal } from './ui.js';
import { h, store, toast } from './util.js';

export const Updates = {
  info: null, listener: null,
  inApp: () => !!window.AndroidApp,
  current() { try { return this.inApp() ? JSON.parse(window.AndroidApp.info()) : null; } catch (e) { return null; } },
  check() { if (this.inApp()) window.AndroidApp.check(); },
};
window.updateResult = result => {
  Updates.info = result;
  if (Updates.listener) Updates.listener();
  document.querySelectorAll('.dotted').forEach(d => d.classList.toggle('dot', result.state === 'newer'));
};
window.updateProgress = (done, total) => { if (Updates.listener) Updates.listener(`Downloading ${done} of ${total}…`); };

export function settings(back) {
  const o = store.data.opts;
  show('Settings', back);
  const save = () => store.save();
  const row = (label, help, control) => h('div', { class: 'opt' }, h('div', {}, h('b', {}, label), help ? h('small', {}, help) : null), control);
  const toggle = (key, label, help) => {
    const b = h('button', { class: 'switch' });
    const paint = () => { b.textContent = o[key] ? 'On' : 'Off'; b.classList.toggle('on', !!o[key]); };
    b.onclick = () => { o[key] = !o[key]; paint(); save(); };
    paint();
    return row(label, help, b);
  };
  const choose = (key, label, help, list) => {
    const buttons = list.map(([value, text]) => h('button', { onclick: () => { o[key] = value; paint(); save(); } }, text));
    const paint = () => buttons.forEach((b, i) => b.classList.toggle('on', o[key] === list[i][0]));
    paint();
    return row(label, help, h('span', { class: 'group' }, ...buttons));
  };
  const panel = (title, ...rows) => h('section', { class: 'panel' }, h('h2', {}, title), ...rows);

  // App updates
  const updateText = h('p', {}, '');
  const checkBtn = h('button', { onclick: () => { Updates.info = null; updateText.textContent = 'Checking…'; Updates.check(); } }, 'Check for updates');
  const updateBtn = h('button', { class: 'primary', hidden: true, onclick: () => { updateBtn.disabled = checkBtn.disabled = true; updateText.textContent = 'Starting the download…'; window.AndroidApp.install(); } }, 'Update');
  const revertBtn = h('button', { hidden: true, onclick: () => window.AndroidApp.revert() }, 'Go back to the version before');
  const here = Updates.current();
  const paintUpdates = progress => {
    if (progress) { updateText.textContent = progress; return; }
    const r = Updates.info;
    updateBtn.disabled = checkBtn.disabled = false;
    updateBtn.hidden = !(r && r.state === 'newer');
    if (r) updateText.textContent = r.state === 'newer' ? `Version ${r.name} is ready: ${r.notes}` : r.state === 'current' ? 'You have the newest version.' : r.message;
  };
  if (here) { revertBtn.hidden = !here.canRevert; Updates.listener = paintUpdates; paintUpdates(); }
  else { checkBtn.disabled = true; updateText.textContent = 'Updates work in the tablet app.'; }
  const version = h('small', {}, here ? `Installed: version ${here.name}` : '');
  if (!here) fetch('version.json').then(r => r.json()).then(v => { version.textContent = `Version ${v.name}`; }).catch(() => {});

  // Backup
  const backupBox = h('textarea', { class: 'backup', rows: 3, placeholder: 'Paste a backup here to restore it' });
  const copyBtn = h('button', { onclick: async () => {
    const text = btoa(unescape(encodeURIComponent(JSON.stringify(store.data))));
    backupBox.value = text;
    try { await navigator.clipboard.writeText(text); toast('Backup copied. Paste it somewhere safe, like a note or email to yourself.'); } catch (e) { backupBox.select(); toast('Select the text and copy it.'); }
  } }, 'Make a backup');
  const restoreBtn = h('button', { onclick: () => {
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob(backupBox.value.trim()))));
      if (!data || !data.opts) throw new Error();
      modal('Restore this backup?', h('p', {}, 'It replaces all progress on this tablet.'), [['Restore', () => { localStorage.setItem('chessclimb', JSON.stringify(data)); location.reload(); }, 'primary'], ['Cancel']]);
    } catch (e) { toast('That is not a valid backup.'); }
  } }, 'Restore');

  let resetArmed = false;
  const resetBtn = h('button', { onclick: () => {
    if (!resetArmed) { resetArmed = true; resetBtn.textContent = 'Tap again to erase everything'; return; }
    localStorage.removeItem('chessclimb'); location.reload();
  } }, 'Reset all progress');

  scrollPage(h('div', { class: 'panels' },
    panel('Board',
      choose('theme', 'Board colours', null, [['brown', 'Wood'], ['blue', 'Blue'], ['green', 'Green'], ['grey', 'Grey']]),
      toggle('coords', 'Coordinates', 'Letters and numbers round the board. Leave on while learning square names.'),
      toggle('animation', 'Animate moves'),
      toggle('autoQueen', 'Always promote to a queen', 'Off: you choose the piece each time.'),
      toggle('sound', 'Sounds')),
    panel('Coach',
      toggle('warnBlunders', 'Warn me before a blunder', 'In training games only. The coach checks each move and offers a take-back if it loses a lot. Turn it off as you improve, so you learn to check for yourself.'),
      choose('dailyMinutes', 'Daily goal', 'Minutes of training a day. Little and often works better than a lot now and then.', [[10, '10 min'], [20, '20 min'], [30, '30 min'], [60, '60 min']]),
      choose('reviewDepth', 'Review depth', 'How deeply Stockfish checks your games. Deeper is slower but finds more.', [[11, 'Quick'], [13, 'Normal'], [16, 'Deep']])),
    panel('App updates', version, updateText, h('div', { class: 'row' }, checkBtn, updateBtn, revertBtn)),
    panel('Backup', h('small', {}, 'Your progress is kept on this tablet only. A backup is a block of text you can keep safe and paste back in later.'), backupBox, h('div', { class: 'row' }, copyBtn, restoreBtn)),
    panel('Progress', row('Erase everything', 'Lessons, ratings, games and reviews. This cannot be undone.', resetBtn)),
    panel('About', h('small', {}, 'Chess engine: Stockfish 19 (GPL v3), by the Stockfish developers, built for the web by Nathan Rugg. Board: Chessground by Lichess (GPL v3). Rules: chess.js (BSD). Puzzles: the Lichess puzzle database (CC0). Pieces: Colin M.L. Burnett (cburnett set, CC BY-SA 3.0).'))));
  if (here && !Updates.info) Updates.check();
}
