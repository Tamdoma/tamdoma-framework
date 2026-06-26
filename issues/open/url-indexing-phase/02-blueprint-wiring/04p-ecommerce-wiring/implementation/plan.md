# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/04p-ecommerce-wiring/`

Status: Ready for execution-readiness approval (synthesized; awaiting `I-ready`).

## Inherited Intent Snapshot

**Requested change.** Append a hard-gated `url-indexing` phase as the **terminal** phase of `ecommerce-website.md` (after the optional SEO excursion tail `seo-audit-offer -> seo-audit-call -> seo-fix-call`), wired so it runs last on every lifecycle path (PCC-ECOM namespace).

**Execution outcome sought.** The blueprint validates green under `framework:verify` with the new terminal phase, two new blocking handoff-schema PCC rows (`037` accept-path, `038` decline-path), and the existing go-live/seo contracts (`034`/`035`/`036`) left untouched.

**Why this implementation matters now.** A gone-live ecommerce site must index the best available version of itself as the very last step — the SEO-fixed version when the excursion runs, the go-live version when the operator declines it. One of three parallel blueprint wirings behind the leaf-01 barrier.

**Constraints and exclusions.** Edit only `.claude/workspaces/website/blueprints/ecommerce-website.md`; no `validate-handoff-schema.ts` change; no other blueprint; no `dev-index-urls` skill edit.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** This synthesized brief plus operator execution-readiness approval (`I-ready`). The leaf-01 dependency barrier is already satisfied (leaves 01/02 at `D-merge`), so the pinned-subroutine reference validates today.

## Implementation Scope

One single-file edit to `.claude/workspaces/website/blueprints/ecommerce-website.md`. Because the phase is appended at the end (not inserted mid-tail), every surface grows by one append at the bottom of its block — there is no renumber and no re-point of any existing row. The full surface set: `phases:` frontmatter, Phase Index, Skill Assignments, Phase Contracts (Blocking), User Checkpoints, metadata. The `## Phases` narrative and `## Handoffs` prose are deliberately left unchanged.

## Non-Goals

- No `validate-handoff-schema.ts` change (standard handoff-schema rows use the generic validator; the only per-blueprint hardcoded path is the unrelated `PCC-DLPR-003` exception).
- No other blueprint file; no `dev-index-urls` skill edit.
- No re-point or rename of `PCC-ECOM-034` (terminal placement keeps `deployment-go-live -> seo-audit-offer` true).
- No frontmatter handoff-input schema (`canonical_domain`/`sitemap_url`/`log_path` are runtime/handoff-layer, not blueprint frontmatter).
- No `### Phase 6f` narrative (deferred — see Ordered Execution Structure step E5 and the Review Addendum).
- No "completing" the curated `## Handoffs` prose / Skill Assignments / `## Phases` tails beyond the single `6f` additions named below.
- No runtime-handoff-object authoring; runtime resolution of the accept/decline branch belongs to the `06s-framework-verify` integration leaf.

## Deliverables

`.claude/workspaces/website/blueprints/ecommerce-website.md` carrying the terminal `url-indexing` phase (`6f`), two new blocking handoff-schema PCC rows (`PCC-ECOM-037` accept-path + `PCC-ECOM-038` decline-path), and appended Phase Index, Skill Assignments, and User Checkpoints rows plus the `33 -> 34` metadata bump — with `034`/`035`/`036`, the `## Handoffs` prose, and the `## Phases` narrative left intact — validating green under `framework:verify`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The only added complexity versus a naive single-edge append is the two-edge always-index-last branch (`037` + `038`), which lock 5 requires; everything else is a uniform append.

## Risks

1. **The branch is the one verifier-facing novelty.** `seo-audit-offer` gaining a second outgoing row (`038` decline, alongside `035` accept) and `url-indexing` carrying two incoming rows (`037`, `038`) is the only place this leaf departs from the blueprint's uniform single-successor shape. It is verify-clean (the coverage pass has no DAG/single-successor/id-text check), but a typo in `produced_by`/`consumed_by` that does not match a frontmatter `name:` exactly is the single most likely `unknown-phase` failure. Mitigation: copy phase names verbatim from the frontmatter entries.
2. **`037` vs `036` proximity.** Both rows touch `seo-fix-call`. `036` (`ecommerce-seo-fix-return-gate`) is a `deterministic-deliverable-verification` self-loop checkpoint (`seo-fix-call -> seo-fix-call`); `037` is the forward handoff-schema edge (`seo-fix-call -> url-indexing`). Different enforcement, different `consumed_by`, different failure code — no collision, but they must not be conflated or merged during the edit.
3. **Row insertion point.** Appending `037`/`038` at the literal end of the Phase Contracts table (below the barrier/verification band) would verify green but split the two indexing edges away from the contiguous go-live->seo handoff tail and drop them below unrelated rows. Insert immediately after `036` instead (step E4).
4. **Frontmatter `scope` invention.** Adding a `scope:`/mode value the skill does not define would be an invented key. Resolve by reading `dev-index-urls` first (pre-flight P3), then omit if single-mode.
5. **Metadata/diagram drift.** Forgetting the `33 -> 34` bump, or assuming the ASCII Workflow Diagram needs a tail edit it does not, are the two metadata-surface slips.
6. **Non-ASCII residue.** New rows must stay ASCII (mojibake scan in `framework:verify`).
7. **Wrong verification target.** A green `hooks:verify` alone does not prove the PCC table shape; the PCC scans live in `framework:verify`. The acceptance gate is `framework:verify`.

## Ordered Execution Structure

All instructions are anchor-based; the parenthetical line numbers are current-evidence only and will drift as soon as the file is edited.

### Pre-flight
- **P1.** Re-derive lifecycle phase from the control root: `bun issues/.scripts/lifecycle.ts phase series url-indexing-phase ecommerce-wiring`.
- **P2.** Confirm the dependency barrier: `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` exists and `dev-index-urls` is registry-present.
- **P3.** Read `.claude/skills/dev-index-urls/SKILL.md` to decide the frontmatter `scope`/mode shape; if the skill is single-mode, omit `scope` rather than invent a value.
- **P4.** Re-grep `PCC-ECOM-037`, `PCC-ECOM-038`, `ecommerce-fix-indexing-handoff`, `ecommerce-offer-indexing-handoff` repo-wide to confirm no live collision before writing.

### Edit `.claude/workspaces/website/blueprints/ecommerce-website.md` (single file)
- **E1. Frontmatter.** Append the `url-indexing` phase entry as the last phase, immediately after the `seo-fix-call` entry and before the frontmatter `---` close (~line 198). Mirror the skill-backed `deployment-go-live` shape, not the manual `seo-*` shape:
  ```yaml
    - name: url-indexing
      skill: dev-index-urls
      checkpoint: true
      subroutines:
        - phases/index-from-sitemap
  ```
  No `actor` (the skill-backed `deployment-go-live` omits it; only manual `seo-*` phases set it). No invented `inputs:`. `scope` omitted per P3.
- **E2. Phase Index.** Append after the `6e` row, at the end of the Phase Index table (~line 432); mirror the `6-go-live` row's 6-column shape; `6c/6d/6e` unchanged:
  ```
  | 6f | url-indexing | dev-index-urls | single dispatch | indexing acceptance + checkpoint | Yes |
  ```
- **E3. Skill Assignments.** Append after the final row (`6-go-live`, ~line 965). This table omits the manual `6c/6d/6e` because they are not skill-backed; `url-indexing` IS skill-backed, so it belongs here:
  ```
  | 6f | dev-index-urls | log | indexing acceptance report + execution log |
  ```
- **E4. Phase Contracts (Blocking).** Insert the two new rows immediately after `PCC-ECOM-036` (`ecommerce-seo-fix-return-gate`, ~line 1216), BEFORE the barrier/verification band that begins below it (~line 1217+), keeping the go-live->seo->indexing handoff tail contiguous. Copy the exact 10-column handoff-schema shape of `034`:
  ```
  | `ecommerce-fix-indexing-handoff` | seo-fix-call | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-ECOM-037 | .claude/hooks/validation/validate-handoff-schema.ts |
  | `ecommerce-offer-indexing-handoff` | seo-audit-offer | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-ECOM-038 | .claude/hooks/validation/validate-handoff-schema.ts |
  ```
  `037` is the excursion-ran path; `038` is the excursion-declined path; together they are lock 5. Phase names copied verbatim from the frontmatter `name:` entries. Confirm `034`/`035`/`036` are byte-for-byte unchanged.
- **E5. `## Phases` narrative — DEFER (no edit).** Do not add a `### Phase 6f` block. The narrative section ends at `### Phase 6a: Analytics Apply` (~line 905); the `seo-*` tail (`6c/6d/6e`) is narrative-free, so a lone `6f` block would jump that gap and read as a narrative island. Keeping the tail uniformly narrative-free is the more consistent, lower-diff choice, and the planning brief marks the narrative optional/deferrable.
- **E6. User Checkpoints.** Append after the current final item (item 11, ~line 1256); no renumber; `6c`/`6e` labels stay stable:
  ```
  12. **After Phase 6f (URL Indexing):** Confirm canonical URLs were accepted for indexing, or waive at the checkpoint
  ```
- **E7. Metadata + diagram.** Bump `Complexity: 33 phases` -> `34 phases` (~line 207). Inspect the Workflow Diagram (begins ~line 210); the SEO tail is not enumerated phase-by-phase there, so confirm and leave it unchanged.
- **E8. `## Handoffs` prose.** Confirm left unchanged (curated; it stops before the SEO span, so there is nothing to re-point).

## Review Addendum

Implementation synthesis outcome (2026-06-26). Both consultant positions converge on the execution spine above; synthesis settled the open points as follows:

- **C1 — stale-brief migration (resolved by this synthesis).** The prior on-disk implementation brief said `Status: Blocked` / `P-draft` and framed the work as a mid-tail insertion "after go-live, before seo-offer" — both superseded by the approved terminal-placement planning decision. Codex flagged it; Claude conceded it. This synthesis rewrite performs the migration: the brief now carries the terminal contract, the stale block is removed, and the executor reads only the terminal framing. This is a hard precondition that is now met before `I-ready`.
- **C2 — insertion point (adopt: after `036`).** Codex specified the two rows but not their position; Claude filled it. Both rebuttals agree: insert `037`/`038` immediately after `036`, before the barrier/verification band (step E4).
- **C3 — frontmatter `scope` pre-flight (adopt).** Frontmatter shape is agreed (`name`/`skill`/`checkpoint`/`subroutines`; no `actor`, no `inputs:`). The one refinement: read `dev-index-urls` before defaulting `scope` to omit, rather than silently assuming single-mode (step P3).
- **C4 — `### Phase 6f` narrative (resolved: defer).** This was the one open editorial fork (Claude leaned write-the-short-block on skill-backing grounds; Codex leaned defer for minimal diff). Settled on live evidence: the `## Phases` narrative section ends at `### Phase 6a` (line 905), and `6c/6d/6e` are narrative-free, so a `6f` block would create a narrative island after a three-phase gap — less consistent than a uniformly narrative-free tail. Combined with the planning brief's optional/deferrable marking and the minimal-diff posture, the synthesized decision is to defer (step E5). Non-gating either way.
- **Anchor-based instructions (adopt).** Per Codex's rebuttal, the execution steps are stated as anchors ("append after `seo-fix-call`", "insert after `PCC-ECOM-036`", "append after the final User Checkpoints item"); line numbers are current-evidence parentheticals only.

No factual divergence between the two positions on the live surface; both confirm the frontmatter tail ends at `seo-fix-call`, `Complexity: 33 phases`, and only `034`/`035`/`036` carry the go-live/SEO-tail contracts.

## Regression Checklist

- [ ] `bun run framework:verify` green for this blueprint (`contracts:verify`, `skills:scan`, `sections:scan`, `test:index-urls-runner`): `url-indexing` classified by `037`+`038`; no `unknown-phase`, evidence-mismatch, non-canonical-evidence, empty-artifact-cell, or `duplicate-failure-code`.
- [ ] `bun run hooks:verify` green (necessary, not the acceptance proof — it skips the PCC-row scans).
- [ ] Runtime sanity: a blueprint handoff naming `url-indexing` resolves the pinned `phases/index-from-sitemap` subroutine (no `phase-not-in-blueprint` / `Subroutine file not found`).
- [ ] `034`/`035`/`036` byte-for-byte unchanged; SEO excursion tail (`6c/6d/6e`) and curated `## Handoffs` / Skill Assignments / `## Phases` shapes preserved.
- [ ] All new content ASCII (mojibake scan clean).

## Rollout Notes

No runtime rollout; this is a blueprint data change. Requires the leaf-01 skill (`dev-index-urls`) and the `phases/index-from-sitemap` subroutine present on mainline for the pinned subroutine reference to validate — satisfied (leaves 01/02 at `D-merge`). The runtime resolution of the accept/decline branch is exercised by the `06s-framework-verify` integration leaf, not here.

## Done Means

`ecommerce-website.md` runs a hard-gated `url-indexing` phase as the final step on every lifecycle path — reached via `seo-fix-call -> url-indexing` (`PCC-ECOM-037`) when the SEO excursion runs and `seo-audit-offer -> url-indexing` (`PCC-ECOM-038`) when it is declined — validating green under `framework:verify`, with the existing go-live/seo-offer/seo-fix contracts and curated prose left intact.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `package.json`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- **Stale on-disk implementation brief vs approved terminal decision.** The prior `implementation/plan.md` carried `Status: Blocked` / `P-draft` and mid-tail "after go-live, before seo-offer" wording superseded by the terminal-placement planning synthesis. Resolved: migrated to the terminal contract by this implementation synthesis (C1).
- **Narrative discriminator (skill-backing vs tail position).** Claude argued narrative presence tracks skill-backing; the live `## Phases` section shows narratives ending at `### Phase 6a` with the manual `seo-*` tail narrative-free, which is consistent with both readings. Resolved on the structural-consistency ground (a `6f` narrative would be an island after the narrative-free `6c/6d/6e` gap): defer the narrative.
- **"Run `hooks:verify`" for PCC checks.** The PCC-row scans live in `framework:verify`, not `hooks:verify`. Resolved: acceptance gate is `framework:verify`; `hooks:verify` is a necessary-not-sufficient additional check.

## Addendum Log

- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval and the leaf-01 barrier.
- 2026-06-26: Implementation synthesis. Migrated the stale brief to the approved terminal-placement contract (C1), resolved the insertion point (C2: after `036`), the `scope` pre-flight (C3: read the skill, omit if single-mode), and the narrative fork (C4: defer, on the live narrative-island evidence). Adopted anchor-based execution steps per Codex's rebuttal. Rewrote Inherited Intent, Scope, Non-Goals, Deliverables, Risks, Ordered Execution Structure, Review Addendum, Regression Checklist, Rollout Notes, Done Means, Grounding Anchors, and Doc/Code Tensions. Both implementation consultant files carry substantive independent positions plus rebuttal addendums; leaf advances `I-draft -> I-synth` pending operator execution-readiness approval.
