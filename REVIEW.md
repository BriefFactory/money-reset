# Source review

Reviewed the calculator engines, both UI paths, chart and table rendering,
keyboard tabs, numeric and text inputs, local assets, test entry point, cached
reference fixture and workbook reference exporter. No backend or storage path
exists in this app. The workbook exporter is a manual developer tool and was
not run because the paid source workbooks are excluded.

Fixed exponent notation producing NaN during cent rounding; negative APR and
minimum payments producing negative interest or payments; total-savings claims
against a baseline that has not finished within 120 months; and a null month
appearing when no debt clears within the estimate. Invalid negative terms now
have a visible warning. Estimates with an incomplete horizon show no total
interest savings. Added missing font attribution and OFL text using the
copyright strings embedded in the local TTF files. Original calculator results
and the cached reference fixture remain unchanged.

The existing Node suite and added boundary assertions passed, including all 26
reference paycheck rows. Offline browser checks passed at 390, 768 and 1440
pixels for empty, negative-input, reset and keyboard-tab states, with zero
external requests and no page errors or overflow. A phone screenshot was
inspected. The first single-process browser attempt crashed; its receipt is
retained. The corrected bounded multi-process check passed and drained.

The writing check found HARD 0, SOFT 0 and NOTE 2 across README, app.js and
engine.js. Notes are intentional calculator terminology. The prose pass removes
an unsupported claim that lender differences are limited to a few dollars.

Limits: monthly interest, fixed minimums and a 120-month horizon are modeling
assumptions. This is not a lender reconciliation or a financial recommendation.
No live deployment, payment, workbook regeneration or external data request was
performed. Source and artwork remain proprietary; font licenses are separate.
