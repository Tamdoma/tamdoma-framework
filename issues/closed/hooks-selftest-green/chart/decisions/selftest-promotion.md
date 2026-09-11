# How does hooks:selftest become blocking once green?

## Question
`issues/config.yaml` lists hooks:selftest under `advisory`. Blocking means moving it into `checks`. Does the fix leaf carry that config edit, or does the operator edit it after merge? And does selftest join the `test` and `test_changed` aggregates, or stand as a named check only?

### Carries
- akrogon init wrote `issues/config.yaml` on 2026-09-12 with checks parity, contracts, test, test_changed and advisory hooks:selftest.

## Findings
- (B, rebuttal R2) Nothing in the repo marks the config as operator-only. A leaf could carry the edit since its own verification proves the chain green.
- (A) The akrogon command owns the config file at init. A leaf editing it is a merge-time change to the check set that applies to every later leaf, including ones already open.
- (both) Named checks and aggregates: merge gates run every `checks` entry, so a named entry is blocking on its own. Folding into `test` adds roughly 25 seconds to `test_changed` too.

## Resolution
Operator 2026-09-12: "3a". The fix leaf edits `issues/config.yaml`: hooks:selftest moves from `advisory` to a named entry under `checks`; `test` and `test_changed` unchanged. Foreclosed: operator edit after merge.
