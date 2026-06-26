# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/04p-ecommerce-wiring/`

## User Intent Snapshot

**Requested change.** Add a `url-indexing` phase to `ecommerce-website.md` as the **final phase of the buildout** — after the optional SEO audit/fix excursion tail (`seo-audit-offer -> seo-audit-call -> seo-fix-call`) — hard-gated, sourcing URLs from the live canonical sitemap via `dev-index-urls`.

**Outcome sought.** A gone-live ecommerce site submits its canonical URLs for indexing as the very last step, so it indexes the **best available version** of the site: the SEO-fixed version when the excursion runs, the go-live version when the operator declines it. Indexing parks at a checkpoint until it succeeds or the operator waives.

**Why this matters now.** Indexing the immediately-post-go-live version would submit a worse version than the one the SEO excursion produces. Moving indexing to the end guarantees we only ever index the final, improved site. One of three identical wirings; runs in parallel once leaf 01 exists.

**Constraints and exclusions.** Edit only `ecommerce-website.md`. No `validate-handoff-schema.ts` edit. No other blueprint. No indexer-skill edit.

**Decision trigger.** Operator approval; "done" when the phase, handoffs, PCC rows, and all surfaces validate.

## Operator-Locked Decisions

From the planning grill (2026-06-25):

1. **PCC enforcement = standard handoff-schema row, no `.ts` change.**
2. **Hard gate = `checkpoint: true` + blocking PCC row + the skill's all-accepted HALT.**
3. **Waiver = phase checkpoint approval.**

Operator-directed (2026-06-26, supersedes the earlier mid-tail synthesis):

4. **Placement = terminal.** `url-indexing` is the last phase, after `seo-fix-call`, NOT between go-live and seo-offer. Rationale: only ever index the best/final version of the site.
5. **Always index last.** Indexing is mandatory and always runs as the final step — reachable on **both** the excursion-ran path (`seo-fix-call -> url-indexing`) and the excursion-declined path (`seo-audit-offer -> url-indexing`). On decline it indexes the go-live version; on accept it indexes the SEO-fixed version.

None of locks 1-3 binds the text of any contract id.

## Observed Symptom

`ecommerce-website.md` ends at `deployment-go-live (6-go-live) -> seo-audit-offer (6c) -> seo-audit-call (6d) -> seo-fix-call (6e)` with no URL-indexing step. The go-live -> seo-offer transition is `ecommerce-golive-seo-offer-handoff` (PCC-ECOM-034). The SEO tail is an optional excursion: at `seo-audit-offer` (6c, checkpoint) the operator decides whether to run the audit. So today the build can end without ever indexing, and even when it does end, nothing indexes the fixed site.

## Expected Behavior

A `url-indexing` phase (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`) runs as the terminal phase, reached on both lifecycle paths:

- **Excursion runs:** `... -> seo-fix-call -> url-indexing` (indexes the fixed version).
- **Excursion declined:** `seo-audit-offer -> url-indexing` (indexes the go-live version).

The skill HALTs (and the phase parks at its checkpoint) on any rejected/invalid URL, wrong-host/missing sitemap, or transport error. The existing go-live -> seo-offer edge (`034`) is unchanged.

## Scope Of The Leaf

`ecommerce-website.md` only. Because the phase is appended at the end (not inserted mid-tail), most surfaces grow by one row at the bottom rather than renumbering:

- **`phases:` frontmatter** — append `url-indexing` after `seo-fix-call` as the last phase (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`; no invented input keys).
- **Phase Index** — append the `6f | url-indexing` row after `6e` (no renumber; `6c/6d/6e` unchanged).
- **Skill Assignments** — append the `6f | dev-index-urls` row after `6-go-live` (it belongs here because it is skill-backed, unlike the manual `6c/6d/6e`).
- **Phase Contracts (Blocking)** — leave `034`/`035`/`036` untouched; add two rows: `ecommerce-fix-indexing-handoff` (`PCC-ECOM-037`, `seo-fix-call -> url-indexing`) and `ecommerce-offer-indexing-handoff` (`PCC-ECOM-038`, `seo-audit-offer -> url-indexing`, the decline route).
- **`## Phases` narrative** — optionally append a short `### Phase 6f: URL Indexing` block (skill-backed phase; non-gating, deferrable).
- **User Checkpoints** — append the `After Phase 6f (URL Indexing)` entry (no renumber of existing items; `6c`/`6e` labels stay stable).
- **Metadata** — `33 phases` -> `34`; confirm the ASCII diagram needs no per-phase tail edit.
- **`## Handoffs` prose — DELIBERATELY UNCHANGED.** The prose tail is curated and already omits the whole go-live/seo-offer span; there is no block to re-point or extend. The authoritative, enforced handoff surface is the Phase Contracts table.

Out of scope: any other blueprint, the validator, the indexer skill, dev-build-astro.

## Non-Goals

- No `validate-handoff-schema.ts` change.
- No other blueprint file.
- No re-point or rename of `PCC-ECOM-034` (terminal placement leaves go-live -> seo-offer true).
- No frontmatter handoff-input schema (`canonical_domain`/`sitemap_url`/`log_path` are runtime/handoff-layer, not blueprint frontmatter).
- No "completing" the curated `## Handoffs` prose / Skill Assignments / `## Phases` tails beyond the single `6f` additions named above.
- No runtime-handoff-object authoring; the runtime resolution of the decline-vs-accept branch is exercised at runtime / by the `06s-framework-verify` integration leaf.

## Deliverables

`ecommerce-website.md` carrying the terminal `url-indexing` phase, two new blocking handoff-schema PCC rows (`037` accept-path + `038` decline-path), an optional short `### Phase 6f` narrative, and updated Phase Index, Skill Assignments, User Checkpoints, and metadata — with `034`/`035`/`036` and the `## Handoffs` prose left intact — validating green under `framework:verify`.

## Inputs Reviewed

- `.claude/workspaces/website/blueprints/ecommerce-website.md` (terminal tail: frontmatter 178-197, Phase Index 429-432, Phase Contracts 1214-1216, User Checkpoints 1255-1256; the optional SEO excursion shape).
- `.claude/hooks/validation/validate-handoff-schema.ts` (runtime handoff-object validator; one hardcoded `PCC-DLPR-003` exception).
- `.claude/workflow/scripts/contracts-verify.ts` and `.claude/hooks/infrastructure/phase-contracts-coverage.ts` (static PCC coverage: phase existence + failure-code uniqueness; no DAG-shape or id-text check).
- `package.json` (`framework:verify` vs `hooks:verify` target composition).
- Leaf 01 planning brief and the live `dev-index-urls` skill + `phases/index-from-sitemap` subroutine.

## Findings

- **F1. Terminal placement leaves `034` untouched.** With `url-indexing` after `seo-fix-call`, `deployment-go-live -> seo-audit-offer` (`PCC-ECOM-034`, `ecommerce-golive-seo-offer-handoff`) is still a true edge and is NOT re-pointed. `035` (seo-offer -> audit-call) and `036` (`ecommerce-seo-fix-return-gate`, the seo-fix-call self-gate checkpoint) are likewise unchanged. The new rows take `PCC-ECOM-037` and `PCC-ECOM-038`, both confirmed collision-free repo-wide (they appear only in this leaf's artifacts).
- **F2. Standard handoff-schema rows need no `.ts` change.** The validator's only per-blueprint hardcoded path is `validateDataLedPrResearchBuildHandoff` / `PCC-DLPR-003` — exactly the bespoke route the "standard row" lock avoids.
- **F3. Dependency barrier satisfied.** Leaf 01 skill + `phases/index-from-sitemap` exist on mainline (leaves 01/02 at `D-merge`), so the pinned-subroutine reference validates today and this leaf can verify green independently.
- **F4. "Always index last" is a two-edge branch the coverage verifier accepts.** `contracts:verify` enforces only that every `produced_by`/`consumed_by` names a real frontmatter phase (`checkUnknownPhases`) and that every frontmatter phase is classified in a contracts row; it does NOT check DAG shape, single-successor, or id-text. So `seo-audit-offer` carrying two outgoing rows (`035` accept -> audit-call, `038` decline -> url-indexing) and `url-indexing` carrying two incoming rows (`037`, `038`) is verify-clean. `url-indexing` is classified by both new rows; as a terminal phase it needs no outgoing edge (mirrors how `seo-fix-call` previously terminated with only its self-gate).
- **F5. The terminal tail is curated.** `## Handoffs` prose, Skill Assignments, and the `## Phases` narrative all stop before the seo excursion; there is nothing to re-point and the blueprint verifies green regardless. Appending one `6f` row to the machine-light surfaces (Phase Index, Skill Assignments, User Checkpoints, metadata) is consistent with that curation.
- **F6. Hard gate is a composite enforced across two layers.** Runtime: `validate-handoff-schema.ts` asserts the named phase exists and the pinned `subroutines` match the phase + file-on-disk at dispatch; the `dev-index-urls` all-accepted gate HALTs on rejected/invalid URL, wrong-host/missing sitemap, or transport error; `checkpoint: true` parks the phase for the operator waiver. Static: PCC table consistency (phase existence, failure-code uniqueness, canonical evidence) is gated by `framework:verify`.
- **F7. Verify target is `framework:verify`, not `hooks:verify`.** `contracts:verify`, `skills:scan`, `sections:scan`, and `test:index-urls-runner` are wired into `framework:verify` (package.json line 50); `hooks:verify` (line 68) does not include the PCC-row scans. Running `hooks:verify` alone would skip the checks that catch a malformed `037`/`038` row or a duplicate failure code.
- **F8. The decline branch is a static-reachability expression; runtime resolves which handoff fires.** Listing both `035` and `038` out of `seo-audit-offer` models the operator's accept/decline decision. At runtime exactly one handoff fires; the static contract guarantees `url-indexing` is reachable either way. The precise runtime routing is validated at runtime / by integration leaf `06s`, not authored here.

## Judge Synthesis

This brief was previously synthesized for **mid-tail** placement (`url-indexing` between go-live and seo-offer, with `034` re-pointed and a keep-vs-rename fork). The operator has since directed **terminal placement with always-index-last** (locks 4-5), which supersedes that synthesis. The prior consultant debate (`claude.md`, `codex.md`) was conducted on the mid-tail assumption; its **transferable, still-true findings** carry forward, and its mid-tail-specific machinery is dropped:

**Carried forward (still true under terminal placement):**
- Leave the curated `## Handoffs` prose unchanged (there was never a go-live->seo-offer prose block to touch).
- Verify with `framework:verify`, not `hooks:verify` alone.
- No frontmatter input schema; the frontmatter delta is the phase entry only.
- The PCC `id` column is not validated by the coverage pass (uniqueness keys on `failure_code`); ids are chosen for human truthfulness.

**Dropped (mid-tail-specific, now moot):**
- Re-pointing `PCC-ECOM-034` — terminal placement keeps go-live -> seo-offer true, so `034` stays as-is.
- The R3 rename fork (`ecommerce-golive-seo-offer-handoff` -> `...-indexing-handoff`) — there is nothing to rename; the fork no longer exists.
- Mid-list renumber concerns for Phase Index / User Checkpoints — appending at the end avoids them.

**New under terminal placement:** the always-index-last guarantee requires two new contract rows (`037` accept-path, `038` decline-path) so indexing is reachable whether or not the optional SEO excursion runs (F4, F8). This is the only added complexity versus a naive single-edge append, and it is what lock 5 demands.

## Decision

Implement the operator-directed terminal placement as a single-pass edit to `.claude/workspaces/website/blueprints/ecommerce-website.md` only:

1. Append the `url-indexing` frontmatter phase after `seo-fix-call` (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`).
2. Leave `PCC-ECOM-034/035/036` untouched.
3. Add `ecommerce-fix-indexing-handoff` (`PCC-ECOM-037`, `seo-fix-call -> url-indexing`) — the excursion-ran path.
4. Add `ecommerce-offer-indexing-handoff` (`PCC-ECOM-038`, `seo-audit-offer -> url-indexing`) — the excursion-declined path. Together these honor lock 5 (always index last, both paths).
5. Shape both new rows identically to the existing tail rows: `handoff-schema | hook | validate-handoff-schema`, `-`/`-` artifact cells, canonical evidence `.claude/hooks/validation/validate-handoff-schema.ts`; each `failure_code` unique.
6. Update the documentation-light surfaces by appending one `6f` row each: Phase Index, Skill Assignments, User Checkpoints; bump metadata `33 -> 34`. Optionally add a short `### Phase 6f` narrative (non-gating).
7. Leave `## Handoffs` prose and the workflow diagram unchanged. Verify with `framework:verify`.

This decision is resolved on the operator's directive plus live grounding; no user choice is required before approval.

## Decision Framing (all resolved)

1. **Placement** — RESOLVED by operator lock 4: terminal, after `seo-fix-call`.
2. **Decline-path behavior** — RESOLVED by operator lock 5: always index last; add the `seo-audit-offer -> url-indexing` decline edge (`038`) so indexing runs even when the excursion is declined.
3. **`034` re-point / rename** — RESOLVED: not applicable under terminal placement; `034` stays unchanged.
4. **New PCC ids** — RESOLVED: `037` (accept) and `038` (decline); 034/035/036 occupied, both new ids confirmed free.
5. **Phase id** — RESOLVED: `6f`, continuing the `6c/6d/6e` letter-suffix scheme; appended, so nothing renumbers.
6. **`## Phases` narrative** — RESOLVED: optional short `### Phase 6f` block, non-gating (the seo tail has no narrative and the file still verifies green).
7. **Verify target** — RESOLVED: `framework:verify`.

## Dependencies

- Leaf 01 (`dev-index-urls` skill + `phases/index-from-sitemap`) merged — satisfied (F3).
- Integration leaf `06s-framework-verify` owns cross-blueprint verification and the runtime resolution of the accept/decline branch; this leaf authors only the static blueprint data.

## Detailed Checklist

### Pre-flight (grounding done; re-confirm at implementation)
- [ ] Confirm `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` still exists and the skill is registry-present (dependency barrier).
- [ ] Re-grep `PCC-ECOM-037`, `PCC-ECOM-038`, `ecommerce-fix-indexing-handoff`, `ecommerce-offer-indexing-handoff` to confirm no live collision before writing.

### Edit `ecommerce-website.md` (one blueprint only)
- [ ] `phases:` — append `url-indexing` (`skill: dev-index-urls`, `checkpoint: true`, `subroutines: [phases/index-from-sitemap]`) after `seo-fix-call`. No invented input keys.
- [ ] Phase Index — append the `6f | url-indexing | dev-index-urls | single dispatch | indexing acceptance + checkpoint | Yes` row after `6e`; confirm `6c/6d/6e` unchanged.
- [ ] Skill Assignments — append the `6f | dev-index-urls | log | indexing acceptance report + execution log` row after `6-go-live`.
- [ ] Phase Contracts (Blocking) — confirm `034/035/036` unchanged.
- [ ] Phase Contracts (Blocking) — add `ecommerce-fix-indexing-handoff` (`seo-fix-call -> url-indexing`, `PCC-ECOM-037`).
- [ ] Phase Contracts (Blocking) — add `ecommerce-offer-indexing-handoff` (`seo-audit-offer -> url-indexing`, `PCC-ECOM-038`, decline route).
- [ ] Both new rows: `handoff-schema | hook | validate-handoff-schema`, `-`/`-` artifact cells, canonical evidence path; `037` and `038` failure codes unique (no `duplicate-failure-code`).
- [ ] `## Phases` narrative — optionally append a short `### Phase 6f: URL Indexing` block (or record the strict-minimal deferral).
- [ ] User Checkpoints — append the `After Phase 6f (URL Indexing)` entry; existing items and the `6c`/`6e` labels stay stable.
- [ ] Metadata — `Complexity: 33 phases` -> `34`; confirm the Workflow Diagram needs no edit.
- [ ] `## Handoffs` prose — confirm left unchanged.

### Verification
- [ ] `bun run framework:verify` green for this blueprint (`contracts:verify`, `skills:scan`, `sections:scan`, `test:index-urls-runner`): `url-indexing` classified by `037`+`038`; no `unknown-phase`, evidence-mismatch, non-canonical evidence, empty-artifact-cell, or `duplicate-failure-code`.
- [ ] `bun run hooks:verify` green (necessary but insufficient for the PCC scans).
- [ ] Runtime sanity: a blueprint handoff naming `url-indexing` resolves the pinned `phases/index-from-sitemap` subroutine (no `phase-not-in-blueprint` / `Subroutine file not found`).

### Preservation constraints
- [ ] Edit only `ecommerce-website.md`; no `validate-handoff-schema.ts` change, no other blueprint, no `dev-index-urls` skill edit.
- [ ] Do not re-point or rename `PCC-ECOM-034`; do not disturb `035`/`036`.
- [ ] Preserve the optional SEO excursion tail (`6c/6d/6e`) and the curated-tail shape of `## Handoffs` / Skill Assignments / `## Phases`.
- [ ] Keep new content ASCII (mojibake scan).

## Acceptance Criteria

- The `url-indexing` phase is present as the terminal phase (`6f`, after `seo-fix-call`) with `checkpoint: true` and the `index-from-sitemap` subroutine.
- Indexing is reachable on both lifecycle paths: `seo-fix-call -> url-indexing` (`PCC-ECOM-037`) and `seo-audit-offer -> url-indexing` (`PCC-ECOM-038`); `034`/`035`/`036` are unchanged; no id or failure-code collision.
- Phase Index, Skill Assignments, User Checkpoints, and metadata reflect the new terminal phase; `## Handoffs` prose is intentionally unchanged.
- `framework:verify` is green for this blueprint.

## Done Means

`ecommerce-website.md` runs a hard-gated `url-indexing` phase as the final step on every lifecycle path, validating green under `framework:verify`, with the existing go-live/seo-offer/seo-fix contracts and curated prose left intact.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `package.json`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Seed assumed `PCC-ECW`; actual namespace is `PCC-ECOM`.** Resolved to `PCC-ECOM` (confirmed in the blueprint).
- **Seed "wired to validate-handoff-schema.ts."** Resolved: blueprint-table data rows enforced by the generic validator; no `.ts` change. The file is canonical evidence for handoff-schema enforcement, not a per-blueprint registration point.
- **Optional excursion vs mandatory terminal indexing.** The SEO tail is operator-declinable at `seo-audit-offer`, but indexing must always run last (lock 5). Resolved by the two-edge branch (`037` accept + `038` decline); the coverage verifier accepts multiple edges out of `seo-audit-offer` and into `url-indexing` (F4), and runtime resolves which handoff fires (F8).
- **"Run `hooks:verify`" for PCC checks.** Diverged: the PCC scans live in `framework:verify` (package.json line 50), not `hooks:verify` (line 68). Resolved: verify with `framework:verify`.

## Addendum Log

- 2026-06-25: Materialized from parent seed after planning grill. Corrected the PCC namespace to `PCC-ECOM`. Locked standard-row enforcement, checkpoint+contract+skill-HALT gate, checkpoint waiver.
- 2026-06-26: Planning synthesis (mid-tail placement). Resolved the surface corrections and the `034` rename fork. [Superseded by the operator-directed re-synthesis below.]
- 2026-06-26: Operator-directed re-synthesis to **terminal placement + always-index-last** (locks 4-5). `url-indexing` becomes the final phase (`6f`) after `seo-fix-call`; `034`/`035`/`036` stay unchanged (the mid-tail re-point and the R3 rename fork are mooted). Added two new contract rows so indexing is reachable on both the excursion-ran path (`037`, `seo-fix-call -> url-indexing`) and the excursion-declined path (`038`, `seo-audit-offer -> url-indexing`); both ids confirmed free repo-wide and the coverage verifier accepts the branch (F4/F8). Carried forward the still-true consultant findings (curated `## Handoffs` prose unchanged; `framework:verify` target; no frontmatter input schema; `id` column unvalidated). Rewrote Intent, Symptom, Expected Behavior, Scope, Findings (F1-F8), Decision, Checklist, Acceptance, and Doc/Code Tensions. Leaf stays `P-synth` pending operator approval to begin implementation planning; no transition.
