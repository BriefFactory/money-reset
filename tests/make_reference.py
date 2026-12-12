"""Dump cached values from the Brief Factory example workbooks so the JS engine can be checked against them.
Usage: python3 make_reference.py <Debt-Payoff-Planner-EXAMPLE.xlsx> <2027-Budget-Planner-EXAMPLE.xlsx> > reference.json"""
import sys, json, openpyxl
debt = openpyxl.load_workbook(sys.argv[1], data_only=True)
bud = openpyxl.load_workbook(sys.argv[2], data_only=True)
out = {}
pp = debt['Payoff Plan']
rows = {}
for r, key in ((10, 'min'), (11, 'snowball'), (12, 'avalanche')):
    v = [pp.cell(r, c).value for c in range(2, 10)]
    rows[key] = {'months': v[2], 'interest': v[3], 'paid': v[4], 'firstCleared': v[7]}
out['debt'] = rows
pc = bud['Paycheck Planner']
pay = []
for r in range(11, 65):
    d = pc.cell(r, 2).value
    if d is None or d == '':
        continue
    pay.append({'date': d.strftime('%Y-%m-%d'), 'amount': pc.cell(r, 3).value, 'due': pc.cell(r, 4).value, 'left': pc.cell(r, 5).value, 'flag': bool(pc.cell(r, 8).value)})
out['pay'] = pay
print(json.dumps(out, indent=1))
