# Sub-brief U4: fail-fast runner conversion + criterion-3 proofs + browser-core socket fix

## 1. Goal

Convert every confirmed fail-fast runner in shared-owned paths to collect-all-then-report (plan D4), add criterion-3 proofs that each changed runner names both of two seeded failures and exits non-zero (plan D5), and fix the browser-core test brittleness that fails 6 tests under long TMPDIR socket paths.

## 2. Numbered acceptance criteria

1. Each runner in section 4 prints EVERY failing case name and exits non-zero when ≥1 case fails. Behavior on a clean input set is unchanged (same checks, exit 0).
2. For each changed runner, a proof exists: run it with two independently failing cases → combined stdout+stderr names both cases AND exit != 0. Proofs live as `bun test` files co-located with the runner's existing tests (or the runner's own `--self-test` path extended), and pass.
3. `(cd .claude/browser-core && TMPDIR=<akrogon-style-long-path> npm test)` passes the 6 previously-`EINVAL` tests: the fake daemon sockets must bind under `BROWSER_CORE_RUNTIME_DIR` pointed at a short mkdtemp dir, exercising the real `sockPath(targetId)` code path. `TMPDIR=/tmp npm test` must stay 187-pass.
4. `bun run` on each converted runner standalone exits 0.
5. Seeded-break check per criterion 2: for each converted runner, break one guarded thing → run → that name appears in output AND exit != 0; restore → exit 0. Paste in report.
6. One commit; return the commit ID.

## 3. Read-first list

- Collect-all pattern: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` ~600-669 (`assertResult`, results array, single throw naming all failures).
- U1 verdict fragment: `implementation/verdicts-shared.md` `## Fail-fast runners` (absolute leaf path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-shared/implementation/`).
- U3 fragment: `implementation/verdicts-browser-integrations.md` for `integrations/verify.ts`'s 9-item check list.
- `.claude/browser-core/scripts/cdp-core.mjs` lines ~65-70 (`BROWSER_CORE_RUNTIME_DIR` override already supported by production code — tests just need to use it).
- `.claude/browser-core/tests/unit/stop-command.test.mjs` lines 13-64 (the socket helper to fix).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and owned paths

Convert to collect-all (confirmed fail-fast by U1):
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts` (~12 checks)
- `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts` (~24 cases)
- `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` (~79 cases)
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts` (~9 linear asserts)
- `.claude/skills/_shared/libraries/sanctions-register/scripts/verify-fixtures.js` (3 cases)
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` (mixed: make the collector/coverage throws collect too)
- `integrations/verify.ts` (9 checks: docs exist ×4, no README.md, per-integration loop, runner import boundary, no `.claude/integrations`)

Partial fail-fast (U1 flags: these collect expected-mismatches but a thrown non-mismatch exception aborts the whole run): `humanizer-validator/scripts/verify-validator-fixtures.ts`, `render-paragraph-coverage/scripts/verify-fixtures.ts`, `image-slot-coverage/scripts/verify-fixtures.ts`. Decide per runner: if a per-case exception is an infrastructure error vs a case failure, converting it to a collected failure is correct — judge by whether the exception is the case under test failing. Keep conversions minimal; do not rewrite working aggregation.

browser-core brittleness: in `tests/unit/stop-command.test.mjs` and any sibling with the same `socketPath`-over-107-char risk, switch fake-daemon socket setup to honor `BROWSER_CORE_RUNTIME_DIR` = a short `mkdtempSync` dir (the implementation already honors it — `cdp-core.mjs:66`). The test still spawns the real CLI and still drives the real socket; only the env-provided runtime root shortens. Check `tests/unit/daemon-ownership.test.mjs`, `tests/unit/cdp-core-cli.test.mjs`, `tests/unit/discovery.test.mjs`, `tests/unit/runtime-dir.test.mjs` for the same pattern; fix only files that actually fail under long TMPDIR (run them first to enumerate).

Proof shape per runner: if the runner takes a fixture root or can be given one cheaply (existing arg or one new positional/`--fixtures-root` flag that defaults unchanged), the proof seeds a temp copy with two failing cases. If adding an arg is not minimal (e.g. `verify-secret-env.ts` runs inline asserts), add the two-failure scenario directly to the runner's own self-check section so the runner itself demonstrates the behavior — but the criterion needs the PROOF to assert two-failures-are-both-named, which a passing self-test cannot show. So: for runners without a fixture root, factor the check list into an exported function or add the minimal `--fixtures-root`/`--dir` arg, then the `bun test` proof spawns `bun <runner> --fixtures-root <tmp>` and asserts both names + exit != 0. `integrations/verify.ts` proof: `integrations/tests/verify.test.ts` builds a temp repo root (minimal `integrations/` tree: one broken import-boundary integration + one missing-command-file integration), spawns `bun integrations/verify.ts` with `cwd` = temp root, asserts both failure names + code 1.

package.json: no edits expected; if a proof file needs a script name, reuse `bun test` path globs already covered (`./integrations/` now covers `integrations/tests/verify.test.ts`; `_shared` proofs need `bun test` discovery — check whether any script globs `_shared` test files; if none, the proofs still run under the leaf's standalone sweep and the report names how).

## 5. Do-not, reasons and exceptions

- Do NOT change check semantics: same checks, same failure codes/messages text where a fixture or test pins them; only accumulation + a single summary failure. `contracts-verify.ts` and `test-satellite-network-blueprint.ts` already collect all — untouched.
- Do NOT touch `.claude/hooks/**`, `.claude/workflow/**` (U5 scope was absorbed: no workflow fail-fast runners), foreign skills, or `framework:verify*` scripts.
- Do NOT weaken a runner's exit contract: clean set → 0; any failure → non-zero AND every failure printed.
- Do NOT convert per-case exceptions that are genuinely infrastructure (missing fixture dir → still halt).
- `.env` never opened, printed or written. Artifacts only at the absolute leaf path.
- Mismatch rule: return `mismatch` with evidence and smallest correction; exception is a revised brief from A.

## 6. Ordered steps

1. `bun install` in your worktree.
2. Read U1/U3 fragments; run each listed runner once to see current output shape.
3. Convert fail-fast runners to collect-all (section 4). Run standalone; seeded-break check (criterion 2 evidence).
4. Add criterion-3 proofs; run each.
5. Enumerate failing browser-core files under `TMPDIR=/tmp/akrogon-1000/test-cleanup-shared-5412f8736a6a npm test` (set it or any >40-char tmpdir); fix via `BROWSER_CORE_RUNTIME_DIR` short-dir pattern; rerun under both TMPDIRs.
6. Commit; fill report; return.

Advisory size: ~10 runners + proofs + ~2-6 browser-core test files, under 120 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All section-4 runners collect-all; criterion-3 proofs exist and pass; browser-core passes under long TMPDIR; standalone exits 0; seeded-break transcripts pasted; one commit returned. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
