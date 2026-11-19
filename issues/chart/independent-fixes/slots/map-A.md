# Opening map, chart independent-fixes, slot A

Written 2026-11-19 by A (t1xr), blind to B, C, D. HEAD 682e96b9e.

## Shared view

Five reports, five root causes, no shared code path. One shared pattern: each defect is a state created in one place that a later step cannot satisfy or cannot see (#705 process-global env shared by two live cases; #706 a probe outcome with no record for "a human saw it live"; #708 a refine contract that demands a path both inside and outside one root; #715 a review lattice that only compares pairs; #716 a builder that drops a field it already read). Each fix belongs at the point the state is created. One leaf per report, all parallel, no blocked-by.

## #705 timed-out case changes the next case env

Facts:
- `createTempProjectRoot` writes `process.env.CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` and `cleanup()` restores the values saved at create time (.claude/hooks/tests/harness/temp-project-root.ts).
- Production resolves both from process env on every call: `repoRoot()` and `rootSpecDir()` in .claude/skills/_shared/libraries/repo-paths/index.ts; `networkControlRoot` calls `rootSpecDir()` (.claude/workspaces/seo/satellite-network/lib/network-paths.ts).
- 123 files import the helper (grep, 2026-11-19).
- Measured, bun 1.4.4, scratch tests 2026-11-19: (M1) after a timeout bun runs `afterEach` at once, then starts the next case while the timed-out body keeps running. (M2) the late body reads the next case's env, and its env writes land under the next case. (M3) `AsyncLocalStorage.enterWith` called from a nested helper inside a test body stays bound to that body's async continuations: the late body sees its own value, the next case sees its own, a later case with no call sees undefined. (M4) a throw from the late body is reported as "Unhandled error between tests" and does not fail the next case.

So two channels break the decision: (C1) late `cleanup()` restores stale env under the next case; (C2) the late body itself resolves paths through env and writes into the next case's root (this is how `publishSnapshot` wrote into the wrong root in the report).

Fork F705: where the fix sits.
- O1 (pick) The helper carries the root in an AsyncLocalStorage store set by `enterWith`; `repoRoot()`/`rootSpecDir()` read that store first when it is set (test-only store, same seam as the existing `TAMDOMA_TEST_SPEC_ROOT`). The helper still writes env for spawned children, and `cleanup()` restores env only while env still holds this root's own values. Removes C1 and C2 for in-process reads with no change to the 123 call sites. Cost: a second resolution source in repo-paths, test-only.
- O2 Compare-and-restore in `cleanup()` only. Removes C1, leaves C2 (late body still writes into the next case's root). Does not meet the decision.
- O3 Make every production path helper take the root as an argument. Removes the class in production code too, but touches every caller of `rootSpecDir()`; large diff for a test-only defect.
Open for the fork: a child spawned by the late body with inherited env still gets the next case's root (bun kills dangling children at timeout, M1, but a late body can spawn new ones). Whether that residual is in scope.
Proof: one fail-first test in .claude/hooks/tests that times out case 1 with a body that later writes through `rootSpecDir()` and calls cleanup, and asserts case 2 sees its own root and its files untouched. Red on HEAD (M2 shows it), green after.

## #706 challenged dilutor source cannot be kept

Facts:
- One owner: `checkDilutorLiveness` (.claude/skills/test-audit-satellite-network/scripts/audit-core.ts) halts `DILUTOR_LIVENESS_UNVERIFIED` on `challenge` or 401/403/429; the render pre-pass calls the same check by name (.claude/skills/dev-render-satellite/scripts/render-sites.ts, `runNamedCheck("check-dilutor-liveness")`). A fix in the check covers both.
- Probe 2026-11-19T03:49Z, curl, no UA: both report URLs answer `HTTP/2 403`, `cf-mitigated: challenge`; a made-up path on the same host (`/no-such-page-zz-404-check/`) answers the same. A challenge carries no evidence that the page exists. Auto-accepting challenge is unsound, so a human or browser check has to supply the evidence.
- `predeploy-dilutor-swap.ts` withdraws network-wide by design (header comment); it is the dead-URL remedy and stays that.

Fork F706a: what record keeps a challenged URL.
- O1 (pick) One network-level attestation record (00-network, keyed by URL): url, outcome it covers (`challenge` or `unverified`), who verified, how (operator's own browser), when, and the page title seen. `checkDilutorLiveness` turns a covered row into `attested` (passes) and never covers `dead`. One writer script; the runbook names it as the remedy for a live but challenged source before the swap.
- O2 Per-site field on the dilutor entry in `04-content/dilutors.json`. Duplicates one fact per citing site.
Fork F706b: expiry. A count of days has no named source (standing-design). Options: bind the attestation to the probe answer it covered (valid while the probe still answers `challenge`/`unverified` with the same status; a later `dead` or a changed status voids it), or a fixed TTL. Pick: bind to the probe answer, no number.
Fork F706c: who may write it. Operator by command, or an agent that opens the URL in the operator's own Chrome (claude-in-chrome) and records the title it saw. Both write the same record. Reading a page in the operator's own browser is what a human does; it is not a challenge bypass. Pick: one writer script taking the evidence as arguments; who calls it is the runbook's line.
Proof: script tests on a fixture manifest with a stubbed fetch answering challenge, 403, 404: covered challenge passes, uncovered halts, covered 404 still fails. No live call.

## #708 mockup content annotation cannot close

Facts:
- `assertEvidencePathShape` refuses absolute and `..` paths and paths not in `touched_files` (integrations/lens/closure-proof.ts); `assertContentPathCoverage` (E4) requires one non-`.html` path for `applied_content`; `loadObservedContent` refuses any path resolving outside `--deliverable-dir` (integrations/lens/commands/closure-proof-input.ts).
- The refine contract says both "paths are deliverable-relative" and "the writer deliverable relative path" (.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md, edit_evidence and touched_files). For a mockup the writer file sits in a sibling `deliverables/writing/` tree, so the contract cannot be met. The wrong state is created in the refine contract plus the resolve handoff's root, not in E4.
- The manifest records one `applied_text`/`replaced_text` per annotation ("the one shared replacement string"), so an annotation that changes 11 headings syncs 1 to the writer file.

Fork F708a: how the evidence root covers both surfaces.
- O1 (pick) On a mockup review the evidence root is the nearest folder holding both surfaces (the website deliverables root), and every evidence path and touched file is relative to it. E4 and containment stay unchanged for both review kinds.
- O2 A second named root for non-rendered paths. Adds a mechanism and a second containment rule.
- O3 Drop E4 for mockups. Loses the check that the writer file changed.
Fork F708b: is the one-replacement manifest gap in scope. It creates a wrong writer file on every multi-string text comment. Pick: in scope as its own leaf (refine records a list of replacements per annotation, writer sync applies each); otherwise the closed annotation certifies a writer file that still holds 10 old headings. Evidence still to check: the writer `apply-change` route that consumes it.
Proof: closure-proof tests with a mockup-shaped fixture tree (final.html under design/, writer .md under writing/): passes after, refuses before; a built-site fixture unchanged.

## #715 homepage photos converge on one subject

Facts:
- Relevance rule 1.0.0: "A home page shows a credible spa or business setting" (.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md). Placement guidance varies placement types only and says "sameness of placement types across sites is never a failure".
- The network-variety unit judges site pairs per page kind, `same_design` with reasons composition/type/colour/imagery, `imagery` = "the photo or graphic treatment" (.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md; schema .claude/skills/_shared/libraries/variety-findings.schema.json). Ten pairwise-distinct rooms pass; set-level sameness has no field.
- `verify-rendered-review.ts` routes `same_design` pairs to design-review requests.

Fork F715a: where the subject choice is made and recorded. Signpost 3a makes it a model's recorded choice.
- O1 (pick) At creation: photo-gate's homepage placement records the photo's subject in its record and prefers a subject earlier sites have not used when candidates allow, the same tie-break it already uses for placement types. Plus one network-level judgment in the variety unit: a model reads all homepage captures together and records whether the subjects converge, with a reason, routed to photo repair for the sites it names. Flagged before the human gate as the report expects.
- O2 Review-only network judgment. Catches it late, every network pays a repair loop.
- O3 Change the relevance rule. Not needed: consultation, front desk, staff at work, equipment close-up already read as a business setting; lifestyle scenes failing is correct.
Open: where homepage candidates are created (image prompt writing per site) and whether variety must start there.
Proof: schema and router function checks on the new record (exists, keys valid, reason non-blank, named sites route to repair); the convergence choice itself is read, not tested. Changing the variety unit's instructions changes a model-facing input: any committed recording of that unit is re-recorded under the leaf grant (N1) or the leaf states what stays unproven.

## #716 coordinates dropped

Facts:
- `parseListing` keeps title, place_id, phone, category, additional_categories, address, identifiers and drops `latitude`/`longitude` (.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts); `office_type` is `sab` when the listing address is null; record shape in admin-add-business-records/SKILL.md `facts/gbp-profiles.yaml` has no coordinate field.
- Saved Buffalo responses (read 2026-11-19): two PLB listings carry coordinates and an address; the SAB listing carries coordinates and no address (Google's hidden-area placeholder).
- The schema-spine producer-local recording holds `[LAT]`/`[LONG]` tokens (.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/output/schema-recommendations.md).

Fork F716: the field and the SAB rule.
- O1 (pick) `geo: {latitude, longitude}` on PLB offices only, from the listing; SAB offices carry no `geo` (missing stays missing); schema planning fills `geo` from the record and omits `geo` when the record has none, never a token. Readers: check-business-facts.ts / business-facts.ts shape, schema-recommendation.md.
- O2 Store coordinates for every office with a flag. Invites publishing the SAB placeholder.
Proof: builder test on saved-response-shaped fixtures (PLB gets geo, SAB none); shape check accepts both. The schema-recommendation change is a model-facing input: the producer-local recording is re-recorded once under the leaf grant (N1), never hand-patched.

## Pitfalls

- P1 #705 fix that only guards cleanup (O2) leaves C2; removed by the M2-based fail-first test.
- P2 #706 treating challenge as live; removed by "never covers dead" and the 404 fixture case.
- P3 #706 a TTL number with no source; removed by binding to the probe answer.
- P4 #708 fixing E4 by relaxing it; removed by keeping E4 and moving the root.
- P5 #715 a similarity score or count standing in for the subject call; removed by the model's recorded choice.
- P6 #716 publishing the SAB placeholder; removed by no geo on SAB.

## Proposed leaves (one epic, parallel, no blocked-by)

1. timed-out-case-keeps-its-root (#705)
2. attested-dilutor-sources (#706)
3. mockup-content-closes (#708), plus mockup-content-syncs-every-string if F708b is in scope
4. homepage-photo-subjects-vary (#715)
5. office-coordinates-reach-schema (#716)
