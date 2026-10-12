# Review A: motion-probe-lane

Base: `1a9e863f6` (origin/main) · Reviewed head: `f325a605c`
Diff: 2 files — `package.json` (lane move), `verify-aliases.test.ts`
(heavyLanes + member list). Blind initial review; B's artifacts unread.

## Evidence checked

- `package.json` line 165: `test:motion-probe` is a direct core member
  between `test:audit-satellite-network` and `framework:verify:rest-a`;
  removed from rest-a (line 166 region). `test:playback-probe` preserved
  trailing — the rebase resolution keeps both siblings' truths.
- `verify-aliases.test.ts`: `heavyLanes` holds both probes; the
  `duplicated`/`union` clauses still prove exactly-once and
  beside-rest-a. Title reverted to main's 'parallel lanes' during
  conflict resolution — good (count no longer baked in).
- Measurement: `implementation/logs/core-{before,after}-[1-3].log` all
  present; spot-checked after-2: all 7 lane `Done` lines incl.
  `test:motion-probe | Done in 51.86s`, no rest-a member line for it.
  Table in report.md matches the log values. Median longest lane
  252.58 → 237.26 → keep rule applied correctly per D4.
- Probe: `probe-before.log`/`probe-after.log` both exit 0 with the same
  "match playwright observations on 4 pages" line — criterion 3.
- Checks: all six `checks` commands exit 0 on this head (parity 23/23,
  contracts ok, test, test_changed, selftest 3670/3670, cheap).
- No AREA.md or doc in the diff; no documented behavior claim changed —
  the leaf only reschedules an existing script.
- Test-Change trailer on 485e6c8c7 cites the brief's what-line for the
  expected-member change; a commit changing an existing test file must
  carry it and does.

## Findings

- Nit N1: the `Test-Change:` trailer on the test commit claims the lane
  test was "retitled to seven"; the shipped head instead keeps main's
  'parallel lanes' title (conflict resolution favored the sibling's
  better wording). Deferred: trailers are immutable history; consequence
  is a misleading commit message, not behavior. Promotion: none —
  informational only.
- Nit N2: criterion-2 medians were measured on the pre-playback base
  (349c15739); merged head adds a second new lane. Deferred: the report
  records the caveat, the keep mechanism (rest-a shrinks ~52 s) is
  unaffected by an extra peer lane, and re-measuring on the new base
  would only re-derive the same direction with ~30 min of runs.
  Promotion: evidence that a co-running lane invalidates the design's
  median rule.
- Reproduction test, docs, credentials, grants: none applicable.

## Verdict

ready — both done-criterion proofs and all `checks` green on the
reviewed head; only the two Nits above.

`akrogon phase motion-probe-lane merge --slot A --verdict ready`
