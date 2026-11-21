# Plan: gate-drift-recorded-pin

Slot A plan.synthesis, 2026-11-20. Base `AKROGON_BASE` = a8273211f12d53f47994605bdde7d6e57bdc582b (worktree head is at base; leaf diff starts from this pass).

## Decisions

- D1 (Q2 2b, locked): In `.claude/hooks/tests/internal-gate-function.test.ts` the drift lane drops the live-hash equality and keeps the gate-file existence check. `metaErrors` keeps the `gate_text_sha256` sha256-hex format check and the `gate_file` non-empty check. Recordings and metas are not edited; `run-internal-gate-function-proof.ts` is not touched.
- D2 (drift case rename, per design "the case name and the header"): the per-recording drift case is renamed `recording ${name} gate file exists at its recorded path`. Nothing in the committed tree references the old name "gate text matches the recorded hash" (verified: sole committed hit is the test itself); `issues/` is repo state outside the committed tree and keeps its historical lines.
- D3 (lane body): the lane keeps `expect(fs.existsSync(gatePath))` naming `recording ${name}` and `${gateFile}`; it drops the `crypto.createHash` read, the `meta.gate_text_sha256` empty throw and the `toBe(meta.gate_text_sha256)` assert, and drops the now-redundant inline `meta.gate_file` string check (the replay lane's `metaErrors` already enforces it; `gateFile` is cast `as string` mirroring the replay lane's `as { argv: ... }` narrowing). The `crypto` import is removed with its only use.
- D4 (header comment): the drift bullet is rewritten to state what the lane now checks: `meta.gate_file` existence against the live tree, staleness read at re-record planning by hashing the live gate file against `meta.gate_text_sha256` (recorded pinned to capture, never by `git diff` or by hand-edited digest).
- D5 (no warning output): locked design says the change removes an assertion and adds no warning; a passing test has no reader in the 8-way parallel run.
- D6 (proofs, design's disposable-copy method): every mutation proof runs in a disposable checkout (`git worktree add --detach`, `git worktree remove --force` after); no mutation ever lands in the leaf worktree, committed or uncommitted. `REPO_ROOT`/`RECORDINGS_DIR` derive from `import.meta.dir`, so each copy's test reads that copy's own gate files and fixtures. The head-mutation copies check out the leaf head commit (its test carries the renamed case).
- D7 (control): an unmutated head-side run in the leaf worktree proves the suite green under the new case names; it is the same control each mutated run is judged against.
- D8 (serial-solo): the committed diff is one file edited by one edit; every wave would hold one unit, so implement-issue's serial-solo rule applies: A implements the plan itself, no workers.

Note for review: brief and design agree; the only conflict recorded is the standing dissent — B prefers 2a (a cheap visible signal of changed inputs) over the taken 2b.

## Read-first paths

- `.claude/hooks/tests/internal-gate-function.test.ts` — the only owned file (lane loops, `metaErrors`, header comment).
- `.claude/hooks/tests/fixtures/internal-gate-function/recordings/recordings.json` and `{fidelity,pre-page}/meta.json` — committed evidence; read, never edited.
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md`, `pre-page-gate.md` — the two `gate_file` targets.
- `.claude/workflow/scripts/run-internal-gate-function-proof.ts` — proof driver that writes `gate_text_sha256`/`gate_file`; kept, not run (`--record` is two paid sessions, no grant).
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`, `verify-composition-coverage.js` — replay argv targets resolving against the checkout's own `REPO_ROOT`.
- `issues/chart/verify-red-tests/forks/test-scope.md` (source repo `issues/` state) — Q2 2b pick and the recorded P6 base proof; `slots/leaf-review-D.md` G2 for the rename freedom.
- `learnings/LESSONS.md` — read; no line covers this mechanism (the re-record-signposts lesson stands: the leaf that changes a gate worker's input owes the re-record; this leaf removes an assertion and changes no gate input, so no re-record is owed).

## Interfaces

None new. Removed: drift lane's dependence on `crypto` and on `meta.gate_text_sha256`. Kept: `metaErrors` contract fields, `RE_RECORD` message string, replay lane assertions, `REPO_ROOT`/`RECORDINGS_DIR` derivation.

## Checklist

### Wave 1 (serial-solo)

- U1 — A implements (no workers): `.claude/hooks/tests/internal-gate-function.test.ts`
  - [ ] drift lane test renamed to `recording ${name} gate file exists at its recorded path`; body keeps `existsSync` assert, drops hash read/compare/throw and the redundant `gate_file` check; `crypto` import removed
  - [ ] header comment drift bullet states existence check + re-record-time hash read
  - [ ] nothing else in the file references the old case name
  - owned paths: `.claude/hooks/tests/internal-gate-function.test.ts` only; shared test resource: none; depends on: nothing

Docs affected: none — the only agent/human doc touched is the test file's own header comment; `issues/` seeds/INTAKE/fork records are historical repo state and keep the old name as written.

## Criterion proofs

Proof command for every run below: `bun test ./.claude/hooks/tests/internal-gate-function.test.ts` executed through `akrogon run-check --name <label> -- <cmd>` in the stated checkout; `bun test` exists at `AKROGON_BASE` (P6 readiness proof ran it there, bun 1.4.5). Size: seconds each. Rerun trigger: any edit to the test file, gate files, recordings or verifiers (each is a committed input the suite reads; a re-record replays the same recorded outputs against the same committed verifiers — no model-facing input changes).

| Case | Checkout | Mutation | Expected |
|---|---|---|---|
| C1a-base-fidelity | `git worktree add --detach <tmp>/wt-base a8273211f1` | `printf '\n' >> fidelity-gate.md` | 1 fail: `recording fidelity gate text matches the recorded hash` |
| C1b-base-prepage | same wt-base, fidelity restored via `git checkout --` | `printf '\n' >> pre-page-gate.md` | 1 fail: `recording pre-page gate text matches the recorded hash` |
| C1c-head-fidelity | `git worktree add --detach <tmp>/wt-head <leaf head>` | `printf '\n' >> fidelity-gate.md` | all pass |
| C1d-head-prepage | same wt-head, fidelity restored | `printf '\n' >> pre-page-gate.md` | all pass |
| C2-head-missing | same wt-head, all restored | `rm pre-page-gate.md` | 1 fail `recording pre-page gate file exists at its recorded path` with `gate file missing at .claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (the replay lane never reads the gate file, so the single red is the kept check itself) |
| C3a-head-exit | same wt-head, all restored | `sed -i 's/"expect_exit": 0/"expect_exit": 1/' fidelity/meta.json` | 1 fail `recording fidelity replays its recorded non-blocking verdict` (exit mismatch) |
| C3b-head-marker | same wt-head, meta restored | `sed -i 's/"expect_marker": "\[FINDING\]"/"expect_marker": "SENTINEL-NOT-EMITTED"/' fidelity/meta.json` | 1 fail `recording fidelity replays its recorded non-blocking verdict` (marker absent; `[FINDING]` is emitted at verify-mockup-fidelity.js:513) |
| C4-head-control | leaf worktree | none | all pass under new case names |
| C4-grep | leaf worktree | `git grep -n -F 'gate text matches the recorded hash' HEAD -- ':(exclude)issues/closed/media-delivery/site-media-publisher/review-B.md'` | exit 1, no output — the only tracked live occurrence was the drift case itself; the one excluded file is a committed historical review whose quote is preserved. `git grep -n -F 'gate file exists at its recorded path' HEAD` shows the renamed case at test line 388 |

### Criterion map

1. **One-byte edit fails at base, passes at head** — C1a/C1b (base, real boundary: the committed drift assertion hashed live gate bytes against `meta.gate_text_sha256`; the product failure it catches is #751's spurious red), C1c/C1d (head, shows the removed assertion no longer fires on drifted bytes). Deliberate-break conditions traced: "no longer fails" is reachable only through the dropped compare — keeping the compare would fail C1c/C1d red; "gate file still matters" is covered by C2, so an empty lane body would still fail a criterion.
2. **Missing gate file fails naming it** — C2. The kept `existsSync` assert carries `recording pre-page gate file missing at ${gateFile}` in its message, naming the file. A lane that dropped the existence check would go green here, so this case fails on that violation.
3. **Replay exit/marker still enforced** — C3a (flipped `expect_exit` → `result.status` assert red), C3b (sentinel `expect_marker` → `includes` assert red). Mutated inputs live in the disposable copy's `RECORDINGS_DIR`; committed recordings and metas untouched. Each case red output recorded below.
4. **Rename + header** — C4-grep: the renamed literal is the only live reference; the old name is absent from tracked files except `issues/closed/media-delivery/site-media-publisher/review-B.md:163`, a committed historical review that quotes the old case in a prior failure report and is preserved untouched (history is never rewritten; criterion 4 binds the live declaration, and `issues/` holds lifecycle records). Correction recorded under the plan.synthesis proof-command rule in `implementation/report.md`.

## Red outputs recorded at planning

Filled during the pass; each entry cites `check <label>: <exit> <path>`.

- C1a-base-fidelity: `check C1a-base-fidelity: 1 implementation/check-C1a-base-fidelity-1795200581091-1718070.log` — 20 pass, 1 fail `(fail) recording fidelity gate text matches the recorded hash`, recorded `f337bb77…` vs live `65d57e06…`. Deliberate red, intended.
- C1b-base-prepage: `check C1b-base-prepage: 1 implementation/check-C1b-base-prepage-1795200584700-1718391.log` — 20 pass, 1 fail `(fail) recording pre-page gate text matches the recorded hash`, recorded `d8689c7c…` vs live `7acc8fc7…`. Deliberate red, intended.
- C1c-head-fidelity: `check C1c-head-fidelity: 0 implementation/check-C1c-head-fidelity-1795200612820-1724023.log` — 21 pass, 0 fail on head copy `d5bc52553e` (content-identical to head `0fcd62085`; only the commit message gained the `Test-Change` trailer) with one appended byte.
- C1d-head-prepage: `check C1d-head-prepage: 0 implementation/check-C1d-head-prepage-1795200615731-1724309.log` — 21 pass, 0 fail with `pre-page-gate.md` mutated.
- C2-head-missing: `check C2-head-missing: 1 implementation/check-C2-head-missing-1795200618444-1724702.log` — 20 pass, 1 fail `(fail) recording pre-page gate file exists at its recorded path`, message `recording pre-page gate file missing at .claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md`. Deliberate red, intended.
- C3a-head-exit: `check C3a-head-exit: 1 implementation/check-C3a-head-exit-1795200622172-1725052.log` — 20 pass, 1 fail `(fail) recording fidelity replays its recorded non-blocking verdict`, `Expected: 1 / Received: 0` at test line 373. Deliberate red, intended.
- C3b-head-marker: `check C3b-head-marker: 1 implementation/check-C3b-head-marker-1795200624518-1725375.log` — 20 pass, 1 fail `(fail) recording fidelity replays its recorded non-blocking verdict`, marker `SENTINEL-NOT-EMITTED` absent. Deliberate red, intended.
- C4-head-control: `check C4-head-control: 0 implementation/check-C4-head-control-1795200603260-1722856.log` — 21 pass, 0 fail in the leaf worktree; both renamed cases pass.
- C4-grep (corrected): `git grep -n -F 'gate text matches the recorded hash' HEAD -- ':(exclude)issues/closed/media-delivery/site-media-publisher/review-B.md'` → exit 1, no output; `git grep -n -F 'gate file exists at its recorded path' HEAD` → single hit, test line 388; `git grep -n crypto` on the file → exit 1. Criterion 4 holds in the committed tree. Superseded entry: the planning-run `git grep -n "gate text matches the recorded hash"` searched the sparse working tree only (worktree sparse-checkout excludes `issues/`), so it missed the tracked historical quote B found at `check B-C4-tracked-reference`.
- C4-typecheck: `check C4-typecheck: 0 implementation/check-C4-typecheck-1795200634779-1726067.log` — `bun run hooks:typecheck` clean after the `crypto` import removal.

Proof notes: disposable copies were `git worktree add --detach /tmp/gdr-scratch/wt-base a8273211f1` and `…/wt-head d5bc52553e` (pre-amend head, same tree as `0fcd62085`; fresh `bun install --frozen-lockfile --backend=copyfile` per copy — `node_modules` is not in the committed tree), mutations applied and `git checkout --` restored between runs, both worktrees `git worktree remove --force`'d after; `git worktree list` shows only the leaf. The leaf worktree holds the committed test edit only, never a mutation. No criterion needed a test the brief or plan did not already name — each proof is the same test file at the mutation's own boundary, so no new proof machinery, no committed test change, the `Test-Change` trailer the trailer rule requires for a touched existing test file (added by amend after `akrogon phase` refused the first move). Head commit: `0fcd62085240a1f5f77fed87e975f4f33b045459`.

## Blockers

None. `env_names: []`, `grants: []`, `produces: []`; no credential named by the design; no paid or live operation is planned (the `--record` driver is explicitly not run).
