/* Brief Factory Money Reset calculators: calculation engine.
   Runs in the browser and in Node (for tests). No dependencies, no network. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MoneyReset = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MAXM = 120;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Spreadsheet-style ROUND(x, 2): half away from zero, on the 15-digit decimal value.
  function round2(x) {
    var a = Math.abs(x);
    if (a < 1e-6) return 0;
    var parts = a.toPrecision(15).split('e');
    var scaled = Number(parts[0] + 'e' + (Number(parts[1] || 0) + 2));
    if (!Number.isFinite(scaled)) return x;
    var r = String(Math.round(scaled)).split('e');
    return (x < 0 ? -1 : 1) * Number(r[0] + 'e' + (Number(r[1] || 0) - 2));
  }
  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }

  // ---------- Debt payoff ----------
  function prepareDebts(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      var bal = num(d.balance);
      if (bal > 0) out.push({ name: d.name || ('Debt ' + (i + 1)), balance: bal, apr: Math.max(0, num(d.apr)), min: Math.max(0, num(d.min)) });
    }
    return out.slice(0, 10);
  }

  function ranks(debts, kind) {
    var r = [];
    for (var i = 0; i < debts.length; i++) {
      var c = 0;
      for (var j = 0; j < debts.length; j++) {
        if (kind === 'avalanche') {
          if (debts[j].apr > debts[i].apr) c++;
          else if (debts[j].apr === debts[i].apr && debts[j].balance < debts[i].balance) c++;
          if (j <= i && debts[j].balance === debts[i].balance && debts[j].apr === debts[i].apr) c++;
        } else {
          if (debts[j].balance < debts[i].balance) c++;
          if (j <= i && debts[j].balance === debts[i].balance) c++;
        }
      }
      r.push(c);
    }
    return r;
  }

  function simulate(debts, kind, o) {
    var n = debts.length;
    var rank = ranks(debts, kind === 'min' ? 'snowball' : kind);
    var minTotal = 0;
    for (var i = 0; i < n; i++) minTotal += debts[i].min;
    var prev = debts.map(function (d) { return d.balance; });
    var start = 0;
    for (i = 0; i < n; i++) start += prev[i];
    var series = [start], totalInterest = 0, totalPaid = 0, positive = 0;
    var perDebtCount = prev.map(function () { return 0; });
    for (var k = 1; k <= MAXM; k++) {
      var interest = [], minPaid = [], room = [], endBal = [];
      var minSum = 0, intSum = 0;
      for (i = 0; i < n; i++) {
        interest[i] = round2(prev[i] * debts[i].apr / 12);
        minPaid[i] = prev[i] <= 0.005 ? 0 : Math.min(prev[i] + interest[i], debts[i].min);
        room[i] = prev[i] + interest[i] - minPaid[i];
        minSum += minPaid[i]; intSum += interest[i];
      }
      var pool = kind === 'min' ? 0 : Math.max(0, o.extra + minTotal - minSum + (k === o.windfallMonth ? o.windfall : 0));
      var extraSum = 0, total = 0;
      for (i = 0; i < n; i++) {
        var higher = 0;
        for (var j = 0; j < n; j++) if (rank[j] < rank[i]) higher += room[j];
        var ex = Math.max(0, Math.min(room[i], pool - higher));
        endBal[i] = round2(room[i] - ex);
        extraSum += ex; total += endBal[i];
        if (endBal[i] > 0.005) perDebtCount[i]++;
      }
      totalInterest += intSum; totalPaid += minSum + extraSum;
      if (total > 0.005) positive++;
      series.push(total);
      prev = endBal;
    }
    var months = start <= 0 ? 0 : (positive >= MAXM ? null : positive + 1);
    var payoff = perDebtCount.map(function (c) { return c >= MAXM ? null : c + 1; });
    var first = null;
    payoff.forEach(function (m) { if (m !== null && (first === null || m < first)) first = m; });
    return {
      months: months, capped: months === null, interest: round2(totalInterest), paid: round2(totalPaid),
      series: series, payoff: payoff, rank: rank, firstCleared: first
    };
  }

  function addMonths(start, m) { // start: {year, month(1-12)}
    var t = start.year * 12 + (start.month - 1) + m;
    return { year: Math.floor(t / 12), month: (t % 12) + 1 };
  }

  function debtPlan(rawDebts, opts) {
    var debts = prepareDebts(rawDebts);
    var o = {
      extra: Math.max(0, num(opts.extra)),
      windfall: Math.max(0, num(opts.windfall)),
      windfallMonth: Math.max(1, Math.min(120, Math.round(num(opts.windfallMonth) || 1))),
      start: opts.start || { year: 2027, month: 1 }
    };
    var res = { debts: debts, opts: o };
    if (!debts.length) { res.empty = true; return res; }
    res.min = simulate(debts, 'min', o);
    res.snowball = simulate(debts, 'snowball', o);
    res.avalanche = simulate(debts, 'avalanche', o);
    var totalDebt = 0, minTotal = 0, wApr = 0, intNow = 0;
    debts.forEach(function (d) {
      totalDebt += d.balance; minTotal += d.min; wApr += d.balance * d.apr; intNow += round2(d.balance * d.apr / 12);
    });
    res.summary = { totalDebt: totalDebt, minTotal: minTotal, extra: o.extra, avgApr: totalDebt ? wApr / totalDebt : 0, interestNow: round2(intNow) };
    ['min', 'snowball', 'avalanche'].forEach(function (key) {
      var r = res[key];
      r.freeDate = (r.months && r.months > 0) ? addMonths(o.start, r.months - 1) : null;
      r.interestSaved = key === 'min' || res.min.capped || r.capped ? null : round2(res.min.interest - r.interest);
      r.monthsSaved = (key !== 'min' && res.min.months !== null && r.months !== null) ? res.min.months - r.months : null;
    });
    res.warnings = debts.map(function (d) {
      if (d.min <= 0) return 'Add a minimum payment';
      if (d.min <= d.balance * d.apr / 12) return 'Minimum is not more than monthly interest';
      return '';
    });
    return res;
  }

  // ---------- Paycheck calendar ----------
  function utc(y, m, d) { return new Date(Date.UTC(y, m - 1, d)); }
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  function paySequence(freq, first, year) {
    var seq = [], i, jan1 = utc(year, 1, 1);
    if (freq === 'Weekly' || freq === 'Biweekly') {
      var step = freq === 'Weekly' ? 7 : 14;
      var diff = Math.round((utc(first.year, first.month, first.day) - jan1) / 86400000);
      var off = ((diff % step) + step) % step;
      for (i = 0; i < 70; i++) seq.push(new Date(jan1.getTime() + (off + step * i) * 86400000));
    } else if (freq === 'Monthly') {
      for (i = 0; i < 14; i++) {
        var t = (year * 12) + i, y = Math.floor(t / 12), m = (t % 12) + 1;
        seq.push(utc(y, m, Math.min(first.day, dim(y, m))));
      }
    } else { // Semi-monthly: 15th and last day of the month
      for (i = 0; i < 28; i++) {
        var mm = Math.floor(i / 2), yy = year + Math.floor(mm / 12), mo = (mm % 12) + 1;
        seq.push(i % 2 === 0 ? utc(yy, mo, 15) : utc(yy, mo, dim(yy, mo)));
      }
    }
    return seq;
  }

  function paycheckPlan(o) {
    var year = o.year || 2027;
    var amount = Math.max(0, num(o.amount));
    var bills = (o.bills || []).map(function (b) { return { name: b.name, amount: Math.max(0, num(b.amount)), day: Math.round(num(b.day)) }; })
      .filter(function (b) { return b.amount > 0 && b.day >= 1 && b.day <= 31; });
    var seq = paySequence(o.freq, o.first, year);
    var rows = [], i;
    for (i = 0; i < seq.length - 1; i++) {
      var k = seq[i];
      if (k.getUTCFullYear() !== year) continue;
      var nx = seq[i + 1];
      var kd = k.getUTCDate(), nd = nx.getUTCDate();
      var sameMonth = k.getUTCMonth() === nx.getUTCMonth();
      var due = 0;
      bills.forEach(function (b) {
        var hit = sameMonth ? (b.day >= kd && b.day < nd) : (b.day >= kd || b.day < nd);
        if (hit) due += b.amount;
      });
      rows.push({ date: k, month: k.getUTCMonth(), amount: amount, due: due, left: amount - due });
    }
    var counts = {};
    rows.forEach(function (r) { counts[r.month] = (counts[r.month] || 0) + 1; });
    var threshold = o.freq === 'Weekly' ? 5 : (o.freq === 'Biweekly' ? 3 : 99);
    rows.forEach(function (r) { r.inMonth = counts[r.month]; r.extra = counts[r.month] >= threshold; });
    var extraMonths = [];
    Object.keys(counts).map(Number).sort(function (a, b) { return a - b; }).forEach(function (m) { if (counts[m] >= threshold) extraMonths.push(m); });
    var billsMonthly = bills.reduce(function (s, b) { return s + b.amount; }, 0);
    var leftAvg = rows.length ? rows.reduce(function (s, r) { return s + r.left; }, 0) / rows.length : 0;
    return { rows: rows, extraMonths: extraMonths, billsMonthly: billsMonthly, leftAvg: leftAvg, count: rows.length, year: year };
  }

  return { MAXM: MAXM, MONTHS: MONTHS, round2: round2, debtPlan: debtPlan, paycheckPlan: paycheckPlan, addMonths: addMonths };
});
