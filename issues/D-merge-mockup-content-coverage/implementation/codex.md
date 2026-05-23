# Position

The implementation should proceed, but the current `implementation/plan.md` is not execution-ready because the core implementation sections still say "Pending"; synthesis must expand those sections before the issue can move to `I-ready`. The approved planning decision is sufficiently specific, and the live repo has the right primitives already: `test-verify` is the explicit verification-phase home for deeper cross-reference checks, `design-create-mockup` already exposes both variant and page-mockup dispatch modes, `write-content` already publishes a manifest-driven content inventory, and `humanizer-validator` already provides the closest shared-validator layout precedent (`.claude/docs/phase-lifecycle.md`, `.claude/docs/validation.md`, `.claude/docs/framework-overview.md`).

The implementation should not invent a new enforcement lane. It should add one shared deterministic library under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`, one `test-verify/verify/mockup-content-coverage` subroutine, and minimal binding edits to `design-create-mockup`, blueprints, docs, and package scripts. The root cause is that the current "Content completeness" rule is bound to selected mockup subroutine owners and `data-section` census behavior; the fix is to move production authority to an adjacent verifier phase while demoting the old census to advisory in place (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/phase-lifecycle.md`).

One implementation contract must be tightened during synthesis: the coverage runner must write the verifier report to the `test-verify` handoff's `outputs.log_path`, not to the producer phase handoff's `outputs.log_path`. The existing `test-verify` skill loads its own `handoff.outputs.log_path` and reads `handoff.inputs.phase_handoff_path` as the target being verified, so the runner should either accept the test-verify handoff path and read `inputs.phase_handoff_path` from it, or accept explicit `--phase-handoff` and `--log-path` arguments. Passing only the mockup phase handoff to a runner that writes `handoff.outputs.log_path` risks overwriting or polluting the original `design-create-mockup` execution log (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`).

# Recommended Direction

1. First synthesize `implementation/plan.md` into an execution-grade brief before implementation begins. The plan should preserve the planning decision but replace every "Pending" section with concrete ordered workstreams, target files, verification commands, and the runner log-path contract above. The consult lifecycle treats implementation `plan.md` as the execution plan, not a placeholder (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

2. Build the shared library before touching skills or blueprints. Mirror `humanizer-validator` placement and module style: `INDEX.md`, `scripts/lib/*.ts`, `scripts/run-coverage.ts`, `scripts/verify-fixtures.ts`, and `kit/fixtures/<category>/<test>/`. This fits the repo's existing shared-validator pattern and keeps `framework:verify` fixtures under `.claude/`, not `issues/` (`.claude/docs/architecture.md`).

3. Define the runner API around test-verify ownership. Preferred shape: `run-coverage.ts --handoff <test-verify-handoff-path>`, where the runner reads `inputs.phase_handoff_path` for the design phase handoff, resolves `content_path` and `output_path` from that producer handoff, and writes the final coverage report to the test-verify handoff's `outputs.log_path`. If the implementation keeps a producer-handoff-only API, it must add an explicit `--log-path` argument.

4. Implement typed modules in dependency order:
   - `types.ts` for manifest, writer paragraph, mockup corpus, match result, report, and halt-code shapes.
   - `normalizer.ts` with the exact whitespace, lowercase, and boundary-punctuation rules.
   - `skip-marker.ts` for `<!-- mockup-skip: <reason> -->`, empty reason failure, and no-target failure.
   - `writer-extractor.ts` using `js-yaml`, `manifest.yaml`, `units[]`, unit `path`, frontmatter stripping, `<!-- METADATA -->` truncation, fenced-code exclusion, and line ranges.
   - `mockup-extractor.ts` using `node-html-parser`, removing `script`, `style`, and comments, then collecting text-bearing element content.
   - `matcher.ts` with pinned `MIN_PROSE_CHARS = 12` and normalized substring containment only.
   - `pairing.ts` resolving variant fan-out and per-page mockup pairing from the design handoff inputs and produced HTML files.
   - `report-emitter.ts` emitting grouped `MATCHED`, `MISSING`, and `SKIPPED:<reason>` findings with citations.

5. Write fixtures alongside the modules, not after all integration edits. The first fixtures should lock the parser and matching core: known pass, dropped paragraph, valid skip, empty skip, whitespace skip, no `data-section`, heavy inline markup, metadata boundary, variant fan-out, per-page pairing, and apply-change residue. This creates a tight loop before the blueprint surface is changed.

6. Add the `test-verify` subroutine as a thin 4-line stanza matching existing `verify/*` files. Update `test-verify/SKILL.md` description and subroutine catalog so the new verifier is advertised through the existing explicit subroutine dispatch lane (`.claude/workflow/skill-shape-contract.md`).

7. Rebind `design-create-mockup/SKILL.md` after the verifier exists. Change the Universal Rules and Prohibited Operations owner to `test-verify/verify/mockup-content-coverage`, add a concise Operator Overrides subsection, and state that old paragraph census steps are advisory. Because `SKILL.md` owns universal skill guidance and subroutines own target-specific procedure, the authoritative phase-boundary rule belongs in the entrypoint while local census wording is demoted in its existing subroutine locations (`.claude/workflow/skill-shape-contract.md`).

8. Edit census wording in place, not with tail notes. The affected lines are `build/variant-builder` Step 9.5, `finalize/variant-assembler` Paragraph census, `build/page-builder` paragraph census, and `finalize/page-assembler` Paragraph census. Remove authoritative or blocking language from the rule statements themselves so no stale "BLOCKING" text survives.

9. Wire every blueprint that currently invokes `design-create-mockup`. Live references are in `website/national-brand-website.md`, `website/local-business-website.md`, `website/ecommerce-website.md`, and `landing-pages/advertising-landing-page.md`. Insert `mockups-content-coverage` immediately after `mockups` and before `mockups-impeccable-audit`, using `skill: test-verify`, `checkpoint: false`, and `subroutines: [verify/mockup-content-coverage]`. Also update the phase tables, explicit-verification prose, handoff/phase-contract tables, and any phase numbering that would otherwise drift; `contracts:verify` checks phase-contract coverage and target names (`.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`).

10. Finish with docs and package wiring: add the phase-lifecycle placement, update `reference-index.md`, add `test:mockup-paragraph-coverage`, chain it into `framework:verify`, then run the targeted fixture command before full framework verification.

# Risks

- The biggest practical risk is the runner writing to the wrong log path. If the runner consumes the producer phase handoff and writes `outputs.log_path`, it can corrupt the mockup phase execution log instead of producing the verifier log.
- Pairing can be wrong if the implementation guesses file names instead of using the writer manifest and design handoff mode indicators. The implementation should fail loudly on ambiguous pairing rather than silently treating unmatched files as out of scope.
- Blueprint edits can be mechanically incomplete. The frontmatter phase list, narrative phase table, explicit verification prose, and `## Phase Contracts` rows all need to agree, or `contracts:verify` may fail after the visible phase list looks correct.
- `node-html-parser` text extraction can under- or over-collect if the walker grabs full container text and child text separately. Fixture expectations should catch duplicate text and inline-tag flattening behavior.
- The `MIN_PROSE_CHARS = 12` floor can accidentally skip meaningful short button or heading text. That is acceptable only if the implementation documents it as non-prose filtering and does not expose it as a runtime knob.
- Reusing `humanizer-validator` code directly would create accidental coupling between a writing-style validator and a mockup coverage verifier. Mirror the proven shape, but keep the new library's domain-specific modules separate.

# Simpler Alternative

The smallest acceptable implementation is still not just documentation. It is:

1. A single shared coverage runner with typed helper modules.
2. The new `test-verify/verify/mockup-content-coverage` subroutine.
3. In-place demotion of the old census wording.
4. Blueprint insertion after each `design-create-mockup` phase.
5. Fixture coverage plus `framework:verify` wiring.

Do not implement a hook, a semantic matcher, a new skill, a configurable threshold system, or a broad refactor of `design-create-mockup` subroutines in this issue.

# Checklist

## Plan Finalization

- [ ] Rewrite `implementation/plan.md` pending sections into concrete execution workstreams before moving to `I-ready`.
- [ ] State the runner log-path contract explicitly: verifier output goes to the `test-verify` handoff log.
- [ ] Keep planning non-goals intact: no LLM judgment, no hook enforcement, no writer format rewrite, no `data-section` removal.

## Library

- [ ] Create `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md`.
- [ ] Create `scripts/lib/types.ts`, `normalizer.ts`, `skip-marker.ts`, `writer-extractor.ts`, `mockup-extractor.ts`, `matcher.ts`, `pairing.ts`, and `report-emitter.ts`.
- [ ] Use `js-yaml` for `manifest.yaml` parsing and `node-html-parser` for HTML parsing.
- [ ] Preserve line-number citations for writer paragraphs.
- [ ] Fail empty or whitespace-only `mockup-skip` reasons with a stable halt or finding code.
- [ ] Keep `MIN_PROSE_CHARS = 12` pinned and fixture-covered.

## Runners And Fixtures

- [ ] Implement `scripts/run-coverage.ts` against the test-verify handoff ownership contract.
- [ ] Implement `scripts/verify-fixtures.ts`.
- [ ] Add the full fixture corpus listed in the planning decision.
- [ ] Run `bun run test:mockup-paragraph-coverage` before integrating into `framework:verify`.

## Skill Bindings

- [ ] Add `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`.
- [ ] Update `test-verify/SKILL.md` description and subroutine catalog.
- [ ] Update `design-create-mockup/SKILL.md` Universal Rules, Prohibited Operations, Final Verification, Operator Overrides, and apply-change validation wording.
- [ ] Demote the old census wording in all four listed mockup subroutines in place.

## Blueprint And Docs

- [ ] Insert the verifier phase after `mockups` and before `mockups-impeccable-audit` in all four live blueprints.
- [ ] Update phase tables, explicit verification prose, and `## Phase Contracts` rows to match the new phase.
- [ ] Update `.claude/docs/phase-lifecycle.md`.
- [ ] Update `.claude/docs/reference-index.md`.
- [ ] Add and chain `package.json` script wiring.

## Verification

- [ ] `bun run test:mockup-paragraph-coverage`
- [ ] `bun run skills:scan --json`
- [ ] `bun run hooks:typecheck`
- [ ] `bun run contracts:verify`
- [ ] `bun run framework:verify`
- [ ] Manual smoke: variant mockup output with one missing writer paragraph fails.
- [ ] Manual smoke: page mockup output with one missing page paragraph fails.
- [ ] Manual smoke: valid `mockup-skip` passes and logs the reason.
- [ ] Manual smoke: no `data-section` HTML still passes when all text exists.

## Rebuttal Addendum

I agree with most of Claude's implementation position. The nine-pass shape is a good execution ordering: library contract first, typed modules and fixtures next, then skill binding, blueprint updates, docs, package wiring, and verification. I also agree that `types.ts`, `coverage-core.ts`, three-state exit semantics, no-target skip-marker fixtures, blueprint internal documentation updates, and a validator-style package script are useful implementation refinements rather than architecture changes.

The important correction is the runner handoff contract. Claude's proposed subroutine doc still says to run `run-coverage.ts --handoff [phase_handoff_path]`, and the runner then writes to `handoff.outputs.log_path`. In the live `test-verify` contract, `phase_handoff_path` is the producer phase handoff being verified; the verifier phase has its own handoff and its own `outputs.log_path` (`.claude/skills/test-verify/SKILL.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`). If the runner receives only the producer handoff, it writes the coverage report into the `design-create-mockup` log path and repeats the bug I called out in Codex's independent position. The implementation synthesis should require either:

1. `run-coverage.ts --handoff <current-test-verify-handoff-path>`, where the runner reads `inputs.phase_handoff_path` to open the producer handoff and writes to the verifier handoff's `outputs.log_path`; or
2. `run-coverage.ts --phase-handoff <producer-handoff-path> --log-path <test-verify-log-path>`, with the subroutine explicitly passing both.

I prefer option 1 because it matches how `test-verify` already loads and owns verification logs (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`). Claude's three-state exit-code model should remain, but exit 2 is a typed HALT condition that causes the verifier phase to fail with a cited halt code; it should not be described as ordinary missing-coverage FAIL in the implementation plan.

I also agree with Claude's `coverage-core.ts` addition and fixture expansion, with two tightening notes. First, the stated "11 modules under `scripts/lib/`" count is wrong for the listed tree; it is nine library modules if `types.ts` and `coverage-core.ts` are included with the seven planning modules. The synthesis should name the files, not rely on the count. Second, the added list fixture must not create a blanket rule that list items are unverified. Only normalized text below `MIN_PROSE_CHARS = 12` should be excluded as non-prose; substantive writer list items at or above the floor should still be checked, because the mockup extractor explicitly collects `<li>` text in the planning decision.

Claude is right to expand parser fixtures around no-target skip markers, blank-line-separated skip markers, fenced code, HTML entities, and inline breaks if the implementation touches those cases. The extractor must also avoid duplicate text collection: if it collects text from a parent element like `<p>` or `<li>`, it should not separately collect descendant `<span>` text from the same subtree. A leaf-only walker can include `span`; a text-bearing-container walker should not include `span` as a separate target. This needs a fixture because duplicate collection can hide missing-copy bugs by inflating the corpus.

On blueprint updates, I agree with Claude's stronger point: phase-array edits are not enough. The four live blueprints need the new verifier phase inserted before `mockups-impeccable-audit`, and their narrative phase tables, phase-flow diagrams, phase-contract rows, and any numbered phase references must be updated in the same pass. I also agree that `mockups-content-verify` fits the existing `content-writing-verify` naming pattern better than my earlier `mockups-content-coverage`, as long as the chosen name is used consistently in `## Phase Contracts`.

On `.claude/docs/phase-lifecycle.md`, Claude correctly notes that "after every design-prefixed phase" already includes `design-create-mockup`. But the planning decision and acceptance criteria require this issue to make the mockup coverage expectation visible. The right synthesis is not to add a redundant top-level bullet that competes with the broader rule; it is to add a narrow clarifier under the existing design-prefixed placement, such as: "`design-create-mockup` uses `test-verify/verify/mockup-content-coverage` as the first adjacent verifier." That satisfies the issue's doc-alignment requirement without implying the broader design-prefixed rule was incomplete.

On script naming, I can accept Claude's `validators:verify-mockup-coverage-fixtures` because it matches the existing `validators:verify-fixtures` shared-library precedent in `package.json`. The implementation plan should pick one script name and use it everywhere; it should not preserve both my earlier `test:mockup-paragraph-coverage` wording and Claude's validator-style name.

Net: adopt Claude's nine-pass execution sequence, extra fixture coverage, `coverage-core.ts`, and validator-style script naming, but harden the plan around the verifier handoff/log-path boundary, avoid over-collecting HTML text, keep list-item behavior tied strictly to `MIN_PROSE_CHARS`, update blueprint documentation surfaces completely, and satisfy `phase-lifecycle.md` through a mockup-specific clarifier rather than a duplicate bullet.

## Addendum Log

- Placeholder file created during issue import.
- 2026-05-23: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework docs, and live framework surfaces only. Claude's implementation file was not read.
- 2026-05-23: Codex implementation rebuttal addendum written after reading Claude's independent implementation position only up to `## Rebuttal Addendum`; Claude's rebuttal section was not read.
