# Position

The approved planning decision (terminal placement + always-index-last) translates into the **lowest-complexity edit shape this blueprint allows**: a pure append of one frontmatter phase plus two new blocking contract rows, with no renumber and no re-point of any existing row. I confirmed this against the live file — `seo-fix-call` is the last frontmatter phase (the `---` close sits at `.claude/workspaces/website/blueprints/ecommerce-website.md:198`), the Phase Index stops at `6e` (`.claude/workspaces/website/blueprints/ecommerce-website.md:432`), Skill Assignments stops at `6-go-live` (`.claude/workspaces/website/blueprints/ecommerce-website.md:965`), the blocking contracts run `034`/`035`/`036` at lines 1214–1216 with barrier/verification rows below them, and User Checkpoints stop at item 11 (`.claude/workspaces/website/blueprints/ecommerce-website.md:1256`). Every named edit is an append at the bottom of its surface, so the diff is additive and touches nothing that already validates.

There is exactly **one structurally novel thing** in this whole leaf: `seo-audit-offer` will carry two outgoing blocking rows (`035` accept → `seo-audit-call`, `038` decline → `url-indexing`) and `url-indexing` will carry two incoming rows (`037`, `038`). Every other phase in this blueprint has a single linear successor. This branch is what lock 5 (always index last on both paths) demands, and the static coverage verifier accepts it because it only checks that each `produced_by`/`consumed_by` names a real frontmatter phase and that failure codes are unique — it has no DAG-shape, single-successor, or id-text check (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/workflow/scripts/contracts-verify.ts`). So the execution risk is not "will the branch verify" (it will); it is the handful of human-judgment details the planning brief deliberately left to implementation: the frontmatter `scope`/`actor` shape, where the two rows are inserted, and whether the `### Phase 6f` narrative is written. My recommendation pins each of those.

The execution is a single-file edit to `.claude/workspaces/website/blueprints/ecommerce-website.md`. No validator change, no second blueprint, no skill edit — confirmed consistent with the inherited constraints and with the live validator, whose only per-blueprint hardcoded path is the unrelated `PCC-DLPR-003` exception (`.claude/hooks/validation/validate-handoff-schema.ts`).

# Recommended Direction

Execute as one ordered, additive edit pass to `ecommerce-website.md` only.

**1. Frontmatter phase (append after line 197, before the `---` at line 198).** Mirror the skill-backed `deployment-go-live` shape (`.claude/workspaces/website/blueprints/ecommerce-website.md:178`), not the manual `seo-*` shape:

```yaml
  - name: url-indexing
    skill: dev-index-urls
    checkpoint: true
    subroutines:
      - phases/index-from-sitemap
```

Do **not** set `actor` (go-live, the comparable skill-backed phase, omits it; only the manual `seo-*` phases set `actor`). Do **not** invent an `inputs:` block (lock: `canonical_domain`/`sitemap_url`/`log_path` are runtime/handoff-layer, not blueprint frontmatter). The one open execution check: confirm whether `dev-index-urls` defines a `scope`/mode vocabulary by reading its skill before deciding whether a `scope:` key belongs — if the skill is single-mode, omit `scope` rather than invent a value (`.claude/skills/dev-index-urls/SKILL.md`).

**2. Phase Index (append one row after line 432).** Keep the 6-column shape of row `6-go-live` (`.claude/workspaces/website/blueprints/ecommerce-website.md:429`):

```
| 6f | url-indexing | dev-index-urls | single dispatch | deliverable + checkpoint | Yes |
```

**3. Skill Assignments (append one row after line 965).** This table deliberately omits the manual `6c/6d/6e` rows because they are not skill-backed; `url-indexing` IS skill-backed, so it belongs here:

```
| 6f | dev-index-urls | log | indexing acceptance report + execution log |
```

**4. Two blocking contract rows — insert immediately after `036` (line 1216), NOT at the end of the table.** The rows 1214→1216 read as the linear go-live→seo tail; placing `037`/`038` right after `036` keeps the flow contiguous and human-truthful, before the barrier/verification rows at 1217+. Both rows copy the exact 10-column handoff-schema shape of `034` (`.claude/workspaces/website/blueprints/ecommerce-website.md:1214`):

```
| `ecommerce-fix-indexing-handoff` | seo-fix-call | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-ECOM-037 | .claude/hooks/validation/validate-handoff-schema.ts |
| `ecommerce-offer-indexing-handoff` | seo-audit-offer | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-ECOM-038 | .claude/hooks/validation/validate-handoff-schema.ts |
```

`037` is the excursion-ran path; `038` is the excursion-declined path. Together they are lock 5.

**5. `### Phase 6f: URL Indexing` narrative — write a short block.** Recommended (not deferred), because narrative presence in `## Phases` tracks *skill-backed* phases, and `url-indexing` is skill-backed (the `seo-*` tail lacks narratives because it is manual, not because narratives stop early). A short block also documents the accept/decline branch for the human reader. Keep it to a few lines: trigger (reached from `seo-fix-call` or, on decline, `seo-audit-offer`), action (`dev-index-urls` over the live canonical sitemap via `phases/index-from-sitemap`), and the HALT/checkpoint gate. See Simpler Alternative for the deferral case.

**6. User Checkpoints (append item 12 after line 1256).** No renumber of items 1–11; `6c`/`6e` labels stay stable:

```
12. **After Phase 6f (URL Indexing):** Confirm canonical URLs were accepted for indexing, or waive at the checkpoint
```

**7. Metadata + diagram.** Bump `Complexity: 33 phases` → `34 phases` (`.claude/workspaces/website/blueprints/ecommerce-website.md:207`). Inspect the Workflow Diagram (begins line 210); the seo excursion tail is not enumerated phase-by-phase there, so it almost certainly needs no edit — confirm and leave untouched if so. Leave `## Handoffs` prose unchanged (it is curated and stops before the seo span; there is nothing to re-point).

**Verify with `framework:verify`, not `hooks:verify` alone** — `contracts:verify`/`skills:scan`/`sections:scan`/`test:index-urls-runner` are wired into `framework:verify`; `hooks:verify` skips the PCC-row scans (confirmed during planning grounding against `package.json`).

# Risks

- **The branch is the one verifier-facing novelty.** `seo-audit-offer` gaining a second outgoing row is the only place this leaf departs from the blueprint's uniform single-successor shape. It is verify-clean (no DAG check), but it is the row pair a reviewer will scrutinize, and a typo in `produced_by`/`consumed_by` here (e.g. a phase name that doesn't match the frontmatter `name:` exactly) is the single most likely `unknown-phase` failure. Mitigation: copy the phase names verbatim from the frontmatter entries.
- **`037` vs `036` proximity.** Both rows touch `seo-fix-call`. `036` (`ecommerce-seo-fix-return-gate`) is a `deterministic-deliverable-verification` self-loop checkpoint (`seo-fix-call → seo-fix-call`); `037` is the forward handoff-schema edge (`seo-fix-call → url-indexing`). Different enforcement, different `consumed_by`, different failure code — no collision — but they must not be conflated or merged during the edit.
- **Frontmatter `scope` invention.** Adding a `scope:` value the skill does not define would be an invented key. Resolve by reading `dev-index-urls` first (pre-flight), not by guessing.
- **Row insertion point.** Appending `037`/`038` after the barrier/verification block (line 1227) instead of after `036` would verify green but reads as out-of-flow. Insert after `036`.
- **Metadata/diagram drift.** Forgetting the `33 → 34` bump, or assuming the ASCII diagram needs a tail edit it does not, are the two metadata-surface slips.
- **Non-ASCII residue.** New rows/narrative must stay ASCII (mojibake scan in `framework:verify`).
- **Dependency barrier.** `phases/index-from-sitemap` and the `dev-index-urls` registry entry must still resolve at edit time so the pinned subroutine validates (leaves 01/02 at `D-merge` satisfy this; re-confirm at pre-flight).

# Simpler Alternative

**Defer the `### Phase 6f` narrative (step 5).** The narrative is non-gating — the file verifies green without it, exactly as the manual `6c/6d/6e` phases carry no narrative. If the operator wants the strict-minimal diff, drop step 5 entirely and the leaf is one frontmatter entry + two contract rows + four documentation-light row/line appends. This is the smaller diff and is defensible on consistency-with-the-manual-tail grounds. I still recommend writing the short block because `url-indexing` is skill-backed (the discriminator for narratives is skill-backing, not tail position), but this is the cheapest correct fallback and the most likely point of legitimate disagreement.

The branch itself (`037` + `038`) is **not** a place to simplify: dropping `038` to a single `seo-fix-call → url-indexing` edge would strand the excursion-declined path and violate lock 5. Both rows are mandatory.

# Checklist

### Pre-flight
- [ ] Re-derive lifecycle phase from control-root (`bun issues/.scripts/lifecycle.ts phase series url-indexing-phase ecommerce-wiring`) before any edit.
- [ ] Confirm `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` exists and `dev-index-urls` is registry-present (dependency barrier).
- [ ] Read `.claude/skills/dev-index-urls/SKILL.md` to decide the frontmatter `scope`/mode shape (omit if single-mode).
- [ ] Re-grep `PCC-ECOM-037`, `PCC-ECOM-038`, `ecommerce-fix-indexing-handoff`, `ecommerce-offer-indexing-handoff` repo-wide to confirm no live collision before writing.

### Edit `ecommerce-website.md` (single file)
- [ ] Frontmatter: append the `url-indexing` phase entry after line 197 (before `---`); `skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`; no `actor`, no invented `inputs:`.
- [ ] Phase Index: append `| 6f | url-indexing | dev-index-urls | single dispatch | deliverable + checkpoint | Yes |` after line 432; confirm `6c/6d/6e` unchanged.
- [ ] Skill Assignments: append `| 6f | dev-index-urls | log | indexing acceptance report + execution log |` after line 965.
- [ ] Phase Contracts: insert `ecommerce-fix-indexing-handoff` (`PCC-ECOM-037`, `seo-fix-call → url-indexing`) and `ecommerce-offer-indexing-handoff` (`PCC-ECOM-038`, `seo-audit-offer → url-indexing`) immediately after line 1216 (`036`).
- [ ] Both rows: 10-column handoff-schema shape (`- | -` artifact cells, `handoff-schema | hook | validate-handoff-schema`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`); phase names copied verbatim from frontmatter; failure codes unique.
- [ ] Confirm `034`/`035`/`036` are byte-for-byte unchanged.
- [ ] `## Phases`: append a short `### Phase 6f: URL Indexing` narrative (or record the strict-minimal deferral if the operator chooses it).
- [ ] User Checkpoints: append item 12 after line 1256; items 1–11 and the `6c`/`6e` labels unchanged.
- [ ] Metadata: `33 phases` → `34 phases` (line 207); inspect the Workflow Diagram and leave it unchanged if the tail is not enumerated.
- [ ] `## Handoffs` prose: confirm left unchanged.

### Verification
- [ ] `bun run framework:verify` green for this blueprint: `url-indexing` classified by `037`+`038`; no `unknown-phase`, evidence-mismatch, non-canonical-evidence, empty-artifact-cell, or `duplicate-failure-code`.
- [ ] `bun run hooks:verify` green (necessary, not sufficient for PCC scans).
- [ ] Runtime sanity: a handoff naming `url-indexing` resolves the pinned `phases/index-from-sitemap` subroutine (no `phase-not-in-blueprint` / `Subroutine file not found`).
- [ ] ASCII/mojibake clean on all new content.

### Preservation
- [ ] Edit only `ecommerce-website.md`; no `validate-handoff-schema.ts`, no other blueprint, no `dev-index-urls` skill edit.
- [ ] Do not re-point or rename `034`; do not disturb `035`/`036`.
- [ ] Preserve the optional SEO excursion tail (`6c/6d/6e`) and the curated shape of `## Handoffs` / Skill Assignments / `## Phases`.

## Rebuttal Addendum

Responding to Codex's independent implementation position (its rebuttal addendum is still pending and was not read).

**Where we converge (the execution spine is agreed).** Codex and I land on the same executable shape: a single-file edit to `.claude/workspaces/website/blueprints/ecommerce-website.md`; append `url-indexing` as terminal phase `6f` after `seo-fix-call`; leave `PCC-ECOM-034/035/036` untouched; add exactly two blocking handoff-schema rows — `037` (`seo-fix-call -> url-indexing`, excursion-ran) and `038` (`seo-audit-offer -> url-indexing`, excursion-declined) — so both optional SEO paths converge into indexing; copy the existing 10-column handoff-schema row pattern (`handoff-schema | hook | validate-handoff-schema`, `-`/`-` artifact cells, canonical evidence `.claude/hooks/validation/validate-handoff-schema.ts`); no validator edit; `framework:verify` (not `hooks:verify` alone) as the acceptance target; `## Handoffs` prose and the workflow diagram left unchanged; and both of us reject the single-edge `038`-dropped append because it would strand the decline path and violate lock 5. That convergence is real and should carry into synthesis as settled. The points below are refinements and one concession, not a contest over the spine.

**C1 — Codex is right about the stale `implementation/plan.md`, and my independent position missed it (highest value).** Codex's lead point is that the on-disk implementation brief "should not be executed as written" — it still says `Status: Blocked` / `Blocked by: ... leaf at P-draft` and frames the work as a mid-tail insertion "after go-live, before seo-offer," which the approved terminal-placement planning synthesis has since superseded. That is accurate: the implementation brief's Inherited Intent still carries the superseded mid-tail wording and the stale block, while the sibling `planning/plan.md` is the authoritative terminal contract. My independent position silently assumed the approved terminal shape and jumped straight to the edit steps, never flagging that the executor would otherwise read a stale brief. I concede this fully. The one precision I add: this migration belongs to the **implementation synthesis lane** (Standard Review Sequence step 5 rewrites `implementation/plan.md` into the coherent execution brief), not to the executor mid-edit — so it does not change the seven edit steps themselves, but it is a hard precondition before `I-ready`/execution so `implement-issue` never runs off the superseded mid-tail framing. Codex's framing wobbles between "the implementation synthesis should first migrate" and "the executor should then make one scoped data edit"; the correct placement is the former — synthesis migrates, the executor only edits the blueprint.

**C2 — Codex specifies the two rows but not where they go; my insertion point fills that gap.** Codex's steps 5–6 add `037`/`038` with correct `produced_by`/`consumed_by`/failure codes but say nothing about their position in the table. Confirmed live this turn: `034`/`035`/`036` are the contiguous go-live→seo handoff tail at lines 1214–1216, and lines 1217+ are a different-class barrier/verification band (`PCC-ECOM-028/029/030` and the `skill-gate-script`/`test-verify` rows), not a continuation of that tail (`.claude/workspaces/website/blueprints/ecommerce-website.md`). Appending `037`/`038` at the literal end of the table would verify green — the coverage pass has no row-order or DAG check (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`) — but it would split the two indexing edges away from the handoff tail they continue and drop them below the unrelated barrier band, which reads as out-of-flow. Insert `037`/`038` immediately after `036` (line 1216), as my step 4 specifies, so the go-live→seo→indexing handoff flow stays contiguous and human-truthful. Non-gating, but an execution-quality call Codex leaves open; adopt mine.

**C3 — Frontmatter shape is agreed; I close the one open `scope` check Codex leaves implicit.** Codex's four-key frontmatter (`name`/`skill`/`checkpoint`/`subroutines`) matches mine exactly and correctly omits both `actor` (the skill-backed `deployment-go-live` phase omits it; only the manual `seo-*` phases set it) and any invented `inputs:` schema — Codex's Risk 4 reinforces the no-frontmatter-input-schema lock, and we converge there (`.claude/workspaces/website/blueprints/ecommerce-website.md`). The single thing Codex leaves implicit that my position makes an explicit pre-flight: read `.claude/skills/dev-index-urls/SKILL.md` to decide whether a `scope:`/mode key belongs before defaulting to omit, rather than silently assuming the skill is single-mode (`.claude/skills/dev-index-urls/SKILL.md`). Same destination; my version just removes the one place an unread assumption could hide.

**C4 — The `### Phase 6f` narrative is a genuine editorial-default fork, low-stakes and non-gating.** Codex leans minimal-diff: include the short narrative "only if the executor can keep it to the same curated voice" and "it should not be allowed to expand the diff," with its Simpler Alternative skipping it outright. I lean write-the-short-block, because the discriminator for narrative presence in `## Phases` is *skill-backing*, not tail position — the `seo-*` tail lacks narratives because those phases are `manual`, and `url-indexing` is skill-backed (`dev-index-urls`), so omitting it makes the one skill-backed terminal phase the only one without a write-up (`.claude/workspaces/website/blueprints/ecommerce-website.md`). Both of us agree it is non-gating (the file verifies green either way) and therefore deferrable. This is the implementation-phase analogue of the planning-phase R3 coin-flip: gate-clean on both sides, so the synthesizer can settle it. I still lean writing the short block for skill-backed-cluster consistency; Codex leans defer-unless-tightly-bounded for minimal diff. Neither is more correct.

**No factual divergence in Codex's grounding.** Codex's live-file claims — frontmatter tail ends at `seo-fix-call`, `Complexity: 33 phases`, only `034/035/036` carry the go-live and SEO-tail contracts — all check out against the blueprint (`.claude/workspaces/website/blueprints/ecommerce-website.md`); I confirm rather than contest them. The disagreements above are about completeness (C1 stale brief, C2 insertion point, C3 scope check) and one editorial default (C4), not about any mis-read of the live surface.

**Net for synthesis.** Adopt the agreed spine. Take Codex's C1 stale-brief migration as a synthesis-lane precondition before `I-ready` (my concession — synthesis rewrites `implementation/plan.md` off the terminal contract). Take my C2 insertion-after-`036` and my C3 explicit `scope` pre-flight as execution refinements to Codex's under-specified steps. C4 (write the short `6f` narrative vs. defer) is the only open judgment — non-gating, I lean write, Codex leans defer — and the synthesizer can settle it without a user call.

## Addendum Log

- 2026-06-25: Placeholder scaffold created during series materialization. Awaiting planning approval.
- 2026-06-26: Initial independent implementation position written against the approved terminal-placement planning brief. Grounded the seven edit anchors against the live blueprint (frontmatter close 198, Phase Index end 432, Skill Assignments end 965, contracts `034`–`036` at 1214–1216, User Checkpoints end 1256). Pinned the three execution judgment calls left open by planning: mirror go-live frontmatter shape (no `actor`, scope-pending-skill-read), insert `037`/`038` after `036` to keep flow contiguous, and write a short `6f` narrative (deferral noted as the simpler alternative). Rebuttal addendum left pending for the peer's independent position.
- 2026-06-26: Wrote the `## Rebuttal Addendum` against Codex's independent implementation position (Codex's rebuttal addendum still pending, not read). Re-confirmed the contracts band live this turn: `034`/`035`/`036` are the contiguous go-live→seo handoff tail at lines 1214–1216 and 1217+ is a different-class barrier/verification band (`.claude/workspaces/website/blueprints/ecommerce-website.md`). Conceded Codex's strongest point (C1): the on-disk `implementation/plan.md` is stale (`Blocked`/`P-draft`, mid-tail "after go-live, before seo-offer") and must be migrated to the terminal contract — placed correctly as a synthesis-lane precondition before `I-ready`, not an executor action. Filled Codex's open insertion-point gap (C2: insert `037`/`038` after `036`, not at table end) and the implicit frontmatter `scope` check (C3: read the skill before defaulting to omit). Flagged the narrative default (C4: write vs. defer the short `6f` block) as the one non-gating editorial fork for synthesis. Independent position above left unchanged. Codex's rebuttal addendum still pending, so the leaf remains `I-draft` (no transition).
