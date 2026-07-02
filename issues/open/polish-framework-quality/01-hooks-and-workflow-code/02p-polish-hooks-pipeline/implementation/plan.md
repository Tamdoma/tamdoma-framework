# Implementation Plan

Issue root: `issues/open/polish-framework-quality/01-hooks-and-workflow-code/02p-polish-hooks-pipeline/`
Status: implementation synthesis complete; awaiting operator approval to advance to I-ready.

## Inherited Intent Snapshot

Requested change: Polish hooks validation, pretool, posttool, userprompt, scripts, and types folders (~10.5k lines) to `.claude/docs/quality-standards.md` Part I.
Execution outcome sought: identical hook decisions and emissions — every allow/block/warn, every frozen token, every scan verdict byte-for-byte unchanged — with tighter types and measured equal-or-better per-event execution.
Why this implementation matters now: these folders are the event pipeline; pretool/posttool/userprompt/validation hooks fire on every matching tool event in every session.
Constraints and exclusions: the planning `## Decision` (seven points) is settled and binds in full; seed Operator-Locked Decisions 1, 2, 4, 6, 7, 8, 9, 10 (N/A — TS), 11, 16, 20 bind; message tokens, halt codes, gate names, CLI outputs, and cross-leaf export names are frozen.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: operator approves this brief; issue transitions to I-ready; execution runs via implement-issue.

## Implementation Scope

`.claude/hooks/{validation,pretool,posttool,userprompt,scripts,types}/**` only — 37 source files plus the frozen fixtures tree at `.claude/hooks/scripts/fixtures/`. `.claude/hooks/index.ts` is a registered caller and benchmark entry point, never an edit target. `.claude/settings.json` and `package.json` are frozen external callers.

Hotness is classified per file, not per folder: registration in `.claude/settings.json` plus the step-0 importer map decide each file's class (hot / cold / compile-time / unregistered-internal). Two hot-folder files are deliberately unregistered and that absence is test-frozen (`pretool-grep.ts`, `posttool-git-executor.ts`; `.claude/hooks/tests/test-hook-runtime-overhead.ts:183`) — their real invokers are resolved in step 0 before any edit.

One explicit narrow scope exception, approved as part of approving this plan: regenerating `.claude/hooks/checksums.json` via the documented command `bun .claude/hooks/scripts/generate-checksums.ts` (`.claude/hooks/README.md:204`). The file sits at the hooks root, outside the six scoped folders, but it is the generated output of a documented mechanical command, never hand-edited. Regeneration runs at each step exit where hook sources changed so no commit carries a registry contradicting the tree. No verification gate consumes this registry (the only runtime checksum consumer, `.claude/hooks/infrastructure/checksum-utils.ts:13`, resolves the unrelated `.spec/checksums.json`), so this is documentation-integrity maintenance, not gate mechanics.

## Non-Goals

- No decision-logic changes, no new validations, no relaxations; no reopening of settled planning forks.
- No edits outside the six folders beyond the single named checksum-regeneration exception; no hand edits to `checksums.json`.
- No renames of externally imported exports; `types/index.ts` and `types/contracts.ts` are rename-frozen.
- No fixing of existing operator-rule violations embedded in behavior (fail-open exits, silent catches, fallback parsing, YAML misparse, default-export coupling) — deferred-findings ledger only.
- No cross-invocation caching: each hook event spawns a fresh Bun process.
- No moving helper code out of the leaf into `infrastructure/`; importing existing infrastructure helpers into leaf files is allowed, parity-gated.
- No new cross-folder runtime dependencies: a shared helper must not introduce a `pretool/` → `posttool/` import (or the reverse) that no current import justifies.
- No fixture edits unless the owning scanner changes proven-equivalent.

## Deliverables

- Polished TS across the six folders per quality-standards Part I §§2–9, §11 on hot files.
- Parity ledger: one row per changed file (exports before/after, frozen tokens present, targeted tests run, behavior delta = none), written in the same unit of work as the edit.
- Benchmark table: per registered entry point, before/after medians plus headroom against the registered timeout ceiling.
- Deferred-findings ledger with the seven planning-named entries.
- Step-0 artifacts as issue work product: file classification inventory, importer/export map, `tokens.txt` frozen-token inventory, file→targeted-test map, scanner `--json` baseline captures, benchmark harness script.
- Regenerated `checksums.json` at each step exit where hook sources changed.

## Judge Synthesis

Both independent positions and both rebuttal addendums were weighed as if neither belonged to the synthesizer. There was no direction fork: both consultants inherit the planning decision verbatim (six-folder boundary, guardrail-first order, attempt-with-parity-proof-else-defer phrasing, fixture-gated `frontmatter-utils` candidate). Codex's rebuttal adopted Claude's five execution mechanics — timeout headroom, per-file hotness, file→test map, continuous ledgers, issue-work-product benchmark harness — leaving three real forks, all resolved here without an operator call:

1. **Checksum scope** — Claude required step-exit regeneration; Codex flagged `checksums.json` as outside the six-folder boundary and refused to let it enter as an ordinary folder-step edit. Resolved: Codex's authorization framing with Claude's timing — regeneration is a named, explicit scope exception (mechanical documented command only, no hand edits), executed at each step exit, approved when this plan is approved. Verified this pass: no gate reads the hooks-root registry, so deferral would not break gates, but leaving commits with a registry contradicting the tree while claiming parity is worse than the narrow exception (`.claude/hooks/README.md:204`).
2. **`readToolInputPath` home** — Claude pre-named `posttool-core.ts`; Codex required the importer map to pick the lowest-coupling home because the sites cross folders. Resolved for Codex, with a live re-scope: the accessor exists on exactly two lines — `pretool-read.ts:52` and `posttool-read.ts:28` (planning's "four sites" counts the four cast expressions on those two lines). A shared helper for two one-line sites in two different folders would create exactly the pretool→posttool coupling Codex warned about. The item is re-scoped: type each site in place within its own file (typed accessor on the existing tool-input types from `types/index.ts`), no shared cross-folder helper; executes in step 3 (`pretool-read.ts`) and step 4 (`posttool-read.ts`). `drainAndExitAllow` is unaffected — both copies live inside `posttool/` and home in `posttool-core.ts` as both consultants agree.
3. **Commit granularity** — Claude made commit-per-file an acceptance condition in `validation/`; Codex softened it to implementation discipline. Resolved for Codex: the durable acceptance contract is the parity-ledger row per changed file plus targeted verification and frozen-token checks; commit-per-file in `validation/` and per-folder elsewhere is recorded under Rollout Notes as strongly recommended discipline for bisectability, not as an acceptance criterion.

Gate containment (a refinement, not a fork): per-file work runs `hooks:typecheck` plus targeted tests; folder boundaries run `hooks:verify` (which composes typecheck + selftest + parity + library and mojibake checks); the full seven-gate sweep runs once at the end, `hooks:typecheck` first, `framework:verify` last (`package.json`).

## Risks

1. **Accidental policy change.** Several target files intentionally carry fail-open, silent-catch, or fallback behavior the quality rules would normally reject; this leaf preserves them byte-for-byte. Mitigation: preservation clause in every parity note; deferred-findings ledger for violations.
2. **Timeout ceilings are behavior.** Registered commands run under hard 3s/5s/8s ceilings (`.claude/settings.json`); a hook regressing past its ceiling is killed and the event proceeds — a silent allow no gate detects. Mitigation: the benchmark table's headroom-against-ceiling column per entry.
3. **Process-spawn benchmark noise.** Windows process start times are noisy. Mitigation: fixed N=15, medians, same-session interleaved A/B re-runs before believing any regression or claiming any win.
4. **The four YAML-fallback copies may have drifted.** Merging non-identical copies silently changes at least one file's misparse semantics. Mitigation: byte-diff the four copies first; on drift, defer with that diff as evidence.
5. **`validation/` last concentrates the widest blast radius at the point of most accumulated change.** Mitigation: per-file ritual (typecheck + targeted tests before each unit lands) and the recommended commit-per-file discipline keeping the bisect window at one file.
6. **Wrong targeted test = false confidence.** The `hooks:selftest` chain is ~70 test files (`package.json`). Mitigation: the file→targeted-test map is a step-0 reviewed deliverable, not guessed per file.
7. **Unregistered hot-folder files.** `pretool-grep.ts` and `posttool-git-executor.ts` have no settings matcher and a test freezing that fact. Mitigation: step-0 invoker resolution before any edit; excluded from the registered-entry benchmark set.
8. **Parser consolidation.** `readStateContext`'s regex field extraction vs `frontmatter-utils`' `js-yaml` parsing differ on malformed and quoted frontmatter. Mitigation: fixture gate (malformed / missing / ordinary state frontmatter) before adoption; the single-read lever proceeds regardless of parser (`.claude/hooks/posttool/posttool-task.ts:118`).

## Ordered Execution Structure

Per-file ritual, constant across steps 1–5: read the file fully → record pre-note (exports, frozen tokens, external importers) → edit for §§2–9 plus §11 where hot → `hooks:typecheck` → targeted tests from the file→test map → file-scoped frozen-token grep → parity-ledger row. Folder boundaries run `hooks:verify`; each step exits with `checksums.json` regeneration when hook sources changed.

**Step 0 — inventory, freeze, baselines (Workstream A).**
Enumerate the 37 files plus `scripts/fixtures/`; classify each file by registration plus importer map; resolve the real invokers of `pretool-grep.ts` and `posttool-git-executor.ts`. Build the importer/export map with scoped `rg -n "export |require\("`; mark externally imported names rename-frozen. Write `tokens.txt` (the planning frozen-token inventory verbatim: `[tamdoma][BLOCK][…]` family, `HALT: MISSING_INPUT:`, `PARALLEL_EXECUTION_MANDATE_VIOLATION`, user control tokens, verification gate IDs, scanner error kinds, CLI usage strings, JSON report keys, exit codes); capture the baseline `git grep -nF -f tokens.txt`. Capture `skills:scan --json` and `sections:scan --json`. Run the seven gates green at baseline. Build the file→targeted-test map from the `hooks:selftest` chain. Write the benchmark harness as issue work product (never framework code): spawn each of the nine registered commands as a real `bun <entry>` process, payload shapes lifted from `test-hook-runtime-overhead.ts`, N=15 runs, per-entry medians plus headroom against the 3s/5s/8s ceilings; record the baseline table.

**Step 1 — `types/`.** Annotation and `import type` hygiene only; zero renames. Permitted diff shapes: added annotations, `import type` conversions, comment conformance.

**Step 2 — `scripts/`.** Full parity-workflow rehearsal on cold files: CLI usage strings, exit codes, JSON field names, human markers, elapsed-time warning behavior byte-identical; fixtures untouched; scanner `--json` re-capture diffed empty against baseline after any scanner edit.

**Step 3 — `pretool/` + `userprompt/`.** Replace `any` with existing hook protocol types from `types/index.ts`; frozen control-token regexes untouched; `pretool-grep.ts` handled per its step-0 classification. Type the `pretool-read.ts:52` tool-input accessor in place (no cross-folder helper).

**Step 4 — `posttool/`.** `drainAndExitAllow` homed in `posttool-core.ts` (both copies are posttool-local; the in-folder shared module already covers "shared posttool helper" — no new file, no new placement). Struct-param `emitBlueprintGitSignals`; module-const regex hoisting in `posttool-core.ts`; type the `posttool-read.ts:28` accessor in place. `frontmatter-utils` adoption in `readStateContext` only if the malformed/missing/ordinary-frontmatter fixture set proves byte-identical observable results — otherwise the single-read lever still applies with the hand-rolled parser kept as-is.

**Step 5 — `validation/`, file-by-file.** Sub-order: pure helper modules first (`freshness-predicates.ts`, `skill-naming.ts`), then validators smallest-to-largest, the four YAML-fallback files consecutively, `validate-handoff-schema.ts` last with the no-split default (split only on import-churn evidence). YAML dedup mechanics: byte-diff the four fallback copies first — defer on drift with the diff as evidence; if identical, create the in-leaf helper (precedent: `validation/` already hosts pure non-validator helpers) with misparse-preserving fixtures (arrays, nested objects) run before and after. `escapeRegex`: export from `validate-spec-path.ts`, import in `validate-orchestrator-work.ts`; the new export recorded in the parity ledger as additive. `loadKnownAgents` lazy-init (memoized accessor replacing the import-time call at `validate-spec-path.ts:106`), dropped if any test depends on import-time failure surfacing. Single `state.md` read threaded through the parallel-execution path (`validate-parallel-execution.ts:99`).

**Step 6 — re-measurement.** Re-run the benchmark harness: equal-or-better medians per entry required, headroom column populated, `test-hook-runtime-overhead.ts` green.

**Step 7 — final sweep and artifacts.** Seven gates in the decided order (`hooks:typecheck` first, `framework:verify` last); frozen-token grep-diff empty; scanner `--json` captures match; parity ledger complete; deferred-findings ledger written (`index.ts:48` / `index.ts:245`, unlogged null state-machine load, tool-registry silent fallback, YAML misparse correction, default-export coupling, skill-prefix multi-site list, cross-leaf `escapeRegex` triple); final `checksums.json` regeneration.

## Review Addendum

QA reviewer pass, 2026-07-02. Verified against the actual diff (891b9455..HEAD, 33 source files + `checksums.json`) and the artifacts, not the ledger's word: eight changed files spot-read in full diff (skill-naming, validate-batch, validate-state-transition, posttool-task, validate-parallel-execution, validate-spec-path, posttool-core, pretool-read/posttool-read), including confirmation that the collapsed `resolveTaskPhase` branches were byte-identical in the pre-image, that the removed skill-naming prefix branch was provably unreachable (regex alternation equals `VALID_PREFIXES`), and that `KNOWN_AGENTS` has zero importers repo-wide after removal. Re-ran `hooks:typecheck` (clean), `hooks:parity` (32/32 after removing the gitignored stale `.spec/orchestrator/state.md` test residue), `test-hook-runtime-overhead.ts` (7/7), three targeted suites (parallel-execution-mandate 11/11, checkpoint-gate-integration 15/15, workspace-state-scoping 15/15), scanner `--json` re-captures (byte-match modulo `elapsed_ms` and the command-echo line), the normalized frozen-token grep (54/54 lines identical modulo line-number shifts), checksum regeneration (only `_generated` timestamp moves), the fixtures diff (empty), and the cross-folder import grep (clean). Deferral evidence is item-specific and genuine (four drifted YAML fallback parsers documented; frontmatter fixture gate shows quoted/malformed divergence; drainAndExitAllow homing frozen by test assertions). Repair follow-up synced the stale `dev-build-astro` legacy injection snapshot to the live library text and re-ran `hooks:verify` green. No behavior deltas, overscope, or missed files found; merge-ready from this reviewer's perspective.

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent re-check of the Codex-review repairs (repair commit 49cc4b0a on top of the previously reviewed bcc17aef): the worktree `implementation/artifacts/` bundle matches the control-root bundle by file list and SHA-256 (22 files); the repaired `dev-build-astro` legacy snapshot matches the live library text (`csp-security-guide.md:157`) and `context-loading-coverage.md` adds only the already-live `cast-draft-changelog` row; `test-library-injection.ts` 17/17, `hooks:verify` exit 0 (parity 32/32) from a clean `.spec` state, and `framework:verify` exit 0 all re-run fresh in the worktree. Composed over both present-and-clean reviewer subsections: merge-ready; phase held at C-ready. The original independent pass over the 33-source-file diff (scope, gates, riskiest-deletion proofs, cross-folder import check) stands with no findings.

#### Fix Checklist

None — no required fixes.

Residual risk, not findings against this leaf: hook test suites remain sensitive to untracked `.spec` test residue — a run of `hooks:verify`/`framework:verify` can leave residue that fails a later run (`hooks:parity` cases, `test-pbn-resume-force-reset.ts`) until the untracked `.spec` files are cleared; both gates exit 0 from a clean state, and the isolation gap is ledgered for the polish-hooks-tests leaf. The repair commit's two files sit outside the six-folder scope but are fixture/generated syncs required by the plan's own seven-gate contract and are documented in the Addendum Log.

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check found no remaining required fixes. The active worktree artifact bundle matches the control-root bundle by file list and SHA-256, the repaired `dev-build-astro` legacy snapshot matches live library text, and fresh verification passed (`test-library-injection.ts`, `hooks:parity`, `hooks:verify`, `framework:verify`, lifecycle audit, and diff hygiene).

#### Fix Checklist

None - no required fixes.

## Regression Checklist

- [x] Seven gates exit 0: `hooks:typecheck`, `hooks:verify`, `hooks:selftest` via `hooks:verify`, `hooks:parity` via `hooks:verify`, `skills:scan`, `sections:scan`, and `framework:verify`.
- [x] Frozen-token grep-diff empty against the step-0 `tokens.txt` baseline.
- [x] Scanner `--json` outputs byte-match the step-0 captures.
- [x] `test-hook-runtime-overhead.ts` green before and after; non-registration assertions for `pretool-grep.ts` / `posttool-git-executor.ts` untouched.
- [x] Benchmark table covers all nine registered entries: before/after medians equal or better, headroom against each 3s/5s/8s ceiling recorded, no entry's headroom reduced past its ceiling.
- [x] Parity ledger has one row per changed file; every named work item (four dedups, three levers) either merged with parity proof or deferred with item-specific evidence.
- [x] Fixture tree under `scripts/fixtures/` byte-identical unless an owning-scanner change was proven equivalent.
- [x] No new cross-folder imports between `pretool/` and `posttool/`; no exports removed or renamed on externally imported names.
- [x] `checksums.json` regenerated and consistent with the final tree.
- [x] Deferred-findings ledger contains the seven planning-named entries.

## Rollout Notes

No deployment surface: hooks run locally per event from the working tree. The rollout risk is bisectability, addressed by recommended (not acceptance-gated) commit discipline: commit-per-file in `validation/` — twenty files on the Write/Edit hot path, where a folder-sized commit makes any regression a twenty-file bisect — and per-folder elsewhere, with each parity-ledger row landing in the same unit of work as its edit rather than reconstructed at closure. If a regression surfaces after landing, the parity ledger plus per-file commits localize the offending change without reverting the leaf.

## Done Means

The six folders conform to quality-standards Part I or carry recorded justifications; all seven gates are green; per-event overhead is measured equal-or-better with recorded headroom per registered entry point; hook behavior, frozen tokens, and scanner outputs are unchanged byte-for-byte; the parity, benchmark, and deferred-findings artifacts are complete and present in the active worktree; `checksums.json` matches the final tree.

## Grounding Anchors

- `.claude/docs/quality-standards.md`
- `.claude/settings.json`
- `package.json`
- `.claude/hooks/README.md`
- `.claude/hooks/tests/test-hook-runtime-overhead.ts`
- `.claude/hooks/scripts/generate-checksums.ts`
- `.claude/hooks/infrastructure/checksum-utils.ts`
- `.claude/hooks/infrastructure/frontmatter-utils.ts`
- `.claude/hooks/pretool/pretool-read.ts`
- `.claude/hooks/posttool/posttool-read.ts`
- `.claude/hooks/posttool/posttool-task.ts`

## Doc/Code Tensions

- Planning Decision point 2 names "one typed `readToolInputPath` replacing the four `(toolInput as any)` accessor sites"; the live tree has the accessor on exactly two lines — `pretool-read.ts:52` and `posttool-read.ts:28` — with four cast expressions across them, and the two lines sit in different folders. Resolved: the work item is re-scoped to per-site in-place typing with no shared cross-folder helper, preserving the item's intent (eliminate the untyped accessor) without introducing a pretool→posttool runtime dependency no current import justifies. Confirmed by scoped grep during the implementation synthesis pass (2026-07-02).
- `checksums.json` (hooks root) is documented as required post-edit maintenance (`.claude/hooks/README.md:204`) but lies outside the leaf's six-folder scope glob. Resolved: explicit narrow scope exception for the documented mechanical regeneration command only. Confirmed this pass that no verification gate reads the hooks-root registry — `checksum-utils.ts:13` resolves `.spec/checksums.json`, a different registry — so the exception is documentation-integrity, not gate mechanics (2026-07-02).

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: both independent positions and both rebuttal addendums merged; three forks resolved (checksum scope → explicit exception with step-exit timing; `readToolInputPath` → per-site typing after live re-scope to two cross-folder lines; commit granularity → recommended discipline, ledger row as the acceptance contract); no operator fork remains (2026-07-02).
- QA reviewer pass completed (2026-07-02): no findings; parity, tokens, scanners, fixtures, benchmarks, and checksum registry all verified against the diff; later repair synced the stale legacy injection snapshot and cleared the seven-gates item.
- check-issue review by Claude, Checker LLM Claude Fable 5 (2026-07-02): no findings; gates re-run fresh in the worktree (typecheck clean, parity 32/32, runtime-overhead 7/7), risky deletions independently re-proven, cross-folder import check clean; this subsection is clean/merge-ready. During this pass a concurrent peer review transitioned the leaf C-ready -> C-fix in the control-root state.yaml (07:47:56) with no `### Review - Codex` subsection present yet; phase held at the freshly read C-fix (no transition applied — composing over only the present clean subsection would erase the peer's in-flight verdict). Recompute composition once the peer's findings land. Worktree plan.md copy synced to control-root content.
- 2026-07-02: Review - Codex (GPT-5 Codex session) found required-fix items for active-worktree artifact drift and the still-unresolved seven-gate contract item; issue remains C-fix.
- 2026-07-02: Repair pass for Codex review findings synced the full `implementation/artifacts/` proof bundle into the active worktree, verified file-list and SHA-256 parity with the control-root bundle, synced the stale `dev-build-astro` legacy injection snapshot to the live library text, and re-ran `hooks:verify` plus `framework:verify` green.
- 2026-07-02: Mandatory QA repair review re-ran `test-library-injection.ts`, `hooks:verify`, `framework:verify`, lifecycle audit, artifact SHA-256 parity, and diff hygiene. No required findings; the generated context-loading coverage refresh is recorded as verification output.
- 2026-07-02: Review - Codex (GPT-5 Codex session) re-checked the repaired worktree at C-ready. No findings; active-worktree proof artifacts match the control-root bundle by file list and SHA-256, `test-library-injection.ts` passed 17/17, `hooks:parity` passed 32/32, `hooks:verify` passed, `framework:verify` passed, lifecycle audit passed, and issue-folder naming stayed single-root in main and the worktree. Merge-ready, awaiting operator approval.
- 2026-07-02: check-issue re-check by Claude, Checker LLM Claude Fable 5: independently verified both Codex repair items (artifact bundle SHA-256 parity, 22 files; `dev-build-astro` snapshot matches live library text; `test-library-injection.ts` 17/17; `hooks:verify` exit 0 with parity 32/32 from a clean `.spec` state; `framework:verify` exit 0). One `framework:verify` run failed on `test-pbn-resume-force-reset.ts` due to leftover untracked `.spec` residue and passed on re-run from settled state — same test-isolation family already ledgered for polish-hooks-tests, not a leaf regression (leaf diff touches no pbn/satellite/resume surface). Composition over both present-and-clean subsections: merge-ready, awaiting operator approval; phase held at C-ready (no transition). Control-root plan copy synced to this worktree content; the peer's re-check edits landed in the worktree copy first and were preserved.
