import './style.css';
import { whiskies } from './data.js';
import { bindCompare, compareView, updateCompareSide } from './compare.js';
import { bindDistribution, distributionView } from './distribution.js';
import { bindMaturation, maturationView } from './maturation.js';
import { bindProfile, profileView, updateSelectionView, updateTargetView } from './profile.js';
import { bindScore, scoreView } from './score.js';
import {
  bootHash,
  notify,
  setListener,
  setTab,
  state,
  syncTabFromHash,
  TABS,
} from './state.js';

const MARK = `<svg class="mark" viewBox="0 0 64 72" aria-hidden="true">
  <path d="M14 16c0 26 1.5 38 18 38s18-12 18-38" fill="#7a4b24" stroke="#e8c99a" stroke-width="1.4"/>
  <ellipse cx="32" cy="16" rx="18" ry="6.5" fill="#c9843f" stroke="#f3e0c2"/>
  <path d="M16 30h32M16 42h32" stroke="#2a160c" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="32" cy="16" rx="18" ry="6.5" fill="none" stroke="#f6e7c8" stroke-width="1"/>
</svg>`;

let targetFrame = 0;

function viewHtml() {
  if (state.tab === 'score') return scoreView();
  if (state.tab === 'distribution') return distributionView();
  if (state.tab === 'maturation') return maturationView();
  if (state.profileMode === 'compare') return compareView();
  return profileView();
}

function shell() {
  const tabs = TABS.map(
    (tab) =>
      `<button type="button" data-tab="${tab.id}" role="tab" aria-selected="${state.tab === tab.id}" id="tab-${tab.id}">${tab.label}</button>`,
  ).join('');
  return `
    <div class="app">
      <header class="top">
        <div class="brand">
          ${MARK}
          <div>
            <h1>WhiskyAnalytics</h1>
            <p>Cellar book · ${whiskies.length} bottles · 16 flavor axes</p>
          </div>
        </div>
        <div class="hoop" aria-hidden="true"></div>
        <nav class="tabs" role="tablist" aria-label="Sections">${tabs}</nav>
      </header>
      <main class="view">${viewHtml()}</main>
    </div>`;
}

function paint() {
  if (targetFrame) {
    cancelAnimationFrame(targetFrame);
    targetFrame = 0;
  }
  const app = document.getElementById('app');
  app.innerHTML = shell();
  const tabs = document.querySelector('.tabs');
  tabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-tab]');
    if (!button) return;
    setTab(button.dataset.tab);
  });
  if (state.tab === 'profile') {
    if (state.profileMode === 'compare') bindCompare();
    else bindProfile();
  }
  if (state.tab === 'score') bindScore();
  if (state.tab === 'distribution') bindDistribution();
  if (state.tab === 'maturation') bindMaturation();
}

function scheduleTarget() {
  if (targetFrame) return;
  targetFrame = requestAnimationFrame(() => {
    targetFrame = 0;
    if (document.getElementById('radar')) updateTargetView();
  });
}

setListener((reason) => {
  if (reason === 'profile-mode') {
    paint();
    return;
  }
  if (reason === 'compare' && state.tab === 'profile' && state.profileMode === 'compare') {
    updateCompareSide('a');
    updateCompareSide('b');
    return;
  }
  const radar = document.getElementById('radar');
  if (reason === 'target' && radar && state.tab === 'profile') {
    scheduleTarget();
    return;
  }
  if (reason === 'selected' && radar && state.tab === 'profile') {
    updateSelectionView();
    return;
  }
  paint();
});

bootHash();
window.addEventListener('hashchange', () => syncTabFromHash());
notify('tab');
