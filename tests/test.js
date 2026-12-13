// Verifies the calculator engine. Run: node tests/test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const E = require('../engine.js');

const exampleDebts = [
  { name: 'Store card', balance: 1240, apr: 0.2699, min: 45 },
  { name: 'Visa card', balance: 4850, apr: 0.2499, min: 125 },
  { name: 'Rewards card', balance: 2300, apr: 0.1999, min: 65 },
  { name: 'Car loan', balance: 11200, apr: 0.079, min: 310 },
  { name: 'Student loan', balance: 18500, apr: 0.055, min: 210 },
  { name: 'Dentist payment plan', balance: 1200, apr: 0, min: 50 }
];
const opts = { extra: 300, windfall: 1000, windfallMonth: 4, start: { year: 2027, month: 1 } };
const plan = E.debtPlan(exampleDebts, opts);
let failures = 0;
function check(label, got, want) {
  const ok = got === want;
  if (!ok) failures++;
  console.log((ok ? 'PASS ' : 'FAIL ') + label + ': got ' + got + ', expected ' + want);
}

// Required exact numbers
check('Minimums only months', plan.min.months, 114);
check('Minimums only interest', plan.min.interest.toFixed(2), '13958.04');
check('Snowball months', plan.snowball.months, 40);
check('Snowball interest', plan.snowball.interest.toFixed(2), '5499.51');
check('Avalanche months', plan.avalanche.months, 40);
check('Avalanche interest', plan.avalanche.interest.toFixed(2), '5089.19');

// Extra checks against the example workbooks' own cached values (when present)
const refPath = path.join(__dirname, 'reference.json');
if (fs.existsSync(refPath)) {
  const ref = JSON.parse(fs.readFileSync(refPath, 'utf8'));
  ['min', 'snowball', 'avalanche'].forEach(function (k) {
    check('workbook ' + k + ' months', plan[k].months, ref.debt[k].months);
    check('workbook ' + k + ' interest', plan[k].interest.toFixed(2), ref.debt[k].interest.toFixed(2));
    check('workbook ' + k + ' total paid', plan[k].paid.toFixed(2), ref.debt[k].paid.toFixed(2));
    check('workbook ' + k + ' first debt cleared', plan[k].firstCleared, ref.debt[k].firstCleared);
  });
  const bills = [['Rent', 1400, 1], ['Electric & gas', 110, 12], ['Fiber internet', 65, 8], ['Mobile plan', 70, 20], ['Car insurance', 120, 5],
    ['Student loan', 210, 15], ['Credit card minimum', 125, 22], ['Streaming bundle', 45, 18], ['Gym', 30, 3], ['Health insurance', 150, 1]]
    .map(b => ({ name: b[0], amount: b[1], day: b[2] }));
  const pay = E.paycheckPlan({ freq: 'Biweekly', amount: 1950, first: { year: 2027, month: 1, day: 8 }, bills: bills });
  check('paycheck count', pay.count, ref.pay.length);
  pay.rows.forEach(function (r, i) {
    const w = ref.pay[i];
    const ds = r.date.toISOString().slice(0, 10);
    const ok = ds === w.date && r.due === w.due && r.left === w.left && r.extra === w.flag;
    if (!ok) { failures++; console.log('FAIL paycheck row ' + i, ds, r.due, r.left, r.extra, 'expected', JSON.stringify(w)); }
  });
  console.log('paycheck rows compared: ' + pay.rows.length);
  check('extra months', pay.extraMonths.map(m => E.MONTHS[m]).join(','), 'Apr,Oct');
}

// Sanity cases
const w = E.paycheckPlan({ freq: 'Weekly', amount: 1000, first: { year: 2027, month: 1, day: 1 }, bills: [] });
check('weekly 2027 paychecks (53 Fridays in 2027)', w.count, 53);
check('weekly extra months', w.extraMonths.length > 0 ? 'some' : 'none', 'some');
const s = E.paycheckPlan({ freq: 'Semi-monthly', amount: 1000, first: { year: 2027, month: 1, day: 1 }, bills: [] });
check('semi-monthly paychecks', s.count, 24);
const m = E.paycheckPlan({ freq: 'Monthly', amount: 1000, first: { year: 2027, month: 1, day: 31 }, bills: [] });
check('monthly paychecks', m.count, 12);
check('monthly clamps to Feb 28', m.rows[1].date.toISOString().slice(0, 10), '2027-02-28');
check('empty debts handled', E.debtPlan([], opts).empty, true);
check('round2 half away from zero', E.round2(1.005), 1.01);
check('round2 accepts exponent notation', E.round2(1e15), 1e15);
check('round2 accepts a large finite value', E.round2(1e200), 1e200);
const negative = E.debtPlan([{name:'Invalid terms',balance:100,apr:-0.1,min:-50}], opts);
check('negative APR cannot credit interest', negative.debts[0].apr, 0);
check('negative minimum cannot create negative payments', negative.debts[0].min, 0);
check('unpaid debt stays capped', negative.min.months, null);
check('incomplete baseline cannot claim total interest savings', negative.snowball.interestSaved, null);

if (failures) { console.log('\n' + failures + ' check(s) FAILED'); process.exit(1); }
console.log('\nAll checks passed');
