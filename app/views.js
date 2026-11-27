// Hearth Ledger — views.
// One job: turn state into the HTML of each page. No state writes here;
// every button and form carries a data-action the router handles.

import {
  CATEGORIES, GROUP_LABELS, MONTHLY_SUMMARY, categoryById,
  monthIncome, monthSpent, monthSaved, spentByCategory, plannedTotal,
  split503020, money, money0, monthLabel, MONTH_KEYS,
} from './data.js';
import { donut, trendBars, budgetBar } from './charts.js';

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function monthSwitcher(current) {
  const idx = MONTH_KEYS.indexOf(current);
  const prev = MONTH_KEYS[idx - 1], next = MONTH_KEYS[idx + 1];
  return `<div class="month-switch" role="group" aria-label="Choose month">
    <button data-action="month" data-month="${prev || ''}" ${prev ? '' : 'disabled'} aria-label="Previous month">← Oct</button>
    <strong>${monthLabel(current)}</strong>
    <button data-action="month" data-month="${next || ''}" ${next ? '' : 'disabled'} aria-label="Next month">Nov →</button>
  </div>`;
}

function summaryCards(state, key) {
  const income = monthIncome(state, key);
  const spent = monthSpent(state, key);
  const saved = monthSaved(state, key);
  const left = income - spent - saved;
  return `<section class="cards" aria-label="Month summary">
    <div class="card"><span class="card-label">Income</span><strong class="card-value">${money(income)}</strong><span class="card-note">2 paychecks each</span></div>
    <div class="card"><span class="card-label">Spent</span><strong class="card-value">${money(spent)}</strong><span class="card-note">${((spent / income) * 100).toFixed(0)}% of income</span></div>
    <div class="card accent"><span class="card-label">Saved</span><strong class="card-value">${money(saved)}</strong><span class="card-note">${((saved / income) * 100).toFixed(1)}% savings rate</span></div>
    <div class="card highlight"><span class="card-label">Left to spend</span><strong class="card-value">${money(left)}</strong><span class="card-note">3 days left in the month</span></div>
  </section>`;
}

function categoryRows(state, key, limit = 0) {
  const spent = spentByCategory(state, key);
  const rows = CATEGORIES
    .filter((c) => c.group !== 'savings')
    .map((c) => ({ c, spent: spent[c.id] || 0, planned: state.budgets[c.id] ?? c.planned }))
    .sort((a, b) => b.spent - a.spent);
  const shown = limit ? rows.slice(0, limit) : rows;
  return shown.map(({ c, spent: sp, planned }) => {
    const remaining = planned - sp;
    const status = sp > planned ? `<span class="pill over">${money0(sp - planned)} over</span>` : `<span class="pill ok">${money0(remaining)} left</span>`;
    return `<li class="cat-row">
      <span class="dot" style="background:${c.color}"></span>
      <span class="cat-name">${c.name}</span>
      ${budgetBar(sp, planned, c.color)}
      <span class="cat-nums"><strong>${money(sp)}</strong> of ${money0(planned)}</span>
      ${status}
    </li>`;
  }).join('');
}

// ---- Dashboard ----

export function viewDashboard(state, key) {
  const spent = spentByCategory(state, key);
  const top = CATEGORIES
    .filter((c) => c.group !== 'savings' && (spent[c.id] || 0) > 0)
    .map((c) => ({ label: c.name, value: spent[c.id], color: c.color }))
    .sort((a, b) => b.value - a.value);
  const top6 = top.slice(0, 6);
  const other = top.slice(6).reduce((s, x) => s + x.value, 0);
  if (other > 0) top6.push({ label: 'Other', value: other, color: '#a8a29e' });
  const donutSvg = donut(top6);
  const legend = top6.map((s) => `<li><span class="dot" style="background:${s.color}"></span>${s.label}<strong>${money(s.value)}</strong></li>`).join('');

  const recent = (state.months[key] || [])
    .filter((t) => t.type === 'expense' && categoryById(t.category)?.group !== 'savings')
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 6)
    .map((t) => `<li><span class="tx-date">${t.date.slice(5)}</span><span class="tx-desc">${esc(t.desc)}</span><span class="tx-cat">${categoryById(t.category)?.name || ''}</span><strong class="tx-amt">−${money(t.amount)}</strong></li>`)
    .join('');

  const bills = [...state.bills].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3)
    .map((b) => `<li><span>${esc(b.name)}</span><span class="bill-due">due ${b.due.slice(5)}</span><strong>${money(b.amount)}</strong></li>`).join('');

  const goals = state.goals.map((g) => {
    const pct = Math.min((g.saved / g.target) * 100, 100);
    return `<li><span class="goal-name">${esc(g.name)}</span>${budgetBar(g.saved, g.target, '#b45309')}<span class="goal-nums"><strong>${money0(g.saved)}</strong> of ${money0(g.target)} · ${pct.toFixed(0)}%</span></li>`;
  }).join('');

  return `
  <p class="lede">A household budget that balances itself: plan the month, track every dollar, and watch the savings grow.</p>
  ${monthSwitcher(key)}
  ${summaryCards(state, key)}
  <div class="grid-two">
    <section class="panel" aria-label="Where the money went">
      <h2>Where the money went</h2>
      <div class="donut-wrap">${donutSvg}
        <div class="donut-centre"><strong>${money(monthSpent(state, key))}</strong><span>spent in ${monthLabel(key).split(' ')[0]}</span></div>
      </div>
      <ul class="legend">${legend}</ul>
    </section>
    <section class="panel" aria-label="Budgets at a glance">
      <h2>Budgets at a glance</h2>
      <ul class="cat-list">${categoryRows(state, key, 6)}</ul>
      <p class="panel-link"><a href="#/budgets">See all budgets and the 50/30/20 check →</a></p>
    </section>
  </div>
  <div class="grid-two">
    <section class="panel" aria-label="Recent spending">
      <h2>Recent spending</h2>
      <ul class="tx-list">${recent}</ul>
      <p class="panel-link"><a href="#/transactions">All transactions →</a></p>
    </section>
    <div>
      <section class="panel" aria-label="Bills coming up">
        <h2>Bills coming up</h2>
        <ul class="bill-list">${bills}</ul>
      </section>
      <section class="panel" aria-label="Savings goals">
        <h2>Savings goals</h2>
        <ul class="goal-list">${goals}</ul>
        <p class="panel-link"><a href="#/goals">Add money to a goal →</a></p>
      </section>
    </div>
  </div>`;
}

// ---- Transactions ----

export function viewTransactions(state, key, filter = {}) {
  const all = (state.months[key] || []).slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const q = (filter.q || '').toLowerCase();
  const shown = all.filter((t) => {
    if (filter.cat && t.category !== filter.cat) return false;
    if (filter.type && t.type !== filter.type) return false;
    if (q && !t.desc.toLowerCase().includes(q)) return false;
    return true;
  });
  const rows = shown.map((t) => {
    const cat = t.category === 'income' ? 'Income' : (categoryById(t.category)?.name || t.category);
    const amt = t.type === 'income' ? `+${money(t.amount)}` : `−${money(t.amount)}`;
    return `<tr>
      <td>${t.date}</td><td>${esc(t.desc)}</td><td>${cat}</td>
      <td class="num ${t.type}">${amt}</td>
      <td><button class="mini-btn" data-action="delete-tx" data-id="${t.id}" aria-label="Delete ${esc(t.desc)}">Delete</button></td>
    </tr>`;
  }).join('') || `<tr><td colspan="5" class="empty">No transactions match this filter.</td></tr>`;

  const catOptions = CATEGORIES.map((c) => `<option value="${c.id}" ${filter.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('');

  return `
  <p class="lede">Every dollar in and out, in one place. Add a transaction and every total on the site updates at once.</p>
  ${monthSwitcher(key)}
  <section class="panel" aria-label="Add a transaction">
    <h2>Add a transaction</h2>
    <form data-form="add-tx" class="form-grid">
      <label>Date <input type="date" name="date" value="${key}-27" required></label>
      <label class="wide">Description <input type="text" name="desc" placeholder="e.g. GreenMart weekly shop" maxlength="60" required></label>
      <label>Category
        <select name="category">${catOptions}</select>
      </label>
      <label>Type
        <select name="type"><option value="expense">Expense</option><option value="income">Income</option></select>
      </label>
      <label>Amount ($) <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <button type="submit" class="btn">Add transaction</button>
    </form>
  </section>
  <section class="panel" aria-label="Transactions">
    <h2>${shown.length} transactions · ${monthLabel(key)}</h2>
    <div class="filters">
      <label>Search <input type="search" data-filter="q" value="${esc(filter.q || '')}" placeholder="Search descriptions…"></label>
      <label>Category
        <select data-filter="cat"><option value="">All categories</option>${catOptions}</select>
      </label>
      <label>Type
        <select data-filter="type">
          <option value="">All</option>
          <option value="expense" ${filter.type === 'expense' ? 'selected' : ''}>Expenses</option>
          <option value="income" ${filter.type === 'income' ? 'selected' : ''}>Income</option>
        </select>
      </label>
    </div>
    <div class="table-wrap"><table class="tx-table">
      <thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </section>`;
}

// ---- Budgets ----

export function viewBudgets(state, key) {
  const split = split503020(state, key);
  const income = split.income || 1;
  const planned = plannedTotal(state);
  const unallocated = monthIncome(state, key) - planned;
  const rows = CATEGORIES.map((c) => {
    const spent = (spentByCategory(state, key)[c.id] || 0);
    const plannedAmt = state.budgets[c.id] ?? c.planned;
    const remaining = plannedAmt - spent;
    return `<li class="budget-row">
      <span class="dot" style="background:${c.color}"></span>
      <span class="cat-name">${c.name}<small>${GROUP_LABELS[c.group]}</small></span>
      ${budgetBar(spent, plannedAmt, c.color)}
      <span class="cat-nums"><strong>${money(spent)}</strong> of ${money0(plannedAmt)}</span>
      <label class="plan-edit">Plan $ <input type="number" min="0" step="1" value="${plannedAmt}" data-budget="${c.id}" aria-label="Planned amount for ${c.name}"></label>
      <span class="pill ${remaining < 0 ? 'over' : 'ok'}">${remaining < 0 ? money0(-remaining) + ' over' : money0(remaining) + ' left'}</span>
    </li>`;
  }).join('');

  const splitRows = ['needs', 'wants', 'savings'].map((g) => {
    const target = { needs: 50, wants: 30, savings: 20 }[g];
    const planPct = (split.planned[g] / income) * 100;
    const actualPct = (split.actual[g] / income) * 100;
    return `<tr><td>${GROUP_LABELS[g]}</td><td class="num">${target}%</td><td class="num">${money0(split.planned[g])} · ${planPct.toFixed(0)}%</td><td class="num">${money0(split.actual[g])} · ${actualPct.toFixed(0)}%</td></tr>`;
  }).join('');

  return `
  <p class="lede">Give every dollar a job before the month begins. The plan below adds up to exactly the month's income — nothing left drifting.</p>
  <section class="cards" aria-label="Plan summary">
    <div class="card"><span class="card-label">Monthly income</span><strong class="card-value">${money(monthIncome(state, key))}</strong></div>
    <div class="card"><span class="card-label">Planned spending + saving</span><strong class="card-value">${money(planned)}</strong></div>
    <div class="card ${unallocated === 0 ? 'accent' : 'highlight'}"><span class="card-label">Unallocated</span><strong class="card-value">${money(unallocated)}</strong><span class="card-note">${unallocated === 0 ? 'Every dollar has a job ✓' : 'Assign it to a category above'}</span></div>
  </section>
  <section class="panel" aria-label="Monthly budgets">
    <h2>Monthly budgets · ${monthLabel(key)}</h2>
    <p class="hint">Change any planned amount — the totals, the 50/30/20 check and the dashboard update immediately.</p>
    <ul class="cat-list budget-list">${rows}</ul>
  </section>
  <section class="panel" aria-label="The 50 30 20 check">
    <h2>The 50/30/20 check</h2>
    <p class="hint">A classic rule of thumb: about 50% of take-home pay to needs, 30% to wants, 20% to savings. This household's needs run a little high — rent is the driver — and savings run strong at 28%.</p>
    <table class="tx-table">
      <thead><tr><th></th><th class="num">Rule of thumb</th><th class="num">This plan</th><th class="num">Actually spent/saved</th></tr></thead>
      <tbody>${splitRows}</tbody>
    </table>
  </section>`;
}

// ---- Goals ----

export function viewGoals(state) {
  const cards = state.goals.map((g) => {
    const pct = Math.min((g.saved / g.target) * 100, 100);
    const left = g.target - g.saved;
    return `<article class="goal-card">
      <h3>${esc(g.name)}</h3>
      <p class="goal-note">${esc(g.note)}</p>
      <div class="goal-big"><strong>${money0(g.saved)}</strong><span> of ${money0(g.target)} · ${pct.toFixed(0)}%</span></div>
      ${budgetBar(g.saved, g.target, '#b45309')}
      <p class="goal-left">${left > 0 ? money0(left) + ' to go' : 'Goal reached 🎉'}</p>
      <form data-form="add-to-goal" class="goal-form">
        <input type="hidden" name="goal" value="${g.id}">
        <label>Add $ <input type="number" name="amount" min="1" step="1" placeholder="50" required></label>
        <button type="submit" class="btn small">Add to goal</button>
      </form>
    </article>`;
  }).join('');

  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);

  return `
  <p class="lede">Savings work best with a name on them. Each goal shows exactly how far along it is — add money whenever there is some to spare.</p>
  <section class="cards" aria-label="Goals summary">
    <div class="card accent"><span class="card-label">Saved across all goals</span><strong class="card-value">${money(totalSaved)}</strong></div>
    <div class="card"><span class="card-label">Total target</span><strong class="card-value">${money(totalTarget)}</strong></div>
    <div class="card"><span class="card-label">Overall progress</span><strong class="card-value">${((totalSaved / totalTarget) * 100).toFixed(0)}%</strong></div>
  </section>
  <div class="grid-goals">${cards}</div>
  <section class="panel" aria-label="Start a new goal">
    <h2>Start a new goal</h2>
    <form data-form="new-goal" class="form-grid">
      <label class="wide">Goal name <input type="text" name="name" placeholder="e.g. New washing machine" maxlength="50" required></label>
      <label>Target ($) <input type="number" name="target" min="1" step="1" placeholder="800" required></label>
      <label>Already saved ($) <input type="number" name="saved" min="0" step="1" placeholder="0"></label>
      <button type="submit" class="btn">Create goal</button>
    </form>
  </section>`;
}

// ---- Reports ----

export function viewReports(state, key) {
  const chart = trendBars(MONTHLY_SUMMARY);
  const spent = spentByCategory(state, key);
  const rows = CATEGORIES.map((c) => {
    const sp = spent[c.id] || 0;
    const planned = state.budgets[c.id] ?? c.planned;
    const diff = planned - sp;
    return { c, sp, planned, diff };
  }).sort((a, b) => a.diff - b.diff);
  const tableRows = rows.map(({ c, sp, planned, diff }) => `<tr>
    <td><span class="dot" style="background:${c.color}"></span> ${c.name}</td>
    <td class="num">${money(planned)}</td><td class="num">${money(sp)}</td>
    <td class="num ${diff < 0 ? 'over-text' : ''}">${diff < 0 ? '−' + money(-diff) : diff > 0 ? '+' + money(diff) : money(0)}</td>
  </tr>`).join('');

  const income = monthIncome(state, key);
  const spentTotal = monthSpent(state, key);
  const saved = monthSaved(state, key);
  const over = rows.filter((r) => r.diff < 0 && r.c.group !== 'savings');
  const underTotal = rows.filter((r) => r.diff > 0 && r.c.group !== 'savings').reduce((s, r) => s + r.diff, 0);
  const best = MONTHLY_SUMMARY.reduce((a, b) => (b.spent < a.spent ? b : a));
  const bestLine = best.key === key
    ? `<strong>${monthLabel(key)} is the best month so far</strong> at ${money(spentTotal)} spent — lower than every month since May.`
    : `<strong>Best month so far: ${best.label} 2026</strong> at ${money(best.spent)} spent. ${monthLabel(key)} came in ${money(spentTotal - best.spent)} above that.`;
  const insights = [
    `<strong>Savings rate ${((saved / income) * 100).toFixed(1)}%.</strong> ${money(saved)} of ${money(income)} went to savings and the car fund this month — above the 20% rule of thumb.`,
    over.length
      ? `<strong>Only one category ran over:</strong> ${over.map((o) => `${o.c.name} (${money(-o.diff)} over)`).join(', ')}. The electric bill was $13.40 higher than usual.`
      : '<strong>No category ran over budget</strong> this month — every plan held.',
    `<strong>${money(underTotal)} came in under plan</strong> across the other categories. Moving it to the emergency fund would put that goal at ${Math.min(100, ((6400 + underTotal) / 10000) * 100).toFixed(0)}%.`,
    bestLine,
  ].map((i) => `<li>${i}</li>`).join('');

  return `
  <p class="lede">The month in numbers: how spending moved over seven months, where the plan held, and what to change next month.</p>
  <section class="panel" aria-label="Income versus spending trend">
    <h2>Income vs spending · May – November 2026</h2>
    <div class="chart-legend"><span><i class="swatch" style="background:#14532d"></i>Income</span><span><i class="swatch" style="background:#d97706"></i>Spending</span></div>
    ${chart}
    <p class="hint">Spending stays near $3,400–$3,700 a month while income holds at $5,400 — the gap is what funds the savings goals.</p>
  </section>
  <section class="panel" aria-label="What the month says">
    <h2>What the month says</h2>
    <ul class="insights">${insights}</ul>
  </section>
  <section class="panel" aria-label="Planned versus spent">
    <h2>Planned vs spent · ${monthLabel(key)}</h2>
    <div class="table-wrap"><table class="tx-table">
      <thead><tr><th>Category</th><th class="num">Planned</th><th class="num">Spent</th><th class="num">Difference</th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table></div>
  </section>`;
}
