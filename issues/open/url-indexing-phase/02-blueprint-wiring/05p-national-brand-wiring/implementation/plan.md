# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `02-blueprint-wiring`
Issue root: `issues/open/url-indexing-phase/02-blueprint-wiring/05p-national-brand-wiring/`

## Inherited Intent Snapshot

**Requested change.** Append a hard-gated `url-indexing` **terminal phase** to `national-brand-website.md`, running last — after the optional SEO excursion tail (`seo-audit-offer -> seo-audit-call -> seo-fix-call`) — sourcing canonical URLs from the live sitemap via `dev-index-urls`, reached on both the accept path (`seo-fix-call -> url-indexing`) and the decline path (`seo-audit-offer -> url-indexing`).

**Execution outcome sought.** A single-file edit to `national-brand-website.md` that validates green under `contracts:verify` + `hooks:verify`, with the new phase classified, two new blocking handoff-schema PCC rows (PCC-NBW-037 accept, PCC-NBW-038 decline), PCC-NBW-034/035/036 untouched, and every documentation surface (Phase Index, Skill Assignments, Required Skills, User Checkpoints, metadata count, Handoffs prose) consistent with the new terminal phase.

**Why this implementation matters now.** One of three identical terminal-indexing wirings behind the leaf-01 barrier (now satisfied). Indexing last means Google receives the best version available — the post-fix site when the SEO path runs, the as-launched site when it is declined — avoiding a pre-fix submission and a later re-crawl.

**Constraints and exclusions.** Edit only `.claude/workspaces/website/blueprints/national-brand-website.md`. No `validate-handoff-schema.ts` change. No other blueprint. No indexer-skill edit. No `framework:verify` / `skills:scan` / runtime-handoff-object work (integration leaf 06).

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This is a surgical, additive, single-file markdown edit; introduce no new validator logic, no gate logic in the blueprint, and no new naming or placement conventions.

**Execution trigger.** This brief is synthesized and execution-ready pending operator approval (leaf at `I-synth`). The leaf-01 dependency barrier is satisfied (`dev-index-urls` + `phases/index-from-sitemap` exist), and planning is approved on the terminal-placement + convergence model. On approval, run implement-issue against this brief.

## Implementation Scope

`.claude/workspaces/website/blueprints/national-brand-website.md` only:

- **Frontmatter `phases:`** — append `url-indexing` after `seo-fix-call` (after line 198, before the `---` at line 199).
- **Phase Contracts (Blocking) table** — keep PCC-NBW-034/035/036 unchanged; add two new blocking handoff-schema rows (PCC-NBW-037, PCC-NBW-038) adjacent to the SEO tail rows (after line 1280).
- **Phase Index table** — append `url-indexing` as row 33 after line 433; no renumber of rows 29-32.
- **Skill Assignments table** — add the `url-indexing` / `dev-index-urls` row.
- **Required Skills table** — add the `dev-index-urls` row, mirroring the existing `dev-build-astro` row shape.
- **User Checkpoints** — append a `url-indexing` checkpoint item after the existing items; no renumber of items 12 ("After Phase 30") / 13 ("After Phase 32").
- **Metadata** — line 208, "33 phases" -> "34 phases".
- **`## Handoffs`** — additive prose for the two inserted edges documenting `canonical_domain` carried through the tail into `url-indexing`. ADD only; the tail carries no prose today (F5); no re-point, no unrelated backfill.
- **Workflow diagram** — edit only if it depicts a phase count or the SEO tail (confirm live).

## Non-Goals

- No `validate-handoff-schema.ts` change.
- No other blueprint file (local-business, ecommerce, or any other).
- No change to PCC-NBW-034/035/036.
- No renumber of existing Phase Index rows or User Checkpoint items (append, not insert).
- No broad `## Handoffs` cleanup — only the additive two-edge `canonical_domain` prose.
- No `framework:verify` / `skills:scan` / runtime-handoff-object assertions — those belong to integration leaf 06s (F6).
- No gate logic added in the blueprint — the gate is inherited (checkpoint + skill HALT, F8).

## Deliverables

A `national-brand-website.md` carrying the terminal `url-indexing` phase, two new blocking handoff-schema PCC rows expressing the converging accept/decline paths, additive `canonical_domain` handoff prose for the two inserted edges, and updated Phase Index, Skill Assignments, Required Skills, User Checkpoints, and metadata surfaces — validating green under `bun run contracts:verify` and `bun run hooks:verify`, with a clean focused `rg` audit.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Judge Synthesis

Both implementation consultants grounded against the live national-brand blueprint and `contracts-verify.ts` and **converged with no operator-decision fork**. They independently landed on: one surgical single-file edit; trust the planning terminal placement (append `url-indexing` after `seo-fix-call`); keep PCC-NBW-034/035/036 unchanged; add PCC-NBW-037 (`seo-fix-call -> url-indexing`) and PCC-NBW-038 (`seo-audit-offer -> url-indexing`); phase shape `skill: dev-index-urls` + `checkpoint: true` + `subroutines: [phases/index-from-sitemap]`; the gate is the checkpoint plus the skill HALT (the PCC rows only prove handoff-JSON shape); documentation-surface drift is the dominant risk because `contracts:verify` stays green over a stale by-eye surface; `canonical_domain` is schema-optional but runtime-required by `index-from-sitemap`; `framework:verify` / `skills:scan` / runtime-handoff assertions stay with integration leaf 06. Both also independently flagged that the pre-synthesis `implementation/plan.md` scaffold was stale — that agreement is convergence, not a fork.

Weighing the two through the six implementation lenses and host-codebase fit, three deltas were resolved at the judge level; none required a user call:

- **Brief migration is an explicit deliverable, executed here (Intent / root-cause).** Both consultants caught the stale pre-reversal scaffold (`Status: Blocked`, `P-draft`, the old insert/re-point/renumber arithmetic). Codex elevated the migration to step 1; Claude added the lifecycle precision that the migration **is** this implementation-synthesis rewrite (the `I-synth` step that produces the canonical execution brief), not a task inside implement-issue. Adopted: this rewrite performs the migration. The stale Blocked/insert/re-point model is removed, not carried forward.
- **Execution ordering: machine-checked-first is the recommended order; the acceptance gate is the final consistent artifact (QA / systems).** Claude proposed landing the two machine-checked edits (frontmatter phase + the two Phase Contracts rows) first, running `contracts:verify` in isolation, then doing the by-eye surfaces — isolating the only failure mode the machine gate can catch before touching surfaces it cannot. Codex agreed the staging is useful discipline but warned against promoting it to a hard acceptance gate, because a mandatory mid-edit verify blesses an intentionally half-updated document state. **Merged:** keep the machine-checked-first ordering as the *recommended execution tactic* for its isolation value, but define the *acceptance gate* as the final consistent artifact — all surfaces synced and all three checks (`contracts:verify`, `hooks:verify`, `rg` audit) green over the complete edit. The intermediate verify is an aid, not a milestone.
- **Row-shape precision (QA / DRY).** Copy the PCC-NBW-035 row shape exactly: both artifact cells `-` (a path in one and `-` in the other trips `paired-artifact-mismatch`), `handoff-schema` blocking at `hook` (required by the cross-check matrix), canonical evidence `.claude/hooks/validation/validate-handoff-schema.ts`, and a globally-unique PCC failure code (`checkDuplicateFailureCodes` shares one `seen` map across **all** blueprints). Adopted verbatim into the checklist.

**Live re-grounding correction folded in (this synthesis turn).** The consultant files inherited "Phase Contracts tail at lines 1277-1279." Re-read live: the SEO tail handoff rows are PCC-NBW-034 = line 1278, PCC-NBW-035 = line 1279, PCC-NBW-036 = line 1280, and PCC-NBW-036 is **not** the final table row (line 1281 is PCC-NBW-028, out of numeric order). Row placement is therefore editorial — `contracts:verify` parses the whole `## Phase Contracts` table regardless of order. The execution structure below uses the corrected anchors. `PCC-NBW-037`, `PCC-NBW-038`, `url-indexing`, and `dev-index-urls` were confirmed absent from the blueprint this turn (the new ids and phase are genuinely free).

## Risks

- **Partial surface update (highest — the series-wide dominant defect).** National-brand has the widest surface set of the three leaves, and `contracts:verify` passes over a stale documentation surface, so a green machine check does not prove completeness. Mitigation: the by-eye surfaces are a single deliberate pass (Step 2), and the Step 3 `rg` audit is the completeness backstop. Acceptance bar: every surface moves together.
- **Executing the stale scaffold.** Superseded by this synthesis — the Blocked/insert/re-point/renumber model is removed. Mitigation: implement-issue follows this brief, not any cached pre-reversal text.
- **Failure-code vs name confusion.** The validated uniqueness column is the PCC-id (`failure_code`), checked globally across all blueprints; the leading `name` column is parsed-but-unvalidated editorial text. Mitigation: 037/038 confirmed free this turn; copy the 035 shape exactly.
- **`canonical_domain` silently absent at runtime.** Schema-optional, so `validate-handoff-schema` will not block a `url-indexing` handoff that omits it, yet `index-from-sitemap` HALTs without a resolvable canonical host — and with indexing terminal, the host must carry `canonical_domain` through the whole tail. Mitigation: document the obligation in the two Handoffs entries; it is a runtime/documentation concern, not a blueprint-validation one (F7).
- **Decline-edge idiom (low).** `seo-audit-offer` gains a second outgoing blocking row (PCC-NBW-038) on top of PCC-NBW-035; `contracts:verify` accepts a phase as `produced_by` in two rows (F4) and the local-business sibling sets the precedent. Mitigation: mirror the sibling; escalate only if a live orchestrator contract assumes one outgoing edge per phase.
- **Phase Index scope/actor column for a no-scope skilled phase (editorial).** `url-indexing` has no `scope`/`actor` in frontmatter, while existing skilled Phase Index rows render a scope (e.g. `go_live`, `execute`). Resolve the row-33 scope/actor cell by eye against the live table's convention for a skilled phase without an explicit scope rather than inventing a value; it is documentation-only and `contracts:verify` does not parse it.

## Ordered Execution Structure

> Recommended order is machine-checked edits first (isolation value); the acceptance gate is the final consistent artifact, not the intermediate verify.

### Step 1 — Machine-checked edits (covered by `contracts:verify`)

1. **Frontmatter phase append.** After line 198 (`invokes_blueprint: website/technical-seo-fix`), before the frontmatter close `---` at line 199, append, mirroring the `deployment-go-live` block (179-184) minus its `scope`:
   ```yaml
     - name: url-indexing
       skill: dev-index-urls
       checkpoint: true
       subroutines:
         - phases/index-from-sitemap
   ```
2. **Two Phase Contracts blocking rows.** Add adjacent to the SEO tail rows (after line 1280, the PCC-NBW-036 self-loop), copying the PCC-NBW-035 shape (line 1279) exactly:
   ```
   | `national-brand-seo-fix-indexing-handoff` | seo-fix-call | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-NBW-037 | .claude/hooks/validation/validate-handoff-schema.ts |
   | `national-brand-seo-offer-indexing-handoff` | seo-audit-offer | url-indexing | - | - | handoff-schema | hook | validate-handoff-schema | PCC-NBW-038 | .claude/hooks/validation/validate-handoff-schema.ts |
   ```
   Row position is editorial; the table is not strictly ordered. Both rows: `-`/`-` artifact cells, `handoff-schema | hook | validate-handoff-schema`, canonical evidence path, unique PCC failure code.
3. **Run `bun run contracts:verify`.** Expect green: `url-indexing` classified (consumed in 037 + 038, no `unclassified-phase`); `seo-audit-offer` as `produced_by` in 035 + 038 is clean (no `overclassified-phase`); every `produced_by`/`consumed_by` names a real frontmatter phase; canonical evidence path matches; `PCC-NBW-037`/`038` unique. A green result here proves the lifecycle wiring independent of any documentation surface.

### Step 2 — Documentation-only surfaces (NOT machine-checked — verify by eye)

4. **Phase Index** — append `url-indexing` as row 33 after line 433; do not renumber rows 29-32. Resolve the scope/actor column by eye against the table convention (see Risks).
5. **Skill Assignments** — add the `url-indexing` / `dev-index-urls` row, matching the table's existing phase-keyed column shape.
6. **Required Skills** — add a `dev-index-urls` row mirroring the existing `dev-build-astro` row's column shape.
7. **User Checkpoints** — append a new checkpoint item for `url-indexing` after the existing items; leave items 12 ("After Phase 30") and 13 ("After Phase 32") untouched (both stay accurate because indexing is appended after them).
8. **Metadata** — line 208, "33 phases" -> "34 phases".
9. **`## Handoffs`** — add exactly two new edge entries documenting `canonical_domain` carried from go-live evidence through the tail into `url-indexing` (the accept edge from `seo-fix-call` and the decline edge from `seo-audit-offer`). ADD only; do not re-point or backfill unrelated tail prose.
10. **Workflow diagram** — edit only if it depicts a phase count or the SEO tail (confirm live; the metadata count is the likelier hit).

### Step 3 — Acceptance gate (final consistent artifact)

11. `bun run contracts:verify` green over the complete edit.
12. `bun run hooks:verify` green (typecheck/selftest/mojibake — a markdown-only edit keeps it green).
13. Focused `rg` audit over `seo-audit-offer`, `seo-audit-call`, `seo-fix-call`, `url-indexing`, `PCC-NBW-034`..`PCC-NBW-038`, and `33`/`34` in the national-brand blueprint — confirm every surface moved together and no stale `33`/insert/renumber/re-point residue remains.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-26
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: I-ready (implementation QA pass; lifecycle not transitioned)
- Merge readiness: not yet merge-ready; implementation QA clean, finalize/check phase still pending
- Summary: No implementation defects found. The national-brand blueprint diff satisfies the terminal `url-indexing` contract, keeps the SEO tail rows intact, and validates green under the planned checks.

#### Fix Checklist
- [x] No required fixes found in the Codex QA pass.

#### Verification Checklist
- [x] Contract compliance checked against the implementation plan and `national-brand-website.md` diff.
- [x] PCC-NBW-034/035/036 verified unchanged against `HEAD`.
- [x] PCC-NBW-037/038 verified as handoff-schema rows with `-`/`-` artifact cells, `hook` blocking, canonical evidence path, and no duplicate failure-code finding under `contracts:verify`.
- [x] Documentation surfaces verified by focused `rg`: frontmatter, metadata, Phase Index, Skill Assignments, Handoffs prose, Phase Contracts, User Checkpoints, and Required Skills.
- [x] `bun run contracts:verify` exited 0 with existing backlink-portfolio warnings and `contracts: ok`.
- [x] `bun run hooks:verify` exited 0.
- [x] Implementation content diff verified as confined to `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [x] Worktree status quirk from `.claude/hooks/tests/context-loading-coverage.md` accounted for; the file hash matched `HEAD`, and `git update-index --really-refresh -- .claude/hooks/tests/context-loading-coverage.md` cleared it from `git status --short`.

## Regression Checklist

- [x] PCC-NBW-034/035/036 unchanged (name, produced_by, consumed_by, evidence, id).
- [x] No Phase Index row renumber (29-32 unchanged); no User Checkpoint item renumber (12/13 unchanged).
- [x] SEO excursion tail (`seo-audit-offer` / `seo-audit-call` / `seo-fix-call`) preserved intact.
- [x] Pre-existing out-of-scope rows untouched (e.g. the `PCC-NBW-929` row at line 1276, the `AAO-NBW-001` skill-gate-script row at line 1277, the PCC-NBW-028 barrier row at line 1281).
- [x] New content ASCII (mojibake scan); pre-existing box-drawing characters undisturbed.
- [x] `bun run contracts:verify` green.
- [x] `bun run hooks:verify` green.
- [x] Edit confined to `national-brand-website.md`; no `validate-handoff-schema.ts`, no other blueprint, no skill edit.

## Rollout Notes

No runtime rollout; this is a blueprint-authoring change. The leaf-01 dependency barrier is satisfied — `dev-index-urls` and `phases/index-from-sitemap` exist, so the `subroutines:` reference resolves. Wider runtime-handoff-object and `framework:verify` / `skills:scan` assertions are owned by integration leaf 06s and are intentionally out of scope here for wave uniformity.

## Done Means

`national-brand-website.md` runs a hard-gated `url-indexing` phase as the final step after the optional SEO tail, reached on both the accept (`seo-fix-call -> url-indexing`, PCC-NBW-037) and decline (`seo-audit-offer -> url-indexing`, PCC-NBW-038) paths, validating green under `contracts:verify` and `hooks:verify`, with the Phase Index, Skill Assignments, Required Skills, Handoffs, User Checkpoints, and metadata surfaces all consistent with the new terminal phase, and PCC-NBW-034/035/036 preserved unchanged.

## Grounding Anchors

- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md`
- `issues/open/url-indexing-phase/02-blueprint-wiring/05p-national-brand-wiring/planning/plan.md`
- `issues/open/url-indexing-phase/02-blueprint-wiring/03p-local-business-wiring/planning/plan.md`

## Doc/Code Tensions

- **Phase Contracts tail line numbers (consultant drift, corrected this turn).** The consultant files cited the SEO tail at lines 1277-1279. Live: PCC-NBW-034 = 1278, PCC-NBW-035 = 1279, PCC-NBW-036 = 1280, with PCC-NBW-028 at 1281 (out of numeric order). PCC-NBW-036 is not the final row; the table is unordered and `contracts:verify` parses it whole. The brief uses the corrected anchors; new rows are placed after line 1280 for editorial locality.
- **`PCC-NBW-037`/`038`/`url-indexing`/`dev-index-urls` free.** Confirmed absent from the blueprint this turn — the new ids and phase do not collide.
- **Failure-code uniqueness is global, not table-local.** `checkDuplicateFailureCodes` in `contracts-verify.ts` flat-maps `allBlockingRows` across every blueprint into one shared `seen` map; the PCC-NBW namespace keeps 037/038 clear in practice, but the constraint itself is global.
- **`canonical_domain` schema-optional vs runtime-required.** The `dev-index-urls` manifest marks it optional, so `validate-handoff-schema` will not block a handoff omitting it; `phases/index-from-sitemap` HALTs without a resolvable canonical host. With indexing terminal, the host must carry it through the tail. Documented in the Handoffs prose; not validation-blocked (F7).
- **Optional-branch convergence idiom.** `seo-audit-offer` gaining a second outgoing blocking row is verify-clean (`phase-contracts-coverage.ts` dedupes repeated classifications by category before raising `overclassified-phase`); the local-business sibling is the operator-established precedent. Confirm no orchestrator rule assumes one outgoing edge per phase during execution; escalate only on an actual contradiction.
- **Phase Index scope/actor column for a no-scope skilled phase.** `url-indexing` has no `scope`/`actor`; existing skilled rows render a scope. Resolve the row-33 cell by eye against the live table convention rather than inventing a value (documentation-only; not parsed by `contracts:verify`).

## Addendum Log

- 2026-06-26: Review - Codex. Implementation QA pass over the active `national-brand-wiring` worktree. Verified the blueprint-only content diff, unchanged PCC-NBW-034/035/036, appended Phase Index/checkpoint rows, new PCC-NBW-037/038 row shape, canonical-domain Handoffs prose, focused `rg` audit, `bun run contracts:verify` exit 0, and `bun run hooks:verify` exit 0. No implementation defects found. The transient `.claude/hooks/tests/context-loading-coverage.md` status entry was hash-identical to `HEAD` and cleared before finalization.
- 2026-06-26: Implementation synthesis. Migrated the stale pre-reversal scaffold (`Status: Blocked`, `P-draft`, insert/re-point/renumber model) to the approved terminal-placement + convergence execution brief. Merged both implementation consultant positions plus both rebuttal addendums: convergent, no operator-decision fork. Resolved the staging delta — machine-checked-first is the recommended execution order, the acceptance gate is the final consistent artifact (not the intermediate verify). Adopted the global failure-code framing and the exact 035 row-shape precision (both `-` cells, `blocks_at_kind: hook`). Re-grounded live and corrected the Phase Contracts tail anchors (034/035/036 at lines 1278/1279/1280, table unordered, 037/038/url-indexing free). Leaf transitions to `I-synth` pending execution approval.
- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval and the leaf-01 barrier. Superseded by the 2026-06-26 synthesis above.
