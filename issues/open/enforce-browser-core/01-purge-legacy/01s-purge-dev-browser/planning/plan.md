# Planning Brief

Parent seed: `issues/open/enforce-browser-core.md`
Series: `issues/open/enforce-browser-core/`
Phase: `01-purge-legacy`
Issue root: `issues/open/enforce-browser-core/01-purge-legacy/01s-purge-dev-browser/`

## User Intent Snapshot

Purge every remaining dev-browser and relay-era reference so the framework teaches only the browser-core mechanism.

- **Requested change**: Remove all in-repo references to the legacy `dev-browser` Playwright relay skill and the relay era, replacing them with browser-core-era equivalents.
- **Outcome sought**: A repo-wide dev-browser search returns nothing; every example, fixture, and prose remnant teaches the current mechanism.
- **Why this matters now**: `dev-browser` resolves only through the operator's machine-local symlink (`~/.claude/skills/dev-browser` → `~/.agents/skills/dev-browser/`) and does not exist under `~/.codex/skills/`, so Codex-side pack runs declaring `skill: dev-browser` point at a missing skill.
- **Constraints and exclusions**: No schema changes, no capability port (browser-core already covers ARIA snapshot, live-tab attach, persistent tabs, network ops), no enforcement work (leaf 02), no machine-local deletion (operator rollout).
- **Decision trigger**: Operator locked "delete everything old and make sure everything is on the new pattern; we don't need a legacy mechanism."

## Observed Symptom

Five files still declare `skill: dev-browser`, which resolves only through a machine-local legacy symlink and is absent on the Codex side.

Concrete evidence:

- `.claude/browser-packs/local-business-competitor-search/pack.md:42` — the live registered pack's blueprint phase snippet.
- `.claude/docs/browser-packs.md:45` — the canonical "How blueprints invoke a pack" example.
- `.claude/docs/browser-pack-authoring.md:523, 558` — both authoring-guide examples.
- `.claude/hooks/tests/test-blueprint-pack-refs.ts:136, 165, 226` — test fixture YAML strings.
- `.claude/hooks/tests/test-browser-packs-phase-field.ts:91, 128, 169` — test fixture YAML strings, plus the literal assertion at line 148: `assertEqual(phase.skill, 'dev-browser', 'skill carried')`.

Two relay-era prose remnants:

- `.claude/scripts/preview-server.ts:34` — comment citing dev-browser's `relay.ts:1345` as the source of a path-traversal pattern.
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md:66` — "images may show as broken due to relay rootDir limitation" caveat from the retired relay era.

## Expected Behavior

A repo-wide dev-browser search returns nothing; every example and fixture uses a replacement consistent with blueprint skill conventions and browser-default tiering.

Observable end state: `rg -i 'dev-browser' .claude/` returns zero hits; the pack doc, both framework docs, and both hook test files carry a phase `skill:` value that names a real framework skill surface or an explicitly marked placeholder with an adjacent substitution instruction; the preview-server comment states its traversal constraint without citing legacy code; the visual-validation caveat attributes broken images to the documented `file://` drive-root resolution cause.

## Scope Of The Leaf

The five files declaring `skill: dev-browser` (pack.md, two docs, two hook test files) plus the two relay-era prose remnants.

Named surfaces:

- `.claude/browser-packs/local-business-competitor-search/pack.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/hooks/tests/test-blueprint-pack-refs.ts`
- `.claude/hooks/tests/test-browser-packs-phase-field.ts`
- `.claude/scripts/preview-server.ts` (one comment line)
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` (one caveat cell)

## Non-Goals

- No enforcement work of any kind — scanner patterns, scan scope, runtime rules, and fixtures belong to leaf 02.
- No changes to `browser-pack.schema.yaml`, `blueprint.schema.yaml`, browser-core, the connector, or `docs/browser-default.md`.
- No deletion of `~/.claude/skills/dev-browser` or `~/.agents/skills/dev-browser/` from repo work; that is operator rollout after merge.
- No new skills, no actor-policy documentation work, no `actor:` fields added to any example — the final value map contains no `skill: manual` phase, so actor inference never fires in an edited snippet.
- Teaching negation-prose stays: the connector doc's relay-retirement notes (`browser-automation.md:183-187`) and `default-browser-policy.ts`'s own relay-path guard are intentional and untouched.

## Deliverables

- Updated pack doc, two framework docs, two hook test files (fixtures + lockstep assertion), one script comment, one subroutine doc cell.
- The phase-owner replacement convention recorded in `## Decision` below, applied per site.
- Passing `bun run hooks:typecheck` and the two touched hook test files.

## Inputs Reviewed

- Parent seed `issues/open/enforce-browser-core.md` with all eight operator-locked decisions.
- Operator-session inventory: global installs (`~/.claude/skills/browser-core/`, `~/.codex/skills/browser-core/`, the dev-browser symlink, no Codex dev-browser), legacy `SKILL.md` capability review.
- Both consultant positions plus two rebuttal rounds each (operator-requested deeper debate) in `planning/claude.md` and `planning/codex.md`.
- `.claude/docs/reference-index.md` browser rows; `.claude/docs/llm-context.md` skill naming contract; `.claude/docs/browser-packs.md`; `.claude/docs/browser-default.md`; `.claude/browser-core/README.md`; `.claude/skills/_shared/subroutines/connectors/browser-automation.md`; `.claude/schemas/browser-pack.schema.yaml`; `.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/docs/browser-pack-review.md`.

## Findings

- `browser-pack.schema.yaml` carries no `skill:` constraint and `pack.yaml` manifests have no skill field — the stale values live only in doc/pack prose snippets and fixture strings, so they validate cleanly today and fail only at runtime resolution.
- Framework skills follow `[prefix]-[action]-[object]` with prefixes `admin|arch|cast|design|dev|meta|test|write` (`.claude/docs/llm-context.md`); `dev-browser` matches no registered skill under `.claude/skills/`.
- `browser-core` is a global skill (shipped to `~/.claude/skills/` and `~/.codex/skills/`), not a blueprint-phase skill; blueprints reach it through a phase's `browser_packs:` list expanded by `invoke/browser-pack` into `connectors/browser-automation` calls (`.claude/docs/browser-packs.md`), and `docs/browser-default.md` Tier 3 forbids raw browser-core invocation.
- A blueprint phase's `skill:` is a phase-owner field with runtime semantics: `resolvePhaseActor` infers actor `skill` from any named skill, while `skill: manual` flips meaning with `checkpoint:` (`.claude/hooks/infrastructure/phase-actor.ts:72-82`), and `getActivePhaseSkill` returns null for manual phases, so a manual phase produces no skill handoff (`phase-actor.ts:256-263`).
- `subroutines:` targets resolve strictly under the named skill's own directory — `resolveSubroutinePath` joins `.claude/skills/<skill>/subroutines/<id>.md` with no `_shared` fallback (`.claude/hooks/infrastructure/subroutine-registry.ts:27-31`). An example that pairs `subroutines: [invoke/browser-pack]` with a skill lacking that skill-local file directs the runtime at a nonexistent procedure.
- The two competitor-search examples (`pack.md:42`, `browser-pack-authoring.md:523`) carry `subroutines: [invoke/browser-pack]`; the `inspect-landing` example (`browser-packs.md:45`) carries only `browser_packs:` with no `subroutines:` list, so it is not subject to the skill-local dispatch constraint.
- No live blueprint uses `browser_packs:` yet — the field exists only in docs, fixtures, and the schema. The examples ARE the convention until a first consumer lands; whatever they teach will be copied verbatim.
- No registered skill owns competitor-search or cart-mutation outcomes in a copy-paste-runnable phase shape: `arch-create-wireframe` is semantically adjacent but requires IA/navigation/business-type/output-path inputs and does not advertise a skill-local `invoke/browser-pack` target; no cart-mutation skill exists (bounded registry check via `reference-index.md` Skills rows).
- `test-audit-design-impeccable` explicitly captures browser evidence and permits an existing `browser_packs:` recipe (`.claude/skills/test-audit-design-impeccable/SKILL.md`), making it a truthful owner for the audit-context example and honest fixture material.
- `.claude/docs/browser-pack-review.md` defines append-only signoffs and promotion/deprecation discipline but no rule that a doc-only example correction resets pack status or triggers re-review.
- `visual-validation.md` Step 1 already documents the current broken-image cause: the component library opens as a `file://` URL, so root-relative `src` paths resolve against the drive root, not the repo root (`visual-validation.md:35-41`). The line-66 caveat mis-attributes this live limitation to the retired relay.

## Judge Synthesis

Both consultants agree on the frame: `skill:` is a phase-owner field, not a browser-engine field; `skill: browser-core` is invalid on naming and tier grounds; both relay remnants get prose-only corrections; verification is the same three commands plus the zero-hit sweep. The debate ran two rebuttal rounds (operator-requested) and eliminated four candidate values on live-machinery evidence:

- `browser-core` — global skill, not registered; teaches the forbidden Tier-3 shape (both consultants, independently).
- `skill: manual` + `actor: system` (Claude's original for pack-only phases) — `getActivePhaseSkill` returns null for manual phases, so nothing live proves a manual phase dispatches `invoke/browser-pack`; withdrawn by Claude in round 2.
- `arch-create-wireframe` (Codex's original for competitor examples) — semantically adjacent but not runnable as shown: missing required inputs, bounded-batch entry contract, and no skill-local `invoke/browser-pack` target; withdrawn by Codex in round 1 and re-rejected in round 2 when Claude's round-1 concession briefly revived it.
- `test-verify` for fixtures (Codex's original) — conceded to `test-audit-design-impeccable` in Codex's round 1 as more truthful to what real blueprints will contain; parse-neutral either way.

What survives is a single per-site value map both consultants endorse, plus two Claude-sourced items Codex accepted as rationale: the actor-inference rule recorded in the Decision (so a future example author doesn't reintroduce the `manual`/`checkpoint` trap), and the requirement that the placeholder substitution sentence appears at all three placeholder sites. Codex-sourced items Claude accepted: the `file://` attribution for Fork 2 with no live-capture gate, the skill-local dispatch constraint, and closing the pack re-review question at planning time. No open forks remain.

## Decision

**Replacement convention: the phase `skill:` value names the real registered framework skill that owns the example's outcome; where no registered skill can execute the displayed phase shape, use the marked placeholder `<owning-skill>` with one adjacent sentence requiring substitution with a registered phase skill.**

Per-site value map:

| Site | Replacement |
|---|---|
| `.claude/browser-packs/local-business-competitor-search/pack.md:42` | `<owning-skill>` + adjacent substitution sentence |
| `.claude/docs/browser-pack-authoring.md:523` (competitor worked example) | `<owning-skill>` + adjacent substitution sentence |
| `.claude/docs/browser-pack-authoring.md:558` (add-to-cart, Approval Boundary) | `<owning-skill>` + adjacent substitution sentence; `checkpoint: true` stays |
| `.claude/docs/browser-packs.md:45` (inspect-landing) | `skill: test-audit-design-impeccable` |
| `.claude/hooks/tests/test-blueprint-pack-refs.ts:136, 165, 226` | `test-audit-design-impeccable` |
| `.claude/hooks/tests/test-browser-packs-phase-field.ts:91, 128, 169` | `test-audit-design-impeccable`; update the line-148 expected value in lockstep |

Recorded rationale (binding on future example authors, no edits beyond the map above):

- Actor inference: any named skill (including a placeholder literal) infers actor `skill`; `skill: manual` changes meaning with `checkpoint:` (`manual` + `checkpoint: true` → inferred user phase, blocked from automation by `user-phase-gate`). Do not substitute `manual` into pack examples.
- Skill-local dispatch: `subroutines:` targets resolve under the named skill's own `subroutines/` directory. An example pairing `subroutines: [invoke/browser-pack]` with a concrete skill is only truthful if that skill ships that file.
- The placeholder is non-runtime teaching syntax, not a third runtime kind. When the first real blueprint consumes `local-business-competitor-search`, replace the placeholder with that consumer's registered skill in the same change.

Fork 2 (visual-validation caveat): reword line 66 to attribute possible broken images to native `file://` drive-root resolution of root-relative paths, consistent with the file's own Step 1 note; keep "verify composition and placement, not HTTP status" unchanged; no mandatory live capture gate.

Preview-server: delete only the `Matches relay pattern (relay.ts:1345)` citation from the comment; the containment implementation and its two-case description stay byte-for-byte.

Pack governance: no re-review task — the review guide has no re-review-on-edit rule; preserve the append-only `## Signoffs` section unchanged.

## Detailed Checklist

- [ ] `.claude/browser-packs/local-business-competitor-search/pack.md:42` — replace `skill: dev-browser` with `skill: <owning-skill>`; add the adjacent substitution sentence; preserve the `## Signoffs` section unchanged.
- [ ] `.claude/docs/browser-pack-authoring.md:523` — replace with `skill: <owning-skill>`; add the adjacent substitution sentence.
- [ ] `.claude/docs/browser-pack-authoring.md:558` — replace with `skill: <owning-skill>`; keep `checkpoint: true`; add the adjacent substitution sentence.
- [ ] `.claude/docs/browser-packs.md:45` — replace with `skill: test-audit-design-impeccable`.
- [ ] `.claude/hooks/tests/test-blueprint-pack-refs.ts:136, 165, 226` — replace fixture literals with `test-audit-design-impeccable`; change nothing else in those fixtures (invalid pack ids, invalid item types, and all other carried fields preserved).
- [ ] `.claude/hooks/tests/test-browser-packs-phase-field.ts:91, 128, 169` — replace fixture literals with `test-audit-design-impeccable`; update the line-148 assertion expected value in lockstep; preserve the `actor: 'skill'` carry assertion and every other assertion.
- [ ] `.claude/scripts/preview-server.ts:34` — delete the relay citation from the comment; keep the two-case traversal description and the containment expression unchanged.
- [ ] `.claude/skills/design-create-components/subroutines/validation/visual-validation.md:66` — reword the caveat to the `file://` drive-root resolution cause per Step 1's note; keep "verify composition and placement, not HTTP status".
- [ ] Verification: `bun run hooks:typecheck`; `bun .claude/hooks/tests/test-blueprint-pack-refs.ts`; `bun .claude/hooks/tests/test-browser-packs-phase-field.ts`; `rg -i 'dev-browser' .claude/` → zero hits.
- [ ] Convention conformance check: the substitution sentence is present at all three placeholder sites; no `actor:` fields were added anywhere; no `skill: manual` appears in any edited snippet.
- [ ] Preservation: connector doc relay-retirement notes, `default-browser-policy.ts` relay guard, `docs/browser-default.md` tier text, schemas, and pack execution machinery untouched; final diff reviewed against the Non-Goals list.
- [ ] Record the operator rollout note (machine-local symlink + `~/.agents/skills/dev-browser/` removal) in the implementation brief's rollout section.

## Acceptance Criteria

Zero dev-browser hits under `.claude/`, both touched hook test files pass, and hooks typecheck passes.

Expanded:

- `rg -i 'dev-browser' .claude/` returns zero hits.
- `bun .claude/hooks/tests/test-blueprint-pack-refs.ts` and `bun .claude/hooks/tests/test-browser-packs-phase-field.ts` pass (or their `hooks:verify` lane equivalents).
- `bun run hooks:typecheck` passes.
- Every edited site matches the per-site value map in `## Decision`; conformance is per-case convention conformance, not literal string equality across files.
- The substitution sentence appears at all three `<owning-skill>` sites.
- Both relay-era remnants are reworded or trimmed without losing the documented constraint.

## Constraints And Exclusions

No schema changes, no capability port, no enforcement work, no machine-local deletion; docs teaching-prose negation contexts stay.

Inherited operator-locked decisions binding this leaf: total purge with no legacy-name blocklist maintenance; series shape (enforcement is leaf 02, gated on this leaf via the declared dependency barrier); framework-work-only boundary; machine-local cleanup as rollout only.

## Done Means

The framework contains no trace of the dev-browser mechanism, every browser example teaches the browser-core-era phase-owner convention, and the hook suites pass.

## Grounding Anchors

- `.claude/docs/reference-index.md` — lookup surface for browser-core, browser-packs, and browser-doc rows.
- `.claude/docs/llm-context.md` — vocabulary source for the skill naming contract and issue lifecycle terms.
- `.claude/docs/browser-packs.md` — live contract for pack invocation and the location of the stale example.
- `.claude/docs/browser-default.md` — tier precedence constraining the replacement value.
- `.claude/docs/browser-pack-review.md` — signoff/promotion discipline; confirms no re-review-on-edit rule.
- `.claude/schemas/browser-pack.schema.yaml` — confirms no `skill:` field constraint exists.
- `.claude/schemas/blueprint.schema.yaml` — `skill:` field shape (`[prefix]-[name]` example) and `browser_packs:` field.
- `.claude/browser-core/README.md` — shipped-form contract for the two global install locations.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — connector contract and intentional relay-retirement teaching prose.
- `.claude/skills/_shared/subroutines/invoke/browser-pack.md` — pack execution contract; source of the orchestrator-dispatch tension.
- `.claude/hooks/infrastructure/phase-actor.ts` — `resolvePhaseActor` inference and `getActivePhaseSkill` manual-null behavior.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveSubroutinePath` skill-local resolution.
- `.claude/hooks/tests/test-browser-packs-phase-field.ts`, `.claude/hooks/tests/test-blueprint-pack-refs.ts` — live fixture surfaces carrying the stale value.
- `.claude/skills/test-audit-design-impeccable/SKILL.md` — replacement owner's browser-evidence contract.
- `.claude/skills/arch-create-wireframe/SKILL.md` — evidence for the rejected competitor-example owner.
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` — Step 1 `file://` note grounding the Fork 2 reword.
- `.claude/scripts/preview-server.ts` — the comment-only edit site and its containment guard.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `docs/browser-packs.md:45`, `docs/browser-pack-authoring.md:523+558`, and the live pack's `pack.md:42` present `skill: dev-browser` as a valid phase declaration, but the live registry under `.claude/skills/` contains no such skill and `llm-context.md`'s naming contract has no place for it — the value resolves only through a machine-local legacy symlink absent on the Codex side. This is the leaf's core tension; the Decision's value map resolves it.
- `visual-validation.md:66` attributes broken screenshot images to the retired relay, while the same file's Step 1 documents the current cause as native `file://` drive-root resolution for root-relative paths; the Decision preserves the warning and corrects only its cause.
- `invoke/browser-pack.md` Purpose says "skills and orchestrator phases" may invoke packs, but the live machinery proves only skill-side dispatch: `getActivePhaseSkill` returns null for manual phases (no handoff), `resolveSubroutinePath` resolves `subroutines:` targets only under a named skill's own directory, and no production blueprint carries `browser_packs:`. This tension is why the `<owning-skill>` placeholder is the correct convention today; revisit if orchestrator-phase pack dispatch ever lands as proven machinery.

## Addendum Log

- 2026-07-09: Materialized from parent seed `issues/open/enforce-browser-core.md` after the planning grill pass locked eight operator decisions in session "clean-up-browser"; supersedes the removed single-issue scaffold `replace-dev-browser`.
- 2026-07-09: Planning rebuttal round 2 captured the unresolved shared browser-pack dispatch tension for synthesis.
- 2026-07-09: Planning synthesis merged both consultant positions and both rebuttal rounds into the Decision's per-site value map; all forks resolved, awaiting approval.
