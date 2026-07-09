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

Observable end state: `rg -i 'dev-browser' .claude/` returns zero hits; the pack doc, both framework docs, and both hook test files carry a phase `skill:` value that names a real framework skill surface (or an explicitly marked placeholder); the preview-server comment states its traversal constraint without citing legacy code; the visual-validation caveat either describes actual browser-core behavior or is removed.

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
- Teaching negation-prose stays: the connector doc's relay-retirement notes (`browser-automation.md:183-187`) and `default-browser-policy.ts`'s own relay-path guard are intentional and untouched.

## Deliverables

- Updated pack doc, two framework docs, two hook test files (fixtures + lockstep assertion), one script comment, one subroutine doc cell.
- A recorded convention decision for the replacement `skill:` value, applied consistently across all five files.
- Passing `bun run hooks:typecheck` and the two touched hook test files.

## Inputs Reviewed

- Parent seed `issues/open/enforce-browser-core.md` with all eight operator-locked decisions.
- Operator-session inventory: global installs (`~/.claude/skills/browser-core/`, `~/.codex/skills/browser-core/`, the dev-browser symlink, no Codex dev-browser), legacy `SKILL.md` capability review.
- `.claude/docs/reference-index.md` browser rows; `.claude/docs/llm-context.md` skill naming contract; `.claude/docs/browser-packs.md`; `.claude/docs/browser-default.md`; `.claude/browser-core/README.md`; `.claude/skills/_shared/subroutines/connectors/browser-automation.md`; `.claude/schemas/browser-pack.schema.yaml`.

## Findings

- `browser-pack.schema.yaml` carries no `skill:` constraint and `pack.yaml` manifests have no skill field — the stale values live only in doc/pack prose snippets and fixture strings, so they validate cleanly today and fail only at runtime resolution.
- Framework skills follow `[prefix]-[action]-[object]` with prefixes `admin|arch|cast|design|dev|meta|test|write` (`.claude/docs/llm-context.md`); `dev-browser` matches no registered skill under `.claude/skills/`.
- `browser-core` is a global skill (shipped to `~/.claude/skills/` and `~/.codex/skills/`), not a blueprint-phase skill; blueprints reach it through a phase's `browser_packs:` list expanded by `invoke/browser-pack` into `connectors/browser-automation` calls (`.claude/docs/browser-packs.md`).
- `docs/browser-default.md` Tier 3 forbids raw browser-core invocation, which argues against writing `skill: browser-core` in examples.

## Recommended Direction

Replace the phase-declaration values per a settled convention decision, update the lockstep fixture assertion, and reword the two relay-era remnants without losing the constraints they documented.

Reasoning the seed and grounding support: examples should teach a pattern an author can copy verbatim without violating the naming contract or the tier policy; fixtures should stay honest to what real blueprints contain; the two prose remnants documented real constraints (path-traversal guard, screenshot image-availability caveat) whose current truth must be restated in browser-core-era terms, not merely deleted.

## Decision Framing

- **Fork 1 — Replacement `skill:` value.** (a) `skill: browser-core` — matches operator phrasing but names a global skill in a framework-skill field and edges toward the Tier-3 pattern; (b) a real framework skill per example context (e.g. a skill that actually drives browser validation); (c) a marked placeholder like `<phase-skill>` in docs while fixtures use a real skill name. Settled decisions do not lock this fork; consultants must resolve it against the blueprint `skill:` convention and tier policy.
- **Fork 2 — visual-validation caveat.** Verify whether broken-image screenshots still occur under browser-core's render path before rewording; if the limitation is gone, drop the caveat rather than rewrite it.
- Inherited settled decisions (not re-opened): total purge, no legacy blocklist, series shape, enforcement deferred to leaf 02.

## Detailed Checklist

- [ ] Settle Fork 1 and record the convention in this brief's Decision section at synthesis.
- [ ] `.claude/browser-packs/local-business-competitor-search/pack.md:42` — apply the replacement; confirm `docs/browser-pack-review.md` signoff/status rules do not require pack re-review for a doc-only edit.
- [ ] `.claude/docs/browser-packs.md:45` — apply the replacement in the invocation example.
- [ ] `.claude/docs/browser-pack-authoring.md:523, 558` — apply the replacement in both examples.
- [ ] `.claude/hooks/tests/test-blueprint-pack-refs.ts:136, 165, 226` — replace fixture values.
- [ ] `.claude/hooks/tests/test-browser-packs-phase-field.ts:91, 128, 169` — replace fixture values; update the line-148 literal assertion in lockstep.
- [ ] `.claude/scripts/preview-server.ts:34` — reword the comment to state the traversal constraint on its own terms.
- [ ] `.claude/skills/design-create-components/subroutines/validation/visual-validation.md:66` — verify the limitation under browser-core, then reword or drop (Fork 2).
- [ ] Verification: `bun run hooks:typecheck`; run both touched test files; regression sweep `rg -i 'dev-browser' .claude/` → zero hits.
- [ ] Preservation: connector doc relay-retirement notes, `default-browser-policy.ts` relay guard, and `docs/browser-default.md` tier text untouched.
- [ ] Record the operator rollout note (machine-local symlink + `~/.agents/skills/dev-browser/` removal) in the implementation brief's rollout section.

## Acceptance Criteria

Zero dev-browser hits under `.claude/`, both touched hook test files pass, and hooks typecheck passes.

Expanded:

- `rg -i 'dev-browser' .claude/` returns zero hits.
- `bun .claude/hooks/tests/test-blueprint-pack-refs.ts` and `bun .claude/hooks/tests/test-browser-packs-phase-field.ts` pass (or their `hooks:verify` lane equivalents).
- `bun run hooks:typecheck` passes.
- The replacement value is identical in convention across all five files and consistent with `llm-context.md` naming and `browser-default.md` tiering.
- Both relay-era remnants are reworded or removed without losing the documented constraint.

## Constraints And Exclusions

No schema changes, no capability port, no enforcement work, no machine-local deletion; docs teaching-prose negation contexts stay.

Inherited operator-locked decisions binding this leaf: total purge with no legacy-name blocklist maintenance; series shape (enforcement is leaf 02, gated on this leaf via the declared dependency barrier); framework-work-only boundary; machine-local cleanup as rollout only.

## Done Means

The framework contains no trace of the dev-browser mechanism, every browser example teaches the browser-core-era pattern, and the hook suites pass.

## Grounding Anchors

- `.claude/docs/reference-index.md` — lookup surface for browser-core, browser-packs, and browser-doc rows.
- `.claude/docs/llm-context.md` — vocabulary source for the skill naming contract and issue lifecycle terms.
- `.claude/docs/browser-packs.md` — live contract for pack invocation and the location of the stale example.
- `.claude/docs/browser-default.md` — tier precedence constraining the replacement value.
- `.claude/schemas/browser-pack.schema.yaml` — confirms no `skill:` field constraint exists.
- `.claude/browser-core/README.md` — shipped-form contract for the two global install locations.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — connector contract and intentional relay-retirement teaching prose.
- `.claude/hooks/tests/test-browser-packs-phase-field.ts`, `.claude/hooks/tests/test-blueprint-pack-refs.ts` — live fixture surfaces carrying the stale value.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `docs/browser-packs.md:45`, `docs/browser-pack-authoring.md:523+558`, and the live pack's `pack.md:42` present `skill: dev-browser` as a valid phase declaration, but the live registry under `.claude/skills/` contains no such skill and `llm-context.md`'s naming contract has no place for it — the value resolves only through a machine-local legacy symlink absent on the Codex side. This is the leaf's core tension.
- `visual-validation.md:66` documents a relay-era limitation whose persistence under browser-core is unverified; Fork 2 requires a live check before rewording.

## Addendum Log

- 2026-07-09: Materialized from parent seed `issues/open/enforce-browser-core.md` after the planning grill pass locked eight operator decisions in session "clean-up-browser"; supersedes the removed single-issue scaffold `replace-dev-browser`.
