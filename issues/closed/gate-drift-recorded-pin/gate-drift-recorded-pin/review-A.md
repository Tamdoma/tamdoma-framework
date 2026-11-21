# Review A: gate-drift-recorded-pin

Slot A check.review, 2026-11-20. Base a8273211f12d53f47994605bdde7d6e57bdc582b, reviewed head 0fcd62085240a1f5f77fed87e975f4f33b045459 (one commit, 1 file, +9/−14). Reviewed blind; B's review not read.

## Diff judged

`.claude/hooks/tests/internal-gate-function.test.ts`: drift lane drops the live `crypto` hash compare (and its only use + import), keeps the `existsSync` assert that names recording and path, renames the case `recording ${name} gate file exists at its recorded path`, rewrites the header bullet. `metaErrors` `gate_text_sha256`/`gate_file` format checks untouched (lines 308–312). `RE_RECORD` still referenced by `loadIndex` errors. Recordings, metas and `run-internal-gate-function-proof.ts` untouched — matches locked design Q2 2b and every plan decision D1–D7.

## Criterion-by-criterion

1. **Drift edit no longer fails; did at base.** Base: `check C1a-base-fidelity: 1`, `check C1b-base-prepage: 1` (both fail `recording <name> gate text matches the recorded hash`, named hash pair in output). Head: `check I1-head-fidelity: 0`, `check I2-head-prepage: 0` (21 pass each in disposable head checkout with one appended byte). Runs on the reviewed head — earlier C1c/C1d ran on pre-amend `d5bc52553e`; I1–I6 rerun on `0fcd620852` supersede them correctly.
2. **Missing gate file fails naming it.** `check I3-head-missing: 1` → `(fail) recording pre-page gate file exists at its recorded path`, message `gate file missing at .claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md`. Names the file. Deliberate break red on the kept check.
3. **Replay exit/marker still enforced.** `check I4-head-exit: 1` (Expected 1/Received 0), `check I5-head-marker: 1` (sentinel absent) — both fail `recording fidelity replays its recorded non-blocking verdict`. Committed metas untouched; leaf worktree `git status` clean.
4. **Rename + header.** `git grep "gate text matches the recorded hash"` on head: exit 1, no output (the phrase survives only in untracked `issues/` state files, out of committed scope per design G2). Header bullet states what the lane now checks and how staleness is read at re-record time. `git grep crypto` on the file: gone.

## Checks

- `akrogon verify` on head `0fcd620852`: green; receipt `verify-passes/e6c3bf23-4872-487a-a77c-e4ad6ee1fbf9` (scope leaf, sha matches). `check-cheap` and `check-setup` logs present under `implementation/`.
- `bun run hooks:typecheck` clean (`check C4-typecheck: 0`); the post-amend diff is a commit-message trailer only — no source change, no rerun needed.

## Docs / AREA.md

- Diff touches no `AREA.md` and no doc page; `git grep -ln internal-gate -- '*.md'` finds only `learnings/` history (not review input). One line: no documented behavior changed besides the test file's own header, which is the required doc update itself.

## Grants / counts / live

- `grants: []`, `produces: []`; no paid or live launch ran (`--record` driver explicitly not run). No count lines required; nothing to audit.
- Two stale logs (`check-C1a-…-1717681`, `check-C4-head-control-…-1722386`) are `Cannot find package 'js-yaml'` runs before `node_modules` existed in each worktree — infra noise, each superseded by a real logged run. Not a skipped planned check; noted, not a finding.

## Nits

- Dropping the inline `gate_file` type-check means a malformed `meta.gate_file` (non-string) ends this lane's case as a raw `TypeError` instead of a named assertion — but `metaErrors` already reports the contract error in the replay-lane case for the same recording in the same run, so the contract breach is never silent. Cosmetic, no defect: no promotion evidence beyond wording. Recorded, not blocking.

## Operator actions

None.

## Verdict

**ready** — all four done-criteria proven on the reviewed head, checks green, diff matches the locked design and plan, no Fix and one Nit.
