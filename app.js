(function () {
  'use strict';
  var E = window.MoneyReset;
  var MONTHS = E.MONTHS;
  var $ = function (id) { return document.getElementById(id); };
  var money0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var money2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  function m0(x) { return money0.format(x); }
  function m2(x) { return money2.format(x); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtDate(d) { return MONTHS[d.month - 1] + ' ' + d.year; }
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function yearsMonths(n) { var y = Math.floor(n / 12), m = n % 12; return (y ? pl(y, 'year') : '') + (y && m ? ' ' : '') + (m ? pl(m, 'month') : ''); }

  // ---------- tabs ----------
  var tabs = { debt: $('tab-debt'), pay: $('tab-pay') };
  var panels = { debt: $('panel-debt'), pay: $('panel-pay') };
  function showTab(name, push) {
    Object.keys(tabs).forEach(function (k) {
      var on = k === name;
      tabs[k].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[k].tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    });
    if (push && history.replaceState) history.replaceState(null, '', '#' + name);
  }
  Object.keys(tabs).forEach(function (k) {
    tabs[k].addEventListener('click', function () { showTab(k, true); });
    tabs[k].addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var o = k === 'debt' ? 'pay' : 'debt'; showTab(o, true); tabs[o].focus(); }
    });
  });
  function tabFromHash() { var h = (location.hash || '').replace('#', ''); showTab(h === 'pay' || h === 'paycheck' ? 'pay' : 'debt', false); }
  window.addEventListener('hashchange', tabFromHash);

  // ---------- debt calculator ----------
  var EXAMPLE_DEBTS = [
    { name: 'Store card', balance: 1240, apr: 26.99, min: 45 },
    { name: 'Visa card', balance: 4850, apr: 24.99, min: 125 },
    { name: 'Rewards card', balance: 2300, apr: 19.99, min: 65 },
    { name: 'Car loan', balance: 11200, apr: 7.9, min: 310 },
    { name: 'Student loan', balance: 18500, apr: 5.5, min: 210 },
    { name: 'Dentist payment plan', balance: 1200, apr: 0, min: 50 }
  ];
  var debts = EXAMPLE_DEBTS.map(function (d) { return Object.assign({}, d); });

  var startSel = $('start');
  (function () {
    var y = 2026, m = 12, html = '';
    for (var i = 0; i < 25; i++) {
      var sel = (y === 2027 && m === 1) ? ' selected' : '';
      html += '<option value="' + y + '-' + m + '"' + sel + '>' + MONTHS[m - 1] + ' ' + y + '</option>';
      m++; if (m > 12) { m = 1; y++; }
    }
    startSel.innerHTML = html;
  })();

  function rowHtml(d, i) {
    return '<div class="debt-row" data-i="' + i + '">' +
      '<label class="cell name"><span class="lbl">Debt name</span><input type="text" data-f="name" value="' + esc(d.name) + '" aria-label="Debt name" maxlength="40"></label>' +
      '<label class="cell"><span class="lbl">Balance ($)</span><input type="number" inputmode="decimal" min="0" step="any" data-f="balance" value="' + (d.balance === '' ? '' : d.balance) + '" aria-label="Balance"></label>' +
      '<label class="cell"><span class="lbl">APR (%)</span><input type="number" inputmode="decimal" min="0" max="100" step="any" data-f="apr" value="' + (d.apr === '' ? '' : d.apr) + '" aria-label="APR percent"></label>' +
      '<label class="cell"><span class="lbl">Minimum ($)</span><input type="number" inputmode="decimal" min="0" step="any" data-f="min" value="' + (d.min === '' ? '' : d.min) + '" aria-label="Minimum payment"></label>' +
      '<button class="iconbtn rm" type="button" data-rm="' + i + '" aria-label="Remove ' + esc(d.name || 'debt') + '" title="Remove">\u00d7</button>' +
      '<div class="warn" id="warn' + i + '" hidden></div></div>';
  }
  function renderDebtRows() {
    $('debts').innerHTML = debts.map(rowHtml).join('');
    $('addDebt').disabled = debts.length >= 10;
  }
  $('debts').addEventListener('input', function (e) {
    var t = e.target, row = t.closest('.debt-row');
    if (!row || !t.dataset.f) return;
    var i = +row.dataset.i, f = t.dataset.f;
    debts[i][f] = f === 'name' ? t.value : (t.value === '' ? '' : parseFloat(t.value));
    calcDebt();
  });
  $('debts').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rm]');
    if (!b) return;
    debts.splice(+b.dataset.rm, 1);
    renderDebtRows(); calcDebt();
  });
  $('addDebt').addEventListener('click', function () {
    if (debts.length >= 10) return;
    debts.push({ name: 'Debt ' + (debts.length + 1), balance: '', apr: '', min: '' });
    renderDebtRows(); calcDebt();
    var rows = document.querySelectorAll('#debts .debt-row'); var last = rows[rows.length - 1];
    if (last) last.querySelector('input[data-f="balance"]').focus();
  });
  $('resetDebts').addEventListener('click', function () {
    debts = EXAMPLE_DEBTS.map(function (d) { return Object.assign({}, d); });
    $('extra').value = 300; $('windfall').value = 1000; $('windfallMonth').value = 4; startSel.value = '2027-1';
    renderDebtRows(); calcDebt();
  });
  $('clearDebts').addEventListener('click', function () {
    debts = [{ name: 'Debt 1', balance: '', apr: '', min: '' }];
    $('extra').value = 0; $('windfall').value = 0; $('windfallMonth').value = 1;
    renderDebtRows(); calcDebt();
  });
  ['extra', 'windfall', 'windfallMonth', 'start'].forEach(function (id) { $(id).addEventListener('input', calcDebt); $(id).addEventListener('change', calcDebt); });

  function chartSvg(plan) {
    var W = 720, H = 340, L = 66, R = 34, T = 14, B = 44;
    var keys = [['min', 'Minimums only', '#8A949B', ''], ['snowball', 'Snowball', '#E07A5F', '7 5'], ['avalanche', 'Avalanche', '#1F4E5F', '']];
    var xmax = 12;
    keys.forEach(function (k) { var r = plan[k[0]]; xmax = Math.max(xmax, r.months === null ? E.MAXM : r.months); });
    var step = xmax <= 48 ? 6 : 12;
    xmax = Math.ceil(xmax / step) * step;
    var top = plan.summary.totalDebt;
    var mag = Math.pow(10, Math.floor(Math.log10(top))), ymax = Math.ceil(top / mag * 2) / 2 * mag;
    if (ymax < top) ymax = top;
    var pw = W - L - R, ph = H - T - B;
    function X(k) { return L + pw * k / xmax; }
    function Y(v) { return T + ph * (1 - v / ymax); }
    var g = '';
    for (var i = 0; i <= 4; i++) {
      var v = ymax * i / 4, y = Y(v);
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="#E4E0D3" stroke-width="1"/>';
      g += '<text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="12" fill="#6B777E">' + m0(v) + '</text>';
    }
    for (var k = 0; k <= xmax; k += step) {
      var lab = k === 0 ? 'Start' : fmtDate(E.addMonths(plan.opts.start, k - 1));
      g += '<line x1="' + X(k) + '" x2="' + X(k) + '" y1="' + (T + ph) + '" y2="' + (T + ph + 5) + '" stroke="#8A949B"/>';
      g += '<text x="' + X(k) + '" y="' + (H - 18) + '" text-anchor="middle" font-size="12" fill="#6B777E">' + lab + '</text>';
    }
    g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (T + ph) + '" y2="' + (T + ph) + '" stroke="#8A949B"/>';
    var lines = '';
    keys.forEach(function (k) {
      var r = plan[k[0]], end = r.months === null ? E.MAXM : r.months, pts = [];
      for (var j = 0; j <= end && j < r.series.length; j++) pts.push(X(j).toFixed(1) + ',' + Y(Math.max(0, r.series[j])).toFixed(1));
      lines += '<polyline fill="none" stroke="' + k[2] + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"' + (k[3] ? ' stroke-dasharray="' + k[3] + '"' : '') + ' points="' + pts.join(' ') + '"/>';
    });
    var label = 'Line chart of total debt balance over time for minimums only, Snowball and Avalanche.';
    return '<div class="legend">' + keys.map(function (k) { return '<span><i style="border-color:' + k[2] + (k[3] ? ';border-top-style:dashed' : '') + '"></i>' + k[1] + '</span>'; }).join('') + '</div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + label + '" font-family="Poppins, system-ui, sans-serif">' + g + lines + '</svg>';
  }

  function monthsCell(r) { return r.months === null ? '120+' : String(r.months); }
  function dateCell(r) { return r.months === null ? '10+ years' : (r.freeDate ? fmtDate(r.freeDate) : 'None'); }

  function calcDebt() {
    var parts = startSel.value.split('-');
    var plan = E.debtPlan(debts.map(function (d) { return { name: d.name, balance: d.balance, apr: (parseFloat(d.apr) || 0) / 100, min: d.min }; }), {
      extra: parseFloat($('extra').value), windfall: parseFloat($('windfall').value), windfallMonth: parseFloat($('windfallMonth').value),
      start: { year: +parts[0], month: +parts[1] }
    });
    // row warnings
    var shown = 0;
    debts.forEach(function (d, i) {
      var w = $('warn' + i); if (!w) return;
      var bal = parseFloat(d.balance) || 0, text = '';
      if (bal > 0) {
        var mn = parseFloat(d.min) || 0, apr = (parseFloat(d.apr) || 0) / 100;
        if (mn < 0 || apr < 0) text = 'APR and minimum payment must be zero or more.';
        else if (mn <= 0) text = 'Add a minimum payment for this debt.';
        else if (mn <= bal * apr / 12) text = 'This minimum does not cover the monthly interest, so the balance would never fall without extra payments.';
      }
      w.hidden = !text; w.textContent = text;
    });
    var out = $('debtResults');
    if (plan.empty) {
      out.innerHTML = '<h2>Your payoff plan</h2><p class="sub">Enter at least one debt with a balance above zero to see your plan.</p>';
      return;
    }
    var s = plan.summary, mn = plan.min, sn = plan.snowball, av = plan.avalanche;
    var best = sn.capped || av.capped ? '' : (av.interest < sn.interest ? 'avalanche' : (sn.interest < av.interest ? 'snowball' : ''));
    var tableRows = [['Minimums only', mn, ''], ['Snowball (smallest balance first)', sn, 'snowball'], ['Avalanche (highest APR first)', av, 'avalanche']].map(function (x) {
      var r = x[1], isMin = x[2] === '';
      return '<tr class="' + (best && x[2] === best ? 'best' : '') + '"><td>' + x[0] + '</td><td>' + dateCell(r) + '</td><td>' + monthsCell(r) + '</td><td>' + m0(r.interest) + '</td><td>' + m0(r.paid) + '</td><td>' +
        (r.interestSaved === null ? 'n/a' : m0(r.interestSaved)) + '</td><td>' + (isMin || r.monthsSaved === null ? 'n/a' : r.monthsSaved) + '</td></tr>';
    }).join('');
    var text = '';
    if (sn.capped || av.capped) text = 'One or both plans extend beyond the 120-month estimate. Total payoff cost cannot yet be compared.';
    else if (sn.interest === av.interest) text = 'Snowball and Avalanche have the same estimated interest cost.';
    else if (av.interest < sn.interest) text = 'Avalanche saves you ' + m0(sn.interest - av.interest) + ' in interest compared with Snowball.';
    else text = 'Snowball is a touch cheaper here, by ' + m0(av.interest - sn.interest) + '.';
    if (sn.months !== null && av.months !== null) {
      if (sn.months === av.months) text += ' Both finish in ' + pl(sn.months, 'month') + '.';
      else text += ' ' + (av.months < sn.months ? 'Avalanche' : 'Snowball') + ' also finishes ' + pl(Math.abs(sn.months - av.months), 'month') + ' sooner.';
    }
    if (sn.firstCleared !== null && av.firstCleared !== null) {
      text += ' Your first debt is cleared in month ' + sn.firstCleared + ' with Snowball and month ' + av.firstCleared + ' with Avalanche.';
    } else {
      text += ' At least one strategy does not clear a debt within the 120-month estimate.';
    }
    var lead = '';
    var pick = best === 'snowball' ? sn : av;
    if (pick.months !== null && mn.months !== null && s.extra > 0) {
      lead = '<p class="sub" style="margin-top:-2px">With ' + m0(s.extra) + ' extra each month you could be debt free by <strong>' + fmtDate(pick.freeDate) + '</strong>, about ' + yearsMonths(mn.months - pick.months) + ' sooner than paying minimums only, and save <strong>' + m0(pick.interestSaved) + '</strong> in interest.</p>';
    } else if (pick.months !== null) {
      lead = '<p class="sub" style="margin-top:-2px">At minimums plus a rolling payment you could be debt free by <strong>' + fmtDate(pick.freeDate) + '</strong>.</p>';
    }
    var orderOf = function (r) {
      var idx = plan.debts.map(function (d, i) { return i; }).sort(function (a, b) { return r.rank[a] - r.rank[b]; });
      return '<ol>' + idx.map(function (i) { var p = r.payoff[i]; return '<li>' + esc(plan.debts[i].name) + ' <span>' + (p === null ? 'beyond 10 years' : fmtDate(E.addMonths(plan.opts.start, p - 1)) + ', month ' + p) + '</span></li>'; }).join('') + '</ol>';
    };
    out.innerHTML =
      '<h2>Your payoff plan</h2>' + lead +
      '<div class="kpis">' +
        '<div class="kpi"><div class="k">Total debt</div><div class="v">' + m0(s.totalDebt) + '</div></div>' +
        '<div class="kpi"><div class="k">Minimums per month</div><div class="v">' + m0(s.minTotal) + '</div></div>' +
        '<div class="kpi"><div class="k">Average APR</div><div class="v">' + (s.avgApr * 100).toFixed(1) + '%</div></div>' +
        '<div class="kpi"><div class="k">Interest this month</div><div class="v">' + m0(s.interestNow) + '</div></div>' +
      '</div>' +
      '<h3>Compare strategies</h3>' +
      '<div class="tablewrap"><table><thead><tr><th>Strategy</th><th>Debt-free</th><th>Months</th><th>Total interest</th><th>Total paid</th><th>Interest saved</th><th>Months saved</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>' +
      (mn.months === null ? '<p class="tiny">Minimums only is capped at 10 years. Its interest is shown for the first 10 years.</p>' : '') +
      '<p class="note">' + text + '</p>' +
      '<div class="chart"><h3>Total debt over time</h3>' + chartSvg(plan) + '</div>' +
      '<div class="order"><div><h3>Snowball payoff order</h3>' + orderOf(sn) + '</div><div><h3>Avalanche payoff order</h3>' + orderOf(av) + '</div></div>';
  }

  // ---------- paycheck calendar ----------
  var EXAMPLE_BILLS = [
    { name: 'Rent', amount: 1400, day: 1 }, { name: 'Electric and gas', amount: 110, day: 12 }, { name: 'Fiber internet', amount: 65, day: 8 },
    { name: 'Mobile plan', amount: 70, day: 20 }, { name: 'Car insurance', amount: 120, day: 5 }, { name: 'Student loan', amount: 210, day: 15 },
    { name: 'Credit card minimum', amount: 125, day: 22 }, { name: 'Streaming bundle', amount: 45, day: 18 }, { name: 'Gym', amount: 30, day: 3 },
    { name: 'Health insurance', amount: 150, day: 1 }
  ];
  var bills = EXAMPLE_BILLS.map(function (b) { return Object.assign({}, b); });
  function billHtml(b, i) {
    return '<div class="bill-row" data-i="' + i + '">' +
      '<label class="cell"><span class="lbl">Bill</span><input type="text" data-f="name" value="' + esc(b.name) + '" aria-label="Bill name" maxlength="40"></label>' +
      '<label class="cell"><span class="lbl">Amount ($)</span><input type="number" inputmode="decimal" min="0" step="any" data-f="amount" value="' + (b.amount === '' ? '' : b.amount) + '" aria-label="Bill amount"></label>' +
      '<label class="cell"><span class="lbl">Due day</span><input type="number" inputmode="numeric" min="1" max="31" step="1" data-f="day" value="' + (b.day === '' ? '' : b.day) + '" aria-label="Due day of month"></label>' +
      '<button class="iconbtn" type="button" data-rm="' + i + '" aria-label="Remove ' + esc(b.name || 'bill') + '" title="Remove">\u00d7</button></div>';
  }
  function renderBills() { $('bills').innerHTML = bills.map(billHtml).join(''); $('addBill').disabled = bills.length >= 30; }
  $('bills').addEventListener('input', function (e) {
    var t = e.target, row = t.closest('.bill-row');
    if (!row || !t.dataset.f) return;
    var f = t.dataset.f; bills[+row.dataset.i][f] = f === 'name' ? t.value : (t.value === '' ? '' : parseFloat(t.value));
    calcPay();
  });
  $('bills').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rm]'); if (!b) return;
    bills.splice(+b.dataset.rm, 1); renderBills(); calcPay();
  });
  $('addBill').addEventListener('click', function () {
    if (bills.length >= 30) return;
    bills.push({ name: '', amount: '', day: '' }); renderBills(); calcPay();
    var rows = document.querySelectorAll('#bills .bill-row'); rows[rows.length - 1].querySelector('input').focus();
  });
  $('resetBills').addEventListener('click', function () {
    bills = EXAMPLE_BILLS.map(function (b) { return Object.assign({}, b); });
    $('freq').value = 'Biweekly'; $('amount').value = 1950; $('first').value = '2027-01-08';
    renderBills(); calcPay();
  });
  $('clearBills').addEventListener('click', function () { bills = [{ name: '', amount: '', day: '' }]; renderBills(); calcPay(); });
  ['freq', 'amount', 'first'].forEach(function (id) { $(id).addEventListener('input', calcPay); $(id).addEventListener('change', calcPay); });

  function calcPay() {
    var freq = $('freq').value;
    var fd = $('first');
    fd.disabled = freq === 'Semi-monthly';
    $('freqHint').textContent = freq === 'Semi-monthly' ? 'Paid on the 15th and the last day of each month' : (freq === 'Monthly' ? 'Uses the day of the month from your payday date' : '');
    $('firstHint').textContent = freq === 'Semi-monthly' ? 'Not needed for this schedule' : 'Any payday works. We line up all of 2027 from it.';
    var pts = (fd.value || '2027-01-01').split('-').map(Number);
    var plan = E.paycheckPlan({ freq: freq, amount: parseFloat($('amount').value), first: { year: pts[0], month: pts[1], day: pts[2] }, bills: bills, year: 2027 });
    $('billsTotal').textContent = m0(plan.billsMonthly);
    var out = $('payResults');
    if (!plan.count || !(parseFloat($('amount').value) > 0)) {
      out.innerHTML = '<h2>Your 2027 calendar</h2><p class="sub">Enter your take-home pay per paycheck to see your calendar.</p>';
      return;
    }
    var thresh = freq === 'Weekly' ? 5 : 3;
    var extraNames = plan.extraMonths.map(function (m) { return MONTHS[m]; });
    var note;
    if (plan.extraMonths.length) {
      note = '<p class="note"><strong>Extra paycheck months: ' + extraNames.join(' and ') + '.</strong> In those months you get ' + thresh + ' paychecks instead of ' + (freq === 'Weekly' ? '4' : '2') + '. Budget your bills on the regular paychecks, then send the extra ones to savings or debt. <button class="linkbtn" id="toDebt" type="button">See what extra money does to your debt</button></p>';
    } else {
      note = '<p class="note">Your pay schedule has no extra paycheck months in 2027. With ' + (freq === 'Weekly' ? 'weekly' : 'biweekly') + ' pay you would see them when a month holds ' + thresh + ' paychecks.</p>';
      if (freq === 'Semi-monthly' || freq === 'Monthly') note = '<p class="note">' + freq + ' pay gives you the same number of paychecks every month, so there are no extra paycheck months.</p>';
    }
    var rows = plan.rows.map(function (r) {
      var d = r.date, ds = MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
      return '<tr class="' + (r.extra ? 'extra' : '') + '"><td>' + ds + '</td><td>' + m0(r.amount) + '</td><td>' + m0(r.due) + '</td><td class="' + (r.left < 0 ? 'neg' : '') + '">' + m0(r.left) + '</td><td>' + (r.extra ? '<span class="flag">\u2605 Extra paycheck month</span>' : '') + '</td></tr>';
    }).join('');
    out.innerHTML =
      '<h2>Your 2027 calendar</h2>' +
      '<div class="kpis">' +
        '<div class="kpi"><div class="k">Paychecks in 2027</div><div class="v">' + plan.count + '</div></div>' +
        '<div class="kpi"><div class="k">Extra paycheck months</div><div class="v">' + (extraNames.length ? extraNames.join(', ') : 'None') + '</div></div>' +
        '<div class="kpi"><div class="k">Take-home for the year</div><div class="v">' + m0(plan.count * parseFloat($('amount').value)) + '</div></div>' +
        '<div class="kpi"><div class="k">Avg left after bills</div><div class="v">' + m0(plan.leftAvg) + '</div></div>' +
      '</div>' + note +
      '<h3 style="margin-top:22px">Paycheck by paycheck</h3>' +
      '<div class="tablewrap"><table><thead><tr><th>Pay date</th><th>Take-home</th><th>Bills due before next paycheck</th><th>Left after bills</th><th>Heads up</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="tiny">Each bill is counted in the paycheck that comes before its due day. A shaded red amount means that paycheck does not cover the bills due before the next one.</p>';
    var tb = $('toDebt'); if (tb) tb.addEventListener('click', function () { showTab('debt', true); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  // ---------- init ----------
  renderDebtRows(); renderBills(); tabFromHash(); calcDebt(); calcPay();
})();
