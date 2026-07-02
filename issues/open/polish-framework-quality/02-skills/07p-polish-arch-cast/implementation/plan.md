# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/`
Status: executed; Claude review fix applied.

## Inherited Intent Snapshot

Requested change: Polish arch-* and cast-* skills (~18k lines) to quality-standards Parts I–II.
Execution outcome sought: identical outputs, gates, and HALT behavior — the five verification families exit 0 after edits, frozen tokens unchanged, prose and code tighter.
Why this implementation matters now: architecture skills define every project's structure and cast-pbn-status-report renders the operator's network dashboard; both predate the standard, and planning has resolved every fork so execution is the remaining step.
Constraints and exclusions: seed Operator-Locked Decisions bind in full; test assertions byte-frozen (Decision 3); behavior defects LOG-ONLY (Decision 16); JS→TS only with substantial restructuring (Decision 10); no gate-registration, HALT-code, or deliverable-schema changes; no shared-library (`_shared`) or cross-skill edits (leaf 05); fixture corpora untouched.
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this synthesis.

## Implementation Scope

All eight skill folders — `arch-create-analytics-config`, `arch-create-ia`, `arch-create-wireframe`, `arch-design-landing-wireframe`, `arch-define-entity`, `arch-discover-page-schema`, `arch-randomize-pbn-anatomy`, `cast-pbn-status-report` — prose and scripts, excluding fixture corpora and test-file assertions. Work executes in the managed issue worktree; consult artifacts and this plan's evidence artifacts stay in the control-root issue root.

The leaf is two kinds of work sharing one issue: agent-Markdown cleanup across the prose-heavy `arch-*` skills, and deterministic script cleanup across contract-bearing gate and renderer code. Execution is ordered by contract risk, not by file order or line count.

## Non-Goals

- No behavior fixes: the LOG-ONLY inventory (`isRealString` brace heuristic in `verify-analytics-apply.js`; non-Error swallow in cast `scripts/preflight.ts`; shared-constants gap if the conditional attempt defers; rejected `readJson<T>` dedup) is recorded, not repaired.
- No frontmatter value edits except meaning-preserving `description` (40–80 words).
- No cross-skill `BLOCKING PREREQUISITE` canonicalization or `_shared` edits (leaf 05 owns those); within-file dedup only.
- No unmeasured performance claims (quality-standards Part III).
- No JS→TS conversion of `verify-analytics-apply.js`: the gate is CJS with a direct `--self-test` interface and nothing forces restructuring; polish is comments/format only with the justification recorded.

## Deliverables

- Polished prose and scripts across the eight skills with a parity note per changed file.
- `implementation/freeze-map.md` under this issue root: the Workstream A frozen-token map, a subordinate evidence artifact linked from this plan — this plan stays the execution contract.
- Deferred-findings list and no-conversion justification recorded in this plan's Review Addendum at closeout.
- Index-row updates only where a skill's purpose line changed.

## Risks

- **Prose-contract regression (top risk).** A Part II rewording inside a marked span flips a fixture with zero script edits: wireframe traceability fixtures assert halt-code prose the skill instructs agents to emit, and the cast harness asserts section IDs, state vocabularies, partial-render markers, template fragments, and version constants against rendered output (`.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`, `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`). Mitigation is structural: spans marked in the freeze map before any edit, targeted runner paired with the edit, prose-contract files last.
- **Scanner heading fix inverted.** `scan-skill-shape.ts` requires the exact `## Subroutines` H2 catalog; deleting it instead of the `### Subroutines` duplicate breaks the scan (`.claude/hooks/scripts/scan-skill-shape.ts`). Mitigation: standalone commit proven with `bun run skills:scan`.
- **Verification-command substitution.** `test:analytics-id-gate` runs `dev-build-astro`'s script, not this leaf's analytics gate; the analytics self-test and the randomize acceptance test have no package alias and must be invoked directly (`package.json`). Exact commands are fixed in Step 0.
- **Ajv hoist behavioral drift.** Hoisting per-call `Ajv2020` construction to module scope changes instance lifetime; it is not automatically behavior-neutral because it looks like cleanup (`.claude/skills/cast-pbn-status-report/scripts/preflight.ts`). Mitigation: own commit, full cast harness, first sign of behavioral ambiguity defers the candidate.
- **Freeze-map incompleteness.** The targeted-rerun tier keys off the map; a missed token gets no targeted rerun. Mitigation: derive map entries by grepping the harness assertion sources for literal strings, not by reading prose; the closeout grep-diff is the backstop.
- **Baseline drift.** If main moves under the worktree mid-leaf, the closeout rerun happens after a rebase/sync, not against a stale base.

## Ordered Execution Structure

Steps run in order in the managed issue worktree. Leaf 01 (`polish-hooks-infrastructure`) is already merged into main, so the fresh Step-0 baseline captures the post-leaf-01 state by construction; the old "re-run if leaf 01 lands first" clause is retired.

**Step 0 — worktree + fresh baseline.** Branch the issue worktree. Run all five verification families fresh, exactly as named:
`bun run test:cast-pbn-status-report`; `bun run test:section-traceability`; `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test`; `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`; `bun run skills:scan`. Record exit codes. Any red is a hard stop: record `Status: Blocked`, `Blocked by: <failing command>`, `Unblocks when: baseline green` in this plan and do not proceed — a pre-existing red makes post-edit acceptance unattributable.

**Step 1 — freeze map, committed before any polish edit.** Write `implementation/freeze-map.md`: gate ids (`analytics-apply-output`), HALT codes, return blocks, subroutine ids, schema versions, section ids, state vocabularies, output path patterns, template fragments, the current `resolveRepoPathField` import signatures (drift detector if main moves again), and the prose-is-contract spans as first-class entries with file:line ranges (wireframe traceability halt-code prose in `subroutines/finalize/section-traceability.md`; cast section-ID/state-vocab/partial-render/version strings asserted by `test/run-fixtures.ts`). Derive entries by grepping the runners, scanner, and gate for the literals they match.

**Step 2 — prose lane, low-risk half.** `arch-discover-page-schema` (schema-template contract language, site-type purity, `$ref` markers intact) and `arch-define-entity`; then `arch-create-ia` (decision-criteria sharpening for ambiguous-case detection) and `arch-create-analytics-config` (`---` separator removal; resolver-prose dedup only per grep evidence gathered in this step, only within files or via existing anchors). Frontmatter values stable except meaning-preserving `description` edits.

**Step 3 — prose lane, landing-wireframe trim.** Replace the `arch-design-landing-wireframe/SKILL.md:219–296` restatements with pointers to `section-library.md`/`conversion-patterns.md`; tighten the display-only progress-tracking block.

**Step 4 — script lane, cast first under the strongest harness.** Order within: cast `lib/` modules → cast render/gather/preflight scripts. The two Part I candidates — the `Ajv2020` singleton hoist in `scripts/preflight.ts` and catch narrowing — are planned attempts, not optional extras: each gets its own commit proven by a full `bun run test:cast-pbn-status-report` run, and the first sign of behavioral ambiguity auto-defers the candidate as a recorded finding with no retry loop; a candidate may end as done or deferred-with-reason, never silently skipped. The recognized-malformed-artifact partial-render branch in `gather-network-state.ts` is behavior-frozen. Then the generator scripts (`generate-persona.ts`, `generate-sitemap.ts`) against the randomize acceptance test; then `verify-analytics-apply.js` comments/format only with the no-conversion justification; then fixture-runner and test files comment/format only (assertions byte-frozen). Shared-constants rule, mechanical: a renderer-side constants module is attempted only if the diff shows `test/run-fixtures.ts` byte-untouched and the harness proves byte-identical output; the first failure of either condition auto-defers it as a structural finding.

**Step 5 — prose-contract pass, last.** `arch-create-wireframe`: remove the duplicate `### Subroutines` table, preserve the `## Subroutines` H2 catalog byte-compatible, standalone commit proven with `bun run skills:scan`. Then `cast-pbn-status-report` prose. The emphasis-marker one-term pass runs here set-wide, checked against the freeze map so literal tokens matched by fixtures or scanners survive. Every edit inside a marked span triggers its targeted runner before commit.

**Step 6 — closeout.** Full five-family rerun (after rebase/sync if main moved), all green; frozen-token grep-diff against the Step-1 map empty; parity note per changed file; deferred-findings list and the no-conversion justification written into this plan's Review Addendum; index rows updated only where purposes changed; descriptions verified 40–80 words.

**Binding rerun invariant (all steps).** Every change touching a frozen literal, a scanner-sensitive heading, or a marked prose-contract span is paired in the same commit with the targeted runner that proves it; classification comes from the freeze map, not implementer judgment. Mapping: wireframe prose/scripts → `test:section-traceability` + `skills:scan`; anything in cast → `test:cast-pbn-status-report`; the analytics gate file → the direct `--self-test`; generator scripts → the randomize acceptance test; any SKILL.md heading/table structure edit → `skills:scan`.

**Commit granularity (default policy).** One commit per skill per lane; each Part I candidate and the scanner-sensitive heading fix in standalone commits so a red runner bisects to one change. The rerun invariant above is the binding rule; granularity serves it.

## Review Addendum

### Closeout evidence (Step 6)

- Worktree branch `worktree-polish-arch-cast`, 13 polish commits, rebased onto main `e20dd8b1` (main's movement since the `6d5676af` base was issues-artifacts only — zero code drift, `resolveRepoPathField` signatures unchanged per freeze-map §6).
- Post-rebase rerun, all green: `test:cast-pbn-status-report` → 0; `test:section-traceability` → 0; analytics `--self-test` → 0; randomize acceptance → 0; `skills:scan` → 0 (`compliant=67 failures=0 regressions=0`); supplemental persona suite `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts` → 15 pass / 0 fail.
- Frozen-token grep-diff vs the Step-1 map: empty except one count delta for the substring `## Subroutines` (72 → 71), which is exactly the planned `### Subroutines` H3 duplicate removal in `arch-create-wireframe/SKILL.md`; the canonical H2 catalog survives byte-compatible (only `-` lines in its file diff).
- Descriptions all within 40–80 words: analytics 65, create-ia 44, create-wireframe 60, landing-wireframe 45, define-entity 46, discover-page-schema 44, randomize 52, cast 50.
- Index rows: no files added/renamed/removed and no skill purpose changed → no `reference-index.md` row updates owed.
- `bunx tsc --noEmit -p tsconfig.skills.json`: baseline had 4 pre-existing errors, all in frozen test files; post-edit set is a strict subset (the 3 `generate-persona.ts` errors were eliminated by the boundary-narrowing polish; the 2 frozen-test-file TS2769s remain).

### Parity notes per changed file

Step 2 (commits `6951d360`, `cd4731ff`, `dd009c0b`, `dae9535e` — hashes pre-rebase; content identical post-rebase):

- `arch-discover-page-schema/process.md` — dropped expired plan-era conditional (define-entity digest fact now current); no instruction changed.
- `arch-discover-page-schema/fabrication.md` — "This PR" → "This skill", heading case; rules and pool filenames byte-identical.
- `arch-define-entity/kit/quickref.md` — undefined "Tier 1/2" vocabulary replaced with descriptive heading; both commands byte-identical.
- `arch-create-ia/SKILL.md` — description 38→44 words (below floor before); two `etc.` removals; pageType literals unchanged.
- `arch-create-ia/subroutines/detection/business-scope.md` — ambiguous-case list rewritten to explicit ask-the-user poles; same four cases, same resolution path, same state constants.
- `arch-create-analytics-config/kit/contracts.md` + 15 subroutine files — decorative `---` separator removal only (106 instances); frontmatter delimiters and in-fence `---` preserved; freeze-map §8 spans byte-identical.
- `arch-create-analytics-config/kit/quickref.md` — one `etc.` removal.
- `arch-create-analytics-config/subroutines/api/workspace-resolver.md` — deleted "Workspace Selection Priority" section duplicating Step 2 pseudocode verbatim-in-logic (grep evidence in agent report; no cross-file dup existed).

Step 3 (commit `84e926c3`):

- `arch-design-landing-wireframe/SKILL.md` — 498→430 lines; restatements replaced with pointers into the skill's own `subroutines/` and `libraries/` files after verifying each target carries the content (line refs recorded); constraints the libraries lack kept inline; progress block compressed (display-only, zero grep consumers); frozen blocks and step headings byte-identical.

Step 4 (commits `b9bbb771`, `d07492ce`, `8bd2dd31`, `a5a610ff`):

- `cast .../lib/hash.ts` — why-comment on unavoidable cast; comment-only.
- `cast .../lib/state-types.ts` — `readFileSync` moved out of `try` (its errors are never `SyntaxError`; rethrow path identical).
- `cast .../post-render.ts` — filter+`as string` → map-then-filter; same tag set, order, join output.
- `cast .../atomic-write.ts` — redundant `'code' in` guard dropped; `.code` on a plain Error is `undefined`, failing both comparisons as before.
- `cast .../render-site-table.ts` — parameter typed by lifecycle union; type-only, Bun strips types.
- `arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts` — `node:` import specifiers; orphan-parent filter+cast → null-skip loop with identical iteration order and throw conditions; `resolveRepoPathField` import line byte-identical; zero `jaccard-threshold.fixture` occurrences in production source.
- `arch-define-entity/scripts/generate-persona.ts` — `String()` coercion moved from call sites into the type predicates (`unknown` params); one compile-time-only `as object` removed; proven by the suite's byte-identical rerun test and 30-fixture digest-pinned regression matrix.

Step 5 (commits `e2b43d03`, `41597bd2`, `1b87f5f4`, `b51d08b0`):

- `arch-create-wireframe/SKILL.md` — H3 `### Subroutines` duplicate removed (no unique information; every row covered by the H2 catalog + Step 3 list); H2 catalog, BLOCKING PREREQUISITE note, and partitions line byte-identical; plus one double-blank-line collapse.
- `arch-create-wireframe/kit/process-wireframing.md` — missing article; HALT lines and `## Sections` byte-untouched.
- `arch-create-wireframe/subroutines/research/page-section-intelligence.md` — expiring "new" ×2, changelog parenthetical → current state, passive → imperative; no runner matches research prose.
- `cast-pbn-status-report/kit/quickref.md` — plan-era "Leaf 14" identifier dropped inside the §8 span; paired with a green cast harness; HALT literals byte-identical.
- Emphasis pass (16 files across analytics, create-ia, create-wireframe, landing-wireframe) — ALL-CAPS/bold mandate density reduced to plain imperatives (~70→5 markers kept where earned); constraint text preserved; `BLOCKING PREREQUISITE` lines, HALT codes, gate/decision vocabulary, and status literals untouched; scan + section-traceability + analytics self-test green.

### Deferred findings (LOG-ONLY, recorded not repaired)

1. `isRealString` brace heuristic — `verify-analytics-apply.js:55` (`!value.includes('{')`).
2. Non-Error swallow in cast preflight — `preflight.ts:27–30` (error context discarded on the `instanceof Error` path).
3. `readJson<T>` dedup across cast scripts — rejected in planning; not created.
4. `isRecognizedMalformity` predicate repeated at `gather-network-state.ts:119` and `:216` — both occurrences inside the behavior-frozen partial-render branches; structural finding.
5. Ajv2020 singleton hoist — DEFERRED pre-edit: both foundation schemas carry `$id`, and a module-scope singleton throws on second `compile` of a same-`$id` schema (~29 compiles per harness process); avoiding that requires validator caching, i.e. new behavior. First-ambiguity-defers rule applied; `preflight.ts` byte-untouched.
6. Catch narrowing — DEFERRED: catch variables are already `unknown` under `strict`, both sites already narrow via `instanceof`; the only remaining target is the LOG-ONLY defect zone itself.
7. Shared-constants module — DEFERRED by judgment: extracting section-id literals relocates every freeze-map-pinned producer line, guaranteeing a non-empty closeout grep-diff for a five-literal dedup with no behavior benefit; `test/run-fixtures.ts` byte-untouched regardless.
8. Dead guard in `generate-persona.ts` `composeVoiceSeed` — `bannedTransitions` is pre-filtered against `signatureSet`, so the `transition_intersection_nonempty` halt (~:481–484) is provably unreachable; its halt code is contract prose in `arch-define-entity/kit/quickref.md:57`, so removal needs its own prose-touching change.
9. Pre-existing TS2769 in frozen `generate-persona.test.ts:171–172` — fixing requires non-comment edits to a frozen test file.
10. `arch-discover-page-schema/process.md` — step 4 halts `MISSING_INPUT` but the Structured Errors list omits it; adding it would extend a documented error enum.
11. Plan-era identifiers "Leaf 9"/"Leaf 10" retained in `arch-define-entity/kit/quickref.md` — repo-wide vocabulary, cross-skill rename out of scope.
12. `arch-create-ia` Subroutines catalog purpose cells carry mid-word truncations — scanner-parsed table, frozen; same artifact in `arch-create-wireframe`'s catalog.
13. `clarity-config.md` states the Clarity consent-gating rule twice within one file — future within-file dedup candidate.
14. CC2.x return-format block repeated near-verbatim across skills with caps emphasis — cross-skill canonicalization belongs to leaf 05 alongside `BLOCKING PREREQUISITE`.
15. `arch-design-landing-wireframe` `## Input` section restates the frontmatter inputs manifest — cross-shape duplication common to many skills; set-wide decision deferred.

### No-conversion justification

`verify-analytics-apply.js` stays JavaScript: the gate is CJS with a direct `--self-test` interface and nothing forces restructuring (Decision 10). Comment/format review found nothing worth changing — the header docblock already states pass/fail conditions precisely, and annotating the `isRealString` heuristic would document inferred intent on a LOG-ONLY defect.

### Review - Codex

- Last review date: 2026-07-02
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No required fixes remain. The implementation matches the contract, closeout evidence is recorded in this plan, and the five verification families pass on the worktree.

#### Fix Checklist

- [x] No required fixes from Codex review.

#### Verification Run By Codex

- `bun run test:cast-pbn-status-report` exited 0.
- `bun run test:section-traceability` exited 0.
- `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test` exited 0.
- `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts` exited 0.
- `bun run skills:scan` exited 0.

### Review - Claude

- Last review date: 2026-07-02
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Implementation meets the execution contract — all six suites re-run green independently, frozen surfaces byte-untouched, all seven script changes verified behavior-preserving, pointer targets carry the pointed-to content, zero files changed outside the eight skill folders. The confirmed documentation inaccuracy in the closeout evidence is corrected.

#### Fix Checklist

- [x] Correct the Step 2 analytics parity note counts (`### Parity notes per changed file`): the actual diff is 15 subroutine files and 106 removed `---` separator lines, not "16 subroutine files" / "116 instances" (verified: `git diff e20dd8b1...HEAD --name-only -- .claude/skills/arch-create-analytics-config/subroutines/` = 15 files; PowerShell `Select-String -Pattern '^----$'` on the analytics folder diff = 106).

Informational, no fix required: RFC-2119 keyword downcasing (MUST→must) in contracts-style files is in-contract under the authorized emphasis pass and no runner greps casing; freeze-map §8 line numbers have drifted from current files after the separator removals (content preserved) — re-derive line references before any future reuse of the map.

#### Verification Run By Claude

- `bun run test:cast-pbn-status-report` exited 0.
- `bun run test:section-traceability` exited 0.
- `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test` exited 0.
- `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts` exited 0.
- `bun run skills:scan` exited 0 (`compliant=67 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`).
- `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts` — 15 pass / 0 fail.
- Frozen surfaces byte-untouched vs merge base `e20dd8b1`: `preflight.ts`, `gather-network-state.ts`, `verify-analytics-apply.js`, all `test/` and fixture directories (empty diffs).
- Descriptions re-counted at 65/44/60/45/46/44/52/50 words, all within 40–80.

## Regression Checklist

- [x] Step 0: worktree branched; five families baselined fresh with exact commands; any red recorded as Blocked and execution halted. (QA: worktree exists with 13 commits on `e20dd8b1`; QA independently re-ran all five families on current main — all exit 0, so baseline greenness is confirmed; freeze-map commit `2dccfe29` at 11:35 predates the first polish commit.)
- [x] Step 1: `implementation/freeze-map.md` written (tokens + prose-contract spans with file:line ranges + `resolveRepoPathField` signatures) and committed before any polish edit. (QA: map cross-checked against runner sources; committed before polish commits.)
- [x] Step 2: discover-page-schema, define-entity → create-ia, create-analytics-config; grep evidence gathered before any dedup; frontmatter stable except descriptions. (QA: diffs inspected; workspace-resolver removed section's rules verified retained in the Step 2 pseudocode; only `description` frontmatter changed across all SKILL.md diffs.)
- [x] Step 3: landing-wireframe restatement trim with pointer replacements. (QA: pointer targets exist and carry the pointed-to content; note the pointers also reference `subroutines/` files beyond the two libraries the plan named — disclosed in the parity note.)
- [x] Step 4: cast lib/ → cast scripts; both Part I candidates attempted in standalone harness-proven commits or deferred with reason; partial-render branch untouched; generators vs randomize acceptance test; `verify-analytics-apply.js` comments-only + justification; fixture-runner/test files comment-only; shared-constants conditional attempt with auto-defer. (QA: all cast/generator diffs reviewed line-by-line, behavior-preserving; `preflight.ts`, `gather-network-state.ts`, `verify-analytics-apply.js`, and all test/fixture files byte-untouched; both Part I candidates and shared-constants deferred with recorded reasons.)
- [x] Step 5: wireframe heading fix standalone commit + `skills:scan`; cast prose; emphasis-marker pass vs freeze map; targeted runner per marked-span edit. (QA: `54e89fd7` standalone, H2 catalog intact with only `-` lines in the SKILL.md diff, H3 duplicate gone; 10+ emphasis-pass files sampled — decoration removed, constraint text preserved.)
- [x] Step 6: five families green post-edit; frozen-token grep-diff empty; parity notes per changed file; deferred findings + no-conversion justification in Review Addendum; index rows and description lengths verified. (QA rerun 2026-07-02, all exit 0: cast=0, section-traceability=0, analytics self-test=0, randomize acceptance=0, skills:scan=0 [compliant=67 failures=0], persona suite 15 pass/0 fail; independent 26-token grep count diff main vs HEAD empty except the declared `### Subroutines` removal; description word counts independently reproduced: 65/44/60/45/46/44/52/50.)

## Rollout Notes

No runtime rollout: all changes are repo-internal skill prose and scripts guarded by the five verification families. The merge follows the series' standard worktree merge flow. If the closeout rerun happens after a rebase, re-run the full set post-rebase before merge. Residue: `implementation/freeze-map.md` remains in the issue root as durable evidence.

## Done Means

All eight skills conform to quality-standards Parts I–II or carry recorded justifications, the five verification families exit 0 on the final worktree state, frozen tokens are demonstrably unchanged, and deliverable/HALT behavior is byte-for-byte preserved.

## Grounding Anchors

- `package.json`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/skills/cast-pbn-status-report/scripts/` (12 scripts + 7 lib/ modules, harness at `test/run-fixtures.ts`)
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`
- `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/docs/quality-standards.md`

## Doc/Code Tensions

- `test:analytics-id-gate` in `package.json` names a different skill's gate (`dev-build-astro/scripts/verify-analytics-id.js`); this leaf's analytics self-test and the randomize acceptance test have no package alias and are invoked directly. Re-confirmed live during synthesis.
- Both consultants' independent positions carried the pre-merge "if leaf 01 lands first" conditional; leaf 01 (`polish-hooks-infrastructure`) is `D-merge` and merged into main (`5a209f4d`), so the plan replaces the conditional with the unconditional fresh in-worktree baseline.
- The plan's generator lane named `generate-persona.ts` next to `generate-sitemap.ts` under the randomize acceptance test, but the file lives at `arch-define-entity/scripts/generate-persona.ts` and the randomize test never imports it. Resolved during execution: polished under its own suite (`bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts`, 15 tests incl. byte-identical rerun and 30-fixture digest-pinned regression matrix) as a Step-4 supplement; `arch-randomize-pbn-anatomy/scripts/` contains only `generate-sitemap.ts`.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: merged Codex's contract-risk lane order (free prose before scripts, prose-contract pass last) with Claude's red-baseline hard stop, freeze-map artifact at `implementation/freeze-map.md`, mechanical rerun mapping, commit granularity, and planned-attempt framing for the cast Part I candidates; Codex's stricter first-ambiguity-defers gate adopted; leaf-01 conditional retired against live merge evidence (2026-07-02).
- Implementation executed: Steps 0–6 complete in `worktree-polish-arch-cast` (13 commits, rebased onto main `e20dd8b1`); five families + supplemental persona suite green post-rebase; frozen-token grep-diff empty modulo the planned H3 duplicate removal; both Part I candidates and shared-constants deferred with recorded reasons; closeout evidence, parity notes, 15 deferred findings, and the no-conversion justification recorded in the Review Addendum; generate-persona location divergence recorded in Doc/Code Tensions (2026-07-02).
- Review - Codex, checked by Codex, checker LLM Codex (GPT-5), addendum authored by Codex: contract review found no required fixes; five verification families reran green; issue returned to C-ready for operator approval (2026-07-02).
- Review - Claude, checked by Claude, checker LLM Claude Fable 5 (claude-fable-5), addendum authored by Claude: independent diff review plus six-suite rerun found the implementation contract-compliant with one confirmed doc-accuracy fix required (analytics parity-note counts 16/116 → 15/106); composed over both present reviewer subsections the target is C-fix (2026-07-02).
- Repair - Codex, checked by Codex, checker LLM Codex (GPT-5), addendum authored by Codex: corrected the analytics parity-note counts to 15 subroutine files and 106 removed separator lines, rechecked both counts from the live diff, and marked the Claude fix checklist complete (2026-07-02).
- Re-check - Claude, checked by Claude, checker LLM Claude Fable 5 (claude-fable-5), addendum authored by Claude: independently recounted the corrected parity note against the live diff (15 subroutine files, 106 removed separators — both match); the sole required fix is verified and the checked state stands; the Review - Claude state/readiness fields updated during the Codex repair pass are ratified by the subsection owner as matching this re-check; composed over both clean reviewer subsections the result is merge-ready, awaiting operator approval, held at C-ready with no transition (2026-07-02).
