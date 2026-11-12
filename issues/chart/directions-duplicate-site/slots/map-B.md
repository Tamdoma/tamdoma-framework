# Slot B territory map

HEAD inspected: `46f03ccc3a`.
Independent map. No other consultant's map read.
No network, paid call, akrogon command, git write or whole verify lane.

## Evidence names

Paths below are relative to the repo root.
These names keep the source references short throughout this map.

- H = `.claude/skills/design-satellite-homepage/`.
- S = `.claude/skills/_shared/`.
- N = `.claude/workspaces/seo/satellite-network/`.
- W = `.claude/workflow/scripts/`.
- C = `.claude/hooks/tests/`.
- P1 = `H/scripts/check-homepage-directions.ts`, `validateHomepageDirections`, `main`.
- P2 = `H/scripts/design-prep.ts`, directions revalidation, `emitPlanOnly`, `planHandoff`, site-spec emission.
- P3 = `H/scripts/check-design-instructions.ts`, `checkSubroutines`, `checkSpec`.
- P4 = `H/subroutines/units/network-plan.md`, Rules and Repair mode.
- P5 = `S/scripts/check-site-design.ts`, per-site and network CLI branches.

## 1. Reproduction and exact behavior

F1. Confirmed: two different rows for one configured site can pass.
This pure call writes nothing:

```sh
bun -e 'import {validateHomepageDirections as v} from "./.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts"; console.log(JSON.stringify(v([{site_id:"site-1",direction:"airflow diagrams",kinds:{home:"duct map"},arrangements:{home:"one-column"},lockup:"integrated",pinning:"sticky"},{site_id:"site-1",direction:"thermal geometry",kinds:{home:"heat grid"},arrangements:{home:"grid"},lockup:"separate",pinning:"static"}],{sites:[{site_id:"site-1"}]},new Map([["site-1",new Set(["home"])]]))));'
```

Actual return:

```json
{"valid":true,"directions":[{"site_id":"site-1","direction":"airflow diagrams","kinds":{"home":"heat grid"},"arrangements":{"home":"grid"},"lockup":"integrated","pinning":"sticky"},{"site_id":"site-1","direction":"thermal geometry","kinds":{"home":"heat grid"},"arrangements":{"home":"grid"},"lockup":"separate","pinning":"static"}]}
```

The first returned row is not the first input row: it inherits the last row's
ideas and arrangements. Source: P1, return mapping and per-site maps.

F2. Duplicate effects inside P1:

| Check or value | Treatment of two rows for one site |
| --- | --- |
| Site coverage | `directionIds` collapses both. Unknown and missing checks see membership only. |
| Nonempty direction | Both rows checked. |
| Valid lockup/pinning | Both rows checked. |
| Lockup/pinning spread | Both rows counted. Denominator remains `configSites.length`. |
| Sitemap-kind coverage | Each row independently checked for missing/extra kinds and arrangements. |
| `ideaBySiteKind` | Last row replaces the whole site's idea map. |
| `arrangementBySiteKind` | Last row replaces the whole site's arrangement map. |
| Arrangement spread | Uses last maps, one participant per key of the supplied sitemap Map. |
| Duplicate direction | Both direction texts participate. Same normalized text refuses even if both IDs are identical. Different texts can pass. |
| Duplicate idea across sites | Only the last idea map per site participates. |
| Denied direction tokens | Both direction texts checked. |
| Denied idea tokens | Last map checked again for every row of the site. Earlier discarded ideas escape this check. |
| Returned list | Both rows remain, in input order. Direction/axes remain row-local. Ideas/arrangements come from the last row. |

A second pure probe returned exactly
`{"valid":false,"violations":["duplicate direction \"airflow diagrams\" on sites site-1, site-1"]}`
when the second direction was ` AIRFLOW  DIAGRAMS `.
Another returned valid with a denied `DeniedBrand` idea in the first row and
clean ideas in the last. Source: P1 and executed probes.

F3. Raw-row axis counts can falsely refuse an otherwise valid effective plan.
Executed a three-site case: s1 old integrated/sticky, s2 integrated/sticky,
s3 separate/static, s1 new integrated/sticky. Raw counts are 3/1, cap 2.
P1 refuses both axes as covering `3 of 3 sites`.
Removing the obsolete s1 row returns valid with effective counts 2/1.
With unique config IDs, an accepted raw-row spread cannot exceed the cap in
the last-row subset: removing rows only lowers counts. The demonstrated
axis damage is false refusal, not a proved route to an accepted oversized
majority. Source: P1 spread loops and executed subset probe.

## 2. Callers and readers

F4. Repo searches for the function, CLI basename, literal filename,
`ValidatedDirection`, `directions_path`, and `directions_violations` found:

| Surface | What it uses | Duplicate behavior today |
| --- | --- | --- |
| P1 `main` | JSON file and all config sitemaps | Both rows validated. Exit 0 silently if valid. Returned list discarded. |
| P2 directions revalidation | Raw JSON and P1's returned list | Both checked, then `new Map(validated.map(...))` takes the last row. |
| P2 site-spec emission | `directionBySiteId.get(siteId)` | Last row's direction, ideas, arrangements and axes. Iterates config sites, not direction rows. |
| `H/verification-gates.json`, `homepage-directions-valid` | P1 CLI on network-plan route | Same acceptance as CLI. Blocking, 15-second timeout. |
| `H/SKILL.md`, Phase lane | Runs prep before/after plan dispatch | Same prep behavior. Revalidation does not add uniqueness. |
| P4 writer and repair worker | Reads/writes the whole directions file | Both rows visible to a model. Rule 1 demands one row, but no deterministic choice is specified for conflicting rows. |
| `H/subroutines/units/site-design.md`, Inputs/Reading inputs | Spec, with directions path carried as provenance | Instructions use spec fields. Last row reaches the normal worker. An optional model read of the raw file has no defined tie-break. |
| `H/subroutines/repairs/site-design-repair.md`, Repair | Site spec, same directions path input | Same last-row-derived steering. No independent duplicate check. |
| P3 `checkSubroutines` | Imports spread constants and scans prose | Does not call P1 or read directions JSON. No row handling. |
| P3 `checkSpec` | YAML keys and constraint presence | Does not inspect directions or enforce site uniqueness. |
| `N/test/run-fixture-network.ts`, `execChainDesignPlan` | Copies fixture, calls CLI, rereads raw array length | Both accepted rows counted in summary `directions xN`. Throws only if CLI fails. |
| `N/test/homepage-chain-spine.test.ts`, widened fixture test | CLI then raw iteration | Both used in field assertions. No site-ID uniqueness assertion. |
| `N/test/chain-timeout.test.ts`, `assertChainDeadline` | Intercepts checker executable path | No JSON reader. Pins descendant timeout behavior. |

Direct calls to `validateHomepageDirections`: P1 `main` and P2 only.
The remaining imports found are spread/arrangement constants, including the
homepage-chain-spine test. Tests mostly spawn the CLI or prep.
Source: named functions above and repo-wide reference searches.

F5. No directions caller rejects duplicate direction-row IDs first.
CLI parses with `JSON.parse`, then calls P1. Prep parses, prefetches, then calls P1.
Production prep's `loadNetwork` calls `readSatelliteConfig` first, but that
validates the config, not directions. Its schema's `sites` property has no
uniqueness constraint. `--root` skips even that schema read.
Sources: P1 `main`; P2 `loadNetwork`; `N/scripts/satellite-ledger.ts`,
`readSatelliteConfig`, `assertValidSatelliteConfig`; config schema `properties.sites`.

The schema description says foundation-init requires sequential site IDs.
The current `arch-plan-satellite-network/scripts/init.ts:runInit` does not
explicitly perform that check. Its fresh hosting collision checks may refuse
some repeated-config cases later, but they are not a directions duplicate guard.
No claim that all upstream initialization paths were exhaustively proved.

## 3. Harm, later detection, and observed exposure

F6. A passing duplicate does not create two sites or two design jobs when the
config is unique. Prep emits one selected site spec and handoff per config site.
The last row's complete steering wins. Earlier returned ghost rows disappear.
Source: P2 direction Map, config-site loop, `siteHandoff`, manifest emission.

I verified this with the real prep script in `/tmp`, using one copied chain
seed site, one config site, full prerequisites, and two directions rows.
Exit 0, exactly `site-1.json`, emitted spec direction
`thermal geometry with a side rail`, last-row `kinds`, separate/static.
No paid designer or render was run. This proves dispatch inputs, not appearance.
Three scratch attempts were deleted in `finally` and absence was verified.
The first used the wrong sliced seed site, the second retained built state and
emitted no unit. The third made the copied site unbuilt and proved selection.

F7. Later steps do not recover the lost plan choice.
P5 reads pinning from the emitted spec and checks the saved package against it.
Its network branch compares literal sentences across package directories.
Neither rereads directions. The rendered variety reviewer can catch visible
sameness, not the original repeated-ID fact, and can accept a good last-row design.
Sources: P5 per-site/network branches;
`issues/chart/satellite-homepage-design/forks/variety-gate.md`, Taken D14-D17;
`H/SKILL.md`, Phase lane.
The duplicate remains in the stored directions file and passes the same gate on resume.

F8. No observed real duplicate in the local artifacts searched.
`rg --files -uuu` excluding `.git` and dependencies found one literal
`homepage-directions.json`: `N/test/fixture-network/homepage-chain/design-plan/`.
It has site-1 and site-2 once each. All three revisions returned by
`git log --all -- <that file>` also have those two IDs once each:
`559937f16a`, `daf6fcddeb`, `768c796fd1`.
A recursive scan found zero such files under `seo/satellite-network/` and no
`.spec/workspaces/seo/satellite-network/` directory in this checkout.
This does not establish absence in client repos, deleted/uncommitted runs or other machines.

Filename searches of local transcripts, JSONL and logs found one matching
recorded transcript, `homepage-chain/recordings/s1-display-copy/dispatch-2/transcript.jsonl`.
Its two matches are a directory listing, once directly and once inside an API blob.
It does not contain the directions array. Four matching `.log` files contain
old investigation text or fixture ENOENTs, not a captured duplicate plan.
Source: local searches and parsed fixture/history rows. No outside transcript search.

F9. Model frequency is unmeasured. I would expect occasional append/repair
mistakes, but cannot assign a probability from this evidence.
Rule 1 and the config provide clear identities. Repair mode preserves valid
entries while rewriting others, which offers a plausible append opportunity.
The committed plan is explicitly hand-written. It is not a sample of model
reliability. Source: P4 Rules/Repair mode;
`N/test/fixture-network/README.md`, Homepage chain.

## 4. Writer contract and refusal/repair path

F10. P4 specifies a JSON array with `site_id`, direction, kinds, arrangements,
lockup and pinning. Rule 1 explicitly says exactly one entry per configured site,
every site and no other site. There is no separate homepage-directions schema
among the found readers. P1's TypeScript interfaces do not enforce runtime identity.
P2's `emitPlanOnly` supplies `site_ids`, per-site constraints and output paths.
On partial updates `site_ids` is the affected subset while P1 still validates all
config sites. The writer is explicitly told to read the config. Preserve that
whole-network requirement when changing coverage. Sources: P1-P4, P2 `loadNetwork`.

F11. Today's duplicate-specific diagnostic is absent.
Existing coverage messages are `direction for unknown site <id>` and
`missing direction for site <id>`. Identical direction text can instead produce
`duplicate direction "<normalized text>" on sites <ids>`.
CLI prefixes each violation with `<directionsPath>: ` and exits 1.
Prep stores the same unprefixed list in handoff `inputs.directions_violations`
and network-plan spec `violations`, emits only network-plan and exits 0.
P4 Repair mode tells the worker to read the old target, keep unnamed directions
and ideas, change violating entries, then rerun the gate until exit 0.
Sources: P1 `main`; P2 `emitPlanOnly`/`planHandoff`; P4 Repair mode.

A duplicate refusal should identify the site and the competing row positions,
and ask for one intentional complete row. It should not imply an arbitrary
first/last row is the desired design. Repair cannot preserve two conflicting
entries and also satisfy Rule 1. This is a proposed diagnostic contract, not
an existing guarantee.

## 5. Does coverage earn its place?

F12. My outcome/accepted-variation account:

| Rule | Concrete outcome prevented | Valid variation accepted | What catches it if removed today |
| --- | --- | --- | --- |
| Exactly one row per site | Silent order-dependent selection of conflicting steering, mixed returned rows, and obsolete rows corrupting spread checks | Any array order with one complete row per configured site, including a one-site network | Nothing refuses repeated IDs. Last-row Map selection merely hides them. Other checks may incidentally refuse some examples. |
| Missing site | A missing affected site's plan reaching `direction!.direction`, causing a prep crash instead of repair | Arbitrary site order and different sitemap-kind sets per site | Missing affected site can crash at spec emission. Missing inactive/built site can be skipped, so no universal later guard. |
| Unknown site | Orphan steering silently ignored by prep while participating in direction/axis checks | All configured sites, including unchanged ones during a partial update | Prep ignores extra sites. Other rules may incidentally refuse them, but there is no identity refusal. |

Sources: P1 coverage and spread loops, P2 spec dereference and admission branches.
These are functional identity checks. They do not restrict the design wording.

F13. Keep coverage as one boundary, and make its cardinality match the writer.
The strongest demonstrated benefit of adding uniqueness is coherent plan selection
and truthful spread accounting. There is no measured visitor-facing incident or
proved paid-cost saving. The expected value supports a small local correction,
not a broad new schema/parser framework.
Deleting coverage without changing prep makes some failures worse, not simpler.
Deleting the duplicate instruction alone would sanction order-dependent input
while retaining contradictory all-row checks. Sources: F1-F7, P1/P2/P4.

The operator must decide this blocking-policy change. The brief's signposts
and `issues/chart/agent-latitude/forks/check-retirement.md`, Taken 1.3 and 2,
require an outcome, an accepted variation and operator choice.
If the operator chooses retirement, delete the corresponding instruction and
exclusive checks/tests together, and explicitly accept the remaining crash or
silent selection. No current replacement proves total coverage.

## 6. Fix shapes and lifetime costs

| Option | Shape | What it fixes | What it breaks or invites |
| --- | --- | --- | --- |
| O1 | Refuse repeated IDs in P1's existing coverage block | Every duplicate-row variant, before its successful result reaches prep | Previously accepted duplicate files enter plan repair. New diagnostic reaches models. Array shape and current valid fixtures stay compatible. |
| O2 | Object keyed by site ID, with no redundant `site_id` field | Repeated identities cannot coexist in the parsed object or returned keyed type | `JSON.parse` silently discards repeated raw keys. Needs migration of writer, validator, prep and fixture/test arrays. A strict-key parser adds moving parts. Keeping redundant IDs recreates disagreement. |
| O3 | First row wins, normalize before all checks, document it | Consistent behavior and no mixed rows | Can silently discard an intended later correction. Must change maps and all-row checks together. Existing last-row selection changes. |
| O4 | Last row wins, normalize before all checks, document it | Consistent current consumer selection. Eliminates ghost rows and false spread refusals | Accepts accidental overrides and silently discards earlier work. Needs Rule 1 changed and loss accepted by operator. |
| O5 | Drop duplicate rule only, or drop whole coverage block | Removes a check/instruction obligation | Duplicate-only deletion changes nothing because that check is absent. Whole-block deletion leaves prep crashes/orphans and misleading spread accounting. |
| O6 | Script owns config enumeration and accepts one result per site into keyed storage/specs | Removes model-authored site-list cardinality as an aggregate-plan task | Bigger change to one network planning session, handoffs, repair and proof surfaces. Separate files still need an owner for required membership. No evidence warrants that redesign here. |

Sources for impacts: P1-P4, test inventory below.
O2 removes the parsed array-repeat class, not raw JSON key overwrites.
I ran a pure `JSON.parse` example with two `s1` keys: only the last survived.
No shape alone guarantees complete site coverage. Config-owned enumeration plus
one authoritative keyed assignment removes the model-owned list mechanism,
but this chart has not established that its migration cost is justified.
O1 is the smallest defensible change under the current architecture.

Do not add `entries.length === configSites.length` as the sole fix.
It loses which identity repeats, and repeat-plus-missing can preserve length.
Do not introduce another uniqueness checker in prep or a second CLI.
P1 is already shared by CLI and prep. Source: P1/P2.

## 7. Sibling repeat/collapse cases

F14. Findings from the requested validator/script neighbourhood:

| Location and function | Assessment |
| --- | --- |
| P1 `configIds`, `configSites.length` | Real gap at this function boundary. Two config rows with the same site ID collapse for coverage but inflate network-size denominators. Pure probe with two config rows and one directions row returned valid. Config schema/read do not guarantee uniqueness. Separate config-owner issue if pursued. |
| P1 `kinds` and `arrangements` via `Object.entries` | Duplicate raw JSON keys were already collapsed by `JSON.parse`, last wins. No array-repeat check can recover them. Real representational loss, not a second Set-loop defect. Requires raw parsing or a different producer contract to detect. |
| P1/P2 sitemap page kinds -> Set | Intentional. Multiple service/article pages share a page-kind template and idea. Rejecting repeated kinds would break valid sites. |
| P3 allowed-key Sets | Static source-defined vocabularies, not model rows. No equivalent gap. |
| P5 page-kind Set | Intentional template coverage, same as above. |
| P5 network `perSite` Map | Accumulates reasons/pairs into existing rows. Does not overwrite a site's competing plan. No equivalent gap. |
| `S/scripts/family-membership.ts:resolveFamilies` | Writer unit IDs are explicitly counted and refused as `DUPLICATE_UNIT_ID`, so the census Set is safe for that invariant. Family page repeats are accumulated and refused. Custom composition slugs collapse in a Set without a corresponding count in `resolveFamilies` or `loadCompositions`: real local function gap for multiple custom files declaring one slug. Production reach not proved. |
| `S/scripts/batch-lane.ts:validatePartition` | Manifest `byId` takes last. It explicitly refuses duplicate batch IDs and repeated assigned IDs, but not duplicate manifest IDs themselves. Same output paths are caught. Distinct paths for repeated unit IDs can evade that path check. Real function-boundary gap, external manifest invariants not exhaustively traced. |
| `S/scripts/image-slot-assignment.ts:loadManifest`, `checkComposition` | `loadManifest` retains slot rows, then `byKey` overwrites duplicate page/section/slot identities with the last assignment. No uniqueness check in those functions. Real checker-local gap. Assignment manifests are script-produced, so this is not evidence of a model repeatedly making that error. |
| `S/scripts/check-font-delivery.ts:parseFontDeliveryNote` and CSS parsing Sets/Maps | Note rows remain arrays. CSS properties accumulate declarations, output-line Sets remove repeated diagnostics. No same-class ID-collapse defect established. |
| `S/scripts/check-batch-reads.ts:validateBatchReads` | Required read/mode validation, no model-row ID Set or Map found. No equivalent gap established. |

This is a targeted review, not proof that every shared script is free of gaps.
Other `new Map` hits in media staging, recording replay and site draws were
located but not fully traced. Do not promote them to confirmed defects.
Do not bundle these neighbouring issues into the directions fix.

## 8. Tests, fixtures, recordings and gates

F15. Direct contract pins and downstream fixture producers:

| File / test or function | Pin and change exposure |
| --- | --- |
| `H/test/homepage-directions.test.ts`, `setup`, `entry`, spread helpers, all 25 tests | CLI array contract, missing coverage refusal, normalized directions/ideas, axes, arrangements, gate route/blocking. No repeated-site test exists. O1 preserves current cases. O2 requires converting nearly every fixture builder. O3/O4 need selection cases. Whole coverage retirement makes the non-covering case fail. |
| `H/test/design-prep.test.ts`, `fixtureNetwork`, `writeDirections`, directions revalidation group | Array fixtures, spec propagation, 3 collected violations in two cases, CLI/prep equality, plan-only repair, fields on create/repair. O1 should leave existing counts unchanged because those cases have unique IDs. O2 changes builders and the raw-array propagation loop. Add duplicate repair and unchanged-valid-plan cases at this surviving owner. |
| `H/test/design-instructions.test.ts`, spread-rule and repair-clause tests | Imports exported constants, exact shared-rule propagation, required constraint fields, arrangements repair wording. Does not pin Rule 1 verbatim. O1 needs no text change to Rule 1. Removing spread rules/checker affects its imports and expectations. |
| `H/test/repair-regressions.test.ts`, fixture | One-site directions array before real prep. O2 must migrate it. O1 unaffected. |
| `S/scripts/check-site-design-network.test.ts`, prep repair case | Two-site array feeds prep, then repair requests/specs. O2 must migrate. O1 unaffected. |
| `N/test/homepage-chain-spine.test.ts`, widened directions fixture test | Calls real CLI, iterates array and checks exported arrangements/axes. O2 must update the test and committed plan. |
| `N/test/run-fixture-network.ts:execChainDesignPlan` | Copies hand-written plan, gates it, prints array length. O2 must change length read and fixture. O1 leaves valid fixture unchanged. |
| `N/test/chain-timeout.test.ts:assertChainDeadline` | Checker basename and descendant deadline. Keep CLI/path for O1. Removing/replacing executable invalidates the interception proof. |
| `C/unit-path-authority.test.ts`, scratch network builder | Writes a directions array before prep, then checks handoff/spec authority. O2 builder changes. |
| `C/record-design-step-timing.test.ts`, design phase fixture | Writes directions array before the live phase/prep path. O2 builder changes. |
| `design-satellite-homepage` consumers in `dev-render-satellite/test/photo-gate.test.ts`, F4, and `write-satellite-content/test/chrome-gate.test.ts`, seed helpers | Array directions feed real prep to release repairs/chrome upgrades. O2 builders change. |
| `N/test/fixture-network/homepage-chain/design-plan/homepage-directions.json` | Only committed literal directions file found. Hand-written, two unique IDs. O1 remains valid. O2 migration is manual fixture editing, not paid re-recording. |
| `homepage-chain/seed/00-network/homepage-design-specs/*.yaml` | Hand-written per-site spec contract, not raw directions (`seed/PROVENANCE.md`, directions-variety-axes amendment). Shape-only O2 can keep final spec fields identical. Current specs were located but not individually audited for every field. |
| `H/verification-gates.json`, `homepage-directions-valid` | Blocking network-plan CLI. Existing gate can own O1. No new gate needed. |

Source for each row: named file and its identified test/helper; references were
searched across the checkout. This inventory concerns live contract pins,
not every archived implementation log containing the basename.

F16. Recordings do not currently prove a real planner writes unique IDs.
`N/test/fixture-network/README.md`, Homepage chain, and
`run-fixture-network.ts:execChainDesignPlan` explicitly substitute a hand-written
plan. Site packages and review legs are also hand-written.
The committed `s1-display-copy` recording is a content session, not planner output.
`W/record-homepage-chain.ts`, W1 block, can run a paid planner through prep,
but that is a capture capability, not evidence that the committed chain fixture
is recorded planner output.

O1 adds a model-facing refusal for newly rejected inputs even with unchanged
instruction text. O2-O6 alter writer input/shape or repair semantics.
Any recording actually exercising those changed inputs may become stale and
must be assessed for re-recording. No such paid planner/duplicate-repair recording
was found. The present hand-written plan needs no paid recapture for O1.
Do not claim improved model behavior from passing byte replays.

F17. `package.json` wiring:
`test:homepage-design` runs H tests and shared package tests.
`framework:verify:rest-c` includes that lane.
`test:satellite-network` covers the chain tests and sits in core.
`test:satellite-fixture-network` runs the fixture chain and sits in cheap.
`skills:typecheck` includes P1-P3 and sits in cheap.
`hooks:selftest` is in core; the two hook fixtures above live under its test tree.
Other affected prep fixture owners sit in render/content tests.
These lanes were read, not run. A shape migration must budget their fixture work.

Executed only the allowed existing free file:
`bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts`
Result: 25 pass, 0 fail, 62 expectations. Tests use temp directories and remove them.
An earlier invocation without `./` matched no files and was corrected.
No new test or helper file was created.

## 9. Existing and in-flight networks

F18. O1 is intentionally stricter: a duplicate file that passed before will
fail on the next gate/prep. Prep validates all config sites before admission,
so a duplicate on an unaffected site can send a partial update into plan repair.
A live site's package is not rewritten just because directions are rejected.
There is no automatic scan or migration in P1/P2.
Sources: P1 `main`; P2 `loadNetwork`, revalidation and `emitPlanOnly`.

Production artifacts live at `seo/satellite-network/<network_id>/00-network/`.
Config/ledger live under the resolved spec root's
`workspaces/seo/satellite-network/<network_id>/`.
Source: `N/lib/network-paths.ts:networkArtifactRoot`, `networkConfigPath`,
`networkControlRoot`. `--root` puts test directions at `<root>/00-network/`.
This checkout contains no real directions inventory to certify compatibility.
Keep live networks untouched. Let in-flight networks use existing plan repair.
Source for policy: directions chart signposts, Taken 6.

## 10. Carried decisions, forks and pitfalls

F19. Binding decisions read:

- `satellite-homepage-design/CHART.md`, Forks taken, and `forks/variety-gate.md`,
  Taken: distinct industry-only directions planned before site workers, one
  rendered network review, frozen old sites. O1 preserves them. Deleting the
  planner or distinct-direction rule reopens them.
- `network-spread/directions-variety-axes/design.md`, Binding decisions:
  binary axes spread at 3+ sites, propagated through specs, existing files
  repaired next prep, pinning checked from spec, shared exported prose.
  O1 preserves these. Dedup semantics must count the same selected sites they
  steer. Removing axes or changing their cap reopens this lock.
- `home-about-formula/kind-arrangement-spread/design.md`, Binding decisions:
  sibling arrangements map, per-kind participant denominator, spec propagation,
  no package arrangement check, selective repair, hand-written fixture editing
  without paid generation. O1 preserves this. A shape migration must preserve
  arrangements and their repair contract or reopen it.
- `satellite-check-latitude/CHART.md`, Forks taken, and test-pinning Taken:
  adjust only the touched tests to function, preserve true break cases and
  exact propagation where that is the contract. No general cleanup authorized.
- `satellite-copy-variety/CHART.md`, Forks taken, and copy-check/nav-composition
  Taken: authored-repeat floor plus thinking review, nav choices grounded in
  site direction without forced different item counts. Neither establishes
  directions-ID uniqueness or replaces this boundary.
- `design-homepage-variants/CHART.md`, Forks taken, and listed forks' Taken:
  free variant planning with functional contracts and rendered review. These
  concern design-create-mockup/landing variants, not this satellite array.
  Do not import three-variant counts or a taste checker into this fix.
  Later prototype correction sections were not needed/read as directions locks.
- `writer-checker-rule-source/CHART.md`, Forks taken: touched rules earn their
  place; one owner per rule; remedies reach repair workers. Its content-lane
  transport implementation is not a mandate to create a new directions registry.
- Current signposts and `agent-latitude/forks/check-retirement.md`, Taken:
  operator decides blocking changes, whole failure classes first, repo-only,
  live networks unchanged. These bind the choice now.

F20. Lessons searched for direction/duplicate/dedup/Set/collaps:
`learnings/LESSONS.md` contains relevant observations on checking identity after
consumer resolution, bound identity normalization and container-scoped dedup.
They support tracing P1 through P2 rather than treating Set equality as proof.
They are observations, not authority to expand this chart.

Q1. Does the operator want ambiguous rows refused (O1), or intentional
last-wins override semantics (O4)? Both are coherent if enforced consistently.
Keeping the current mixed all-row/last-map behavior is not coherent.

Q2. Is the prevented outcome sufficient for this extra refusal despite no
recorded production incident? My answer is yes for one local boundary change,
no for a file-format migration or a new general uniqueness system.

Q3. If choosing a keyed format, will raw repeated keys be intentionally
last-wins, or must they be diagnosed? Without this answer O2 only hides the
same overwrite earlier. Who migrates existing in-flight files, and how does
that avoid rewriting valid steering?

R1. A generic length check or Set equality repeats the root mistake.
R2. Early-returning on the first coverage error can lose other useful violations.
Existing prep tests explicitly preserve collected diagnostics.
R3. A vague duplicate message can cause a repair worker to replace good steering
or repeatedly append another row. State the target and required one-row result.
R4. Unknown/missing/duplicate coverage are not substitutes for config validity.
Do not repair a corrupted config by making directions silently match it.
R5. A current fixture replay is not a model-generation proof. Avoid claiming
reliability, fewer paid repairs or visual improvement without a real sample.
Sources: P1-P4 and the test/recording inventory above.

## 11. Proposed split and position

D1. Keep this as one small leaf after the operator settles Q1/Q2.
For O1, P1 owns duplicate-site refusal inside coverage, with a useful identity
message. The leaf states the prevented outcome and accepted order variation
where this rule already lives. Keep the array and existing CLI/prep path.

D2. Prove the actual boundary with a duplicate-site negative case whose texts,
ideas and axes otherwise pass, a valid reordered full-coverage case, and a prep
repair case showing the same diagnostic carried into the plan handoff/spec.
Keep coverage, axes and arrangement behavior cases. No broad new test framework,
paid generation, fixture recording or neighbouring checker cleanup is needed.
Sources: P1/P2, current homepage-directions and prep tests.

D3. Record sibling config/manifest/custom-slug gaps as separate candidates,
not dependencies for this leaf. Production reach and existing invariant owners
must be traced before proposing their guards. Source: F14.

The intake is correct, but its impact should be stated narrowly: accepted
ambiguous steering and inconsistent accounting, followed by silent last-row
selection. The gap is worth a small correction in the existing validator.
The simpler change is O1. A keyed-file migration costs more and still permits
silent duplicate JSON keys. My recommendation is one coverage fix, with the
operator's explicit decision on the new refusal, not a structural redesign.
