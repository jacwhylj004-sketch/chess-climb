// Screen switching and the common layouts.
import { $, h, stopTiming } from './util.js';

let current = null; // {leave(), back()}
export function show(title, back, ...tools) {
  if (current && current.leave) current.leave();
  current = { back };
  stopTiming();
  $('#title').textContent = title;
  $('#back').hidden = !back;
  $('#back').onclick = () => back && back();
  $('#tools').replaceChildren(...tools.filter(Boolean));
  $('#main').replaceChildren();
  $('#main').scrollTop = 0;
  return current;
}
export const onLeave = fn => { if (current) current.leave = fn; };
export const goBack = () => { if (current && current.back) { current.back(); return true; } return false; };

// Board on the left (or top in portrait), panel on the right.
export function trainLayout() {
  const host = h('div', { class: 'board-host' });
  const text = h('div', { class: 'prompt' });
  const feedback = h('div', { class: 'feedback' });
  const actions = h('div', { class: 'actions' });
  const footer = h('div', { class: 'footer' });
  const side = h('div', { class: 'side' }, text, feedback, h('div', { class: 'grow' }), actions, footer);
  const root = h('div', { class: 'train' }, h('div', { class: 'board-col' }, host), side);
  $('#main').append(root);
  return { root, host, side, text, feedback, actions, footer };
}

export function scrollPage(...kids) {
  const el = h('div', { class: 'scroll' }, ...kids);
  $('#main').append(el);
  return el;
}

export function modal(title, body, buttons) {
  const box = h('div', { class: 'modal' }, h('div', { class: 'modal-inner' }, h('h2', {}, title), body, h('div', { class: 'row' }, ...buttons.map(([label, fn, cls]) => h('button', { class: cls || '', onclick: () => { box.remove(); fn && fn(); } }, label)))));
  document.body.append(box);
  return box;
}

export function progressBar(fraction) {
  return h('div', { class: 'pbar' }, h('i', { style: { width: Math.round(fraction * 100) + '%' } }));
}
