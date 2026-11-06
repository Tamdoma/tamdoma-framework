---
slug: working-title-name
phase: plan.synthesis
slot: A
base: 49c5e2f7c6ccc33fa9e9b9ce2632dfd34607a009
date: 2026-11-05
---

# Plan: working-title-name

A site with no override and no recorded persona takes its name from `working_title`. Init refuses bad titles on fresh networks. Planned networks keep their names. The fixture network is re-recorded under the approved grant.

## Read first

- `docs/reference-index.md`, then `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (fixture spine, recorder usage, re-record sets).
- `learnings/LESSONS.md`: 2026-10-29 drift lock (`PLAN_DRIFT`, fix at the consumer, existing networks stay), 2026-09-28 seed-fed blacklist redraw, 2026-09-29 new-kind frozen mirror sync (every shipped expectation re-records when fixture content moves), 2026-10-24 staged pool bytes drift sibling draws, 2026-10-24 `Test-Change` trailers are single lines (one path per line), 2026-09-13 `bun test` paths need `./`, 2026-10-17 multi-file env race (retry with `--isolate`).
- `.claude/skills/_shared/scripts/site-draws.ts:185-225` (`EffectiveSite`, `effectivePreviewSite`), `:539-1089` (`previewSiteDraws`; name block `:864-920`; reservation `:700-718`; kept scan `:597-631`).
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:185` (`BUSINESS_NAME_PATTERN`, private today), `:304-327` (override/business_name consistency halt), `:623-635` (`businessNamesClash`), `:733-760` (`allocateBusinessName`).
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts:179-230` (existing-ledger branch, then fresh path; the first hosting request is `createHostingLedger`/`listAccounts`, the first file write is `writeJsonAtomic(cli.config, …)`).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:404-406` (`appendPlanEntry`), `:578-605` (completed/failed entry), `:762-780` (preview consumption, failed draw halts first), `:903-955` (`drawPersona`, `PLAN_DRAW_MISMATCH` name check).
- `.claude/workflow/scripts/record-fixture-weave.ts:103` (`GRANT`), `:118-125` and `:645-650` (session budget), `:748-751` (one-handoff-per-site assert).
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:611-683` (`phase_log_item`, `additionalProperties: false`).
- `issues/closed/about-titles/about-identity-title/implementation/report.md` W3.U2a: precedent for re-rendering fixture `07-build` and re-recording renderer expectations after a content re-record.

## Decisions

- **D1 Name order.** In `previewSiteDraws`, per affected site: (1) `business_name_override`; (2) the recorded persona name, from the snapshot persona (update mode, as today) or else `<artifact_root>/<site>/01-persona/persona.json` when it exists, in every mode; (3) `working_title` when D2 accepts it; (4) otherwise a draw through `allocateBusinessName` when the ledger is null or has no `update_cycles`, carrying a reason; a ledger with update cycles fails the site instead. Step 2 sets only the name. It does not make an artifact-root persona "kept" for cell or identity reuse.
- **D2 Reservation.** Before the site loop, one pass over affected sites in config order decides each site's title. A title is accepted when the site has no override and no recorded name, the title passes the persona rule, and it clashes with none of: other sites' overrides, peer recorded names, recorded names (snapshot or artifact), and titles accepted earlier in this pass. Accepted titles and artifact-recorded names join `reservedNames` before any draw, next to the overrides and kept names already there. A clash names the holding site.
- **D3 One rule.** `generate-persona.ts` exports `BUSINESS_NAME_PATTERN` and a new `workingTitleRefusal(siteId, title, fixed)`. It returns `{ code: 'WORKING_TITLE_INVALID' | 'WORKING_TITLE_CLASH', detail }` or `null`, and is built only on `BUSINESS_NAME_PATTERN` and `businessNamesClash`. Init (D5) and the preview (D2) both call it. No copied regex.
- **D4 Codes.** `WORKING_TITLE_INVALID` detail: `<site>: working_title "<title>" fails the persona name rule <pattern source>`. `WORKING_TITLE_CLASH` detail: `<site>: working_title "<title>" clashes with <other site> name "<name>"`. Init throws `HALT: <code>: <detail>`. A failed preview site uses `previewFailure(error, code, detail, true)`.
- **D5 Init.** Fresh path only, after `assertControlRoot` and the untouched existing-ledger branch, and before the effective-domain loop. That is before any hosting-ledger request or file write. A site's fixed name is its override when set, else its title. Every no-override site is checked against the rule, then against every other site's fixed name. The first refusal halts. An overridden site's title is never read.
- **D6 Plan log.** `SiteDrawResult` gains `name_reason?: string`, set only on a step-4 draw. In the same ledger update that appends the completed `network-plan` entry, and before it, `network-plan` appends one `phase_log` entry per drawing site: `{ phase: 'network-plan-name-draw', site_id, status: 'skipped', error: '<code>: <detail>; drew "<name>"', input_hash, output_hash: '', deliverables: [] }`. The `phase_log_item` schema already allows this (free `phase` string, `skipped` status, as `audit-core.ts` uses for deferred audits), so there is no ledger schema bump. The completed `network-plan` entry stays last, so `isPlanRecorded` and last-entry readers are unchanged.
- **D7 "Config can change" key.** The fail branch keys on `update_cycles.length > 0`, the same key as the preview's `updateMode` and init/network-plan's `CONFIG_HASH_MISMATCH` skip. In update mode the affected sites are exactly the open-cycle sites, so this equals the brief's "open update cycle" in every reachable state. *Note for review:* the brief says "open update cycle" and this plan keys on any cycle. The design's "config cannot change: a ledger with no update cycles" decides it.
- **D8 Ledger-less consumers.** `build-pools.ts` and `dilutor-fit.ts` need no change. Under D1 a ledger-less preview draws for a bad title (status `drawn`), so pools and fit never halt on a name.
- **D9 generatePersona.** No change. The plan passes `draw.business_name`, and the existing override/business_name consistency halt guards precedence (V4 below shows it catching a title-over-override violation).
- **D10 Recorder.** `record-fixture-weave.ts` accepts the number of handoffs batch-lane emits. `budget.batchMax` becomes `handoffFiles.length + namedSites.length * MAX_MECHANICAL_REPAIR_ROUNDS + MAX_COPY_REPAIR_ROUNDS`, computed after emission and before any launch. The guard and the unnamed-unit assert stay. The `GRANT` literal becomes `fixture-weave re-record under the 2026-11-05 operator grant`, and `fixture-weave-recorder.test.ts` `GRANT` follows it.
- **D11 Existing test fixtures.** Title helpers become valid and pairwise clear: `'Fixture ' + siteId.slice(5)` in `network-plan.test.ts` `testSite` and the init.test `schemaSite` (shared span of 1 word, so no clash). The same change applies to any other suite whose `runInit` config now refuses (sweep list in U1). Legacy-draw proofs keep drawing by staging a pre-change ledger with failing titles through `setupLegacyNetwork` (added in the criterion commit). This covers sibling-name criterion 1 (10-site) and criterion 5 (later override). A sim-verified expected draw must be re-derived under the new config hash, using the `persona_angle` search used for `RESERVATION_ANGLE`. Sibling-name criterion 4 ("an update redraw never clashes…") becomes unreachable under D1, because update-mode sites no longer draw. It is retired with a `Test-Change` naming D1; its successor is the C5 update-clash case. `network-plan.test.ts` "a site without keeps its generated name" now expects site-2's title. `fixtures/plumbing-plan-baseline.json` re-records per its `_note` capture (the pilot snapshot is a pre-plan ledger with valid titles, so names become titles), with a `_note` sentence appended. `pools-test.ts` C4 checks only sites whose persona name differs from `working_title` (drawn names).
- **D12 Fixture re-record.** One recorder run names all 75 page units on site-1..site-4 plus `site-N/chrome` for all four sites. Worst case it uses 11 create + 4 mechanical + 1 copy batch-type sessions plus 2 judgment sessions, which is 18. Its output is committed on success. Then 07-build re-renders through the existing render path and every moved renderer expectation re-records through `record-expectations.ts --record <v>`. The fixture control config, the homepage-chain seed and recordings, and the bookstore fixture are not touched.
- **D13 Docs.** `.claude/skills/arch-plan-satellite-network/SKILL.md` gets one sentence in the init paragraph (title refusal and codes) and one in the network-plan paragraph (name order, reason entry, update-cycle failure). `fixture-network/README.md` gets the new grant literal and the re-record set. `arch-define-entity/SKILL.md` stays accurate ("the network draw preview's allocated name"). The config schema's `working_title` description is unchanged to avoid a schema-version bump.

Design `Open for the plan:` questions: none are listed. The plan decided D4, D6, D7, D10 and D11, where the design left wording or placement open.

## Interfaces

- `generate-persona.ts`: `export const BUSINESS_NAME_PATTERN: RegExp` and `export function workingTitleRefusal(siteId: string, title: string, fixed: ReadonlyArray<{ name: string; site_id: string }>): { code: 'WORKING_TITLE_INVALID' | 'WORKING_TITLE_CLASH'; detail: string } | null`.
- `site-draws.ts`: `EffectiveSite.working_title: string` (from `effectivePreviewSite`) and `SiteDrawResult.name_reason?: string`.
- `network-plan.ts`: the plan entry append takes the reason entries plus the completed entry in one `updateNetworkLedger` call.
- `record-fixture-weave.ts`: `GRANT` literal and the post-emission budget.

## Units and waves

Wave 1 (parallel, disjoint paths, no shared mutable test resource):

- **U1 product + test alignment.** Owns `site-draws.ts`, `generate-persona.ts`, `init.ts`, `network-plan.ts`, `.claude/skills/arch-plan-satellite-network/test/**` (including `fixtures/plumbing-plan-baseline.json`), `fixture-network/phases/pools-test.ts`, `arch-plan-satellite-network/SKILL.md`, and the title fixtures of other suites the sweep finds. Prerequisites: none. Sweep (run each, fix only title-refusal or by-design name reds, one `Test-Change` line per touched path): `bun run test:satellite-network-plan`; `bun test --isolate` on `./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`, `./.claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts`, `./.claude/skills/arch-discover-providers/test/pool-parity.test.ts`, `./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts`, `./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts`, `./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`, `./.claude/workspaces/seo/satellite-network/test/run-fixture-network.test.ts` and `./.claude/skills/test-audit-backlink-portfolio/scripts/test/init-run-manifest.test.ts`; plus the hooks unit-outcome rendered-review cases built by `build-review-cases.ts`. At U1 head, also run `bun run test:satellite-fixture-network` once and record which steps turn red (expected: content and rendered-name checks only; they are the input to U3).
- **U2 recorder.** Owns `.claude/workflow/scripts/record-fixture-weave.ts` and `.claude/hooks/tests/fixture-weave-recorder.test.ts`. Prerequisites: none.

Wave 2:

- **U3 paid re-record.** Owns `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-{1..4}/04-content/**`, written only by the recorder. Shared test resource: the operator's Claude login under the grant. Prerequisites: U1, U2. A runs it inline from the slot-A Claude harness, which is the grant principal. It never runs from a worker.

Wave 3:

- **U4 render refresh and docs.** Owns `fixture-network/sites/site-{1..4}/07-build/**` (and `07-project` if the render path writes it), `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/*.json` that move, and `fixture-network/README.md`. Prerequisite: U3.

Docs: `arch-plan-satellite-network/SKILL.md` (agent doc, U1) and `fixture-network/README.md` (agent/human doc, U4). No other doc is affected.

Restart boundaries (slow-run leaf): (a) U1/U2 commits; (b) each recorder run, which is all-or-nothing behind its byte guard and is committed right after exit 0; (c) the 07-build re-render, which is deterministic and rerunnable; (d) each `--record <v>`.

## Criteria, observations and proofs

Each command runs as `akrogon run-check --name <label> -- <cmd>`. Criterion tests were committed before product code (commit below).

### C1. A fresh no-override network plans each site under its `working_title`, and the name reaches the persona, the plan and the rendered site

- Boundary: `runInit` + `runPlan` on a fresh two-site network, and the real fixture-network run.
- Before: names are drawn ("Chicago Illinois cooling Journal"). After: persona `business_name`, sitemap home `display_title` and `schema.json` carry the title. In the fixture, each site's persona, home title and checked-in `07-build/dist/index.html` `<title>` carry its config title.
- Catches: a mismatched brand name (#512, #518).
- Proof: `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t "C1: a fresh"` (seconds). Also `bun run test:satellite-fixture-network`, phase `working-title-test.ts` code `WTN_C1` (about 20 s). Also `bun run test:renderer-expectations` (minutes), which proves the render path reproduces the checked-in dists from the new inputs.
- Red at planning: `check red-plan-wtn: 1 …/implementation/check-red-plan-wtn-1793898966439-379780.log` (`Expected: "Lakefront Drain Journal" Received: "Chicago Illinois cooling Journal"`). `check red-fixture-phase: 1 …/check-red-fixture-phase-1793898968093-382189.log` (`WTN_C1: site-1 persona business_name "Local Column Column Alder Works" != working_title "Valley Route Plumbing Co"`).
- Conditions: none beyond the main result. Rerun trigger: a name-order, sitemap-title or renderer brand change.

### C2. `business_name_override` still wins over the title

- Proof: `… network-plan.test.ts -t "override still wins"` (seconds). Site-1 is overridden with a valid differing title, and site-2 has no override.
- Condition: precedence (D1 step 1 before step 3). A violation edit putting the title ahead of the override is red: `check violation-v4-title-over-override: 1 …/check-violation-v4-title-over-override-1793899039858-409151.log` (`invalid_business_name … business_name and business_name_override disagree`). The existing generatePersona guard catches it (D9).
- Red at planning (missing behavior): `check-red-plan-wtn` (`site-2 … Expected "Evanston Pipe Partners" Received "Evanston Illinois Utility Elm Works"`).

### C3. Init refuses, before any write, a no-override site whose title fails the rule or clashes with another site's fixed name, naming both sites and the rule; an overridden title is never compared

- Boundary: `runInit` with an injected memory hosting ledger that counts `assign` calls.
- Proof: `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/init.test.ts -t "working-title-name C3"` (seconds). Five cases: invalid title, title-vs-title clash, title-vs-override clash, overridden title ignored, existing ledger no-op.
- "Before any write" condition: each refusal case asserts `assignCalls 0`, no ledger, no seeds and config bytes unchanged. Violation (refusal placed after the config write) is red: `check violation-v1-init-after-write: 1 …-1793899010755-397415.log` (`assignCalls: 1`, `configUnchanged: false`).
- "Overridden title never compared" condition: violation (rule check on every title) is red: `check violation-v2-init-overridden-title: 1 …-1793899011036-397701.log` (`HALT: WORKING_TITLE_INVALID: site-1`). Violation (clash compare on every title) is red: `check violation-v2b-init-overridden-clash: 1 …-1793899033519-406563.log` (`HALT: WORKING_TITLE_CLASH: site-1 site-2`).
- "Existing-ledger branch untouched" condition: violation (check ahead of that branch) is red: `check violation-v3-init-existing-ledger: 1 …-1793899011320-398026.log`.
- Red at planning (missing behavior, 3 refusal cases): `check red-c3-init: 1 …/check-red-c3-init-1793898962949-378847.log`. The 2 condition cases pass on base by construction and are shown red above.

### C4. A site with a recorded persona keeps its recorded name in every mode, pre-cycle replans included

- Proof: `… network-plan.test.ts -t "C4:"` (two cases: a pre-cycle replan, and an update-cycle site with an artifact persona, no snapshot and an edited title). Snapshot-mode coverage is the existing test "deployed snapshot keeps a recorded persona through the update run" (after D11 its fixture titles are valid, so it exercises D1).
- Condition: recorded name over title, in every mode. Violation (title ahead of the recorded name) is red on both new cases: `check violation-v5-title-over-recorded: 1 …-1793899048986-412370.log` (`Received: "Evanston Pipe Partners"` / `"Renamed Pipe Partners"`). On the snapshot test, with titles valid for that run only: `check violation-v5-snapshot-kept: 1 …-1793899049590-412815.log` (`PLAN_DRAW_MISMATCH: site-1: recorded persona business_name disagrees`).
- Red at planning (base redraws instead of keeping): `check-red-plan-wtn` (`Expected "Recorded Legacy Works" Received "Evanston Illinois Atelier Elm Crew"`).

### C5. With a ledger and no update cycle, a failing or clashing title draws and the plan log records why; with update cycles it fails naming site, title and rule; a ledger-less preview draws and never halts on a name

- Proof: `… network-plan.test.ts -t "C5:"` (seconds, six cases):
  - cycle-free legacy ledger with a failing title: draws, plus a `network-plan-name-draw` entry naming `WORKING_TITLE_INVALID` and the title;
  - cycle-free legacy ledger with a clashing title: the earlier title is kept, the later site draws clear, and the reason names `WORKING_TITLE_CLASH` and site-1;
  - reservation before any draw;
  - update-cycle site with a failing title fails `WORKING_TITLE_INVALID` naming site and title;
  - update-cycle title clashing with a peer's recorded name fails `WORKING_TITLE_CLASH` naming both;
  - ledger-less preview with failing and clashing titles: all `drawn`, no run failure.
- "Reserved before any draw" condition: `RESERVATION_ANGLE = 'Fixture publisher 0'` was sim-verified at planning on base (titles unused): site-1's natural draw is exactly site-2's title `Austin Illinois Lip Enhancement Answers`. Violation (titles reserved only at their own turn) is red: `check violation-v6-late-reservation: 1 …-1793899060039-417393.log` (site-2 falls back to `"Earnest Verde Verde Haven Circle"`).
- "Ledger-less never halts" and "cycle-free draws" conditions: violation (fail on a bad title whatever the ledger) is red on both: `check violation-v7-preview-halts-on-name: 1 …-1793899060478-417901.log`.
- "Fails once cycles exist" condition: base is the violation (it draws in update mode). Its red is `PLAN_UPDATE_INPUT_REFUSED … persona missing` without the title or rule (`check-red-plan-wtn`). After D1 the preview's failed draw halts first (`network-plan.ts:774-780` precedes the refuse loop).
- Red at planning: `check-red-plan-wtn` and, for the ledger-less case after restaging under its own hash, `check red-plan-ledgerless: 1 …-1793898986714-389142.log` (`Expected "Lakefront Drain Journal" Received "Canopy Linden Index"`).

### C6. Fixture content re-recorded through real sessions with the new names, never hand-patched, verify accepts, dists and expectations refreshed; control config, homepage-chain seed and recordings, and bookstore fixture unchanged

- Operator ruling (2026-11-06, watch pane): accept the existing L5 recording at `ca131f5711` despite the later writer quickref change from `577dc588b2`. No new paid recording run. F1 is closed as operator-accepted; the full ruling and repair disposition are recorded in `review-B.md`.
- Recorder change proof (supports U3): `bun test ./.claude/hooks/tests/fixture-weave-recorder.test.ts -t "four batch handoffs"` (seconds). Red at planning: `check red-recorder: 1 …-1793898967011-381493.log` (`batch-lane create emitted 4 handoffs, expected 1`). Budget condition violation (count accepted, budget still per site) is red: `check violation-v10-recorder-site-budget: 1 …-1793899067042-420066.log` (`session guard: batch session 4 exceeds budget 3`).
- Model stage: `bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-05 operator grant" --units <all 75 page units>,site-1/chrome,site-2/chrome,site-3/chrome,site-4/chrome`. Size: hours or unknown. It is a covered launch; see the launch ledger. Observed by: exit 0 with the recorder's `verify accepted after N gate round(s)` line; each `sites/site-N/04-content/recording-meta.json` naming the new grant, `claude-sonnet-5-5`/`high`, its sessions, `total_cost_usd`, and `units` covering every sitemap slug plus `chrome`; every brief's "Write as" naming the site's title; zero hits for the four prior drawn names (`Local Column Column Alder Works`, `County Keystone Answers Ratings`, `Careful Atelier Flush Notes`, `Field Ledger Manual`) under `fixture-network/sites/*/04-content`.
  - Model-facing inputs: prepare-briefs page briefs (persona name, tone and writing instructions, sitemap, link plan, dilutors, providers, topic facts, editorial direction), chrome inputs, `write-satellite-batch`/`write-satellite-content` skill text and pins.
  - Recording: `sites/site-*/04-content/**`.
  - Replaying consumers: fixture run `per-site-content-weave` and the phases that verify it, the 07-build render, renderer expectations, and rendered review.
  - Rerun trigger: any change to those inputs after the recording (for example a later name-order or brief change).
- No hand patch: the recorder's byte guard limits writes to named units, and `git log --format=%h -- '.claude/workspaces/seo/satellite-network/test/fixture-network/sites/*/04-content'` after the U1 commit lists only the recorder-output commit(s).
- Render refresh: re-render 07-build through the existing render path at the fixture frozen time (precedent: about-identity-title W3.U2a). Then `bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record <v>` per moved version, then `bun run test:renderer-expectations` green (minutes).
- Unchanged paths: `git diff --quiet 49c5e2f7c6 HEAD -- .claude/workspaces/seo/satellite-network/test/fixture-network/control .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain .claude/workspaces/seo/satellite-network/test/fixture-network-bookstore` exits 0.
- Fixture run green: `bun run test:satellite-fixture-network`, including `WTN_C1`.

### C7. The repo's existing checks pass on the result, the fixture network run included

- Proof: the configured `cheap` check, `akrogon run-check --name cheap -- sh -c 'flock … bun install --frozen-lockfile --backend=copyfile … && akrogon guard own-modules && bun run framework:verify:cheap'` (minutes), on the final head. Baseline green: `check baseline-cheap: 0 …/check-baseline-cheap-1793898685036-203303.log` (fixture run 16.27 s).

## Paid launch ledger (grant readiness.yaml `grants[0]`)

- Grant: operator "a4 01", 2026-11-05. Principal: the slot-A Claude harness on this host. Operations: `record-fixture-weave.ts` over site-1..site-4 pages and chrome, scratch consumer setup and cleanup, and the render refresh. Expires at merge or abandon, at most 2026-11-15.
- Bounds: at most 18 sessions per recorder run (16 batch-type, 2 judgment), and at most 36 sessions for the leaf in total, reruns included. Unit: `claude -p` sessions.
- Stop line: never hand-patch a recording; never touch the control config, the homepage-chain seed or recordings, or the bookstore fixture; no model or pin substitute; stop and report when verify does not accept or a bound would be passed.
- Prior use: 2 sessions (chart proof 2026-11-05, `readiness.yaml proofs[0]`, cycle `fixture-weave-rerecord-2026-11-05T16-52-05-595Z`, $0.67), counted conservatively against the 36. No launches at plan.synthesis.
- Rule for each launch: write its count line here before launching (grant entry, bound, count so far, unit, named units, worst-case sessions), then complete it with exit, sessions, cycle id and cost. A launch whose worst case exceeds the remaining leaf total is split by site or stopped as an operator blocker. After L1 (worst case 18, total so far ≤ 20) a full rerun (18) would exceed 36, so any rerun names only the failed sites.

| launch | grant | units | worst case | count before | outcome / sessions / cost |
| --- | --- | --- | --- | --- | --- |
| L1 (planned, U3) | grants[0] | 75 page units + 4 chrome | 18 | 2 | pending |

## Criterion test commit

Commit `5c3289d234` on the leaf branch, before any product code: `init.test.ts` (5 C3 cases), `network-plan.test.ts` (C1, C2, C4, C5 cases plus `setupLegacyNetwork`), `fixture-weave-recorder.test.ts` (4-handoff case and preload handoff count), and new phase `fixture-network/phases/working-title-test.ts` listed in `phases.ts`. Every touched path is cited on its own `Test-Change` line.

## Open limitations

- Networks already planned keep their drawn names (drift lock). Fixing #518-style stock still needs the manual workaround, as the design says.
- U3 cost and time are known only for one unit (146 s, $0.67). The 75-unit run is unmeasured.
- Standing dissents carried from the design: B wants a pre-purchase amendment path, and C wants a title-vs-domain check and doubts the re-record's value.

## Implementation notes (2026-11-05, A)

- Refines units and waves: the leaf rule says workers write and edit no test, and recorded test fixtures count as tests. So the workers own only product code. U1 worker: `site-draws.ts`, `generate-persona.ts`, `init.ts`, `network-plan.ts`, `arch-plan-satellite-network/SKILL.md`. U2 worker: `record-fixture-weave.ts`. A owns every test-side edit D11 lists (title helpers, legacy-draw restaging, the retired update-redraw case, the "keeps its generated name" expectation, the `plumbing-plan-baseline.json` re-record, `pools-test.ts` C4, the recorder test `GRANT`), each in its own commit with `Test-Change` lines citing the brief outcome or the real output that contradicts the old expectation.
- The recorder test's `GRANT` literal moves first, in an A commit before the wave (D10), so U2's targeted test can turn green on its change.
- Refines U3 and U4: A runs both inline. U3 because the grant principal is the slot-A harness. U4 because re-recording `07-build` and renderer expectations writes test fixtures.

## Implementation notes (2026-11-06, A)

- Refines D12: the worst case "4 mechanical" is a pool of 4 mechanical repair sessions inside the run's 16 batch-type bound, not one session per site. batch-lane repair emits one handoff per `units_per_batch` slice, so one site can use two sessions in a single mechanical round (L3, site-3). The recorder counts every batch-type launch against the 16 through `guardBatch` (`54374580e6`). Per-run 18 and leaf bounds are unchanged.

## Implementation notes (2026-11-06, A, operator ruling on blocker 3)

- C6 chrome leg, operator ruling (option 1, watch pane, 2026-11-06: "just make it pass, not so much strict testing. Good enough is good enough"): criterion 6's chrome leg is met by L5's chrome recording through the recorder's chrome mechanism (planted nav-label defect plus the real chrome repair, verify accepted). `not_found` and `footer_line` in the four `chrome.json` files keep the prior drawn names, because pooled 1.11.3 does not render them. The C6 observation "zero hits for the four prior drawn names under `fixture-network/sites/*/04-content`" is narrowed to exclude `chrome.json`; it still holds for pages, briefs and evidence.
