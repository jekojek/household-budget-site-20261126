// Hearth Ledger — data layer.
// One job: the household's money facts (categories, months, goals, bills)
// plus the pure calculations every view reads. No DOM here.
// State persists to localStorage; if that is unavailable the site still
// works in memory for the session.

export const CATEGORIES = [
  { id: 'housing', name: 'Housing', group: 'needs', color: '#14532d', planned: 1650 },
  { id: 'groceries', name: 'Groceries', group: 'needs', color: '#16a34a', planned: 620 },
  { id: 'utilities', name: 'Utilities', group: 'needs', color: '#0d9488', planned: 215 },
  { id: 'transport', name: 'Transport', group: 'needs', color: '#0284c7', planned: 320 },
  { id: 'health', name: 'Health', group: 'needs', color: '#7c3aed', planned: 120 },
  { id: 'household', name: 'Household', group: 'needs', color: '#65a30d', planned: 140 },
  { id: 'dining', name: 'Dining out', group: 'wants', color: '#ea580c', planned: 260 },
  { id: 'entertainment', name: 'Entertainment', group: 'wants', color: '#db2777', planned: 140 },
  { id: 'subscriptions', name: 'Subscriptions', group: 'wants', color: '#9333ea', planned: 92 },
  { id: 'clothing', name: 'Clothing', group: 'wants', color: '#0891b2', planned: 100 },
  { id: 'personal', name: 'Personal', group: 'wants', color: '#ca8a04', planned: 150 },
  { id: 'gifts', name: 'Gifts & giving', group: 'wants', color: '#be123c', planned: 90 },
  { id: 'carfund', name: 'Car fund', group: 'savings', color: '#475569', planned: 120 },
  { id: 'savings', name: 'Savings', group: 'savings', color: '#b45309', planned: 1100 },
  { id: 'buffer', name: 'Buffer', group: 'savings', color: '#a8a29e', planned: 283 },
];

export const GROUP_LABELS = { needs: 'Needs', wants: 'Wants', savings: 'Savings' };

// Monthly income is the same every month: Maya $1,550 + Jordan $1,150,
// paid on the 1st and the 15th.
const PAYCHECKS = [
  { day: 1, desc: 'Paycheck — Maya (teacher)', amount: 1550 },
  { day: 1, desc: 'Paycheck — Jordan (nurse)', amount: 1150 },
  { day: 15, desc: 'Paycheck — Maya (teacher)', amount: 1550 },
  { day: 15, desc: 'Paycheck — Jordan (nurse)', amount: 1150 },
];

function incomeTx(year, month) {
  return PAYCHECKS.map((p, i) => ({
    id: `inc-${year}-${month}-${i}`,
    date: `${year}-${String(month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`,
    desc: p.desc, category: 'income', amount: p.amount, type: 'income',
  }));
}

// [day, description, category, amount]
const NOV_EXPENSES = [
  [1, 'Rent — November', 'housing', 1650],
  [1, 'Transfer to savings', 'savings', 550],
  [1, 'Transfer to car fund', 'carfund', 60],
  [1, 'Bus pass — November', 'transport', 60],
  [2, 'Taco truck lunch', 'dining', 28.40],
  [3, 'GreenMart weekly shop', 'groceries', 148.20],
  [3, 'Streaming — StreamFlix', 'subscriptions', 15.49],
  [4, 'Gas — Shell', 'transport', 42],
  [5, 'Internet — monthly', 'utilities', 65],
  [6, 'Taco truck lunch', 'dining', 46.75],
  [6, 'Cleaning supplies', 'household', 52.30],
  [7, 'Pharmacy — cold medicine', 'health', 34.60],
  [7, 'Music — TuneWave', 'subscriptions', 10.99],
  [8, 'GreenMart weekly shop', 'groceries', 96.45],
  [8, 'Haircut — Maya', 'personal', 45],
  [9, 'Movie night — two tickets', 'entertainment', 32],
  [9, 'Cloud storage — 200 GB', 'subscriptions', 2.99],
  [10, 'Electric bill', 'utilities', 128.40],
  [11, 'Pizza night', 'dining', 32.10],
  [12, 'Water bill', 'utilities', 46.20],
  [12, 'Gas — Shell', 'transport', 38.50],
  [12, 'Gym — IronWorks', 'subscriptions', 45],
  [13, 'Winter jacket — Jordan', 'clothing', 64.90],
  [14, 'GreenMart weekly shop', 'groceries', 132.80],
  [15, 'Parking downtown', 'transport', 18],
  [15, 'Transfer to savings', 'savings', 550],
  [15, 'Transfer to car fund', 'carfund', 60],
  [16, 'Dentist copay', 'health', 45],
  [17, 'Dinner at Saffron', 'dining', 58.90],
  [18, 'Light bulbs & batteries', 'household', 38.40],
  [19, 'GreenMart weekly shop', 'groceries', 87.30],
  [19, 'Haircut — Jordan', 'personal', 38],
  [20, 'Gas — Shell', 'transport', 41.25],
  [20, 'News — Daily Ledger', 'subscriptions', 12],
  [21, 'Birthday gift — Aunt Rosa', 'gifts', 35],
  [21, 'Sushi takeout', 'dining', 41.25],
  [22, 'Concert tickets — The Marigolds', 'entertainment', 85],
  [24, 'GreenMart weekly shop', 'groceries', 74.15],
  [25, 'Burgers — school fundraiser', 'dining', 36.80],
];

const OCT_EXPENSES = [
  [1, 'Rent — October', 'housing', 1650],
  [1, 'Transfer to savings', 'savings', 550],
  [1, 'Transfer to car fund', 'carfund', 60],
  [1, 'Bus pass — October', 'transport', 60],
  [2, 'GreenMart weekly shop', 'groceries', 142.10],
  [3, 'Streaming — StreamFlix', 'subscriptions', 15.49],
  [3, 'Dinner at Saffron', 'dining', 62.40],
  [5, 'Internet — monthly', 'utilities', 65],
  [6, 'Gas — Shell', 'transport', 44.20],
  [7, 'GreenMart weekly shop', 'groceries', 118.55],
  [7, 'Music — TuneWave', 'subscriptions', 10.99],
  [9, 'Movie night — two tickets', 'entertainment', 30],
  [9, 'Cloud storage — 200 GB', 'subscriptions', 2.99],
  [10, 'Electric bill', 'utilities', 121.30],
  [11, 'Water bill', 'utilities', 44.10],
  [12, 'Pizza night', 'dining', 38.90],
  [12, 'Gym — IronWorks', 'subscriptions', 45],
  [13, 'GreenMart weekly shop', 'groceries', 126.40],
  [14, 'Shoes — Maya', 'clothing', 78.50],
  [15, 'Gas — Shell', 'transport', 39.80],
  [15, 'Transfer to savings', 'savings', 550],
  [15, 'Transfer to car fund', 'carfund', 60],
  [16, 'Dentist checkup', 'health', 60],
  [17, 'Takeout Thai', 'dining', 44.60],
  [18, 'Cleaning supplies', 'household', 48.20],
  [19, 'GreenMart weekly shop', 'groceries', 104.75],
  [20, 'Concert — school band', 'entertainment', 25],
  [20, 'News — Daily Ledger', 'subscriptions', 12],
  [21, 'Birthday gift — Leo', 'gifts', 42],
  [22, 'Dinner at Saffron', 'dining', 71.30],
  [23, 'GreenMart weekly shop', 'groceries', 93.20],
  [24, 'Haircut — Maya', 'personal', 45],
  [25, 'Gas — Shell', 'transport', 41.50],
  [26, 'Takeout Thai', 'dining', 52.40],
  [27, 'Winter coat deposit', 'clothing', 41.50],
  [28, 'Light bulbs & batteries', 'household', 61.80],
  [29, 'Haircut — Jordan', 'personal', 50],
  [30, 'Gift — teacher appreciation', 'gifts', 26],
  [31, 'Halloween candy & pumpkins', 'dining', 28.40],
];

function expenseTx(year, month, rows) {
  return rows.map((r, i) => ({
    id: `exp-${year}-${month}-${i}`,
    date: `${year}-${String(month).padStart(2, '0')}-${String(r[0]).padStart(2, '0')}`,
    desc: r[1], category: r[2], amount: r[3], type: 'expense',
  }));
}

// Monthly totals for the trend chart (May–Sep are summaries; Oct and Nov
// have full transaction lists above).
export const MONTHLY_SUMMARY = [
  { key: '2026-05', label: 'May', income: 5400, spent: 3580, saved: 1220 },
  { key: '2026-06', label: 'Jun', income: 5400, spent: 3490, saved: 1220 },
  { key: '2026-07', label: 'Jul', income: 5400, spent: 3720, saved: 1220 },
  { key: '2026-08', label: 'Aug', income: 5400, spent: 3410, saved: 1220 },
  { key: '2026-09', label: 'Sep', income: 5400, spent: 3565, saved: 1220 },
  { key: '2026-10', label: 'Oct', income: 5400, spent: 3543.37, saved: 1220 },
  { key: '2026-11', label: 'Nov', income: 5400, spent: 3429.12, saved: 1220 },
];

export const GOALS_SEED = [
  { id: 'g1', name: 'Emergency fund', note: 'Six months of essentials, for the month nobody plans.', target: 10000, saved: 6400 },
  { id: 'g2', name: 'Beach trip', note: 'A week by the sea next summer — flights, a small rental, ice cream.', target: 2400, saved: 1150 },
  { id: 'g3', name: 'New car down payment', note: 'The old sedan is on its last legs. Trade-in plus cash.', target: 5000, saved: 1800 },
];

export const BILLS_SEED = [
  { id: 'b1', name: 'Rent — December', due: '2026-12-01', amount: 1650 },
  { id: 'b2', name: 'Internet', due: '2026-12-01', amount: 65 },
  { id: 'b3', name: 'Car insurance', due: '2026-12-05', amount: 142 },
  { id: 'b4', name: 'Electric bill', due: '2026-12-10', amount: 130 },
];

const STORAGE_KEY = 'hearth-ledger-v1';

function seedState() {
  return {
    budgets: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.planned])),
    months: {
      '2026-10': [...incomeTx(2026, 10), ...expenseTx(2026, 10, OCT_EXPENSES)],
      '2026-11': [...incomeTx(2026, 11), ...expenseTx(2026, 11, NOV_EXPENSES)],
    },
    goals: GOALS_SEED.map((g) => ({ ...g })),
    bills: BILLS_SEED.map((b) => ({ ...b })),
  };
}

let memoryState = null;

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.months && parsed.budgets) return parsed;
    }
  } catch { /* storage unavailable: fall through to memory */ }
  if (!memoryState) memoryState = seedState();
  return memoryState;
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { memoryState = state; }
}

export function resetState() {
  memoryState = seedState();
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  return memoryState;
}

// ---- calculations (pure functions over state) ----

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id);

export function monthIncome(state, key) {
  return (state.months[key] || [])
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
}

export function monthSpent(state, key) {
  // Spending counts every expense except money moved to savings.
  return (state.months[key] || [])
    .filter((t) => t.type === 'expense' && categoryById(t.category)?.group !== 'savings')
    .reduce((s, t) => s + t.amount, 0);
}

export function monthSaved(state, key) {
  return (state.months[key] || [])
    .filter((t) => t.type === 'expense' && categoryById(t.category)?.group === 'savings')
    .reduce((s, t) => s + t.amount, 0);
}

export function spentByCategory(state, key) {
  const out = {};
  for (const t of state.months[key] || []) {
    if (t.type !== 'expense') continue;
    out[t.category] = (out[t.category] || 0) + t.amount;
  }
  return out;
}

export function plannedTotal(state) {
  return CATEGORIES.reduce((s, c) => s + (state.budgets[c.id] ?? c.planned), 0);
}

// 50/30/20 split of the plan, and of actual spending, as dollars.
export function split503020(state, key) {
  const planned = { needs: 0, wants: 0, savings: 0 };
  for (const c of CATEGORIES) planned[c.group] += state.budgets[c.id] ?? c.planned;
  const spent = spentByCategory(state, key);
  const actual = { needs: 0, wants: 0, savings: 0 };
  for (const c of CATEGORIES) actual[c.group] += spent[c.id] || 0;
  // Savings actually set aside counts as saved, not spent.
  actual.savings = monthSaved(state, key);
  return { planned, actual, income: monthIncome(state, key) };
}

export function money(n) {
  const sign = n < 0 ? '-' : '';
  return sign + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function money0(n) {
  const sign = n < 0 ? '-' : '';
  return sign + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

export const MONTH_KEYS = ['2026-10', '2026-11'];
export const CURRENT_MONTH = '2026-11';
