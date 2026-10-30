# Review A: lighthouse-floor-delivery

Base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`. Reviewed head: `5283601f10`.
Diff: 6 files, +315/−33 across `static-http.mjs`, its test, `verify-lighthouse-floor.js`,
`post-build-gate.md`, `lighthouse-floor.test.ts`, `capture-fixture.mjs`.

## Evidence reviewed

- Full diff read against plan D1–D12 and done-criteria 1–3.
- A's run-check logs cited in `implementation/report.md`: `check pick-u1-tests: 0`,
  `check criterion2-full-suite: 0` (10/10 incl. two real launches), `check pick-u3-doc: 0`,
  `check consumers-libraries: 0` (59), `check consumers-verify-render: 0` (23),
  `check consumers-probes: 0` (7); `akrogon verify` green on `280903a5d2`.
- `post-build-gate.md` is the only doc naming the verdicts; `browser-default.md` and the
  satellite `quickref.md` describe unrelated surfaces and stay accurate. No `AREA.md` in diff.

## Findings

### Fix F1 — report template implies `LIGHTHOUSE_ENVIRONMENT` is a passable outcome

`post-build-gate.md` Output template line (added by `280903a5d2`):

> `lighthouse-floor` measured home plus up to four other built HTML routes ... with no
> `LIGHTHOUSE_RUN_FAILED` runs (`LIGHTHOUSE_ENVIRONMENT:<route>` is an acceptable
> measurement outcome, not a site failure): [PASS/FAIL]

An environment verdict means the floor was never measured: the gate exited non-zero with
no verdict on the pages. The parenthetical inside a PASS/FAIL line reads as license to
record `[PASS]` on an unmeasured run, skipping the mandated one-rerun-then-operator remedy
stated in the Failure Recovery row in the same document.

- Source: the leaf's motivating scenario — a below-floor run on a contended host emits
  `LIGHTHOUSE_ENVIRONMENT`; the next agent filling this checklist after such a run reads
  this line.
- Consequence today: the verification report can show the floor check passed where nothing
  was measured, and the required quiet-machine rerun is skipped.
- Criterion hit: done-criterion 3 (the verdict must be named *with its remedy*); the
  parenthetical undercuts the remedy.
- Smallest repair: reword the parenthetical to name the outcome measurement-inconclusive
  with the rerun required, e.g.
  `(LIGHTHOUSE_ENVIRONMENT:<route> is a measurement result, not a site failure; the gate must be rerun once on a quiet machine before this item can pass)`.

### Nit N1 — explicit `q=0` refusal overrides a `*` wildcard offer

`static-http.mjs` `accepts()`: `br;q=0, *` serves br. Under RFC 9110 §12.5.3 a `*` offer
covers codings not explicitly listed; an explicit `br;q=0` refuses br regardless.
- Concern: a client offering `*` while refusing `br` gets br bytes it cannot decode.
- Deferred: no client reachable on this loopback server (undici fetch, Node `http.get`,
  Lighthouse's Chrome, curl defaults) sends `*`; the criterion's named arms all behave
  correctly; promoting evidence would be a real consumer whose accept-encoding uses `*`
  with an explicit refusal.

## Verdict

`fix` — F1 only; N1 deferred.
