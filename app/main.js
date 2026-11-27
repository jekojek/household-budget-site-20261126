// Hearth Ledger — app boot and router.
// One job: read the hash route, render the matching view, and handle
// every form and button through delegation. State lives in data.js.

import { loadState, saveState, resetState, CURRENT_MONTH, MONTH_KEYS, monthLabel } from './data.js';
import { viewDashboard, viewTransactions, viewBudgets, viewGoals, viewReports } from './views.js';

const ROUTES = {
  '': viewDashboard,
  'transactions': viewTransactions,
  'budgets': viewBudgets,
  'goals': viewGoals,
  'reports': viewReports,
};
const NAV = [
  ['', 'Dashboard'],
  ['transactions', 'Transactions'],
  ['budgets', 'Budgets'],
  ['goals', 'Goals'],
  ['reports', 'Reports'],
];

let state = loadState();
let month = CURRENT_MONTH;
let txFilter = { q: '', cat: '', type: '' };

const app = document.getElementById('app');
const navEl = document.getElementById('nav');

function route() {
  const hash = (location.hash || '#/').replace(/^#\/?/, '');
  const [name] = hash.split('/');
  return ROUTES[name] ? name : '';
}

function render() {
  const name = route();
  navEl.innerHTML = NAV.map(([path, label]) =>
    `<a href="#/${path}" ${name === path ? 'aria-current="page"' : ''}>${label}</a>`).join('');
  const view = ROUTES[name];
  const html = name === 'transactions'
    ? view(state, month, txFilter)
    : name === 'goals'
      ? view(state)
      : view(state, month);
  app.innerHTML = html;
  document.title = `Hearth Ledger — ${NAV.find(([p]) => p === name)[1]} · ${monthLabel(month)}`;
  window.__shotReady = true;
}

function rerender() { saveState(state); render(); }

// ---- events (one delegated listener each) ----

document.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'month') {
    const target = btn.dataset.month;
    if (target && MONTH_KEYS.includes(target)) { month = target; render(); }
  }
  if (action === 'delete-tx') {
    const id = btn.dataset.id;
    state.months[month] = (state.months[month] || []).filter((t) => t.id !== id);
    rerender();
  }
});

document.addEventListener('submit', (ev) => {
  const form = ev.target.closest('[data-form]');
  if (!form) return;
  ev.preventDefault();
  const data = new FormData(form);
  const kind = form.dataset.form;
  if (kind === 'add-tx') {
    const amount = Number(data.get('amount'));
    const category = String(data.get('category'));
    const type = String(data.get('type'));
    if (!Number.isFinite(amount) || amount <= 0) return;
    const tx = {
      id: `user-${Date.now()}`,
      date: String(data.get('date') || `${month}-27`),
      desc: String(data.get('desc') || '').trim().slice(0, 60) || 'Untitled',
      category: type === 'income' ? 'income' : category,
      amount: Math.round(amount * 100) / 100,
      type,
    };
    (state.months[month] = state.months[month] || []).push(tx);
    rerender();
  }
  if (kind === 'add-to-goal') {
    const goal = state.goals.find((g) => g.id === String(data.get('goal')));
    const amount = Number(data.get('amount'));
    if (goal && Number.isFinite(amount) && amount > 0) {
      goal.saved = Math.round((goal.saved + amount) * 100) / 100;
      rerender();
    }
  }
  if (kind === 'new-goal') {
    const name = String(data.get('name') || '').trim().slice(0, 50);
    const target = Number(data.get('target'));
    const saved = Number(data.get('saved') || 0);
    if (name && Number.isFinite(target) && target > 0) {
      state.goals.push({
        id: `goal-${Date.now()}`,
        name, note: 'Added by the household.',
        target: Math.round(target * 100) / 100,
        saved: Number.isFinite(saved) && saved > 0 ? Math.round(saved * 100) / 100 : 0,
      });
      rerender();
    }
  }
});

document.addEventListener('change', (ev) => {
  const input = ev.target.closest('[data-budget]');
  if (input) {
    const value = Number(input.value);
    if (Number.isFinite(value) && value >= 0) {
      state.budgets[input.dataset.budget] = Math.round(value * 100) / 100;
      // Defer the re-render: a change fires on blur, which happens on
      // mousedown just before the click on another control lands. Rendering
      // now would detach that control mid-click and swallow the click.
      setTimeout(rerender, 0);
    }
    return;
  }
  const filter = ev.target.closest('[data-filter]');
  // The search box is handled live by the input listener below; a full
  // render here would also detach whatever the user is about to click.
  if (filter && filter.dataset.filter !== 'q') {
    txFilter[filter.dataset.filter] = filter.value;
    setTimeout(render, 0);
  }
});

document.addEventListener('input', (ev) => {
  // Capture a plan edit the moment it is typed, so the value is kept even
  // if the user navigates away without blurring; the change handler above
  // refreshes the totals.
  const budgetInput = ev.target.closest('[data-budget]');
  if (budgetInput) {
    const value = Number(budgetInput.value);
    if (Number.isFinite(value) && value >= 0) {
      state.budgets[budgetInput.dataset.budget] = Math.round(value * 100) / 100;
      saveState(state);
    }
    return;
  }
  const filter = ev.target.closest('[data-filter="q"]');
  if (filter) {
    txFilter.q = filter.value;
    // Re-rendering on every keystroke would steal focus; update only the
    // table body instead.
    const rows = document.querySelector('.tx-table tbody');
    if (rows) {
      const html = viewTransactions(state, month, txFilter);
      const tmp = document.createElement('div');
      tmp.innerHTML = html;
      const fresh = tmp.querySelector('.tx-table tbody');
      if (fresh) rows.innerHTML = fresh.innerHTML;
      const heading = document.querySelector('section.panel h2');
      const freshHeading = tmp.querySelector('section.panel h2');
      if (heading && freshHeading) heading.textContent = freshHeading.textContent;
    }
  }
});

document.getElementById('reset-demo').addEventListener('click', () => {
  state = resetState();
  month = CURRENT_MONTH;
  txFilter = { q: '', cat: '', type: '' };
  rerender();
});

window.addEventListener('hashchange', render);
render();
