# Charting proofs (design-lane-runs)

## Question

Every key part of each kept done-criterion observed once on main before handoff (SKILL.md Take proof rule). All free, local, read-only. Identity: local checkout, operator's user, no credentials. Main 7556d9d9b, bun 1.4.4, 2026-11-19. Probe scripts were scratch (session scratchpad) and are deleted after this record. Cleanup: the #733 fixture tree under the scratchpad was removed with the scripts.

## Findings

P1 (#735) `validateSpecPath` from .claude/hooks/validation/validate-spec-path.ts on `.spec/workspaces/website/deliverables/design/mockups/<name>`.
- Observed: `_variant-notes.md`, `_mockup-notes.md`, `_photo-treatments.yaml`, `_variant-review/summary.json` refused "Malformed structured deliverables path"; `proj/_variant-notes.md` allowed; `../../../x.md` refused "Path traversal".
- Limits: function call, not the PreToolUse hook process; does not prove the finalize run writes these names (the consumer report and finalize subroutines do).

P2 (#737) `analyzeMockupHtml` from motion-vocabulary/index.js on corpus case canonical-data-animate-pass, literal and with `const d = document; d.querySelectorAll(...)`.
- Observed: literal `[]`; alias `MOTION_HIDE_WITHOUT_DRIVER`.
- Limits: first pass only; `extractObserverContract` not called.

P3 (#733) `readActiveSet({ variantsDir })` from _shared/scripts/active-set.ts on a scratch tree with a plan at `context/design/proj/unit-specs/_variant-assignments.yaml`.
- Observed: flat `deliverables/design/mockups` returns `{"selection":null,"artifacts":[]}` with no error; `mockups/proj` returns the planned variant.
- Limits: does not reach coverage-core or the Lens halt (reproduced inside the leaf before the change, per path-resolution Taken).

P2b (#737) `extractObserverContract` on an observer source, literal `document.querySelectorAll('[data-animate]')` and `const d=document; d.querySelectorAll(...)`.
- Observed: literal `{"selector":"[data-animate]","visibleClass":"motion-visible"}`; alias `{"visibleClass":"motion-visible"}` (selector dropped).
- Limits: function call; callers are the Astro and pitch observer checks, not the mockup path.

P3b (#733) `run-coverage.ts --handoff` on a copy of the heavy-markup fan-out fixture with the plan outside the variants dir.
- Observed: gate handoff carrying `assignments_path` (producer handoff without it) halts `MISSING_INPUT: no declared active set`; a gate handoff whose `phase_handoff_path` is a finalize handoff halts `MISSING_INPUT: ... must be a design-create-mockup handoff with inputs.content_path, inputs.output_path, and outputs.deliverable_dir` (no mention of the prep handoff).
- Limits: script run on a scratch copy; Lens not reached.

P3c (#733) `publishPages(variantsDir, 1)` from dev-lens-connector/scripts/stage-publish-set.ts on a scratch tree with the plan at `context/design/proj/unit-specs/`.
- Observed: flat `deliverables/design/mockups` stages `[]`; `mockups/proj` stages `["variant-01.html"]`. On an empty staged set `check-review-evidence.ts` halts `REVIEW_EVIDENCE_STALE` "staged set contains no variant HTML" (code read, not run).
- Limits: round 1 only; upload not reached (no live Lens call).

P5b (#734) Existing hook-process case `bun test --timeout=30000 ./.claude/hooks/tests/pretool-skill.test.ts -t "worker pin differs from the slot pin"`.
- Observed: 1 pass: the PreToolUse hook reads the slot skill's frontmatter pin and refuses `slot-worker-pin-mismatch`.
- Limits: fixture slot file (meta-batch-slot-9 in a temp root), not the committed pool.

P4 (#741) `draft()` from hooks/infrastructure/handoff-resolver.ts, manifest `output_path` type path, overlay value a not-yet-created `mockups/proj/`, fileExists false.
- Observed: status AMBIGUOUS, reason `invalid_overlay_missing_on_disk`, `output_path` absent from `draft_handoff.inputs`.
- Limits: overlay branch only; the other `requiresVerification` branches were read, not run.

P5 (#734) `evaluateDispatch` from hooks/infrastructure/effort-guard.ts, worker pin claude-fable-5-2/medium, availableModels null.
- Observed: slot pin claude-opus-5-5/medium refused `slot-worker-pin-mismatch`; slot pin claude-fable-5-2/medium allowed. With `availableModels.user ['opus','sonnet','fable']`: `model-not-available` (recorded under seed-decision-734 Findings).
- Limits: pure function with constructed pins; meta-batch-slot-11 and the pool entry do not exist on main, so the pretool-skill.ts boundary case runs in the leaf.

P6 (#734) Baseline of the locked done-test's checker.
- Clean worktree: akrogon verify run c88d6aeb (`issues/verify-runs.jsonl`, leaf attested-dilutor-sources) ran `bun run framework:verify` at 12540347d, exit 0. framework:verify:core includes hooks:selftest. HEAD 7556d9d9b differs from 12540347d only under `issues/`.
- Main checkout: `bun run hooks:verify` exit 1, only the hooks:selftest stage failed (9 cases in agent-ledger, csp-spine, deferred-gates-enable; reproduced in isolation), and its checkout guard also reported a consultant's new untracked file mid-run. Host state, not code, as in issues/chart/independent-fixes/forks/charting-proofs.md (note on the main checkout). Not a baseline.
- Causes (Haiku triage, spot-checked by A): 8 cases fail SITEMAP_FINALIZER_STALE because the main checkout's `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` has CRLF endings on disk (214 CR) while the committed blob has none, and sitemap-finalizer-check.js compares bytes. 1 case (agent-ledger.test.ts:211) compares `factNames` output unsorted (`readdirSync`, :100-102) and the test root is /tmp, a tmpfs here, which lists 00000001 before 00000000. The first is working-tree state; the second is a latent order dependence in the test, recorded only (Off route).
- Clean worktree at HEAD 7556d9d9b (`git worktree add --detach`, `bun install --frozen-lockfile`): `bun run hooks:verify` with TMPDIR=/tmp (tmpfs) exit 1, two cases: agent-ledger :211 (readdir order, every run) and fork-terminal-stop.test.ts "p12-missing-list" (5006 ms; passes alone twice, a load flake). With TMPDIR on /var/tmp (btrfs), as akrogon sets for seats and checks (`seat.ts`, `run-check.ts`): exit 0. Worktree removed after.
- Limits: one run per setting on this host.

P7 (#736) Consumer read (signpost 6a, read only): Buffalo Exterminators `.spec/workspaces/website/logs/testing/test-audit-design-impeccable/2026-11-19-66cd8352-3497-4cb8-aa3e-8138f413f00f.md`, written 11:21:22 local, one minute after the consumer's local SKILL.md edit (11:20:17).
- Observed: `result: DONE`, `coverage: complete`, step 7 "Browser evidence: none required, no audited artifact is HTML". whole-skill-default.md at consumer HEAD equals main byte for byte; SKILL.md differs only in other routes' table rows. The consumer's uncommitted diff is the lock's text.
- Limits: one recorded model run on the consumer's copy; not re-run on head.

## Taken

Recorded as observed. No prerequisite leaf: P6 is host state in the main checkout.
