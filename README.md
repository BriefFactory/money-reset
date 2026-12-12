# Brief Factory Money Reset calculators

Free, private calculators from [Brief Factory](https://payhip.com/BriefFactory):

- **Debt payoff calculator**: compares minimums only, Snowball and Avalanche, with a debt-free date, total interest, a balance chart and the payoff order.
- **2027 paycheck calendar**: lists every 2027 paycheck, the bills due before the next one, what is left, and flags extra paycheck months.

Live site: https://brieffactory.github.io/money-reset/

Everything runs in the browser. There is no backend, no tracking and nothing is stored or sent.

## How the math works

The engine in `engine.js` follows the same rules as the Brief Factory Debt Payoff Planner and 2027 Budget Planner spreadsheets:

- Monthly interest is the balance times APR divided by 12, rounded to the cent.
- Each month pays every minimum first. The extra pool is your extra payment, plus the minimums freed up by debts already cleared, plus any one-time windfall in its month.
- Snowball sends the pool to the smallest balance first. Avalanche sends it to the highest APR first. Minimums only sends nothing extra.
- Plans run for up to 120 months.

## Tests

```
node tests/test.js
```

The example data must produce exactly:

| Strategy | Months | Total interest |
|---|---|---|
| Minimums only | 114 | $13,958.04 |
| Snowball | 40 | $5,499.51 |
| Avalanche | 40 | $5,089.19 |

`tests/reference.json` holds values read from the example spreadsheets (including all 26 biweekly paychecks), so the engine is also checked against the spreadsheets themselves. `tests/make_reference.py` regenerates it.

## Files

- `index.html`, `style.css`, `app.js`: the page
- `engine.js`: calculation engine (browser and Node)
- `fonts/`: DM Serif Display and Poppins (SIL Open Font License)

Estimates only. Not financial advice.
