# Implementation report: gate-drift-recorded-pin

Slot A, implement pass, 2026-11-20. Serial-solo run (plan D8): every wave holds one unit, no workers, no sub-briefs, no worker worktrees.

## Base and head

- Base (`AKROGON_BASE`): a8273211f12d53f47994605bdde7d6e57bdc582b
- Head: 0fcd62085240a1f5f77fed87e975f4f33b045459 — `test(gate-drift-recorded-pin): check recorded gate-file existence instead of live-hash drift` with `Test-Change:` trailer on `.claude/hooks/tests/internal-gate-function.test.ts` citing design Q2 2b.
- Refresh at pass start: `git fetch origin` clean, `origin/main` = a8273211f1 unchanged; branch already one commit ahead, rebase a no-op. No refresh moved the branch.

## Changed files and reasons

- `.claude/hooks/tests/internal-gate-function.test.ts` (only file, +9/−14):
  - Drift lane: case renamed `recording ${name} gate file exists at its recorded path`; body keeps the `fs.existsSync` assert naming the recording and `gateFile`; dropped the live `crypto` hash, the `meta.gate_text_sha256` throw and the `toBe` compare, and the redundant inline `gate_file` type check (`metaErrors` in the replay lane already enforces it).
  - `crypto` import removed with its only use.
  - Header comment: drift bullet rewritten to state the existence check and that staleness is read at re-record planning by hashing the live file against `meta.gate_text_sha256` (never `git diff`, never hand-edited digests).
  - Not changed: `metaErrors`, `RE_RECORD`, recordings, metas, `run-internal-gate-function-proof.ts` — per locked design.

## Proof results

All on head 0fcd620852 (rerun after the trailer-only amend; proofs on the amended head, not the pre-amend `d5bc52553e`). Every run kept via `akrogon run-check`; log paths under `implementation/`.

### Criterion 1 — one-byte gate edit fails at base, passes at head

- `check I1-head-fidelity: 0 check-I1-head-fidelity-1795200705976-1733853.log` — disposable `git worktree add --detach` of head 0fcd620852, one byte appended to `fidelity-gate.md`: 21 pass, 0 fail.
- `check I2-head-prepage: 0 check-I2-head-prepage-1795200710520-1734474.log` — same copy, `pre-page-gate.md` one byte appended: 21 pass, 0 fail.
- Base side proven at planning: `check C1a-base-fidelity: 1` (fail `recording fidelity gate text matches the recorded hash`), `check C1b-base-prepage: 1` (fail `recording pre-page …`), plan.md `## Red outputs`.

### Criterion 2 — missing gate file fails naming it

- `check I3-head-missing: 1 check-I3-head-missing-1795200712917-1734985.log` — head copy with `pre-page-gate.md` removed: 20 pass, 1 fail `(fail) recording pre-page gate file exists at its recorded path`, message `recording pre-page gate file missing at .claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md`. Intended red, deliberate break.

### Criterion 3 — replay exit/marker still enforced

- `check I4-head-exit: 1 check-I4-head-exit-1795200715684-1736244.log` — head copy, fidelity `meta.json` `expect_exit` flipped 0→1: 20 pass, 1 fail `recording fidelity replays its recorded non-blocking verdict` (Expected 1, Received 0). Intended red.
- `check I5-head-marker: 1 check-I5-head-marker-1795200718778-1754748.log` — head copy, `expect_marker` → `SENTINEL-NOT-EMITTED`: 20 pass, 1 fail same case (marker absent). Intended red.
- Committed recordings and metas untouched (`git status` clean in the leaf worktree).

### Criterion 4 — rename + header + no stale references

- `check I6-head-control: 0 check-I6-head-control-1795200723669-1781637.log` — leaf worktree, no mutations: 21 pass, 0 fail under the renamed cases.
- `git grep -n "gate text matches the recorded hash"` on the committed head: exit 1, no output. `git grep -n "gate file exists at its recorded path"`: single hit, test line 388. `git grep -n crypto` on the file: exit 1.
- `check C4-typecheck: 0 check-C4-typecheck-1795200634779-1726067.log` — `bun run hooks:typecheck` clean (ran at planning; typecheck input unchanged by the amend, which touched only the commit message; typecheck output is source-identical).

### Checks suite

- `akrogon verify` on head 0fcd62085240a1f5f77fed87e975f4f33b045459: **green** (full configured `checks` run on fresh checkout; receipt written by the command). Wall time: minutes (see command's own log; run in foreground with a 600s ceiling).

## Deviations and notes

- The plan-synthesis pass wrote the product edit and committed it before `implement` (it wrote and proved the diff as its own condition cases required). This pass resumed at the refresh and reran every head-side proof on the amended head; no committed work was redone.
- The `Test-Change` trailer was added by amend after `akrogon phase implement` refused the first move; all five head-side run-check proofs and verify were re-executed on the amended head.
- `Implementation notes`: none needed — plan.md's D1–D8 held; no missing constraint surfaced during the edit.
- Docs: no doc is affected (plan checklist); the test file's own header comment was updated as required by criterion 4.
- Lessons: no reusable lesson found; no active lesson line is stopped by this leaf (the drift mechanism removal is scoped to this test file; other recorded-pin lanes in other leaves are untouched).
- Grants: none configured; no paid or live launch ran. Count lines: none required.

## check.fix pass, 2026-11-20 — proof-command correction (F1 from review-B.md)

B's F1: criterion 4's planned grep ran against the sparse working tree, where the configured sparse-checkout excludes `issues/`, so it never searched the tracked `issues/` tree. `git grep -F 'gate text matches the recorded hash' HEAD` exits 0 with one hit — `issues/closed/media-delivery/site-media-publisher/review-B.md:163`, a committed historical review quoting the old case name in a prior failure report (B's log `check B-C4-tracked-reference`). The recorded C4-grep proof (exit 1, no output) was therefore wrong in its claim, though the criterion's result — the old name is no longer a live reference — still holds.

Correction under the plan.synthesis proof-command rule:

- Old command: `git grep -n "gate text matches the recorded hash"` (working-tree grep; misses tracked-but-sparse `issues/`).
- New command: `git grep -n -F 'gate text matches the recorded hash' HEAD -- ':(exclude)issues/closed/media-delivery/site-media-publisher/review-B.md'` — searches the committed tree and excludes exactly the one historical record that preserves the quote (history is never rewritten; the criterion binds the live declaration).
- Reason: same observable result — whether the old live reference exists in the committed tree — with the historical quote explicitly preserved rather than silently absent.
- Equivalence guard evidence:
  - `check F1-C4-old-name-head: 1 check-F1-C4-old-name-head-1795201000772-2552109.log` — corrected command on reviewed head `0fcd620852`: no live occurrence (a surviving declaration would fail).
  - `check F1-C4-old-name-base: 0 check-F1-C4-old-name-base-1795201005385-2552420.log` — same command on base `a8273211f1`: finds the old declaration at `internal-gate-function.test.ts:384`, so a deliberate revert still fails on it.
  - `check F1-C4-historical-kept: 0 check-F1-C4-historical-kept-1795201005522-2552512.log` — the excluded file still carries the quote on head; history preserved, exclusion covers only that file.
  - `check F1-C4-new-name-head: 0 check-F1-C4-new-name-head-1795201001253-2552213.log` — new name resolves to test line 388.
- Rejected run's recorded command/output/base/head: working-tree `git grep -n "gate text matches the recorded hash"` → exit 1, no output, on base a8273211f1/head 0fcd620852 — superseded above.
- Refresh at check.fix start: `git fetch origin` clean; `origin/main` = a8273211f1 unchanged; rebase a no-op. No code commit this pass — a doc/artifact correction only, so no `akrogon verify` rerun (the existing receipt `e6c3bf23-4872-487a-a77c-e4ad6ee1fbf9` still applies to the unchanged head `0fcd620852`).

## Known limitations / unverified criteria

- B's standing dissent (prefers a cheap visible changed-input signal, option 2a) is not addressed — locked design took 2b.
- A future gate-worker input change owes a re-record under signposts 5a; this leaf changes no gate input and owes none.
- The removed live-hash read means a stale gate file is invisible to `hooks:verify` between re-records; that is the accepted design (staleness read at re-record planning by hashing, per D4's header note and the chart record).
