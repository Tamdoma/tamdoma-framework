# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/`
Status: synthesized; awaiting operator approval to advance to I-ready.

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

None yet.

## Regression Checklist

- [ ] Step 0: worktree branched; five families baselined fresh with exact commands; any red recorded as Blocked and execution halted.
- [ ] Step 1: `implementation/freeze-map.md` written (tokens + prose-contract spans with file:line ranges + `resolveRepoPathField` signatures) and committed before any polish edit.
- [ ] Step 2: discover-page-schema, define-entity → create-ia, create-analytics-config; grep evidence gathered before any dedup; frontmatter stable except descriptions.
- [ ] Step 3: landing-wireframe restatement trim with pointer replacements.
- [ ] Step 4: cast lib/ → cast scripts; both Part I candidates attempted in standalone harness-proven commits or deferred with reason; partial-render branch untouched; generators vs randomize acceptance test; `verify-analytics-apply.js` comments-only + justification; fixture-runner/test files comment-only; shared-constants conditional attempt with auto-defer.
- [ ] Step 5: wireframe heading fix standalone commit + `skills:scan`; cast prose; emphasis-marker pass vs freeze map; targeted runner per marked-span edit.
- [ ] Step 6: five families green post-edit; frozen-token grep-diff empty; parity notes per changed file; deferred findings + no-conversion justification in Review Addendum; index rows and description lengths verified.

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

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: merged Codex's contract-risk lane order (free prose before scripts, prose-contract pass last) with Claude's red-baseline hard stop, freeze-map artifact at `implementation/freeze-map.md`, mechanical rerun mapping, commit granularity, and planned-attempt framing for the cast Part I candidates; Codex's stricter first-ambiguity-defers gate adopted; leaf-01 conditional retired against live merge evidence (2026-07-02).
