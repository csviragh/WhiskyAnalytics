import { FLAVORS, whiskies } from './data.js';
import { clampTarget } from './format.js';

export const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'score', label: 'Score' },
  { id: 'distribution', label: 'Distribution' },
  { id: 'maturation', label: 'Maturation' },
];

const TAB_IDS = TABS.map((tab) => tab.id);

export const state = {
  tab: 'profile',
  selected: 0,
  target: FLAVORS.map(() => 3),
  targetOn: FLAVORS.map(() => true),
  profileMode: 'match',
  compareA: 0,
  compareB: 1,
  scoreAttrs: ['Peaty'],
  distAttr: 'Price',
  barrel: 'ex-bourbon',
  ageNamedOnly: false,
};

let listener = () => {};

export function setListener(fn) {
  listener = fn;
}

export function notify(reason) {
  listener(reason);
}

export function bootHash() {
  const hash = location.hash.replace('#', '');
  if (TAB_IDS.includes(hash)) state.tab = hash;
  else history.replaceState(null, '', '#profile');
}

export function setTab(tab) {
  if (!TAB_IDS.includes(tab)) return;
  if (location.hash !== `#${tab}`) {
    location.hash = tab;
    return;
  }
  if (state.tab !== tab) {
    state.tab = tab;
    notify('tab');
  }
}

export function setProfileMode(mode) {
  if (mode !== 'match' && mode !== 'compare') return;
  if (state.profileMode === mode) return;
  state.profileMode = mode;
  notify('profile-mode');
}

export function setCompareBottle(side, index) {
  const key = side === 'b' ? 'compareB' : 'compareA';
  if (!Number.isInteger(index) || index < 0 || index >= whiskies.length) return;
  if (state[key] === index) return;
  state[key] = index;
  notify('compare');
}

export function selectWhisky(index) {
  if (state.selected === index) return;
  state.selected = index;
  notify('selected');
}

export function openWhisky(index) {
  state.selected = index;
  state.tab = 'profile';
  if (location.hash !== '#profile') location.hash = 'profile';
  else notify('tab');
}

export function setTargetAxis(index, raw) {
  const value = clampTarget(raw);
  const turnedOn = !state.targetOn[index];
  if (state.target[index] === value && !turnedOn) return false;
  state.target[index] = value;
  state.targetOn[index] = true;
  notify('target');
  return true;
}

/** Keep a number for an axis that is off. It does not affect the match. */
export function setParkedTarget(index, raw) {
  const value = clampTarget(raw);
  if (state.target[index] === value) return false;
  state.target[index] = value;
  notify('target');
  return true;
}

export function clearTargetAxis(index) {
  if (!state.targetOn[index]) return false;
  state.targetOn[index] = false;
  notify('target');
  return true;
}

export function toggleTargetAxis(index) {
  state.targetOn[index] = !state.targetOn[index];
  notify('target');
}

export function setTargetAll(values) {
  state.target = values.map((value) => clampTarget(value));
  state.targetOn = values.map(() => true);
  notify('target');
}

export function toggleScoreAttr(attr) {
  const index = state.scoreAttrs.indexOf(attr);
  if (index >= 0) state.scoreAttrs.splice(index, 1);
  else state.scoreAttrs.push(attr);
  notify('score');
}

export function setDistAttr(attr) {
  if (state.distAttr === attr) return;
  state.distAttr = attr;
  notify('dist');
}

export function setBarrel(id) {
  if (state.barrel === id) return;
  state.barrel = id;
  notify('mature');
}

export function setAgeNamedOnly(on) {
  state.ageNamedOnly = Boolean(on);
  notify('mature');
}

export function syncTabFromHash() {
  const hash = location.hash.replace('#', '');
  if (!TAB_IDS.includes(hash)) return;
  state.tab = hash;
  notify('tab');
}
