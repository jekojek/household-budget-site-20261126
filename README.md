# Hearth Ledger

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/jekojek/household-budget-site-20261126/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/jekojek/household-budget-site-20261126/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**Hearth Ledger — the household budget that balances itself.** A working
budget planner for a real household: plan the month, track every dollar,
and watch savings goals grow. No account, no server, no network — every
number lives in the browser.

## What it does

- **Dashboard** — the month at a glance: income, spending, savings rate,
  and what's left to spend; a donut of where the money went; budgets at a
  glance; recent spending; bills coming up; savings goals.
- **Transactions** — add, search, filter (category, type) and delete
  transactions. Every total on the site updates at once.
- **Budgets** — a monthly plan for 15 categories that adds up to exactly
  the month's income ("give every dollar a job"), editable in place, plus
  a 50/30/20 check against the classic rule of thumb.
- **Goals** — savings goals with progress bars; add money to a goal or
  start a new one.
- **Reports** — a seven-month income-vs-spending trend chart, a
  planned-vs-spent table, and insights computed from the numbers (which
  categories ran over, what the savings rate is, where the spare money
  could go).
- **Two months of real data** — October and November 2026, switchable from
  any page, so the month switcher and the trend chart show genuinely
  different figures.
- **Offline and private** — plain static files, no libraries, no fonts
  from the network, no tracking; state is kept in localStorage (with an
  in-memory fallback) and a one-click reset restores the demo data.

## The worked example

November 2026 for the Alvarez household: income **$5,400.00** (two
paychecks each), spending **$3,429.12**, saved **$1,220.00** (22.6%
savings rate), left to spend **$750.88**. Only one category ran over —
Utilities, $24.60 over plan. The plan allocates all $5,400: needs 57%,
wants 15%, savings 28%.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop or phone browser. No build
step, no network: plain static files under `app/`.

## How it is built

Vanilla ES modules and CSS — no framework, no libraries. The source is
split into files with one clear job each:

- `app/data.js` — the household's facts and every calculation
- `app/charts.js` — the donut and bar charts, drawn as inline SVG
- `app/views.js` — the five pages
- `app/main.js` — the router and event handling
- `app/style.css` — the look; `app/index.html` — the shell

First load is 6 files, 52 KB raw (16 KB gzip). `main.ts` (Node 22,
standard library only) copies `app/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Entry

This repository is an entry in the
[make.fun competition "best household budget site"](https://make.fun/bounty/best-household-budget-site-20261126-1457)
(`best-household-budget-site-20261126-1457`).

## License

MIT — see [LICENSE](LICENSE).
