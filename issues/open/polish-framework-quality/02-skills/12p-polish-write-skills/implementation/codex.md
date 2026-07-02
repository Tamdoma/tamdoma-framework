# Position

The implementation brief is still scaffold-only, so the implementation synthesis must inherit the planning brief as the real contract before execution. The planning decision is already specific enough to implement: polish the six `write-*` skill folders under `.claude/skills/write-*`, preserve observable content behavior, and treat deduplication as evidence-gated rather than stylistic cleanup. `.claude/docs/quality-standards.md`

The first implementation step must be a freeze-and-proof pass, not prose editing. Part III of the quality standards freezes machine-parsed strings, test assertions, frontmatter fields, halt codes, schema keys, template spans, and any validator-matched text; it also requires parity proof for every changed file and deletion only with evidence. `.claude/docs/quality-standards.md`

The riskiest planning finding is live, not theoretical. `write-content` advertises selected unit subroutines in its input variants and dispatch catalog, while `context_loading.mode: legacy_full` declares default-loaded libraries. `.claude/skills/write-content/SKILL.md` The library-injection rule blocks `legacy_full` whenever a spawned handoff carries selected `subroutines`, using `library-mode-mismatch-plural`, and the regression suite snapshot-tests whole-skill `write-content` injection but does not prove selected-unit library injection for `write-content`. `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` `.claude/hooks/tests/test-library-injection.ts`

Because selected subroutines are mandatory exact ordered execution targets, a selected `write-content` unit route cannot safely rely on a shared library reference unless implementation proves the referenced text is loaded on that exact route. `.claude/workflow/skill-shape-contract.md` The default implementation stance should therefore be: canonicalize repeated unit blocks byte-identically in place unless the selected-unit mechanism proof shows reference replacement is safe. `.claude/skills/write-content/subroutines/units/`

# Recommended Direction

Synthesize the implementation plan into four workstreams and keep them ordered.

1. Build the inventory and frozen-surface ledger first. Classify every file in the six write skill folders as editable prose, frozen contract, script, schema, fixture, generated example, or excluded fixture corpus. The ledger must include validator-matched strings, humanizer thresholds restated in prose, content-weaver sentinels and halt codes, drip-cadence prompt-template and halt contracts, frontmatter keys except allowed `description` edits, CLI flags, package-script names, fixture expectations, return formats, and template spans. `.claude/docs/quality-standards.md` `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md` `.claude/skills/write-pbn-content/scripts/content-weaver-contract.ts` `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts`
2. Prove the dedup mechanism before deleting anything. Enumerate the repeated `write-content/subroutines/units` blocks, run byte-identity checks, and test or inspect the exact selected-unit spawn/load path against the library-injection rule. If the selected unit receives the referenced contract text, reference-replace. If not, canonicalize in place. If proof is incomplete, defer that deletion with evidence. `.claude/skills/write-content/subroutines/units/` `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
3. Polish prose from smallest to largest surface after the gate: `write-draft-pitch-copy`, `write-network-link-plan`, `write-pbn-drip-cadence`, `write-pbn-content`, `write-draft-landing-copy`, then `write-content`. Apply Part II clarity, structure, duplication, and instruction-pattern standards only to free prose, with `write-content` last because it owns the largest contract surface. `.claude/docs/quality-standards.md` `.claude/docs/reference-index.md`
4. Polish scripts only where the planning brief allows it. TypeScript script polish can touch the weaver contract and drip runner as behavior-preserving Part I work; `competitor-content-metrics.js` stays JavaScript and receives at most format/comment-only treatment. Behavior issues such as the model fallback, raw `main()` stack path, schema-version outlier, and broad catch must be recorded as deferred findings, not fixed in this leaf. `.claude/skills/write-pbn-content/scripts/llm/anthropic.ts` `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts` `.claude/skills/write-network-link-plan/SKILL.md` `.claude/skills/write-content/scripts/competitor-content-metrics.js`

The implementation synthesis should replace the current scaffold with an execution-grade plan that names concrete target files, the proof commands, the parity ledger format, and the post-edit verification battery. The configured package scripts already expose the relevant repo gates: `test:content-quality`, `validators:rule-consistency`, `validators:verify-fixtures`, `skills:scan`, and `framework:verify`. `package.json`

# Risks

- Unsafe dedup is the main risk. Replacing inline unit prose with a shared-library reference before proving selected-unit loading could remove instructions from the exact worker path that needs them. `.claude/skills/write-content/SKILL.md` `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
- Behavior repair can sneak in as "polish." The planning slate contains real code-quality concerns, but Part III says changing semantics of a broad catch, guard, or fallback-like behavior is not a polish change and must be recorded separately. `.claude/docs/quality-standards.md`
- Verification can pass while prose delivery regresses if it only runs broad runners. The plan needs a dedicated selected-unit mechanism proof plus frozen-token diff, because the existing test suite proves whole-skill legacy injection and conditional test skills but not `write-content` selected-unit library delivery. `.claude/hooks/tests/test-library-injection.ts`
- Frontmatter drift is easy to create accidentally. The implementation plan should permit only meaning-preserving `description` edits and freeze other registry-consumed fields. `.claude/docs/reference-index.md` `.claude/docs/quality-standards.md`

# Simpler Alternative

If the implementation budget is tight, do only the `write-content/subroutines/units` canonicalization path plus the frozen-surface ledger and required verification. That would address the largest proven duplication cluster while avoiding broad edits across all six write skill folders. `.claude/skills/write-content/subroutines/units/`

This smaller lane should still keep the deferred-findings slate and no-conversion rule intact, and it should not attempt reference replacement unless the selected-unit mechanism proof is completed first. `.claude/workflow/skill-shape-contract.md` `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`

# Checklist

- [ ] Rewrite `implementation/plan.md` from the scaffold into an execution-grade plan that inherits the planning synthesis and keeps the four workstreams ordered.
- [ ] Inventory all six `write-*` folders and classify every file before editing.
- [ ] Build the frozen-surface ledger and explicitly mark validator strings, thresholds, halt codes, frontmatter keys, CLI flags, template spans, fixtures, and assertions.
- [ ] Baseline the listed verification commands before edits, recording any concrete environmental blocker.
- [ ] Enumerate duplicate clusters with byte-diff evidence before deleting or replacing any prose.
- [ ] Prove selected `write-content` unit library delivery; otherwise canonicalize duplicated unit blocks in place or defer the deletion.
- [ ] Polish free prose only after the gate, moving smallest-to-largest and leaving `write-content` last.
- [ ] Keep `competitor-content-metrics.js` as JavaScript; do not convert it to TypeScript.
- [ ] Record the seven behavior-changing findings as deferred findings, not implementation repairs.
- [ ] Run post-edit verification: `bun run test:content-quality`, `bun run validators:rule-consistency`, `bun run validators:verify-fixtures`, the three named skill fixture runners, `bun run skills:scan`, and the required repo gates.
- [ ] Confirm frozen-token and threshold numeral diffs are empty.
- [ ] Add a parity note for every changed file.

## Rebuttal Addendum

Claude's five-stage gate model is the right synthesis spine. It sharpens my four workstreams into execution checkpoints: baseline and ledgers first, mechanism verdict second, the smaller Part II skills as rehearsal, `write-content` last, then touched-script polish and the full verification closeout. That ordering matches the planning contract's frozen-surface discipline, the quality standards' proof-before-edit posture, and the live `write-content` selected-unit/library-injection uncertainty: `write-content` advertises selected `subroutines/units/*`, still uses `context_loading.mode: legacy_full`, and the hook blocks `legacy_full` plus selected subroutines before library injection (`.claude/skills/write-content/SKILL.md`, `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, `.claude/workflow/skill-shape-contract.md`, `.claude/docs/quality-standards.md`).

I agree especially with making the mechanism verdict a hard Stage 1 blocker before any dedup rewrite. The current tests prove whole-skill legacy injection remains byte-equivalent and prove conditional plural subroutine targets in fixture skills, but they do not by themselves prove that `write-content` selected unit spawns can safely inherit the shared humanizer libraries (`.claude/hooks/tests/test-library-injection.ts`). So synthesis should keep canonicalization as the default for the repeated unit blocks unless an explicit selected-unit proof shows reference loading works for the actual `write-content` path.

Two details need calibration before synthesis. First, Claude's "one commit per skill / per write-content sub-group" should become one rollback/checkpoint boundary per skill or subgroup, with commits only if the implementation workflow or operator chooses them. The consult workflow keeps canonical planning authority in issue files and the repo instructions do not authorize unsolicited commits; the plan can still require diff snapshots, parity notes, and clear rollback boundaries without prescribing git commits.

Second, the ledger artifacts should not become an implicit second source of authority. The synthesized `implementation/plan.md` should either keep the frozen-surface ledger, dedup hash ledger, and file classification inventory as sections in the plan, or name exact evidence paths such as `implementation/evidence/frozen-surface-ledger.md`, `implementation/evidence/dedup-ledger.md`, and `implementation/evidence/file-classification.md`. That preserves the consult contract that `implementation/plan.md` is the execution judge while still giving the implementer durable proof artifacts.

One smaller precision point: Stage 2 should map exact commands per skill rather than say each skill's "own runner(s)" generically. Some small skills have explicit fixture runners, while others may only have shared gates such as `skills:scan`, frozen-ledger grep, and the humanizer validator scripts listed in `package.json`. The synthesized plan should spell out those command mappings so the implementer is not left to infer verification coverage.

Net: adopt Claude's staged execution plan, keep my canonicalization default and deferred-behavior slate, replace mandatory commits with checkpoint boundaries, put evidence under the implementation plan's authority, and require exact verification commands for each stage.

## Addendum Log

- Scaffold created at series materialization; no consultant pass had run yet.
- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding docs, and live codebase surfaces without reading the peer implementation consultant file.
- Codex implementation rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.
