# Plan: homepage-photo-subjects-vary

Slot A, plan.synthesis, 2026-11-19. Base `6e5e7585493288c9f97d6b5825984a6186b0a403`. Red-first tests committed at `fe6769788`.

## Read first

- `docs/reference-index.md` (grounding index), `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (homepage-chain legs).
- `.claude/skills/_shared/libraries/satellite-review-records.ts:1098-1370` (variety types, `parseVarietyFindings`, `varietyCoverageComplete`, `writeVarietyFindings`) and `variety-findings.schema.json`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts:299-319` (`parseVarietyArtifact` catch) and `:378-385` (rendered-variety currency).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:623-660` (`mergeReviewFindings`, existing `PHOTO_REPAIR_REQUIRED`), `:980-1130` (variety block, then design-request and blocked writes).
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:19-103` (`deployedSnapshotRoot`, `currentSnapshot`, tree-hash verification, `publishSnapshot`).
- `.claude/skills/dev-render-satellite/scripts/photos-file.ts:49-85` (`loadPhotosFile`), `photo-image.ts:23-30` (`PhotoEntry`: `file`, `page`, `placement`, `target`, `decorative`, `alt`).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (`## Network variety`, `## Halts`).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`, `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md:42,52,55`.
- `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:51,432-440` (existing request bound).
- `learnings/LESSONS.md:110` (compare against an independently recorded baseline: the snapshot tree `currentSnapshot` verifies against `snapshot.json`), `:115` (repo-root cache in fixture tests that switch roots; run-fixtures already resets it).
- Test harness: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` `stageReviewNetwork` (~2499), `varietyFindingsFor` (~2445), `writeKeyedPhotoVerdicts` (~2366), the `photo convergence` cases (after "a photo finding halts before any design request is written").

Gaps: none. No `Missing:` lines in `akrogon status`; the design names no credential.

## Decisions

- **D1 Block shape.** `homepage_photos: { sites: [{ site, photos: string[] }], call: "converged" | "not_converged", reason: string, groups: [{ sites: string[], subject: string }] }`. TS type is a discriminated union: `call: "converged"` carries a non-empty `groups` tuple, `call: "not_converged"` carries `groups: []`. `photos` lists what each photo on the site's home capture shows, `[]` when the home page has none.
- **D2 Required in every 1.1.0 file.** The schema and parser require the block in every file, a one-site file included (it can only say `not_converged`, since a group needs two sites). This covers "wherever variety findings are required" with one shape and no conditional field. Verify still consumes the file only at two or more sites.
- **D3 Parser refusals.** `parseVarietyFindings` refuses, each with `variety findings invalid: homepage_photos...`: missing block; `call` outside the two values; blank or whitespace-only `reason`; `sites` not exactly one entry per findings site; a blank photo description; a converged call with no group; a not-converged call with a group; a group with fewer than two distinct sites or naming a site outside findings `sites`; a blank `subject`. An old file fails the existing `_schema_version` check.
- **D4 Version and writer.** `VARIETY_FINDINGS_SCHEMA_VERSION` and the TS literal move to `"1.1.0"`, schema `const` to `1.1.0`, `homepage_photos` joins `required`. `writeVarietyFindings` writes `homepage_photos` in the canonical sorted key order (`_schema_version`, `capture_manifest_hashes`, `homepage_photos`, `pairs`, `review_session_id`, `sites`). Not under `.claude/schemas/`, so `test:schema-version-bumps` does not apply.
- **D5 Unit-outcome currency.** `parseVarietyArtifact` stays unchanged. Its catch turns any parse refusal into `findings: null`, so an old or malformed file reads as not current and the variety unit reruns.
- **D6 Approved home photos (answers Open 2).** New exported `hasApprovedHomePhotos(networkId, siteId, homeSlug): Promise<boolean>` in `verify-rendered-review.ts`. Site root: `siteArtifactRoot(networkId, siteId)` (`network-paths.ts`). Snapshot: `currentSnapshot(networkId, siteId)` (`deployed-snapshot.ts`, under `networkControlRoot(networkId)/deployed/<site>/`: `current.json` names the revision, `revisions/<rev>/tree/` holds the site root). It verifies the tree hash and halts `SNAPSHOT_INVALID` on its own. `null` means not approved. Approved means every current `photos.json` entry with `page === homeSlug` has (a) an entry with the same `page` and `file` in the snapshot tree's `06-images/photos.json` (`loadPhotosFile(tree_root)`), and (b) equal sha256 of `06-images/pages/<homeSlug>/<file>` in the site root and the tree. `alt`, `decorative`, `placement`, `target` and page copy are never compared. Check (a) stops a file that sat unplaced in the deployed drop folder from counting as deployed.
- **D7 Home slug.** The `slug` of the sitemap row with `page_kind === "home"`, from the pages verify already reads for `sitemapKinds` (keep the pages per site and drop the second read). A missing home row or slug halts `SITEMAP_INVALID` naming site and sitemap path. No fallback slug.
- **D8 Route position.** Inside the `siteIds.length >= 2` block, after the staleness loop and the `same_design` collection, before `mergeSites`, `mergeVarietyFindings` and every `design-review-request.json` or `homepage-design-blocked.json` write. If any converged group holds a site that fails D6, verify throws `GateHalt("PHOTO_REPAIR_REQUIRED", ...)` and writes no request, no blocked row and no envelope. `mergeReviewFindings`'s existing review photo halt still runs first.
- **D9 Halt text.** The first line is `home photos converge`. Then one line per halting group: `subject="<subject>" change=<unapproved csv> context=<approved members csv | none>`. The last line is the route: give the change sites new home photos first (photo-gate generation plan or a new drop), new placements second (`photo-gate --reply done --placements`), then rebuild and rendered review. The `change=` and `context=` tokens are the fixed references the cases parse.
- **D10 Printed line.** When no group halts, verify writes one line per converged group to `process.stdout.write` before the envelope write: the subject plus `sites=<csv>` and a note that every member has approved (deployed) home photos and nothing halts. The cases observe it by capturing `process.stdout.write`, so the line goes through that call, not `console.log`.
- **D11 Bound (answers Open 1).** The photo repair route keeps its existing bounds and the leaf adds none: `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:51` `MAX_REQUESTS_PER_JOB = 2` per job per approved plan hash, the operator's plan-hash approval, and the operator's photo-gate reply (`photo-gate.md` step 3). The loop ends at that human gate. A new plan hash starts a new count, which is existing behavior, stated in `rendered-review-verify.md` and not changed. Placement-only repair spends nothing.
- **D12 Variety unit instruction.** `rendered-satellite-variety.md` gets a step that views every site's home captures, lists what each home photo shows, makes the set-level `converged`/`not_converged` call with a reason naming what the captures show, and names groups of two or more sites with their shared subject. A call is required even when fewer than two sites carry home photos. The JSON example moves to `1.1.0` with the block, and the rules list gains the block's rules.
- **D13 Prevention guidance.** `photo-gate.md` gets one line in the step 3 generation-producer bullet, where `jobs[].subject` is written: spread home-page subjects across the plan's sites. It gets one line beside the placement tie-break for dropped home photos. Both name varied business scenes: consultation, front desk, staff at work, equipment or product in use. The rule 1.0.0 paragraph stays byte-identical (`test:photo-relevance-rule` checks it).
- **D14 Fixtures to 1.1.0.** Every hand-written variety fixture gains a `not_converged` block with one `{site, photos: []}` entry per findings site, unless the fixture states its home photos. That covers `run-fixtures.ts` `varietyFindingsFor`, `unit-outcomes.test.ts` `writeVarietyFindings`, `satellite-review-spine.test.ts:430`, `verify-rendered-review.test.ts` `VARIETY_FINDINGS`, `all-kind-review.test.ts` `baseFinding`, `rendered-pairs-test.ts:686`, any variety literal in `run-fixture-network.ts`, and the three `homepage-chain/review/{negative,accept,favicon}/variety-findings.json`. The legs keep their design verdicts, so chain routing is unchanged. `second-design-verdict.test.ts` reads the negative leg and needs no edit.
- **D15 Model-choice reading (criterion 3).** The convergence call is the `network-variety` unit's recorded choice. No test, case or deliberate break holds an expected value for what the model calls or writes. The record's function checks are D3 (schema, valid keys, references, non-blank reason). What stays unproven is the call's quality and "varied business scenes pass rule 1.0.0". Both are read on the first real network run (record: `<network_root>/08-review/variety-findings.json` `homepage_photos`, outputs: the verify halt or printed group line). No committed recording carries `rendered-satellite-variety.md` or `photo-gate.md`, so nothing is re-recorded and no paid run is made.

Brief/design conflicts: none.

## Units and waves

Wave 1 (parallel, disjoint paths, no shared test resource):

- **U1 Records and fixtures.** Owns `variety-findings.schema.json`, the variety section of `satellite-review-records.ts`, and every D14 fixture path. Prereqs: none. Done when C1 and C2-chain are green and the touched test files still pass (`bun test` on `verify-rendered-review.test.ts`, `all-kind-review.test.ts`, `second-design-verdict.test.ts`, `satellite-review-spine.test.ts`, `unit-outcomes.test.ts`). Changed existing test files carry `Test-Change` trailers citing design decision 2 and brief criterion 1.
- **U3 Model-facing docs.** Owns `rendered-satellite-variety.md` (D12), `photo-gate.md` (D13), and `.claude/skills/test-audit-design-impeccable/SKILL.md:81` (the subroutine row also names the network home-photo call). Prereqs: none. Run `bun run test:photo-relevance-rule`.

Wave 2:

- **U2 Verify routing.** Owns `verify-rendered-review.ts` (D6-D10) and `rendered-review-verify.md`: a `## Network variety` check between Staleness and Merge for the convergence route, the halt text, the printed line, the D11 bound by path, and a `## Halts` entry. Prereq: U1 (needs the 1.1.0 parser and type). Done when C2-verify is green.

Not serial-solo. A reference draft of D3-D10 that passed every C1 and C2 case at planning is at `implementation/planning-temp-impl.patch`. It is not authoritative. Its `?? "home"` slug fallback breaks D7 and must not be copied.

## Docs checklist

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`: block instruction and 1.1.0 example (U3).
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`: two guidance lines (U3).
- `.claude/skills/test-audit-design-impeccable/SKILL.md:81`: subroutine row (U3).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`: route, halt, printed line, bound (U2).
- `fixture-network/README.md:96` stays accurate and is not edited.

## Criteria, proofs and observations

### C1: block required, parser refusals, writer, unit rerun

- Boundary: `parseVarietyFindings` / `writeVarietyFindings` on in-memory and temp-dir files, and `unitStatus`/`unfinishedUnits` over a real temp findings file.
- Before: base accepts 1.0.0, ignores any block, and refuses 1.1.0. After: 1.1.0 with a valid block parses and round-trips. Every D3 refusal names `homepage_photos`. 1.0.0 is refused. An old or malformed file leaves `network-variety` pending.
- Product failure caught: a findings file without a set-level call passes the gate, or an old file is certified current and the unit never reruns.
- Command: `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts ./.claude/hooks/tests/unit-outcomes.test.ts` (the brief's command). Size: seconds. Rerun trigger: changes to the variety section of `satellite-review-records.ts`, `variety-findings.schema.json` or `unit-outcomes.ts`.
- Red at planning: `check red-c1-records: 1 implementation/check-red-c1-records-1795064109672-3831848.log`. 12 fail, for example `Expected pattern: /homepage_photos/ Received message: "variety findings invalid: _schema_version: expected 1.0.0, got \"1.1.0\""`, and `an old 1.0.0 file reads as pending` failing because base reads it as complete. Green on the planning draft: `check green-temp-c1: 1 implementation/check-green-temp-c1-1795064180463-3842939.log`. Every new case passes. The 2 reds are the existing 1.0.0 fixture helper U1 migrates.
- Condition (malformed reads not current, D3+D5): the case `a malformed homepage_photos block reads as pending` passes at base for the version reason, so its red comes from a violation edit. With the parser returning the raw block unvalidated, the case fails: `check violation-K7-unvalidated: 1 implementation/check-violation-K7-unvalidated-1795064217944-3855193.log`.

### C2: verify routing on hand fixtures

- Boundary: `verifyRenderedReview` over a staged review network (`stageReviewNetwork`), with real `publishSnapshot` snapshots and raw `variety-findings.json` writes.
- Command: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo convergence'` (verify-suite runner, existing `--only` filter, six cases). Hand legs: `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts`. Size: seconds. Rerun trigger: changes to `verify-rendered-review.ts`, `deployed-snapshot.ts`, `photos-file.ts`, the run-fixtures review staging, or the chain legs.
- Cases and observations:
  1. Never-deployed converged network with a `same_design` pair. Before: base. After: `PHOTO_REPAIR_REQUIRED` with `change=site-1,site-2`. No `design-review-request.json`, no `homepage-design-blocked.json`, no `repairs.json`. The same holds on a rerun with nothing changed. Catches: design repair burning its allowance on photos, and a plain rerun clearing the halt.
  2. Deployed converged group with unchanged files and bytes. Verify passes and prints a line with the subject and both sites, again after an `alt`/`decorative` edit and a home copy edit. Catches: old approved networks halting every cycle.
  3. Deployed peer whose home `hero.webp` bytes changed under the same name. Halt with `change=site-2 context=site-1`. Catches: a regenerated photo passing by name.
  4. Partial repair: three-site group with two deployed and one never deployed. Halt with `change=site-3 context=site-1,site-2`.
  5. `not_converged` with never-deployed photos passes.
  6. Block removed from a 1.1.0 file halts `VARIETY_FINDINGS_INVALID` naming `homepage_photos`.
  7. Chain legs: each of the 3 legs parses as 1.1.0 with a `not_converged` block naming both chain sites.
- Red at planning:
  - Verify cases: `check red-c2-verify: 1 implementation/check-red-c2-verify-1795064120331-3833013.log`. All 6 FAIL with `HALT: VARIETY_FINDINGS_INVALID ... _schema_version: expected 1.0.0, got "1.1.0"`.
  - Chain legs: `check red-c2-chain: 1 implementation/check-red-c2-chain-1795064119452-3832919.log`. 3 fail with `Received: "1.0.0"`.
  - Green on the planning draft: `check green-temp-verify: 0 implementation/check-green-temp-verify-1795064172791-3841987.log`.
- Conditions checked against D6-D9. Each was shown red by a temporary edit to the planning draft, discarded before the test commit:

| Condition | Decision | Case | Violation edit | Red |
|---|---|---|---|---|
| No design request or blocked row before the halt | D8 | 1 | halt deferred until after the design writes | `check violation-K1-order: 1 ...K1-order-1795064203429-3847080.log`, "first run: design request written for site-1" |
| A rerun with no photo changed halts again | D6, D8 | 1 | halt records an ack file read as approval next run | `check violation-K2-rerun: 1 ...K2-rerun-1795064204560-3847567.log`, "verifyRenderedReview did not halt" on the rerun |
| Copy or alt edit does not unapprove | D6 | 2 | approval by whole-entry equality | `check violation-K3-entry: 1 ...K3-entry-1795064205669-3848217.log`, `HALT: PHOTO_REPAIR_REQUIRED ... change=site-1` |
| Same name, new bytes is unapproved | D6 | 3 | file-name match only | `check violation-K4-name: 1 ...K4-name-1795064206808-3848777.log`, "did not halt" |
| One unapproved member halts the group | D8 | 4 | halt only when every member is unapproved | `check violation-K5-partial: 1 ...K5-partial-1795064207914-3849512.log`, cases 3 and 4 "did not halt" |
| No snapshot means not approved | D6 | 1, 4 | `null` snapshot treated as approved | `check violation-K6-undeployed: 1 ...K6-undeployed-1795064208970-3850206.log`, "did not halt" |

  - Traced, needs no case: verify's halt path writes only the envelope removal (`rmSync(repairs.json)`) and the comparison rerun outputs. D6 reads neither, so nothing verify writes on a halt can approve a site. Only deploy and cadence write `deployed/<site>/` (`publishSnapshot`).

### C3: convergence call is a recorded choice

Model-choice reading (D15). The record's function checks are C1's parser cases. The reviewing seat reads `rendered-satellite-variety.md` against D12. Unproven until the first real network run: the call itself and "varied business scenes pass rule 1.0.0" (C's standing dissent). No test, no paid run.

### C4: instruction, halt text and guidance lines

Read by the reviewing seat. Paths: `rendered-satellite-variety.md` (block asked for), the D9 halt text in `verify-rendered-review.ts` (new photos first, change sites named), and the two `photo-gate.md` lines naming varied business scenes. The function guard is `bun run test:photo-relevance-rule`, which keeps the rule text byte-identical.

## Open limitations

- The call's quality is unproven until a real multi-site run (D15).
- A converged group clears only when the model calls the repaired set `not_converged` or the photos are deployed. A repaired but undeployed site that still looks the same halts again. This is the intended loop, ended by the operator at the photo-gate reply (D11).
- A new generation plan hash resets the per-job request count (existing behavior, D11).

## Implementation notes

2026-11-19, implement pass A.

- Refines D14: the fixture migration edits existing test files, which workers may not touch. A made it as one expectation correction (the variety fixture version, contradicted by brief criterion 1's "the parser refuses an old 1.0.0 file" and design Leaf architecture "every 1.0.0 variety fixture moved to 1.1.0"), committed alone at `c0629539e` with one `Test-Change` trailer per file. Pairs and every other expectation are unchanged. U1 is now product code only: schema and parser/writer.
- Refines D7: the missing home row or slug halt uses `GateHalt("SITEMAP_INVALID", "site=<id> path=<sitemap>: no home row with a slug")`. The planning draft's `?? "home"` fallback is not used.
- Model-choice reading (criterion 3 / D15): the convergence call and group subjects are the variety unit's choice. Only their record's function checks (D3) are tested.
- 2026-11-19, check.repair B: Design binding decisions 1–2 and brief criterion 1 require the documented writer to publish a record the parser accepts. Run the existing parser before publishing raw agent findings and cover the writer refusal at its file boundary.
