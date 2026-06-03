# Implementation Brief

Parent seed: `issues/open/grounding-verification-gap.md`
Phase: `implementation/`

This brief is the synthesized execution contract. It replaces the seed skeleton and folds both implementation consultant positions plus both owned rebuttal addendums into one ordered plan. The rebuttal round produced no live fork; the order below is the merged result.

## Inherited Intent Snapshot

- **Requested change:** Make the issue-lifecycle grounding system enforce and surface *live-code verification*, not only documentation consultation, so a pass that did not verify its cited framework contracts against live code is visibly distinguishable from one that did.
- **Execution outcome sought:** Land the five planning deliverables — the redefined honest `Grounding:` footer, import-time seed-anchor re-verification, the `grounding.surfaces` config-schema extension with parser + self-test coverage, the index-completeness three-state rule, and the vocabulary disambiguation — across the repo parser/config/docs and the twelve substantive skill files in both runtimes, in lockstep.
- **Why this implementation matters now:** A recent seed-import-then-plan pass let a non-existent framework contract propagate into a canonical brief while a partial index read still emitted a clean, confident `Grounding:` footer. "Looks grounded" silently diverged from "is grounded."
- **Constraints and exclusions:** Changes land in the global skill copies (`~/.claude/skills/`, `~/.codex/skills/`) plus the repo `issues/` config/scripts and `.claude/docs/`, in both runtimes in lockstep (only legitimate divergence is the consultant-identity role swap). The redefined footer tells the truth (operator Fork-C decision): one inline-tagged line listing every framework file actually consulted that turn, each tagged `(read)` / `(confirmed)` / `(diverged)`; the prior docs-only exclusion rule is removed, not worked around. Preserve `grounding: none` and the present-but-malformed hard error. Do not reintroduce the forbidden sequential single-question interview. Do not implement enforcement as a `framework:verify` validator that reads live `issues/` data.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. The work concentrates in one shared grounding-contract text (the footer rule repeated across six substantive skills × two runtimes) plus the single `parseGrounding` schema; prefer one canonical edit applied across the shared block over per-file divergence, and reuse the existing parser boundary and fixture-only `--self-test` lane rather than adding a parallel verifier.
- **Execution trigger:** Operator approval to advance `I-synth -> I-ready`. Synthesis prose alone does not advance the phase.

## Implementation Scope

- Extend the grounding config schema and parser with optional `grounding.surfaces?: string[]`, with the locked parser contract, and lock the allowed/rejected shapes in the fixture-only `--self-test` lane — in **all three** `lifecycle.ts` copies: the repo `issues/.scripts/lifecycle.ts` and the two `init-issues` payload templates (`~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`, `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`) that scaffold into every new project.
- Populate this repo's `issues/config.yaml` with repo-local always-verify surfaces.
- Disambiguate the "grounding" vs "verification" vocabulary in `.claude/docs/llm-context.md`.
- Redefine the `Grounding:` footer to the honest inline-tagged rule, add the index-completeness three-state rule, and align footer-scope wording — as one canonical shared-contract block mirrored across the six substantive skills × two runtimes.
- Add an import-time seed-anchor re-verification step to `consult-issue`'s Portable Seed Report Import Flow in both runtimes.

## Non-Goals

- Grill-gate posture (Seed Grill Gate, Planning Grill Gate) — stays a consult-issue concern, kept as-is.
- The non-grounding logic of the lifecycle skills (state machine, worktree mechanics, synthesis-walkthrough format, series materialization).
- Fixing the lifecycle-CLI `transition`-verb divergence (T3) and the absent grill-lineage sibling (T4) — recorded as observations, not adopted as fix scope.
- Fixing the pre-existing empty-string soft spot on `grounding.index` (`index: ""` slips through today, `issues/.scripts/lifecycle.ts:168`) — recorded for traceability only.
- Any consuming-app file edits. Re-introducing the source pattern's forced sequential single-question interview.

## Deliverables

1. **Redefined `Grounding:` footer** — one honest line listing every framework file actually consulted that turn (configured `index`/`docs` as entry points + live code/markdown read + declared `surfaces`), each tagged `(read)` / `(confirmed)` / `(diverged)`; binding per-contract detail in `## Doc/Code Tensions`. Mirrored across the six substantive skills × two runtimes.
2. **Import-time anchor re-verification** in `consult-issue`'s Portable Seed Report Import Flow, writing confirm/diverge per inherited anchor into the brief's `## Doc/Code Tensions` before the brief is trusted.
3. **Config-schema extension** — optional `surfaces?: string[]` in `IssuesGroundingPaths`, parsed by `parseGrounding` with the locked predicate, asserted in `--self-test`; the parser change lands in all three `lifecycle.ts` copies (repo + the two `init-issues` payload templates) in lockstep, with `issues/config.yaml` populated repo-local only.
4. **Index-completeness rule** — three-state (`complete` / `partial: <omitted area and reason>` / `not consulted`), line count a non-binding diagnostic only.
5. **Vocabulary disambiguation** in `.claude/docs/llm-context.md`: grounding = the framework files actually read; verification = checking a cited contract against a live surface with a `confirmed`/`diverged` outcome; configured `index`/`docs` are entry points, not the boundary.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This issue concentrates in one shared grounding-contract text (the footer rule repeated across six substantive skills × two runtimes) plus the single `parseGrounding` schema; prefer one canonical edit applied across the shared block over per-file divergence. No new schema file, no separate verifier command, no `framework:verify` hook — the existing parser boundary and fixture-only `--self-test` lane cover the code change.

## Risks

Merged from both consultant positions; both sides independently weighted the prose mirror above the parser change.

- **Mirror drift (highest).** The shared grounding/footer block lands across twelve files under `~/.claude/skills/` and `~/.codex/skills/` — outside this repo, with no CI, no typecheck, and no commit capturing them. Hand-editing near-identical paragraphs can silently desync — the issue's own "looks grounded ≠ is grounded" defect reproduced at edit time. **Mitigation:** one canonical block authored once; the acceptance gate is targeted equality over the shared block plus old/new occurrence counts across all twelve files (see Review Addendum), not whole-file identity.
- **No durable git record of the largest deliverable.** WS1/WS5/WS2 land in home-dir skills git does not track; the repo commit captures only WS3 + WS6 (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`, `.claude/docs/llm-context.md`). The "present in both runtimes, differing only by consultant identity" criterion is verifiable only by live grep at done-time — do not claim the skill edits are "committed."
- **Live-config parse outage.** A malformed `surfaces` addition to `issues/config.yaml` breaks every issue skill, since each parses the config every turn (`issues/.scripts/lifecycle.ts:192-201`). **Mitigation:** gate the config edit on a direct `parseIssuesConfig` parse of the real file, in addition to the fixture `--self-test`.
- **Scaffold-template parser drift (operator-flagged).** The parser is bundled as a payload template inside the global `init-issues` skill in both runtimes (`~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`, `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`); `init-issues` scaffolds it into every new project. If WS3 changes only the repo copy, every newly scaffolded project gets the old parser without `surfaces` support — the lockstep gap the issue is about, one level up. **Mitigation:** apply the identical WS3 edit to all three copies and prove `--self-test` green on each. The grounding-parser region is identical across all three today (`IssuesGroundingPaths` line 58, absent-field predicate line 170), so the same edit applies cleanly. Only `lifecycle.ts` carries the grounding parser; the other payload scripts (worktree/merge/auto-commit) are unaffected.
- **Skeleton-brief risk (now retired by this synthesis).** The prior `implementation/plan.md` was a non-execution-ready skeleton; executing from it would have meant an empty contract. This synthesis replaces it; execution runs from this brief.
- **Typecheck scope uncertainty.** `bun run hooks:typecheck` is scoped to `.claude/hooks/` and `.claude/workflow/scripts/`; whether it covers `issues/.scripts/` is unconfirmed, and Bun strips types at runtime so a bad `surfaces?` type would not fail `--self-test`. **Mitigation:** confirm the typecheck scope; if `issues/.scripts/` is excluded, record `--self-test` plus eyeball review of the typed parser edit as the available gate, not a new verifier.
- **WS2 self-attestation echo.** Import re-verification is prose the agent self-attests and can become the same "looks done" signal the issue fights. **Mitigation:** bind its output to a concrete per-anchor `## Doc/Code Tensions` entry (an artifact), not a footer tag.
- **Stale inline footer examples.** Each skill's `## Activation And Fallback` carries example format strings (`Grounding: <comma-separated configured framework doc paths consulted this turn>`, `Grounding: none`); rewriting the rule without updating them leaves each skill contradicting its own new contract. **Mitigation:** align the example lines in the same WS1 pass and grep for them explicitly.

## Ordered Execution Structure

The merged order is dependency-respecting and code-before-prose: prove the only verifiable change first while the dirty set is one file, then define the vocabulary the footer references, then land the prose mirror once, then the import step, then the mechanical gate.

**Step 0 — Synthesis normalization (done by this brief).** The skeleton `implementation/plan.md` is replaced by this execution contract. No execution begins until the operator advances `I-synth -> I-ready`.

**Step 1 — WS3 code: parser + self-test, proven green before any prose.**
- Add `surfaces?: string[]` to `IssuesGroundingPaths` (`issues/.scripts/lifecycle.ts:58-61`).
- In `parseGrounding` (`issues/.scripts/lifecycle.ts:165-177`): add a `surfaces` parse line mirroring the existing `docs` line; widen the absent-field predicate to `index === undefined && docs === undefined && surfaces === undefined`; add a `{ surfaces: [] }` empty-array hard-fail as a one-line parallel to the existing `docs` guard (`:173-175`); return `{ index, docs, surfaces }`; update the throw message so it names `surfaces`. Do not require a doc field alongside `surfaces`. Leave the `index: ""` soft spot (`:168`) unfixed (out of scope).
- Add round-trip assertions to `runSelfTest` beside the existing grounding assertions (`issues/.scripts/lifecycle.ts:654-658`): `{ surfaces }`-only parses; `{ index, docs, surfaces }` round-trips; `{ surfaces: [] }` `assertThrows` on `…grounding.surfaces`; `grounding: {}` `assertThrows`; existing `none` / docs-only / missing-key stay green.
- **Apply the identical parser + self-test edit to the two `init-issues` payload templates** — `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` and `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts` — which `init-issues` scaffolds into every new project's `issues/.scripts/`. The grounding-parser region is in lockstep with the repo copy today (`IssuesGroundingPaths` line 58, absent-field predicate line 170 in all three), so the same edit applies cleanly; keep the three in lockstep.
- **Verify:** `--self-test` → `self-test ok` against all three copies (`issues/.scripts/lifecycle.ts` and both payload templates). This front-loads the only locked contingency (a hidden `parseGrounding` consumer break) while the dirty set is small.

**Step 2 — WS3 config: populate `issues/config.yaml`.**
- Add `grounding.surfaces:` with repo-local always-verify entrypoints `issues/.scripts/lifecycle.ts` and `issues/config.yaml`. Exclude home-dir skill paths until a path-resolution rule is defined.
- **Verify:** a direct `parseIssuesConfig` parse of the real `issues/config.yaml` succeeds (`issues/.scripts/lifecycle.ts:192-201`) — not only the fixture self-test, because every issue skill parses this file every turn.

**Step 3 — WS6 vocabulary: `.claude/docs/llm-context.md:115`.**
- Rewrite the "Config-grounded issue skills" line so grounding = the framework files actually read (entry-point docs + the code/markdown followed into) and verification = checking a cited contract against a live surface with a `confirmed`/`diverged` outcome; state that the configured `index`/`docs` are entry points, not the boundary. This defines the terms WS1's footer references, so it lands before WS1. `.claude/docs/framework-overview.md:519` already authorizes reading `config.yaml`/`lifecycle.ts` as durable law and needs no edit.

**Step 4 — WS1 + WS5: one canonical contract block across all twelve skill files.**
- Author the replacement once and apply it to each skill's `## Activation And Fallback`:
  - (a) the honest-reporting footer rule with inline `(read)` / `(confirmed)` / `(diverged)` tags and the `(read, partial: <omitted span and reason>)` form, replacing both the "comma-separated configured framework doc paths" format sentence and the "live code files … must not appear in `Grounding:`" exclusion sentence;
  - (b) the WS5 three-state completeness rule (`complete` / `partial: <omitted area and reason>` / `not consulted`), line count a non-binding diagnostic;
  - (c) the footer-scope clause (framework surfaces only; `issues/` work product excluded; preserve `grounding: none` and the present-but-malformed hard error);
  - (d) align the stale inline `Grounding:` example strings to the new format in the same pass.
- Apply to `{consult,seed,check,implement,explain,merge}-issue/SKILL.md` under both `~/.claude/skills/` and `~/.codex/skills/`. The shared block carries no role/runtime/identity token, so it is byte-identical across all twelve; the surrounding skill text legitimately differs by role.

**Step 5 — WS2: import-flow re-verification (consult-issue, two files).**
- Add a numbered step to the Portable Seed Report Import Flow (`~/.claude/skills/consult-issue/SKILL.md`, after the carry-forward step, before the brief is finalized) requiring, for each entry in the seed's `## Framework Context Anchors`, re-resolution against live code with confirm/diverge written into the canonical brief's `## Doc/Code Tensions`; a seed-asserted contract that resolves to nothing is flagged before it enters `plan.md`.
- Mirror verbatim in `~/.codex/skills/consult-issue/SKILL.md`.

**Step 6 — Cross-cutting acceptance gate.**
- Targeted equality over the shared block: the new footer/contract sentence present in all twelve substantive skill files; the old exclusion sentence present in zero; stale example footer lines aligned. Expressed as old/new occurrence counts over the shared block, **not** whole-file identity.
- Three-copy lifecycle lockstep: the `parseGrounding` / `IssuesGroundingPaths` / self-test logic is identical across `issues/.scripts/lifecycle.ts` and both `init-issues` payload templates, and `--self-test` is green on each.
- Re-run `--self-test` green across all three `lifecycle.ts` copies.
- Confirm whether any typecheck covers `issues/.scripts/`; if none does, record `--self-test` plus review of the typed parser edit as the gate.

## Review Addendum

Synthesis acceptance gate and residual notes (the repair-checklist source of truth for execution):

- **Mirror-equality is expressed as targeted block equality + occurrence counts, not whole-file identity.** This is the one refinement Codex's rebuttal added and Claude's position already implied: the shared grounding/footer block is byte-identical because it carries no identity token, but the verification gate counts old-sentence (must be 0) and new-sentence (must be 12) occurrences across the twelve files — whole-file identity would be wrong, because the surrounding skill files legitimately differ by skill role, workflow steps, and consultant identity.
- **Both consultants converged** on: ship WS3 by extending the existing `parseGrounding` boundary; WS3 proven green before any prose; the live-config parse gate in addition to the fixture self-test; WS6 before WS1; fold WS5 into the WS1 pass; no new schema file / verifier / `framework:verify` hook; the skill-text-only path held strictly as a contingency triggered only by a real `parseGrounding` consumer break (none found).
- **Residual risk carried into execution:** the largest deliverable (the twelve skill files) has no durable git record; done-state verification is live grep only. Do not report the skill edits as committed.
- **Status:** Operator approved merge readiness. Issue advanced to `D-merge`.

### Review - Codex

- Last review date: 2026-06-03
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: D-merge
- Merge readiness: approved for merge
- Summary: Re-check verified the Codex docs-only self-test fix and Claude's rollout/state repair items are closed. Operator approved D-merge; merge workflow remains separate.

#### Fix Checklist

- [x] Add an explicit docs-only `parseIssuesConfig(...)` round-trip assertion beside the grounding assertions in all three lifecycle copies.
  - [x] Update repo `issues/.scripts/lifecycle.ts`.
  - [x] Update `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`.
  - [x] Update `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`.
  - [x] Re-run self-test on all three copies.
- [x] Re-check complete: branch diff, global skill mirrors, consult import re-verification, lifecycle lockstep hashes, worktree/primary issue state, and configured grounding docs remain clean.

### Review - Claude

- Last review date: 2026-06-03
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check independently verifies all three previously-open items are fixed: (1) the docs-only `parseIssuesConfig` round-trip assertion is now present (`issues/.scripts/lifecycle.ts:666-667`) in the worktree repo copy and both `init-issues` payload templates, with `--self-test` green on all three; (2) the `## Rollout Notes` now correctly describe the active managed worktree and worktree branch commit `76c5d621`; (3) the worktree `state.yaml` is reconciled to `C-ready`. All five deliverables remain verified (WS1/WS5 footer mirror 12/0, WS3 parser + self-test three-copy lockstep, WS3 `surfaces` config, WS6 vocabulary, WS2 import re-verification). No regressions, overscope, host-codebase drift, or new findings.

#### Fix Checklist

- [x] Correct the stale `## Rollout Notes` (`implementation/plan.md:175,177`): a worktree **is** active for this issue and the repo-tracked WS3/WS6 changes (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`, `.claude/docs/llm-context.md`) landed in worktree branch commit `76c5d621`, not main's primary checkout. The "captured by a commit" claim is true only on the worktree branch; main's `HEAD` (`c9277f00`) and working tree do not contain these edits.
  - [x] Verify by `grep surfaces issues/.scripts/lifecycle.ts` and `issues/config.yaml` in the primary checkout (currently 0 matches) versus the worktree (present).
- [x] Reconcile the worktree `state.yaml` (stale at `I-draft`) against the authoritative main `state.yaml` (`C-fix`) before `merge-issue` runs, so the merge does not act on stale worktree lifecycle state.

## Regression Checklist

WS3 code:

- [x] `surfaces?: string[]` added to `IssuesGroundingPaths` (`issues/.scripts/lifecycle.ts:58-61`).
- [x] `parseGrounding`: `surfaces` parse line mirrors `docs`; predicate widened to include `surfaces === undefined`; `{ surfaces: [] }` hard-fail parallel to the `docs` guard; returns `{ index, docs, surfaces }`; throw message names `surfaces` (`issues/.scripts/lifecycle.ts:168-176`).
- [x] `index: ""` soft spot left unfixed (`issues/.scripts/lifecycle.ts:168`).
- [x] Self-test round-trips added beside the existing grounding assertions (`issues/.scripts/lifecycle.ts:654-658`): `{ surfaces }`-only, `{ index, docs, surfaces }`, `{ surfaces: [] }` throws, `grounding: {}` throws; existing `none` / docs-only / missing-key stay green.
- [x] `bun issues/.scripts/lifecycle.ts --self-test` → `self-test ok`.
- [x] The identical parser + self-test edit applied to both `init-issues` payload templates (`~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`, `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts`); the grounding parser stays in lockstep across all three lifecycle copies.
- [x] `--self-test` green against each of the three `lifecycle.ts` copies (repo + two payload templates).

WS3 config:

- [x] `issues/config.yaml` gains `surfaces:` with `issues/.scripts/lifecycle.ts` and `issues/config.yaml`; no home-dir skill paths.
- [x] Direct `parseIssuesConfig` parse of the real `issues/config.yaml` succeeds (`issues/.scripts/lifecycle.ts:192-201`).

WS6:

- [x] `.claude/docs/llm-context.md:115` rewritten: grounding (read) vs verification (checked → confirmed/diverged); `index`/`docs` are entry points, not the boundary.

WS1 + WS5 (single canonical block, twelve files):

- [x] Footer rule replaced in each `## Activation And Fallback`: honest list + `(read)` / `(confirmed)` / `(diverged)` + partial-read form; old "comma-separated configured framework doc paths" and "live code files … must not appear in `Grounding:`" sentences removed.
- [x] Footer-scope clause: framework surfaces only; `issues/` work product excluded; `grounding: none` and present-but-malformed hard error preserved.
- [x] WS5 three-state completeness rule in the same block; line count a non-binding diagnostic only.
- [x] Stale inline `Grounding:` example lines aligned to the new format.
- [x] Applied to `{consult,seed,check,implement,explain,merge}-issue/SKILL.md` under `~/.claude/skills/` and `~/.codex/skills/`.

WS2 (two files):

- [x] Numbered re-verification step added to the consult-issue Portable Seed Report Import Flow after carry-forward, before finalize.
- [x] Each inherited `## Framework Context Anchors` entry re-resolved to live code; confirm/diverge written to the brief's `## Doc/Code Tensions`; a contract resolving to nothing flagged before it enters `plan.md`.
- [x] Mirrored verbatim in `~/.codex/skills/consult-issue/SKILL.md`.

Cross-cutting / verification:

- [x] Targeted equality: new footer/contract sentence in all twelve substantive skill files; old exclusion sentence in zero; example lines aligned. Occurrence counts, not whole-file identity.
- [x] `grounding: none`, docs-only (current live shape), and the populated `surfaces` config all parse; missing-grounding still throws.
- [x] Final `bun issues/.scripts/lifecycle.ts --self-test` green.
- [x] Three-copy lifecycle lockstep: `parseGrounding` / `IssuesGroundingPaths` / self-test identical across `issues/.scripts/lifecycle.ts` and both `init-issues` payload templates; `--self-test` green on each.
- [x] Typecheck scope over `issues/.scripts/` confirmed, or `--self-test` recorded as the gate.

Preservation constraints:

- [x] No change to grill posture, the state machine, worktree mechanics, or series materialization.
- [x] No `framework:verify` validator over live `issues/open/` data; WS3 stays inside the fixture-only `--self-test` lane (`.claude/docs/framework-overview.md:519`).
- [x] Role-swap is the only legitimate `.claude`/`.codex` divergence; the shared grounding/footer text carries no identity token, so it is byte-identical across runtimes.
- [x] T3 (`transition` CLI divergence), T4 (absent grill-lineage sibling), and the `index: ""` soft spot remain untouched.

## Rollout Notes

- The repo-tracked changes (WS3 repo parser, WS3 config, WS6 doc) landed in the managed worktree at `D:\Code\Tamdoma\tamdoma-framework\issues\worktrees\grounding-verification-gap` and are captured by worktree branch commit `76c5d621`; the primary checkout remains the lifecycle control point and does not contain those implementation edits until merge. The home-dir changes — the twelve skill files (WS1/WS5/WS2) **and the two `init-issues` payload `lifecycle.ts` templates (WS3)** — are unversioned and are not in any commit; their done-state proof is the live grep/self-test gate, executed at completion.
- Land WS3 first so the only contingency (a hidden parser consumer break) surfaces while the dirty set is one file; the fallback (skill-text-only, defer WS3) is then a one-file revert, not an unwind across twelve.
- A managed worktree is active for this issue; repo implementation edits land in the worktree branch, while issue-state bookkeeping remains anchored in the primary checkout.

## Done Means

Implementation synthesis is complete: both implementation consultant files carry substantive independent positions plus owned rebuttal addendums, and this `implementation/plan.md` resolves the work into one ordered execution brief with no open fork. The next durable step is operator approval to advance `I-synth -> I-ready`; synthesis prose alone does not advance the phase. Execution is complete only when every Regression Checklist item is satisfied, the targeted mirror-equality gate passes across all twelve skill files, and `--self-test` is green.

## Framework Anchors

### Skills

- `~/.claude/skills/consult-issue/SKILL.md` and `~/.codex/skills/consult-issue/SKILL.md` — grounding contract, Activation And Fallback footer rule (WS1), Portable Seed Report Import Flow (WS2 insertion point).
- `~/.claude/skills/seed-issue/SKILL.md` and `~/.codex/skills/seed-issue/SKILL.md` — shared footer rule (WS1) and the `## Framework Context Anchors` capture format the import flow re-verifies (WS2).
- `~/.claude/skills/{check,implement,explain,merge}-issue/SKILL.md` (and `~/.codex/` mirrors) — shared footer rule (WS1/WS5), all six substantive skills.

### Documentation

- `.claude/docs/llm-context.md` — "Config-grounded issue skills" line 115, the WS6 vocabulary target (not opened this turn; carried from the planning anchors).
- `.claude/docs/framework-overview.md` — `framework:verify` lane rule at line 519 (`lifecycle.ts`/`config.yaml` readable as durable law; `--self-test` verification-safe). Not opened this turn; carried from the planning anchors.

### Workflow

- None opened this turn.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — re-read this turn: `IssuesGroundingPaths` (58-61), `parseGrounding` (165-177), `parseIssuesConfig` (192-201), the WS3 self-test lane (654-658), `allowedTransitions` (67-76), `writeIssuePhase` (411-422), and `runCli` (761-781). The parser/type to extend and the guarded transition primitive used for the state moves this turn.
- `~/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` and `~/.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts` — the `init-issues` scaffold templates of the parser; WS3 lands here too so new projects scaffold with `surfaces` support. Grounding-parser region confirmed in lockstep with the repo copy this turn (`IssuesGroundingPaths` line 58, absent-field predicate line 170).
- `issues/config.yaml` — the docs-only grounding config to extend with repo-local `surfaces` (WS3).
- `issues/open/grounding-verification-gap.md` — the imported parent seed.

## Doc/Code Tensions

- **T1 — Grounding definition vs operative requirement (confirmed; resolution scheduled).** `.claude/docs/llm-context.md:115` defines grounding as configured `index` + `docs` while the Standard Review Sequence mandates host-codebase grounding the config cannot express and the footer was forbidden from showing. Resolved by WS1 (honest footer), WS6 (vocabulary split), and WS3 (`surfaces` field).
- **T3 — Lifecycle `transition` verb divergence (re-confirmed this synthesis turn).** The skill text references a standalone-issue `transition <slug> <to-phase> --message` verb in `issues/.scripts/lifecycle.ts` ("Issue Root State"; "Attach Flow" step 14), but the live CLI (`runCli`, `issues/.scripts/lifecycle.ts:761-781`) exposes only `--self-test`, `--audit-bridge`, and `advance <series> <leaf> <to-phase>` (series-leaf only). The standalone-issue guarded primitive `writeIssuePhase` (`:411-422`) is exported but unwired to the CLI. The `I-draft -> I-synth` transition this turn was therefore applied via `writeIssuePhase` (the guarded write, which enforces `allowedTransitions` and asserts no drift), not the documented-but-absent verb — itself a live instance of the looks-grounded-vs-is-grounded gap. Observation only; out of this issue's fix scope.
- **T4 — Absent grill-lineage sibling (carried).** `~/.claude/skills/seed-issue/SKILL.md` references `issues/open/planning-grill-gate/planning/plan.md`, which does not exist in this checkout. Observation only; out of scope.
- **T5 — Index line-count divergence across grounded passes (resolved in planning).** 355 (Read tool) vs 319 (`Measure-Object -Line`) was a tool-counting artifact; the WS5 contract is status-based, not count-based.

## Addendum Log

- 2026-06-03 - D-merge approval - Codex / Codex (GPT-5). Operator explicitly approved merge readiness. Advanced primary issue state from `C-ready` to `D-merge` via the guarded lifecycle writer and stopped before running `merge-issue`.
- 2026-06-03 - Review - Codex. Re-check by Codex / Codex (GPT-5). Verified worktree branch commits `76c5d621` and `a386ed7c` against the implementation contract; all three lifecycle self-tests passed; worktree `issues/config.yaml` parsed with `grounding.surfaces`; explicit docs-only parsing passed; `git diff --check` and `bun run hooks:typecheck` passed; shared footer block was byte-identical across twelve skill files with old footer strings absent; consult import re-verification was present in both runtimes; primary and worktree issue states were both `C-ready`. No findings. Issue remains `C-ready`, merge-ready awaiting operator approval.
- 2026-06-03 - Repair completion. Codex repaired the docs-only self-test gap plus Claude's rollout-note and worktree-state findings, then advanced both primary and worktree issue state from `C-fix` to `C-ready`.
- 2026-06-03 - Review - Codex. QA scope update by Codex / Codex (GPT-5). Verified Claude's distinct repair items: Rollout Notes now describe the active managed worktree and worktree branch commit `76c5d621`, and the worktree-local `state.yaml` matched the then-authoritative primary `C-fix` phase before both were advanced to `C-ready`.
- 2026-06-03 - Review - Codex. QA repair pass by Codex / Codex (GPT-5). Verified the docs-only `parseIssuesConfig(...)` round-trip assertion is present in the repo lifecycle copy and both `init-issues` payload lifecycle copies, the repair diff changes only self-test assertions, all three lifecycle self-tests pass, `git --no-pager diff --check` passes, and the three lifecycle copies are byte-identical by SHA-256.

- 2026-06-03 — Skeleton created during seed import from `issues/open/grounding-verification-gap.md`.
- 2026-06-03 — Implementation synthesis. Folded both implementation consultant independent positions plus both owned rebuttal addendums into this ordered execution brief. The rebuttal round produced no live fork: Codex's rebuttal adopted Claude's WS3-first proof order, the live-config parse gate, the WS6-before-WS1 ordering, and the stronger twelve-file mirror verification; the single refinement (mirror-equality expressed as targeted block equality + old/new occurrence counts, not whole-file identity) is recorded in the Review Addendum and the cross-cutting gate. Replaced the skeleton with execution-grade Inherited Intent, Scope, Deliverables, Risks, an ordered Step 0–6 structure, Regression Checklist, Rollout Notes, and Done Means. Re-verified the live lifecycle CLI surface (T3) and applied the `I-draft -> I-synth` transition via the exported `writeIssuePhase` guarded primitive. State advanced to `I-synth`, pending operator approval to advance to `I-ready`.
- 2026-06-03 — Operator approved execution readiness and flagged a scope gap neither consultant caught: WS3 must also update the two `init-issues` payload `lifecycle.ts` templates (`~/.claude/skills/init-issues/payload/...`, `~/.codex/skills/init-issues/payload/...`) that scaffold the parser into every new project, keeping all three `lifecycle.ts` copies in lockstep. Verified the grounding-parser region is currently identical across all three (`IssuesGroundingPaths` line 58, absent-field predicate line 170); only `lifecycle.ts` carries the grounding parser, so the other payload scripts are unaffected. Folded the payload templates into Implementation Scope, Deliverable 3, Risks, Step 1, the cross-cutting gate, the Regression Checklist, Rollout Notes, and Framework Anchors. Advanced `I-synth -> I-ready` via the guarded `writeIssuePhase` primitive.
- 2026-06-03 — Review - Codex. Mandatory implement-issue QA pass by Codex / Codex (GPT-5). Verified WS3 parser/config/self-tests, WS6 vocabulary, WS1/WS5 twelve-file mirror counts and shared-block equality, WS2 consult import re-verification, and preservation constraints against the implementation surface in `issues/worktrees/grounding-verification-gap`. No required fixes found; checklist items verified complete. Recorded the stale rollout note about no active worktree as a process note, not a code-contract blocker.
- 2026-06-03 - Review - Codex. Contract review by Codex / Codex (GPT-5). Re-verified the implementation branch commit `76c5d621`, worktree `issues/config.yaml` parse with `grounding.surfaces`, repo and payload lifecycle self-tests, shared footer-block equality across twelve home-dir skill files, old/new footer occurrence counts, consult import re-verification, and typecheck scope. No required fixes found; issue remains `C-ready` and merge-ready pending operator approval.
- 2026-06-03 - Review - Codex. Second contract review by Codex / Codex (GPT-5), with subagents Bernoulli and Hubble. Bernoulli found a low-severity contract gap: the plan requires existing docs-only self-test coverage to stay green, but the fixture now covers combined `index + docs + surfaces` and no explicit docs-only assertion remains. Hubble found the global skill mirrors, init payload lockstep, consult import re-verification, and review artifact consistency clean. Required fix recorded; issue moved to `C-fix`.
- 2026-06-03 — Review - Claude. Independent contract review by Claude / Claude Opus 4.8 (claude-opus-4-8). Verified the WS1/WS5 footer mirror (new rule in 12/12 substantive skill files, old format and exclusion sentences in 0), WS3 parser + self-test in lockstep across all three lifecycle copies (`--self-test` green on the worktree repo copy and both `init-issues` payload templates), WS3 `surfaces` config, WS6 vocabulary line, and the WS2 import re-verification step (present and identical in both consult-issue copies, line 331). Independently confirmed Codex's open docs-only self-test gap is real: the fixture bundles `index + docs + surfaces` and a `surfaces`-only assertion exists, but no isolated docs-only shape is asserted. Added two low-severity findings: the Rollout Notes misdescribe execution location (a worktree is active; the WS3/WS6 repo code landed in worktree branch commit `76c5d621`, not main), and the worktree `state.yaml` is stale at `I-draft` against the authoritative main `C-fix`. Composed target equals current phase (`C-fix`); held without a transition.
- 2026-06-03 — Review - Claude. Re-check by Claude / Claude Opus 4.8 (claude-opus-4-8) after the `C-fix -> C-ready` repair. Independently verified all three previously-open items are fixed: the docs-only `parseIssuesConfig` round-trip assertion is present (`issues/.scripts/lifecycle.ts:666-667`) and `--self-test` is green across all three lifecycle copies (worktree repo + both `init-issues` payload templates); the `## Rollout Notes` now describe the active worktree and commit `76c5d621`; the worktree `state.yaml` is reconciled to `C-ready`. All five deliverables re-confirmed. Composed result is merge-ready and the current phase is already `C-ready`, so recorded merge-ready, awaiting operator approval and held without a transition (a normal review never advances to `D-merge`).
