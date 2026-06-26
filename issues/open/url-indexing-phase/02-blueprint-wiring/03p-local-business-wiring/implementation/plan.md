# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/`

## Inherited Intent Snapshot

**Requested change.** Append a hard-gated `url-indexing` phase to `local-business-website.md` as the **terminal phase** (after the optional SEO excursion tail `seo-audit-offer -> seo-audit-call -> seo-fix-call`), sourcing canonical URLs via `dev-index-urls`, and wire it so indexing is reached on both the accept and decline paths.

**Execution outcome sought.** The blueprint validates green under `contracts:verify` and `hooks:verify` with the new terminal phase, two new blocking handoff-schema PCC rows (`PCC-LBW-915` accept, `PCC-LBW-916` decline), and consistent documentation surfaces. PCC-LBW-912/913/914 stay unchanged — nothing is re-pointed and no rows are renumbered (append, not insert).

**Why this implementation matters now.** One of three parallel blueprint wirings; the leaf-01 `dev-index-urls` skill is merged, so the `subroutines: [phases/index-from-sitemap]` reference resolves.

**Constraints and exclusions.** Edit only `local-business-website.md`. No `validate-handoff-schema.ts` change; no other blueprint; no indexer-skill edit. No runtime-handoff-object authoring or `skills:scan` — those belong to integration leaf `06s`.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Operator approval of this `I-synth` brief (advance to `I-ready`).

## Implementation Scope

A single surgical edit to `.claude/workspaces/website/blueprints/local-business-website.md`:

- **Coupled machine-checked unit** (must land atomically or `contracts:verify` fails): the `url-indexing` frontmatter phase plus the two blocking PCC rows that reference it.
- **Documentation-only surfaces** (verify-blind; correctness is eyes-only): Phase Index, Required Skills, User Checkpoints, Metadata count, and additive `## Handoffs` prose.
- **Deliberately omitted surface:** the Skill Assignments row (see Review Addendum, Fork 1).

## Non-Goals

- No edit to `validate-handoff-schema.ts` (it reads the runtime handoff object, not blueprint rows; a standard handoff-schema row needs no `.ts` change).
- No other blueprint file; no `dev-index-urls` skill edit; no `dev-build-astro` change.
- No change to PCC-LBW-912/913/914 or the SEO excursion tail semantics beyond adding `seo-audit-offer`'s decline-path edge to `url-indexing`.
- No runtime-handoff-object authoring, `framework:verify`, or `skills:scan` — owned by integration leaf `06s`.
- No workflow-diagram edit (the ASCII diagram shows neither a phase count nor the SEO tail).

## Deliverables

`local-business-website.md` carrying the terminal `url-indexing` phase, `PCC-LBW-915` and `PCC-LBW-916` expressing the converging accept/decline reachability, and updated Phase Index, Required Skills, User Checkpoints, Metadata, and additive `canonical_domain` Handoffs prose — validating green under `bun run contracts:verify` and `bun run hooks:verify`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Convergence runtime semantics (highest, deferred to `06s`, see Review Addendum Fork 2).** After this edit `seo-audit-offer` has two outgoing blocking handoff-schema rows (`PCC-LBW-913` accept, `PCC-LBW-916` decline) and `url-indexing` has two incoming (`915` + `916`) — the **first handoff-schema branch/merge anywhere in this blueprint**. Every existing phase sits on a single linear handoff-schema spine; `development-foundation-verify`'s convergence is built from other enforcement kinds (`905`/`906` `deterministic-deliverable-verification`, `902` `test-verify`) layered on that spine, not from a handoff-schema branch (`.claude/workspaces/website/blueprints/local-business-website.md`). `contracts:verify` is content with the two-edge shape (it classifies by appearance and dedupes by category — no `overclassified-phase`), but verify-green does **not** prove the orchestrator treats the two outgoing edges as mutually-exclusive conditional branches rather than both-required (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`). This is a runtime question, not a row-shape choice (handoff-schema is the only edge vocabulary). The rows are committed here as the correct static expression of the mandated reachability; the orchestrator conditional-edge confirmation is a hard precondition owned by `06s`.
- **`canonical_domain` runtime gap.** Schema-optional — it falls back to the optional `dev-index-urls` skill manifest, so `validate-handoff-schema` will not block a `url-indexing` handoff that omits it — but `index-from-sitemap` HALTs without a resolvable canonical host (`.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`). With indexing terminal, the host must traverse the full tail on whichever path runs. Documenting the obligation for both paths is in scope here; enforcing it at runtime is `06s` scope.
- **Coupling break.** Appending the frontmatter phase without the rows yields `unclassified-phase`; a row naming a phase absent from frontmatter yields `unknown-phase`. The ordered execution below keeps them atomic and gates them before any doc edit.
- **Silent doc drift (green-but-inconsistent).** Every documentation-only surface passes verify whether correct or wrong; the green-but-inconsistent document is the failure mode the eyes-only step exists to prevent.

## Ordered Execution Structure

Execute in this order so the coupled change is never half-applied and the real gate runs before verify-blind work.

1. **Append the frontmatter phase.** After `seo-fix-call` (the `invokes_blueprint: website/technical-seo-fix` line, currently line 196), before the frontmatter `---` close (line 197):
   ```yaml
     - name: url-indexing
       skill: dev-index-urls
       checkpoint: true
       subroutines:
         - phases/index-from-sitemap
   ```
   No `scope`, no `actor`, no `invokes_blueprint`.
2. **Add the two blocking rows** immediately after `PCC-LBW-914` (currently line 1198), mirroring the `PCC-LBW-913` shape exactly:
   - `| local-business-seo-fix-indexing-handoff | seo-fix-call | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-915 | .claude/hooks/validation/validate-handoff-schema.ts |` (accept path).
   - `| local-business-seo-offer-indexing-handoff | seo-audit-offer | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-LBW-916 | .claude/hooks/validation/validate-handoff-schema.ts |` (decline path).
   - `915`/`916` are free (LBW uses `001`-`027`, `902`-`914`, `928`-`929`); each `failure_code` unique.
3. **Run `bun run contracts:verify` now**, before any documentation edit. This is the real gate for the coupled change; getting it green first isolates any classification/row-shape error to steps 1-2.
4. **Documentation-only surfaces (by eye):**
   - **Phase Index:** append `| 33 | \`url-indexing\` | dev-index-urls | skill | Yes |` after row 32 (line 422). `Type` is `skill` (skilled phase with no scope/mode, like rows 2/9/11/14). No renumber of 30-32.
   - **Required Skills:** append `| dev-index-urls | Exists | development | \`/.claude/dev-index-urls/\` |` after the `arch-create-analytics-config` row (line 1275), mirroring the `dev-build-astro | Exists | development` shape; `dev` prefix maps to `development`.
   - **User Checkpoints:** append `14. **After Phase 33 (URL Indexing):** ...` after item 13 (line 1245), matching the `Phase NN` form items 12-13 use for the tail. No renumber.
   - **Metadata:** `33 phases` -> `34 phases` (line 206). Optionally extend the parenthetical to name the terminal indexing phase; the count is the locked edit, the parenthetical is polish.
   - **`## Handoffs`:** add one additive subsection after the `Phase 6a -> Phase 6b` block (the prose ends at line 1157) documenting `canonical_domain` carried from `deployment-go-live` go-live evidence into `url-indexing` on **both** paths: the accept path (`915`, via `seo-fix-call`) and the decline path (`916`, direct from `seo-audit-offer`). Call out the decline path explicitly — it is the new edge and the easier one to forget. This is new prose; there is no go-live/tail prose edge to re-point.
   - **Skill Assignments:** **omit** the `url-indexing` row (see Review Addendum Fork 1). The live table stops at `6-go-live` (line 939) and omits the entire SEO tail.
5. **Re-run `bun run contracts:verify` and `bun run hooks:verify`** — both stay green for a markdown-only edit (typecheck/selftest/mojibake are unaffected). Finish with a focused `rg` over `url-indexing`, `PCC-LBW-91[2-6]`, `seo-audit-offer`, `seo-audit-call`, `seo-fix-call`, and `canonical_domain` to confirm consistency.

## Review Addendum

Both implementation consultants converged on the substance: one surgical edit to `local-business-website.md`; no validator/skill/other-blueprint change; terminal `url-indexing`; keep `912/913/914`; add `915`/`916`; `canonical_domain` as a runtime/HALT obligation; coupled frontmatter+rows landed atomically and gated first; the stale brief rewritten before execution. The synthesis resolutions:

### Fork 1 — Skill Assignments row: OMIT (refines the planning checklist)

The approved planning brief Decision item 6 lists adding the Skill Assignments `url-indexing` row. Both consultants, after grounding the live file, recommend **omitting** it: the `## Skill Assignments` table stops at `6-go-live` and omits the **entire** SEO tail — `seo-audit-offer`, `seo-audit-call`, and `seo-fix-call` are all absent — and uses the older `6-go-live`/`6a`/`5a` label scheme, not the Phase-NN scheme the tail uses elsewhere (`.claude/workspaces/website/blueprints/local-business-website.md`). Adding a lone `url-indexing` row would create an orphan in a table its sibling tail phases already skip. The surface is documentation-only and verify-blind, so the decision is pure internal consistency — and consistency (the very goal of planning Decision item 6) points to omit. **Resolution: omit.** This consciously refines the operator-approved checklist based on implementation grounding; the operator can restore the row at the approval gate if literal adherence to Decision item 6 is preferred.

### Fork 2 — Convergence runtime semantics: rows committed here, runtime confirmation owned by `06s`

Claude flagged that committing `seo-audit-offer`'s second outgoing handoff-schema edge introduces the first handoff-schema branch/merge in the blueprint and that verify-green does not prove the orchestrator reads the two edges as conditional/mutually-exclusive. Codex framed the same fact as an integration boundary: this leaf declares the static blueprint edges; runtime handoff authoring and full framework verification belong to `06s`. **Resolution (merged):** commit `915`/`916` here — they are the only available edge vocabulary, they pass this leaf's real gate (`contracts:verify`), and they correctly express the operator-mandated convergence (decision 5: indexing always runs). The orchestrator conditional-edge confirmation is recorded as a **hard open item carried to integration leaf `06s`**: `06s` must confirm the orchestrator treats `seo-audit-offer`'s two outgoing edges as mutually-exclusive (decline -> `916`, accept -> `913`) before the convergence is runtime-correct, and retains authority to revise `915`/`916` if the runtime demands a different idiom. This leaf does not expand into runtime routing and does not reopen the convergence decision.

### Agreed and recorded (no fork)

- **`canonical_domain` prose names both paths.** Adopted Codex's sharpening: the additive Handoffs prose documents the carried host on the accept path (`915`) and the decline path (`916`), with the decline path called out as the new, easy-to-miss edge.
- **Stale-brief rewrite scope.** The rewrite fixes the superseded Inherited Intent Snapshot ("after go-live, before seo-offer", "re-pointed handoffs") — not just the old `Status: Blocked` line — so `implement-issue` inherits a contract whose stated goal matches the terminal-placement design. Done in this synthesis.
- **No `914`-style self-row for `url-indexing`.** Intentional and shared: the hard gate is `checkpoint: true` + the `dev-index-urls` all-accepted HALT; `915`/`916` provide lifecycle continuity only. `seo-fix-call`'s self-referential `PCC-LBW-914` (`deterministic-deliverable-verification`, kind `checkpoint`) is not mirrored.

## Regression Checklist

- [ ] `bun run contracts:verify` green — the real gate (frontmatter phase classified once as blocking via two `consumed_by` appearances; no `unclassified-phase`/`unknown-phase`/`overclassified-phase`/`duplicate-failure-code`).
- [ ] `bun run hooks:verify` green (typecheck/selftest/mojibake; markdown-only edit keeps it green).
- [ ] PCC-LBW-912/913/914 and the entire SEO excursion tail unchanged.
- [ ] No renumber of Phase Index rows 30-32 or User Checkpoints 12-13.
- [ ] New content ASCII-only; existing box-drawing characters undisturbed (mojibake scan).
- [ ] Focused `rg` audit: `url-indexing`, `PCC-LBW-91[2-6]`, `seo-audit-offer`, `seo-audit-call`, `seo-fix-call`, `canonical_domain`, `dev-index-urls`.

## Rollout Notes

No runtime rollout; documentation/blueprint change only. Leaf-01 `dev-index-urls` skill is merged, so the pinned `subroutines: [phases/index-from-sitemap]` reference resolves. The runtime decline-path handoff authoring and orchestrator conditional-edge confirmation are sequenced into integration leaf `06s`, not this leaf.

## Done Means

`local-business-website.md` runs a hard-gated terminal `url-indexing` phase after the optional SEO tail, reachable on both the accept (`915`) and decline (`916`) paths, validating green under `contracts:verify` and `hooks:verify`, with Phase Index, Required Skills, User Checkpoints, Metadata, and additive `canonical_domain` Handoffs prose consistent, the Skill Assignments row intentionally omitted, and the orchestrator conditional-edge confirmation handed to `06s`.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`

## Doc/Code Tensions

- **Planning Decision item 6 (add Skill Assignments row) vs live table.** Diverged: the live `## Skill Assignments` table stops at `6-go-live` (line 939) and omits the entire SEO tail. Synthesis refines the checklist to omit the row (Fork 1); flagged for operator at the approval gate.
- **Inherited Intent Snapshot placement language vs operator decision 4/5.** Diverged in the prior scaffold ("after go-live, before seo-offer", "re-pointed handoffs"); corrected in this rewrite to terminal placement + two new rows, nothing re-pointed.
- **`canonical_domain` schema-optional vs runtime-required.** Confirmed: falls back to the optional skill manifest (not validation-blocked); `index-from-sitemap` HALTs at runtime without a resolvable canonical host. Documented for both paths here; enforced at runtime by `06s`.
- **Handoff-schema branch/merge idiom.** Confirmed first-of-its-kind in this blueprint: every existing phase is on a single linear handoff-schema spine, and `development-foundation-verify`'s convergence is built from non-handoff-schema enforcement kinds. `contracts:verify` accepts the two-edge shape; orchestrator conditional-edge semantics confirmation is owned by `06s` (Fork 2).

## Addendum Log

- 2026-06-26: Implementation synthesis. Rewrote the stale scaffold into the execution brief from both substantive independent positions and both rebuttals. Resolved Fork 1 (Skill Assignments row → omit, refining planning Decision item 6 to match the tail precedent; operator may restore at approval) and Fork 2 (convergence runtime semantics → commit `915`/`916` here as the correct static edges, hand the orchestrator conditional-edge confirmation to integration leaf `06s`). Adopted both-paths `canonical_domain` prose; corrected the superseded Inherited Intent Snapshot placement/re-point language; confirmed the intentional omission of a `914`-style self-row. Re-grounded all execution anchors against the live blueprint (frontmatter tail 196/197, metadata 206, Phase Index row 32 at 422, Skill Assignments stop at 939, User Checkpoints item 13 at 1245, Required Skills end at 1275, Handoffs prose end at 1157, blocking rows 912-914 at 1196-1198). Leaf advances to `I-synth` pending execution-ready approval.
- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval and the leaf-01 barrier (both now satisfied).
