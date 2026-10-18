# Review B: launch-inputs

Date: 2026-10-18
Phase: check.review, initial blind review
Base: `b0e66cb65484284141f937d25f3049ae276601b4`
Reviewed head: `1f42430d5660d1aefcf1ca419d5e10d33cfe6cbb`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed all six changed files against the brief, design, plan, implementation report and standing design. Debate is disabled, so positions-B/rebuttal-B are absent as expected. Did not read the peer review.

- F1: The bring-up call passes `SITE: emdash.site_url`; the child merges overrides after the parent environment. The real-spawn failure still halts with `EMDASH_BUILD_FAILED` and its stderr. The existing concurrent stdout/stderr draining is preserved.
- F2: Prep, its local writes, the unchanged conversion-receipt guards and the shared package-existence check precede `openGate`. Tracked-removal discovery also precedes the gate. Gate proof still precedes commit, bring-up, claim, import and close. The import entry point retains the same existence check through the exported helper.
- F3: The real pinned kit build passes with SITE injected and fails with SITE/CF_PAGES_URL unset and no env files. The plan's diagnostic correction is supported by real output and installed Astro's native-import-then-Vite-runner implementation, plus the kit's CJS `build-origin.cjs`. The resolver independently throws `SITE_URL_MISSING` with the scrubbed input. This proves criterion 2's substantive missing-SITE failure and records both require-error outcomes. Rejecting the actual diagnostic solely for different text would contradict the operator's function-over-format instruction. No product or dependency change was hidden by the expectation correction.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, both owning SKILL.md pages and `dev-build-emdash/subroutines/launch/launch.md`. No documented behavior changed: these pages describe the gate/deploy/claim/import/close sequence without placing prep after the gate or specifying the local child environment. No AREA.md, index, lesson, runner, package or lockfile changes are in the diff.

## Verification

Read the following kept logs with `akrogon log` using their absolute leaf paths. These are A's current implementation evidence, reused because the reviewed head is unchanged. No test rerun was necessary.

- Criterion 1: `check site-env: 0 implementation/check-site-env-1792288566247-1257049.log` — 1 pass, configured SITE overrides the deliberately wrong parent SITE. Fail-before evidence: `check site-env: 1 implementation/check-site-env-1792288458640-1184228.log`, expected configured SITE but received undefined.
- Criterion 2 and build stderr: `check kit-build: 0 implementation/check-kit-build-1792288912421-1526884.log` — 1 pass, 9 assertions, real kit builds and negative leg. The test checks successful stderr lacks the require error, failed stderr contains it, failure code/context, and resolver missing-SITE behavior.
- Criteria 3 and 4: `check launch-sequence: 0 implementation/check-launch-sequence-1792288563504-1254237.log` — 33 pass, including all three pre-gate refusals, no gate record or launch gate key, full successful order, unchanged launch.json keys and recovery tests. This complete-file command executes all cases selected by the plan's narrower pre-gate command. Fail-before evidence: `check pre-gate: 1 implementation/check-pre-gate-1792288455282-1180775.log` and `check launch-sequence: 1 implementation/check-launch-sequence-1792288462777-1187624.log` show the former post-gate prep order and absent missing-package guard.
- Required check: `verify cheap: 0 implementation/check-cheap-1792288963224-1544509.log`, recorded by `akrogon verify` on reviewed head. Read its log. No configured checks, scripts, filters, fixtures or dependencies were changed or disabled. Green proofs follow the corresponding final test edits in A's reported sequence, including the corrected kit test.
- Review trace: `check review-diff: 0 implementation/check-review-diff-1792288995352-1585362.log`; `check review-surface: 0 implementation/check-review-surface-1792289008946-1592984.log`; `check review-proof-inputs: 0 implementation/check-review-proof-inputs-1792289021963-1600238.log`; `check review-vite-source: 0 implementation/check-review-vite-source-1792289032139-1605879.log`.
- `check review-state: 0 implementation/check-review-state-1792289026758-1602644.log` confirms the clean worktree, unchanged reviewed head and clean `git diff --check`. The earlier inspection wrapper `review-contracts` exited 1 because its final `rg --files -g test-files.ts` found no repository-local match. This was an inspection lookup, not a failed test/check. The installed command's actual `src/test-files.ts` was read in `review-surface`.

No live mutation or credential access was needed or attempted. Outside stages remain the existing stubs, as the leaf design requires.

## Test-Change trailers

Read the installed `src/test-files.ts` path rule. All changed tests match it. The complete trailers in base..HEAD are:

1. `9e82a1786`: `Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts launch-inputs plan D3/D4/D5 — runPrep and receipt guards must precede openGate; three pre-gate cases (prep refusal, invalid receipt, missing package) assert no gate record.` Accepted against brief criteria 3–4 and design's explicit order change.
2. `9e82a1786`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts launch-inputs plan D1 — EmdashSpawnCall records spawn env; new case pins SITE from emdash.site_url over an inherited SITE.` Accepted against brief criterion 1. Existing assertions are retained.
3. `9e82a1786`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts launch-inputs plan D2 — kit site real build through buildEmdashProject with injected SITE, deliberate break without it expecting SITE_URL_MISSING; both record require_is_not_defined.` New file proves criterion 2. Its initial diagnostic expectation is corrected by the next trailer with concrete source evidence.
4. `1f42430d5`: `Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts missing-package case reads error.code directly since IMPORT_FAILED arrives from import.ts's own CodedError class, not launch-core's.` Accepted: the newly reused import check really throws that module's distinct class. The test retains the code, detail, ordering and absence assertions.
5. `1f42430d5`: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts asserts require-is-not-defined instead of SITE_URL_MISSING: vite's config fallback inlines relative .cjs as ESM so build-origin.cjs's require crashes first; createRequire check proves site-url.cjs's SITE_URL_MISSING contract still fires.` Accepted against the real kit output and source trace described in F3. The green run uses this corrected test, not its earlier expectation.

No reusable Nits remain to record.

## Merge attempt 2026-10-18

Attempt: `ab833e82-a691-4013-bb4b-d59ffe018653`.
Applied stack base/rebase target: `5d255da16d2296661ba7e3fe72b36a18c56e8353`.
Tested top: `8f46b542b17402ae21c976d2295c298239c5e587`.
Members: image-delivery, media-range, forms-declaration-scope, preflight-transition, producer-walk-check, shown-prop-coverage, extracted-entries, run-binding.
Worktree was clean and HEAD matched the supplied top. No fetch, rebase, commit or product edit was performed by B.

`akrogon verify --attempt ab833e82-a691-4013-bb4b-d59ffe018653` exited 1:

- `verify setup: 0 implementation/check-setup-1792312080766-3120850.log`.
- `verify verify: 1 implementation/check-verify-1792312959267-3120850.log`.
- `verify merge 8f46b542b17402ae21c976d2295c298239c5e587: red`.

Read the verification log through `akrogon log` and inspected each failure with its surrounding output. The configured failing command, exactly as invoked, was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

- F4: `test:cf-workers-deploy` (`bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/`) fails its added `media delivery > bring_up records the media check in the build evidence` case. It throws `BUILD_OUTPUT_MISSING` in `validation/sitemap-host` for the fixture's `project/dist`, before recording the media proof. The stack adds this test at deploy-core.test.ts:10954–10973. Its setup runs prep and commits the fixture but supplies no dist before the real bring-up guard. This is a concrete stack integration failure, not evidence against launch-inputs' original reviewed diff.
- F5: `test:section-content-purity` rejects the existing `pass-custom-hero-eyebrow-h1-pure-display` case, with `SECTION_FIELD_EMPTY:homepage/hero:shown:eyebrow` and `SECTION_FIELD_EMPTY:homepage/hero:shown:heading`. The stack changes `shownFieldErrors` in section-contract.js to resolve bindings instead of reading entry fields directly. The failing existing coverage fixture exercises that changed boundary. Repair must establish whether its bindings or the resolver are wrong, rather than changing the expected verdict at merge.
- F6: `test:meta-content-coverage` (`bun test ./.claude/skills/test-verify/test/ && bun .claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts`) also fails `image evidence records size, srcset choice, lazy state, bytes and remote flags`, storefront-evidence.test.ts:171. Expected lazy-image state `unobserved`, received `loaded`. No cause in that test's capture implementation was established from this stack. This is recorded as an additional failure, not attributed to a leaf.

The run has causes in the stack diff (F4/F5), so it does not qualify for the unrelated-red full-run retry or known-red disposition. With recorded members B cannot commit repairs. Returning this red stack through `check.fix` lets the command restore the holder and restart its turn alone. No merge check, push or broadcast occurred. Completion-owner briefs were gathered for every stack owner in advance.

Phase result: `akrogon phase launch-inputs check.fix --slot B --attempt ab833e82-a691-4013-bb4b-d59ffe018653` exited 0 and printed `stack red; holder turn restarts alone`. This ended the stacked attempt, rather than moving the holder into check.fix.

## Memberless merge attempt 2026-10-18

Attempt: `0051f689-f831-496c-9dee-46224aab9774`.
Base/rebase target: `5d255da16d2296661ba7e3fe72b36a18c56e8353`.
Tested top: `2d181d46d42c7d09c16c4c35cd3f288757fd8b63`.
No members. Clean worktree and HEAD matched the supplied top. The command applied the rebase. B performed no fetch, rebase, conflict resolution or product edit.

`git range-diff b0e66cb65484284141f937d25f3049ae276601b4..1f42430d5660d1aefcf1ca419d5e10d33cfe6cbb 5d255da16d2296661ba7e3fe72b36a18c56e8353..2d181d46d42c7d09c16c4c35cd3f288757fd8b63` shows both reviewed commits unchanged (`=`), now `ff7292803` and `2d181d46d`. Diff remains six files, +225/-73.

`akrogon verify --attempt 0051f689-f831-496c-9dee-46224aab9774` exited 0:

- `verify setup: 0 implementation/check-setup-1792313033132-4092185.log`.
- `verify verify: 0 implementation/check-verify-1792313846474-4092185.log`.
- `verify merge 2d181d46d42c7d09c16c4c35cd3f288757fd8b63: green`.

Read the verification log using `akrogon log`. The full configured check includes the real pinned-kit build, launch sequence tests and deployment suites. The prior unrelated storefront lazy-image case also passed on this run. The former stack's media and shown-prop integration changes are absent from this attempt. No advisory failures or new Nits. Gathered every available leaf brief under the emdash-launch completion owner before finalizing.

`akrogon phase launch-inputs merged --slot B --check --attempt 0051f689-f831-496c-9dee-46224aab9774` returned `ok`. The final `merged` call exited 0, printed `moved merged` and `deployed 5d255da16d22..2d181d46d42c`. No issue-complete or epic-complete line was printed, so no broadcast was due. The emdash-launch epic remains open for its other work.
