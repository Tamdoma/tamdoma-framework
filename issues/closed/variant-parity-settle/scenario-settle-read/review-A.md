# Review A: scenario-settle-read (check.review, initial)

Base: `e99e54e3eccde5f9ffeb885af74c6461e689d2b0` (`origin/main` at review time). Reviewed head: `2aba6ce51675b8193a90e03a4c8fcda8ca712bf3` — three commits: fixture `08c5dde9b8`, contracts sentence `999148f639`, polling read `2aba6ce516`.

## Diff vs plan/design

- Q1 honored: `readProps` reads all observed properties in one `evaluate` (one browser task); `pollProps` snapshots first, judges `Date.now() >= deadlineAt` after the read, polls every 100 ms capped by remaining time; expiry names property, expected, last observed, `elapsed <ms>ms`.
- Q2 honored: action loop byte-identical; polling begins after replay.
- Q3 honored: `deadlineAt = startedAt + 5000 + sum(wait ms)`, computed at `runScenario` entry (after `goto`); the post-goto 200 ms sleep is removed; `sectionBoxes` and visibility contexts keep theirs.
- Q4/Q5/Q6 honored: scenario path only, one contracts.md sentence, late-reveal fixture with 1,500 ms reveal past a 300 ms record wait.
- Failure identities unchanged: detail keeps `<prop> start:` / `<prop> end:` wording and `expected`/`got`; `report.failures` names stay `<mode>:scenario:<section>/<id>` — `expect.json` substrings still match.
- Fixture: `opacity: 0.25` start passes `js-off-visibility`/`reduced-motion-visibility`; dist's scroll listener delays `.on` 1,500 ms in both modes; no `expect.json` → pass expectation; scroll `y: 800` fires the record's action.

## Evidence cited

- `check test-variant-parity: 0` — `implementation/check-test-variant-parity-1794217532552-1905717.log`: all fixtures pass expectations, late-reveal green, `import launches no browser` and `parity failure prints variant and differing values` pass.
- `check parity-fail-end-state: 1` — `implementation/check-parity-fail-end-state-1794217552700-1984300.log`: `elapsed 5403ms`/`5408ms` in detail and parity.log (criterion 3).
- Planning-era red on unmodified checker — `implementation/check-settle-read-red-fixture-1794217204092-1636008.log`: `fixture late-reveal: expected pass` failed on `scenario:hero/bar-fill` both modes (criterion 1's base-head red).
- Stub-violation demo — `implementation/check-settle-read-stub-violation-1794217232759-1690347.log`.
- `akrogon verify` receipt: `verify leaf 2aba6ce51675b8193a90e03a4c8fcda8ca712bf3: green`.
- contracts.md L271 states the read rule (criterion 4).

## Checks

- No AREA.md changed. `post-build-gate.md` Gate 3 reads exit code and report path only — unchanged contract; no documented behavior drifted (component-construction.md only names the schema). One line: no documented behavior changed besides the contracts sentence itself.
- No `Test-Change:` trailers needed: only new test files added, no existing test file changed or deleted.
- No `checks` red; verify receipt green on the reviewed head. No run-check produced a missing `check` line (no abandoned capture pairs); no grants exist, count audit trivially clean.
- Proof commands match plan.md exactly; proof ran on a tree byte-identical to the committed head (`git status` clean after commit — recorded in report.md).

## Nits

- `elapsed` is computed inside the property loop (identical value per property per snapshot, at most a 1 ms drift mid-loop). No consequence today; wording stays compliant. Would promote only if a criterion demanded a shared timestamp.
- Failure detail wording changed (`got` + `, elapsed Nms` suffix). `expect.json` fields match check names, not detail text, so nothing consumes the old shape today.

## Verdict

`ready` — all four done-criteria proven, locked decisions honored, green verify receipt on the reviewed head.
