# Position

Independent implementation position for `polish-workflow-scripts`, written from `implementation/plan.md`, the synthesized `planning/plan.md`, and live re-verification of the seven scripts. The peer consultant file was not read.

Planning settled every fork; the implementation question is purely *how to execute without breaking parity*. My position: run this as a staged, per-file, commit-per-file pass in the issue worktree, with the quality standard's Part III Behavior-Preserving Application Protocol as the literal execution protocol — freeze machine-parsed text, prove parity per change, trim only with evidence, adopt equivalents without adding behavior (`.claude/docs/quality-standards.md`). Two structural facts drive the sequencing:

1. The full gate chain is expensive — `framework:verify` runs ~30 sub-commands — so per-file verification should be `hooks:typecheck` plus that file's own lane, with the full suite reserved for stage boundaries (`package.json`).
2. Two planning decisions have execution-order dependencies: the operator-approval verdict on the `process.cwd()` anchor must exist before the `generate-skill-deps.ts` pass (it changes what that pass ships), and the `normalizeRepoPath` input-domain proof must be attempted before the shared-module decision point, because the ≥3-member rule keys module creation on that proof (`.claude/workflow/scripts/generate-skill-deps.ts:15`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts:248`).

One parity nuance planning left implicit and implementation must get right: the `(signal as any).action` fix in git-executor. The branch is statically `never`, but at runtime a corrupt queue entry could reach it, and the current behavior is *log and continue* (`.claude/workflow/scripts/git-executor.ts:385`). Converting it to a canonical `assertNever` throw would change behavior on out-of-contract input — exactly the success-shaped-vs-throw semantic change Decision 16 reserves for the operator. The behavior-identical polish is to remove the `any` while keeping the log-and-continue line byte-stable (narrowly-typed cast with a why-comment, per the unsafe-operation rule), and record the throw-vs-log question as a deferred finding (`.claude/docs/quality-standards.md`).

All frozen surfaces re-confirmed live this pass: `KNOWN_COVERAGE` (`check-merge-recipe-coverage.ts:22`), `REGISTRY_HEADER_LINE` (`test-satellite-network-blueprint.ts:244`), the ordering-sensitive `JSON.stringify(actual) === JSON.stringify(expectedPhases)` comparison (`test-satellite-network-blueprint.ts:213`), `BLOCKLIST_PATTERNS` (`git-executor.ts:34`), the byte-identical `assert` pair (`check-merge-recipe-coverage.ts:208`, `classify-merge-for-docs-review.ts:131`), the byte-identical `defaultRoot` pair (`contracts-verify.ts:143`, `classify-merge-for-docs-review.ts:25`), the divergent `ExistingProducerEntry`/`ExistingDeps` declarations (`generate-skill-deps.ts:17`, `contracts-verify.ts:33`), and git-executor's exported surface `{ main, executeBranch, executeCommit, executeMerge, isEligibleFile }` that the `hooks:test-git` lane imports (`git-executor.ts:417`, `package.json`).

# Recommended Direction

Execute in four stages inside the issue worktree; consult artifacts and lifecycle state stay in the primary checkout.

**Stage 0 — gates before edits.** Obtain the operator's verdict on the one flagged item (`process.cwd()` → `__dirname` in `generate-skill-deps.ts:15`) and record it in `implementation/plan.md` before any edit. Build the exported-symbol/importer map: `contracts-verify.ts` exports consumed by `.claude/hooks/tests/test-contracts-verify.ts`, git-executor exports consumed by `.claude/hooks/tests/test-git-executor.ts`, and `generateYaml`/`collectSkillContracts`/`loadExistingDeps` consumed by `contracts-verify.ts` (`generate-skill-deps.ts:165`).

**Stage A — baseline.** Run and capture verbatim: `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `test:satellite-network-blueprint`, `hooks:test-git`, `hooks:typecheck`, plus direct `--self-test` invocations. Record line counts of both global merge-issue SKILL.md mirrors alongside the recipe-coverage baseline. Run `generate:deps` once with a diff audit of `.claude/workflow/skill-dependencies.yaml`; restore any drift and record it as a pre-existing finding, never as this leaf's change (`package.json`).

**Stage B — per-file polish, one commit per file, in the decided order.** Each commit message carries the parity note; after each file, `hooks:typecheck` plus that file's own lane must be green before moving on.

1. `generate-skill-deps.ts`: export `ExistingProducerEntry`/`ExistingDeps`; Part I pass; the blind `yaml.load(...) as ExistingDeps` cast and the metadata-wiping broad catch stay as recorded deferred findings (boundary-validation changes are behavior changes); apply the `__dirname` anchor only if Stage 0 approved it, with its own parity note stating the intended write-target change.
2. `classify-merge-for-docs-review.ts`: Part I pass; `parseArgs` stays per-file; the trigger body-vs-subject mismatch stays deferred.
3. `check-merge-recipe-coverage.ts`: Part I pass; `KNOWN_COVERAGE` byte-untouched.
4. `normalizeRepoPath` proof attempt: enumerate every call site of the test-satellite variant and show whether padded or leading-slash inputs can occur; the outcome decides the shared module (`test-satellite-network-blueprint.ts:248`, `classify-merge-for-docs-review.ts:29`).
5. Shared-module decision point: create the module only if it houses `assert`, `defaultRoot`, AND the proven `normalizeRepoPath`; otherwise leave the two byte-identical pairs duplicated and write the one-line deferred entry.
6. `git-executor.ts`: local cleanups only (`let`→`const`, the narrowly-typed cast replacing `as any` with log-and-continue preserved); no stdout line added or removed; in-place `getGitState()`/`setGitState()` mutation pattern untouched and deferred.
7. `test-satellite-network-blueprint.ts`: factor `validateFixtureBehavior` to the in-file `validateXxx(): Result` pattern without altering result order; add the field-order constraint comment to `normalizePhase`; verify fixture cleanup under `.spec/workspaces/seo/deliverables/...` after the run.
8. `contracts-verify.ts` last: replace the narrow `ExistingProducerEntry`/`ExistingDeps` redeclarations with type-only imports from the producer; Part I pass; `path.sep` composition untouched.

**Stage C — final verification.** Full suite green including `framework:verify`; re-record mirror line counts to prove the recipe-coverage environment did not shift mid-leaf; `git --no-pager diff` audited against the frozen-surface inventory from `planning/plan.md`; `pull-init-issues-payload.ts` shows an empty diff; parity notes, deferred-findings ledger, and the tripwire notes for leaves 15 and 17 written into `implementation/plan.md`.

# Risks

- The `assertNever` trap described in `# Position`: canonical exhaustiveness handling throws, current code logs and continues; shipping the canonical form would change runtime behavior on corrupt queue input (`.claude/workflow/scripts/git-executor.ts:385`).
- `normalizePhase` restructuring breaks the blueprint fixture silently-in-reverse via `JSON.stringify` ordering; the constraint comment must land in the same commit as any edit to that file (`test-satellite-network-blueprint.ts:213`).
- `check-merge-recipe-coverage` verdicts depend on machine state outside the repo (`~/.claude`, `~/.codex` mirrors); sibling hooks leaves are already in flight in this series, so baseline and final mirror line counts are the only defense against misattributing an environment shift to this leaf (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`).
- Baselines are platform-bound: contracts-verify composes paths with `path.sep`, so all baseline and final runs must happen on the same machine (`.claude/workflow/scripts/contracts-verify.ts:266`).
- `generate:deps` is a writing probe; running it casually mid-pass would mix pre-existing YAML drift into this leaf's diff (`generate-skill-deps.ts:15`).
- Decision 6 tempts scope creep: any §11 change that needs measurement to justify is out — Part III rule 7 requires before/after numbers, and cold paths never earn them (`.claude/docs/quality-standards.md`).

# Simpler Alternative

One big-bang pass with a single commit and one final verification run. Cheaper in ceremony, but it forfeits bisectability: with seven files and ~25 frozen surfaces, a single failed self-test at the end means re-auditing the whole diff instead of reverting one file-commit. Per-file commits cost six extra commit messages and buy exact fault isolation; on a leaf whose entire acceptance is "nothing observable changed," that is the right trade.

# Checklist

- [ ] Stage 0: operator verdict on `process.cwd()` recorded in `implementation/plan.md`; exported-symbol/importer map written.
- [ ] Stage A: all nine baseline lanes captured verbatim; mirror line counts recorded; `generate:deps` diff audit done and any drift restored and logged as pre-existing.
- [ ] Stage B1: `generate-skill-deps.ts` — types exported, Part I pass, deferred findings recorded, conditional `__dirname` edit per Stage 0 verdict; typecheck + `generate:deps` diff-audit green; commit with parity note.
- [ ] Stage B2: `classify-merge-for-docs-review.ts` — Part I pass; `docs:classify-merge` green; commit.
- [ ] Stage B3: `check-merge-recipe-coverage.ts` — Part I pass, `KNOWN_COVERAGE` untouched; `docs:check-merge-recipe-coverage` green; commit.
- [ ] Stage B4: `normalizeRepoPath` input-domain proof attempted; outcome recorded.
- [ ] Stage B5: shared module created only on ≥3 members; otherwise deferred entry written.
- [ ] Stage B6: `git-executor.ts` — local cleanups, cast fix with log-and-continue preserved; `hooks:test-git` green; commit.
- [ ] Stage B7: `test-satellite-network-blueprint.ts` — `validateFixtureBehavior` factored, constraint comment added, fixture cleanup verified; `test:satellite-network-blueprint` green; commit.
- [ ] Stage B8: `contracts-verify.ts` — type-only producer imports, Part I pass; `contracts:verify` + `.claude/hooks/tests/test-contracts-verify.ts` green; commit.
- [ ] Stage C: full suite including `framework:verify` green; mirror line counts re-recorded; frozen-surface diff audit clean; `pull-init-issues-payload.ts` diff empty; parity notes, deferred ledger, and leaf 15/17 tripwire notes written.

## Rebuttal Addendum

Codex's independent implementation position and mine converge on the entire spine: rewrite `implementation/plan.md` from the planning decision before any code edit; baseline all nine lanes with `issues:pull-init-payload` as an explicitly separate entry; `pull-init-issues-payload.ts` byte-identical; producer type export with type-only import proven by `hooks:typecheck` plus an empty runtime diff; the ≥3-member shared-module rule; `validateFixtureBehavior` factoring as the one structural refactor; `hooks:test-git` for git-executor parity with no live queue drain. Codex's framing of `test-satellite-network-blueprint.ts` as "the structural-refactor lane, not a behavior lane" is a clean lane taxonomy the synthesized plan should adopt, and its top risk — executing from the scaffolded brief — is right. Three points need correction or sharpening before synthesis.

**1. Codex's git-executor guidance is hedged exactly where execution must be exact.** Codex would "replace the `signal as any` default with proper exhaustiveness only if the existing unknown-action behavior remains intentionally preserved or is explicitly deferred" — an either/or that leaves the implementer to decide mid-edit. The live default does three observable things: it logs the unknown action, sets `success = true`, and thereby *removes the corrupt signal from the queue* instead of leaving it for retry (`.claude/workflow/scripts/git-executor.ts:385`). The canonical `never` exhaustiveness pattern throws, so shipping it would change all three behaviors on out-of-contract queue input — the success-shaped-vs-throw semantic change Decision 16 reserves for the operator (`issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`). Codex's own condition therefore resolves only one way, and the synthesis should state that outcome rather than carry the hedge into execution: keep the log-and-drop line byte-stable, remove only the `any` via a narrowly-typed cast with a why-comment, and move throw-vs-log to the deferred ledger.

**2. Codex asks the synthesis to include a "per-file polish order" but supplies no ordering and misses the two hard sequencing dependencies.** First, the operator verdict on the `process.cwd()` anchor must exist before the `generate-skill-deps.ts` file pass — Codex lists the approval flag as plan content, but without sequencing it the file either gets edited twice or ships an unapproved write-target change (`.claude/workflow/scripts/generate-skill-deps.ts:15`). Second, the `normalizeRepoPath` input-domain proof must be attempted before the shared-module decision point, because the ≥3-member rule keys module creation on that proof (`.claude/workflow/scripts/test-satellite-network-blueprint.ts:248`). Codex also leaves verification granularity undefined; with `framework:verify` running ~30 sub-commands, the executable shape is per-file commits gated by `hooks:typecheck` plus that file's own lane, with the full suite at stage boundaries — per-file commits are what make a parity failure bisectable to one file on a leaf whose entire acceptance is "nothing observable changed" (`package.json`).

**3. Codex's evidence discipline stops at the baseline where it must also close the loop.** Codex records global-mirror state before relying on the recipe-coverage gate but never re-records it at the end; with sibling hooks leaves in flight in this series, only a final mirror line-count re-record can distinguish a mid-leaf environment shift from a leaf-04 regression (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`). Its `generate:deps` rule — "do not accept regenerated churn" — omits the disposition: restore the drift and log it as a pre-existing finding so it never enters this leaf's diff (`.claude/workflow/scripts/generate-skill-deps.ts:15`). And baselines are platform-bound — contracts-verify composes paths with `path.sep` — so baseline and final runs must happen on the same machine, a constraint neither list can leave implicit (`.claude/workflow/scripts/contracts-verify.ts:266`).

On Codex's simpler alternative (types-only plus obvious local cleanup): Codex itself does not recommend it, and I concur — it fails the full-uniform-depth posture (Decision 20) and abandons the `validateFixtureBehavior` factoring whose template already exists in-file. No fork there.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent implementation position written from `implementation/plan.md`, synthesized `planning/plan.md`, and live re-verification of all frozen-surface anchors; peer consultant file not read (2026-07-02).
- Claude rebuttal addendum written against Codex's independent implementation position; git-executor unknown-action semantics (log, success=true, signal removed) and `hooks:test-git` lane re-verified live; Codex's rebuttal addendum not read (2026-07-02).
