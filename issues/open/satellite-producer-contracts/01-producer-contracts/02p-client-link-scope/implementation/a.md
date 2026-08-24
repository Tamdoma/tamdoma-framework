# Position

### C1 — There is no link-planner code to edit; the edit surface is a schema, two prose contracts, four examples, and a test that reimplements the planner

- Recommendation: treat `write-network-link-plan` as a prompt-driven skill and plan D1 and D9 as schema plus prose plus fixture work, not as a code change.
- Evidence: the skill's script folder holds only `.gitkeep` (`.claude/skills/write-network-link-plan/scripts/.gitkeep`), planner behavior lives in prose (`.claude/skills/write-network-link-plan/SKILL.md`, `.claude/skills/write-network-link-plan/subroutines/prep/select-eligible-pages.md`), and the only executable definition of that behavior is a reimplementation inside the test (`.claude/skills/write-network-link-plan/test/fixture.ts:selectEligiblePages`, `:selectQaCtaPages`, `:largestRemainder`).
- Smallest safe change: edit `link-plan.schema.json`, the `SKILL.md` output contract, and `select-eligible-pages.md` together, then extend the fixture's reimplementation to emit the scoped form. Do not create a planner script for this leaf; that would be a parallel path the skill has deliberately never had.
- Verify: `bun .claude/skills/write-network-link-plan/test/fixture.ts` passes with a scoped case added.

### C2 — A scoped reference example is the only executable gate D1 gets

- Recommendation: add `examples/link-plan.example.scoped.json` in the same change as the schema union, and register it in the fixture's example list.
- Evidence: the schema is asserted against data in exactly one place, a loop over a hardcoded file list (`.claude/skills/write-network-link-plan/test/fixture.ts:"schemas validate reference examples"`); the four existing examples are all legacy page-shaped (`.claude/skills/write-network-link-plan/examples/link-plan.example.local_qa.json` and siblings). A union branch with no example is a branch Ajv never compiles against real data.
- Smallest safe change: one new example file plus one row in that file list, covering `site-wide` and `page-set`.
- Verify: the same fixture command fails when the scoped example violates the new branch, and passes when it conforms.

### C3 — Migrate the audit reader before the schema grows its scoped branch, not alongside it

- Recommendation: land D4's reader normalization first, as its own step, then land D1.
- Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:plannedClientLink` dereferences `page.client_link.url` and `.position` with no guard, over `plan.pages` in `checkLinkPayload`. Nothing forces the two changes into one commit, because no scoped plan exists anywhere until this leaf authors one.
- Smallest safe change: introduce a normalization step in the audit that maps both union branches to a placement list, prove it against the existing legacy fixtures where it must be a no-op, then add the scoped branch to the schema.
- Verify: `bun run test:audit-satellite-network` passes unchanged after the reader step alone, then passes again with the scoped fixture added.

### C4 — D6 is not executable as ruled: the dispatch handoff carries four of the thirteen missing manifest fields

- Recommendation: narrow D6. Add `placements` to the manifest schema and writer, and defer the pre-existing root-field gap to its own issue rather than pulling an upstream handoff change into this leaf.
- Evidence: the writer emits four root fields (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:runPerSiteDispatch`) against seventeen required under `additionalProperties: false` (`.claude/skills/write-satellite-content/data/weave-manifest.schema.json:required`). Of the thirteen missing, only `iso_timestamp`, `total_wall_clock_seconds`, `_weaver_skill_version`, and `_weave_run_id` are derivable from what the dispatch already receives; `_weaver_model_id`, `_weaver_model_version_snapshot`, `_weaver_temperature`, `_weaver_max_tokens`, `_persona_content_hash`, `_sitemap_hash`, `_link_plan_hash`, `_dilutors_hash`, and `drift_acceptances` have no source in the handoff type (`.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts:PerSiteDispatchHandoff`).
- Smallest safe change: emit the four derivable fields, add `placements` and `placement_id`, bump `_schema_version`, and record the remaining nine as a named deferred item. Extending `PerSiteDispatchHandoff` means changing its producer, which is outside this leaf's scope fence.
- Verify: the emitted manifest validates against the schema for every field the writer now claims, and the deferred nine are named in the plan's `## Constraints` with their owning issue.

### C5 — The repetition check is six files and one data entry, all following `check-link-payload` exactly

- Recommendation: copy the existing per-site check shape rather than inventing one.
- Evidence: a per-site check is one id in `perSiteCheckIds()`, one arm in `runNamedCheck`, and a six-line wrapper that calls `runCli(<id>)` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:perSiteCheckIds`, `:runNamedCheck`, `.claude/skills/test-audit-satellite-network/scripts/check-link-payload.ts`); every registered check has a matching `subroutines/validation/<id>.md`, and configured audit thresholds live as data beside the schemas (`.claude/skills/test-audit-satellite-network/data/jaccard-threshold.json`).
- Smallest safe change: one `perSiteCheckIds()` entry placed before `check-link-payload`, one `runNamedCheck` arm returning a `CheckResult` and throwing `CheckResultHalt` on failure, `scripts/check-intra-site-link-repetition.ts`, `subroutines/validation/intra-site-link-repetition.md`, one `SKILL.md` row, one `data/intra-site-link-repetition-threshold.json`, and the halt code added to the `run-per-site.ts` header list (`.claude/skills/test-audit-satellite-network/scripts/run-per-site.ts`).
- Verify: `bun run test:audit-satellite-network` halts on an over-threshold fixture, and deleting the `runNamedCheck` arm makes that fixture stop failing.

### C6 — Two of the three suites this plan verifies against are not wired to any framework script

- Recommendation: add `test:network-link-plan` and `test:satellite-content-weaver` to `package.json` as part of this work.
- Evidence: `package.json` carries sixty-plus `test:` entries including `test:audit-satellite-network`, and neither `write-network-link-plan/test/fixture.ts` nor `write-satellite-content/test/content-weaver-contract.test.ts` appears in it; the weaver suite is invoked only from prose (`.claude/skills/write-satellite-content/SKILL.md`). Searched surfaces: `package.json`, every `.claude/skills/*/SKILL.md`, and `.claude/workflow/`.
- Smallest safe change: two script entries following the existing naming, no runner change.
- Verify: both new scripts run green from a clean checkout before any of this leaf's edits land.

# Recommended Direction

Reader first, then schema and example, then manifest placements with a narrowed D6, then the repetition check as an ordinary registered per-site check. Wire the two unwired suites before anything else so every later step has a gate.

# Simpler Alternative

Do only the audit half — reader normalization, like-units comparison, and the repetition check — and leave the plan schema untouched. Rejected: it turns the reported green-on-broken case red but leaves home-page-only inexpressible, which is deliverable 1 and the reason the leaf exists. Taken partially as the execution order: the audit work is independently landable and gates everything after it.

# Checklist

- Ground first: `write-network-link-plan/test/fixture.ts` example list and reimplemented planner; `audit-core.ts:plannedClientLink`, `checkLinkPayload`, `runNamedCheck`, `perSiteCheckIds`; `per-site-dispatch.ts:PerSiteDispatchHandoff` and `runPerSiteDispatch`; `weave-manifest.schema.json:required`; `package.json` `test:` block.
- Wire `test:network-link-plan` and `test:satellite-content-weaver`. Basis: C6.
- Normalize both plan branches inside the audit reader as a standalone step. Basis: C3.
- Add the schema union plus the scoped reference example together. Basis: C1, C2.
- Add manifest `placements` and `placement_id`, emit the four derivable root fields, defer the other nine. Basis: C4.
- Register the repetition check across its six files and one data entry, ordered before `check-link-payload`. Basis: C5.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Whether D1 and D9 need planner code | No; schema, prose, examples, and the fixture's reimplementation are the whole surface | The skill ships no script and its only executable planner lives in the test | If a planner script is added, this leaf creates a parallel implementation the skill has never had and the prose contract silently stops being authoritative | C1 |
| F2 | What proves the scoped schema branch | A new scoped reference example registered in the fixture's example list | The fixture validates the schema against a hardcoded file list and nothing else does | If no scoped example is added, Ajv never compiles the new branch against real data and the branch ships untested | C2 |
| F3 | Ordering of the reader migration against the schema change | Reader first, as its own landable step | No scoped plan exists until this leaf authors one, so the break is latent rather than forced | If both land together, a legacy-only regression and a scoped-branch defect become indistinguishable in one commit | C3 |
| F4 | Scope of the manifest conformance repair | Emit the four derivable root fields, add `placements`, defer the other nine with an owning issue | The remaining nine have no source in `PerSiteDispatchHandoff`, so honoring D6 literally means changing the handoff's producer | If D6 is executed as written, the leaf silently expands into the weaver's caller, against its own scope fence | C4 |
| F5 | Shape of the new per-site check | The existing six-file check pattern plus one threshold data file | Eleven registered checks already follow it and configured thresholds already live as data beside the schemas | If it is built as a standalone script or with an inline threshold, it never runs in the per-site pass or cannot be recalibrated without a code edit | C5 |
| F6 | Whether test wiring is in scope | Yes; add the two missing `test:` scripts first | D10 makes fixtures the proof, and two of the three suites have no framework-visible runner | If wiring is skipped, the fixture coverage this plan depends on runs only when someone remembers the path | C6 |

## Outside Frame

The nine undeliverable manifest root fields are a pre-existing defect in `write-satellite-content`, not something this leaf caused. Whether they are repaired here or seeded separately is a scope ruling for the implementation synthesis; F4 takes the narrow reading because the leaf's own fence names only link-placement realization in that skill.

`select-eligible-pages.md` assigns a position to every page. Under D9 a scoped plan renders links only on the listed slugs, so that subroutine's prose needs a scoped branch too. It is prose work, not a fork, and it is folded into C1's edit set.

## Rebuttal Addendum

### Rebuttal Round 1

No `alignment` artifact reached this packet and no `implementation/alignment.yaml` exists, so this round answers slot B's table in full and patches no row responses.

**A1 — b-F1, b-C1: principle adopted, placement contested. C1 amended.**
One normalization definition shared by both consumers is correct; `content-weaver-contract.ts:LinkPlanPage` and `audit-core.ts:LinkPlan` are independent models of the same contract. The placement is wrong. No skill script in this codebase imports another skill's `scripts/` folder; every cross-skill import targets a shared library instead (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:13-14` imports `.claude/workspaces/seo/satellite-network/lib/origin` and `.claude/hooks/infrastructure/paths`; `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` and `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` follow the same shape). `.claude/skills/write-network-link-plan/scripts/` holds only `.gitkeep`, so `link-plan-contract.ts` there would be both the skill's first script and the codebase's first skill-to-skill script import.
Amendment: the normalizer lands beside `origin.ts` and `network-paths.ts` in `.claude/workspaces/seo/satellite-network/lib/`, imported by the weaver and the audit through the existing relative form. C1's "no planner script in `write-network-link-plan`" stands unchanged; a contract normalizer is not the planner.
Verify: `bun run skills:typecheck` resolves both imports, and `grep -r "skills/.*/scripts" .claude/skills/*/scripts` still returns nothing.

**A2 — b-F3, b-C4, b-X4: adopted in part; my own C4 reason withdrawn.**
Conceded: naming an owning issue that does not exist is fabrication. C4's "record the remaining nine as a named deferred item... with their owning issue" is withdrawn; the residue is recorded in `## Constraints` as deferred with no issue id unless a real seed is written through `seed-issue` in the same cycle.
Withdrawn for a second reason: C4 argued that extending `PerSiteDispatchHandoff` "means changing its producer, which is outside this leaf's scope fence." That is false. `per-site-dispatch.ts:runPerSiteDispatch` obtains the handoff by `JSON.parse(fs.readFileSync(handoffPath, "utf8")) as PerSiteDispatchHandoff` — an unvalidated boundary cast with no code producer anywhere in the tree. The producer is the skill's prose handoff contract, so widening the type is a `SKILL.md` plus `kit/handoff-fieldmap.md` edit inside this skill, not a cross-skill code change.
Retained: the arithmetic. Four of thirteen missing root fields are derivable — `iso_timestamp` is already computed at `per-site-dispatch.ts` before the page loop, and `_weaver_skill_version` and `_weave_run_id` already arrive per slug in `handoff.frontmatter_by_slug`. The nine provenance and drift fields remain sourceless.

**A3 — b-F4, b-C5, b-X2: conceded outright. C5's threshold data file is withdrawn.**
New evidence defeats my own proposal. `.claude/skills/test-audit-satellite-network/data/jaccard-threshold.json:calibration_status` declares itself "compatibility mirror only; satellite-network-config.json is the runtime source of truth", so C5 copied a pattern that is explicitly not the pattern. The real registry is `audit-core.ts:requiredThresholdFields`, read from the network config, and `audit-core.ts` halts `THRESHOLDS_NOT_CALIBRATED` when any required field is absent or still `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`. Adding a required repetition threshold would halt every already-calibrated network config in the estate until each is re-edited.
B's exact-scope reading also removes the need: under planning D2 every legacy plan normalizes to singleton `page-set` placements, so plan-derived scope yields an exact permitted occurrence map for legacy and scoped plans alike, and surplus is a zero-tolerance comparison with nothing to calibrate.
Escalation, not a decision I take here: this contradicts the approved `planning/plan.md` W4 item "Read the repetition threshold from configured audit data rather than a literal. Basis: D11" and the `## Non-Goals` line treating the threshold value as configured data. That W4 item now has no input. The implementation synthesis must rule it explicitly rather than let it lapse.

**A4 — b-F6, b-C6: check-count amendment adopted; the verification command contested.**
Adopted: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:574` asserts `readiness.checks.length === 11`. Registering a twelfth per-site check breaks that assertion, and C5 did not name it. It joins C5's file set.
Contested: `bun run framework:verify` proves nothing about this leaf. `package.json:80` `framework:verify:core` runs neither `test:audit-satellite-network` nor any weaver or link-plan suite. C6 stands and grows: the three suites this plan rests on are reachable only as one wired script plus two bare paths, so `test:network-link-plan` and `test:satellite-content-weaver` are added and all three are the stated verification, with `framework:verify` kept only for unrelated regression.

**A5 — b-F2, b-C2, b-C3: adopted, no amendment.** With A2's correction the scoped handoff branch is an in-skill contract edit, and resolving scope to an occurrence map before the page loop while recording one placement is right. `anchor_summary` as scope-expanded occurrences matches planning D3. B's table takes no position on C3's ordering of the audit-reader migration ahead of the schema union, which therefore stands unanswered rather than contested.

### Rebuttal Round 2

Frozen fork `implementation-manifest-scope` only. **I concede it to slot B and withdraw `a-F4`'s emit-the-derivable-fields half.** Four grounds, none of them available to me when F4 was written:

1. **No gate measures the difference.** Nothing in code validates `weave-manifest.json` against `weave-manifest.schema.json`. The only instruction is prose — `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md` step 5, "Validate `weave-manifest.json` and `refusals.json` against schemas" — and unlike steps 3, 4, and 6, which name `assertNoSilentlyDroppedClientLinks`, `assertClientLinkSourceParity`, and a `REFUSALS_RENDERING_DRIFT` halt, step 5 binds to no executable surface. `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` asserts the file exists and `JSON.parse`s it, never validating it. `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1240` reads the manifest without schema-validating it. Emitting more root fields therefore changes no verdict anywhere.
2. **Partial emission is not partial conformance.** The schema root is `required` of 17 under `additionalProperties: false` (`.claude/skills/write-satellite-content/data/weave-manifest.schema.json`). A document missing nine required fields is exactly as invalid as one missing thirteen. F4 offered a smaller number, not a different state, and the `Verify` I attached to it — "the emitted manifest validates against the schema for every field the writer now claims" — is not a thing any validator can express.
3. **The arithmetic was wrong, and against me.** `total_wall_clock_seconds` is not derivable. `runPerSiteDispatch` computes one `isoTimestamp` before the page loop and reuses it for every dilutor stamp; there is no start/end pair anywhere in the function. Producing wall-clock seconds means adding timing instrumentation, which is new behavior, not derivation. The derivable set is three, and one of those three is a single pre-loop snapshot already doing per-item duty.
4. **There are two manifest writers, and F4 named one.** `.claude/skills/write-satellite-content/scripts/halt-handler.ts` also writes `weave-manifest.json`, from `evidence.manifest`, on the halt path. Any root-field obligation binds both writers or it is not an obligation. F4 scoped only `runPerSiteDispatch`, so honoring it as written would have left the halt-path manifest inconsistent with the success-path one — a new divergence created by a change whose whole purpose was reducing divergence.

**What this leaf still owes on the manifest, and B's narrow scope does not exempt.** `additionalProperties: false` means an unregistered key is a fresh violation, not an inherited one. Adding top-level `placements` and `placement_id` on the link occurrence requires registering both in `weave-manifest.schema.json` (`properties`, and `$defs.link` for the occurrence field) and bumping `_schema_version` from its current `1.0.0` in both writers. That is this leaf's own contract debt, created by this leaf, and it is distinct from the pre-existing 13-field gap I am now agreeing not to touch.

**Residual, recorded rather than repaired.** The 13 unemitted required fields and the executably-unbound `post-weave.md` step 5 that let them drift are a `## Doc/Code Tensions` row for `implementation/plan.md`. Per round-1 A2 and slot B's X4, no owning issue id is invented and no provenance value is fabricated to fill them.

**Verify:** the emitted manifest gains exactly `placements` plus per-occurrence `placement_id` and a bumped `_schema_version`; `bun run test:audit-satellite-network` and the content-weaver contract suite pass; and a diff of the two writers shows the same `_schema_version` constant.

## Addendum Log

- 2026-08-24: slot A independent implementation position written; judgment authored in-pane because this host exposes no tier-scoped spawn API (`lanes/position.md` `## Bounded Judgment Child` rule 5).
- 2026-08-24: slot A implementation rebuttal round 1 written; unscoped round (no alignment artifact), answering slot B's full table. C1 amended on placement, C4 withdrawn in part, C5's threshold data file withdrawn. Judgment authored in-pane for the same reason (`lanes/rebuttal.md` `## Bounded Judgment Child` rule 5), so no child-ledger row.
- 2026-08-24: slot A implementation rebuttal round 2 written; frozen fork `implementation-manifest-scope` conceded to slot B and `a-F4`'s emit-the-derivable-fields half withdrawn. Judgment authored in-pane for the same reason as earlier rounds (`lanes/rebuttal.md` `## Bounded Judgment Child` rule 5), so no child-ledger row.
