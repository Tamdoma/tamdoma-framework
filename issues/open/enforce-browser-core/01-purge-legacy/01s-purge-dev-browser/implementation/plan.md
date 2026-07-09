# Implementation Brief

Parent seed: `issues/open/enforce-browser-core.md`
Issue root: `issues/open/enforce-browser-core/01-purge-legacy/01s-purge-dev-browser/`

## Inherited Intent Snapshot

- **Requested change**: Purge every remaining dev-browser and relay-era reference so the framework teaches only the browser-core mechanism.
- **Execution outcome sought**: All eleven `dev-browser` literals replaced per the planning value map, both relay-era prose remnants corrected, with zero behavior change to schemas, dispatch code, browser policy, or browser-core.
- **Why this implementation matters now**: Every surviving `dev-browser` reference teaches a mechanism the framework no longer has; leaf 02 (enforcement) builds on a clean baseline.
- **Constraints and exclusions**: Operator-locked: delete everything old, no legacy mechanism. No edits to `.claude/schemas/`, `.claude/browser-core/`, `default-browser-policy.ts`, `browser-default.md`, or any leaf-02 enforcement surface. `## Signoffs` in the candidate pack is append-only and stays byte-identical.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf is a documentation-and-fixture patch; no new files, no new abstractions.
- **Execution trigger**: Operator approval of this implementation synthesis (I-synth -> I-ready).

## Implementation Scope

Seven files, all under `.claude/`:

1. `.claude/browser-packs/local-business-competitor-search/pack.md` — Example Invocation skill literal + substitution sentence.
2. `.claude/docs/browser-pack-authoring.md` — two skill literals (worked example at ~523, Approval Boundary at ~558) + two substitution sentences.
3. `.claude/docs/browser-packs.md` — inspect-landing example skill literal.
4. `.claude/hooks/tests/test-browser-packs-phase-field.ts` — three fixture literals + one lockstep assertion.
5. `.claude/hooks/tests/test-blueprint-pack-refs.ts` — three fixture literals.
6. `.claude/scripts/preview-server.ts` — relay citation removed from one comment.
7. `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` — stale relay cause reworded in the Images row.

## Non-Goals

- No dispatch, schema, policy, or browser-core changes; the connector chain and Tier precedence are leaf-02 and out of scope.
- No re-review of the candidate pack; `## Signoffs` untouched.
- No fixture redesign: the phase-field carry fixture keeps `parallelizable: true` and `subroutines: [invoke/browser-pack]` (see Judge Synthesis).
- No operator-environment cleanup (symlink removal is a post-merge rollout note).

## Deliverables

- The seven edited files above, with the canonical substitution sentence present and identical at the three placeholder sites.
- Green verification battery: both focused hook suites (run sequentially), `bun run hooks:typecheck`, zero-hit `dev-browser` sweep, bounded relay-phrase sweeps.
- Updated consult artifacts recording the fixture classification.

## Complexity Posture

Value-map substitution plus two prose corrections. The only judgment calls are sentence placement at the nested-template site and the exact residual wording of the preview-server comment; everything else is mechanical.

## Risks

- **Nested-template misplacement (highest).** The worked example in the authoring guide sits inside a `~~~yaml` fence that is itself inside a larger fenced pack.md template ending at line 543. A substitution sentence placed outside the template silently produces copied packs with an unexplained placeholder. Mitigation: explicit placement in the execution structure; re-read the rendered template block after the edit (`.claude/docs/browser-pack-authoring.md:518-543`).
- **Sweep-invisible prose edits.** The `dev-browser` sweep cannot verify the two relay remnants. Mitigation: bounded exact sweeps for `relay pattern` (preview-server.ts) and `relay rootDir limitation` (visual-validation.md).
- **Placeholder copied as a literal.** `<owning-skill>` is intentionally not executable; the identical adjacent substitution sentence at all three sites is the mitigation.
- **Fixture overreach.** The field-carry fixture deliberately exercises positive-value carry; touching anything beyond the skill literal weakens coverage (see Judge Synthesis).
- **Test interference and residue.** Both suites rewrite the same `ROOT_STATE_PATH` (`.spec/orchestrator/state.md`) and create synthetic workspaces; run them sequentially and end with a residue check (`.claude/hooks/tests/test-browser-packs-phase-field.ts:29`; `.claude/hooks/tests/test-blueprint-pack-refs.ts:80`).
- **Signoffs drift.** Any reflow of pack.md touching `## Signoffs` violates the append-only convention.

## Judge Synthesis

Both consultants converged on the planning value map, the site placements, and the verification battery. Two forks were real; both resolved on live evidence.

**Fork 1 — the field-carry fixture (resolved: skill-literal-only, fixture classified parser-only).** Codex's independent position proposed aligning the fixture semantically (`parallelizable: false`, subroutine → `validation/anti-ai-design-smell`) because the combination with `test-audit-design-impeccable` is not a runnable phase shape: the skill declares no parallel configuration and no skill-local `invoke/browser-pack`, and the schema conditions `parallelizable: true` on skill support (`.claude/schemas/blueprint.schema.yaml:50-53`; `.claude/skills/test-audit-design-impeccable/SKILL.md`). Claude's rebuttal conceded that point. Codex's own rebuttal then withdrew it on stronger evidence, which the synthesis pass re-verified live: `phase-actor.ts` parses `parallelizable: phase.parallelizable === true` (`.claude/hooks/infrastructure/phase-actor.ts:145`), so an absent field also yields `false` — a fixture asserting carried `false` proves nothing beyond the default, and only `true` exercises positive carry. The fixture's purpose is parser carry-through, not blueprint guidance. Decision: replace only the skill literal, keep `parallelizable: true`, `subroutines: [invoke/browser-pack]`, and all non-skill assertions exactly as they are, and record the fixture as deliberately parser-only synthetic data (captured under Doc/Code Tensions). This also honors the planning value map without amendment.

**Fork 2 — the canonical substitution sentence (resolved: merged wording).** Claude's wording named phase ownership but not invocation-shape support; Codex's named both but led differently. The shape clause is load-bearing: two of the three placeholder examples display `subroutines: [invoke/browser-pack]`, and live resolution is strictly skill-local (`.claude/hooks/infrastructure/subroutine-registry.ts:27-31`), so a substituted skill must supply that file. Merged canonical sentence, identical at all three sites:

> `<owning-skill>` is a placeholder; replace it with the registered framework skill that owns this phase and supports the displayed invocation shape before using this snippet in a live blueprint.

**Adopted without contest.** Claude's site-precise placements (inside the nested template; appended to the existing "Illustrative only" paragraph at the Approval Boundary site) — Codex's rebuttal endorsed both. Codex's verification additions (sequential suite runs, bounded relay sweeps, `git status --short` residue check, three-sentence conformance count, negative checks) — Claude's rebuttal accepted all. Claude's four-batch execution order stands; Codex called the difference non-material.

## Decision

Execute the planning value map verbatim across the seven surfaces with: (1) skill-literal-only fixture edits plus the one lockstep assertion; (2) the merged canonical substitution sentence at the three placeholder sites, placed per the site-specific shapes below; (3) the two prose corrections bounded to their decided wording; (4) the combined verification battery. No schema, runtime, policy, or browser-core file changes.

## Ordered Execution Structure

**Batch A — docs and pack YAML (no executable surface):**

- A1. `pack.md` Example Invocation (~line 42): `skill: dev-browser` → `skill: <owning-skill>`; add the canonical sentence as one prose line immediately after the Example Invocation block's closing fence, before `## Non-Goals`. `## Signoffs` (lines 64-67) byte-identical.
- A2. `browser-pack-authoring.md` worked example (~line 523): same literal swap; place the canonical sentence INSIDE the outer pack.md template — after the inner `~~~` close at ~534, before the template's `## Non-Goals` — so copied templates inherit the sentence (`.claude/docs/browser-pack-authoring.md:518-543`).
- A3. `browser-pack-authoring.md` Approval Boundary (~line 558): literal swap; `checkpoint: true` and `browser_packs: [amazon-add-to-cart]` untouched; append the canonical sentence to the existing "Illustrative only:" paragraph (~564-566), not as a new free-standing line.
- A4. `browser-packs.md` inspect-landing (~line 45): `skill: dev-browser` → `skill: test-audit-design-impeccable`; no other line changes (the example carries no `subroutines:` list).

**Batch B — hook test fixtures (self-verifying):**

- B1. `test-browser-packs-phase-field.ts`: fixture literals at lines 91, 128, 169 → `test-audit-design-impeccable`; lockstep expected value at line 148 (`assertEqual(phase.skill, 'dev-browser', 'skill carried')`) updated in the same edit. Everything else stays: `actor: skill` (130) and its carry assertion (150), `parallelizable: true` (132) and its assertion (152), `subroutines: [invoke/browser-pack]` (133-134) and its assertion (153), the sibling `skill: manual` phase (97).
- B2. `test-blueprint-pack-refs.ts`: fixture literals at lines 136, 165, 226 → `test-audit-design-impeccable`; synthetic bad pack ids and fixture pack setup/teardown untouched.

**Batch C — prose remnants (judgment calls, sweep-invisible):**

- C1. `preview-server.ts` comment (33-35): delete only the "Matches relay pattern (relay.ts:1345):" citation; collapse to a single comment stating the two-case catch ('../' traversal and absolute-drive paths); guard expression at 36-38 byte-identical.
- C2. `visual-validation.md` Images row (~line 66): replace "relay rootDir limitation" cause with the `file://` drive-root cause already documented in Step 1 (e.g. "images may show as broken because `file://` pages resolve root-relative paths against the drive root; see Step 1"); keep "verify composition and placement, not HTTP status" and both `media_path` branches.

**Batch D — verification battery:**

- D1. `bun .claude/hooks/tests/test-browser-packs-phase-field.ts` passes.
- D2. Then (sequentially, never concurrently — shared `ROOT_STATE_PATH`) `bun .claude/hooks/tests/test-blueprint-pack-refs.ts` passes.
- D3. `bun run hooks:typecheck` passes.
- D4. `rg -n -i 'dev-browser' .claude/` → zero hits.
- D5. Bounded exact sweeps: `relay pattern` in `.claude/scripts/preview-server.ts` and `relay rootDir limitation` in the visual-validation subroutine → zero hits; intentional relay-retirement prose elsewhere untouched.
- D6. Exactly three `skill: <owning-skill>` lines and three identical canonical sentences across pack.md and the authoring guide.
- D7. Negative checks: no `actor:` field added, no edited example uses `skill: manual` or `skill: browser-core`, no schema/runtime/policy/browser-core file changed.
- D8. `git --no-pager diff` + `git diff --check` review: only the seven scoped files (plus consult artifacts) changed; `git status --short` shows no synthetic workspace or `.spec/orchestrator/state.md` residue.

## Review Addendum

QA reviewer pass completed on 2026-07-09. No implementation defects, missed files, regressions, overscope, naming or placement drift, redundant logic, or unresolved verification gaps were found.

- [x] Seven-file diff matches the ordered execution contract; no schema, runtime, policy, browser-core, or unrelated file changed.
- [x] Documentation placements are correct: the competitor sentence remains inside the nested template, the Approval Boundary sentence remains in its illustrative paragraph, and all three placeholder sentences are identical.
- [x] Parser-only fixture invariants remain intact: `parallelizable: true`, `invoke/browser-pack`, and their positive carry assertions are preserved while the skill literal and lockstep assertion changed together.
- [x] Sequential focused suites, hook typecheck, exact phrase sweeps, negative checks, diff review, and `git diff --check` are green.
- [x] Test cleanup left no synthetic workspace, root-state backup, or fixture-pack residue.

### Review - Claude

- Last review date: 2026-07-09
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent re-verification of the seven-file diff against the ordered execution contract found no defects; all batch D checks re-run live in the worktree and green.

#### Fix Checklist

No required fixes. Verified live this pass:

- [x] Diff limited to the seven scoped files plus consult artifacts; `## Signoffs`, guard expression, `checkpoint: true`, and `browser_packs:` list byte-preserved; no `actor:` added; no `skill: manual`/`skill: browser-core` in edited examples.
- [x] Exactly three `skill: <owning-skill>` lines and three identical canonical substitution sentences; the competitor-search sentence sits inside the nested pack.md template (post-534) and the Approval Boundary sentence is appended to the "Illustrative only" paragraph.
- [x] Parser-only fixture keeps `parallelizable: true`, `subroutines: [invoke/browser-pack]`, `actor: skill`, and `name: legacy`; only the skill literal and its lockstep assertion changed.
- [x] Re-ran `bun run hooks:typecheck`, then both hook suites sequentially: 5 passed / 3 passed, 0 failed.
- [x] Re-ran sweeps: `rg -n -i 'dev-browser' .claude/` zero hits; `relay pattern` and `relay rootDir limitation` zero hits at their bounded surfaces; `git diff --check` clean.
- [x] `## Grounding Anchors` and `## Doc/Code Tensions` present and current; edited files' `reference-index.md` rows carry no legacy references and no drift.

Residual risk: the `<owning-skill>` placeholder could still be copied as a literal despite the substitution sentence, and the parser-only fixture combination is non-runnable by design — both are documented under `## Doc/Code Tensions` and carry no repair action.

### Review - Codex

- Last review date: 2026-07-09
- Checked by agent: Codex
- Checker LLM: GPT-5 (Codex)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review found no implementation defects, omissions, regressions, overscope, vocabulary drift, index drift, or verification gaps. The seven-file implementation and all required invariants match the plan.

#### Fix Checklist

- [x] No required fixes; the focused suites, hook typecheck, exact sweeps, scope checks, preserved-surface comparisons, residue check, and diff checks all passed in this review cycle.

Residual risk: the placeholder remains intentionally non-executable until replaced, and the positive-carry fixture remains intentionally synthetic; both risks are already explicit under `## Doc/Code Tensions` and require no repair in this leaf.

## Regression Checklist

- [x] Both hook test suites green post-edit (sequential runs).
- [x] `bun run hooks:typecheck` green.
- [x] `## Signoffs` block in the candidate pack byte-identical.
- [x] preview-server guard expression byte-identical; only the comment changed.
- [x] visual-validation Step 1 "Repo-relative image note" untouched; only the Images-row cause reworded.
- [x] Field-carry fixture still asserts positive `parallelizable` carry and `invoke/browser-pack` array carry.
- [x] No file outside the seven scoped surfaces (and consult artifacts) in the diff.

## Rollout Notes

Operator rollout after series merge: remove ~/.claude/skills/dev-browser symlink and ~/.agents/skills/dev-browser/.

## Done Means

`rg -i 'dev-browser' .claude/` returns nothing, both relay-era prose remnants state the true cause, the three placeholder sites carry one identical substitution sentence, and the full verification battery is green with no behavior change anywhere.

## Grounding Anchors

- `.claude/docs/reference-index.md` - relevant Browser, Documentation, Schemas, and Hooks rows used to locate the live implementation surfaces.
- `.claude/docs/llm-context.md` - phase/skill/subroutine vocabulary and registered skill naming convention.
- `.claude/browser-packs/local-business-competitor-search/pack.md` - candidate-pack example and append-only signoff surface.
- `.claude/docs/browser-packs.md` - canonical pack invocation example and verification contract.
- `.claude/docs/browser-pack-authoring.md` - competitor-search and approval-boundary examples; nested-template fence structure (518-543).
- `.claude/docs/browser-default.md` - connector-first browser policy and raw browser-core prohibition.
- `.claude/schemas/blueprint.schema.yaml` - `parallelizable` skill-support requirement (lines 50-53).
- `.claude/skills/test-audit-design-impeccable/SKILL.md` - chosen fixture/example skill's advertised subroutine, connector-routed browser evidence, and absence of parallel configuration.
- `.claude/hooks/infrastructure/phase-actor.ts` - `parallelizable: phase.parallelizable === true` coercion (line 145) that decided Fork 1.
- `.claude/hooks/infrastructure/subroutine-registry.ts` - skill-local subroutine resolution (lines 27-31) grounding the sentence's shape clause.
- `.claude/hooks/tests/test-browser-packs-phase-field.ts` - phase-field parser fixtures, lockstep assertion, shared `ROOT_STATE_PATH`.
- `.claude/hooks/tests/test-blueprint-pack-refs.ts` - registry-resolution fixtures and shared `ROOT_STATE_PATH`.
- `.claude/scripts/preview-server.ts` - relay-citation-only comment edit surface.
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` - live `file://` image-resolution explanation and stale relay caveat.
- `package.json` - canonical hook typecheck and verification commands.

## Doc/Code Tensions

- **Field-carry fixture is deliberately parser-only synthetic data.** After the skill-literal swap, the fixture pairs `test-audit-design-impeccable` with `parallelizable: true` and `subroutines: [invoke/browser-pack]` — a combination the schema and the skill's manifest make non-runnable as a live phase. This is intentional: `phase-actor.ts:145` coerces with `=== true`, so only a `true` fixture value proves positive carry, and the fixture's purpose is parser carry-through, not blueprint guidance. The fixture must not be quoted as executable example material.
- `.claude/docs/browser-packs.md` describes a phase invoking the shared `invoke/browser-pack` subroutine, while live resolution is strictly skill-local (`subroutine-registry.ts:27-31`). This inherited runtime/documentation tension remains intentionally contained by the `<owning-skill>` placeholder and substitution sentence; this leaf does not change dispatch machinery.

## Addendum Log

- 2026-07-09: Scaffold created at series materialization; awaiting planning synthesis.
- 2026-07-09: Implementation synthesis. Fork 1 (fixture alignment) resolved by live `phase-actor.ts:145` evidence: skill-literal-only, fixture classified parser-only. Fork 2 resolved with a merged canonical substitution sentence carrying both the ownership and invocation-shape clauses. Claude's site placements and four-batch order adopted; Codex's verification additions adopted.
- 2026-07-09: Contract review by Claude (Checker LLM: Claude Fable 5, claude-fable-5). Independent re-run of the full batch D battery in the worktree; zero findings. Verdict: merge-ready, awaiting operator approval; phase held at C-ready.
- 2026-07-09: Contract review cycle. Checked by agent: Codex. Checker LLM: GPT-5 (Codex). Addendum authored by: Codex. Zero findings after independent diff, grounding, verification, invariant, and residue review; verdict: merge-ready, awaiting operator approval; phase held at C-ready.
