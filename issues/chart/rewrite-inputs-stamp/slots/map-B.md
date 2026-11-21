# Map B: rewrite-inputs-stamp

Slot B, 2026-11-20. Built alone from the intake, the lesson, the blocked leaf's `## Blocker` and the live files. Every command below ran free and offline. Stamp and carry runs wrote only to scratchpad copies. No repository file other than this one was edited.

Short paths: `F` = `.claude/hooks/tests/fixtures/client-voice-spine`, `IN` = `F/website/inputs`, `CW` = `F/scripts/capture-website.ts`.

## Summary

- The intake's four blockers are real, and there is a fifth it does not list: the shared wireframes have no stem for the two rewrite-only service routes (F5). Fixing B1 to B4 alone would spend the consumer's first N8 run on a `ROUTE_STEM_MISSING` halt.
- The rewrite case was stranded on 2026-11-17 by `f5be30184`, not on 2026-11-19 by `5a5b8299f`. The stamp was the third break, and the first one the halt reached.
- Pick: stamp the shared plan in place and give the rewrite case its own page plan and wireframes under `IN/rewrite/`. Proof is free: three scripts on the committed inputs plus the replay tests.
- A stamped shared plan reproduces the recorded happy specs byte for byte (F7), so the happy, refine and repair recordings and their tests do not move.

## Findings

- F1. B1 is real. `bun .claude/skills/write-content/scripts/map-unit-types.ts IN/page-plan.yaml LOCAL` exits 1: `PAGE_PLAN_UNSTAMPED: ... / has no name`. Source: `readStampedPlan`, `arch-create-ia/scripts/ia-plan.ts:136-145`. `carry-wireframe-briefs.ts` (Step 5c) refuses the same file with the same code.
- F2. B2 is real. Stamping the shared plan against the rewrite rows fails `STAMP_ROUTE_UNKNOWN: /services/ is in page-plan.yaml but not in the ia.md ## Page Hierarchy tree`. Shared plan routes: `IN/page-plan.yaml:2-19`. Rewrite routes: `IN/rewrite/ia/ia.md:17-22`. One plan cannot serve both route sets.
- F3. B3 is real and wider than stated. `ia-tree.ts:16` refuses any `## Page Inventory` list. Both `IN/ia/ia.md:13` and `IN/rewrite/ia/ia.md:13` hold one. The real CLI `stamp-page-plan.ts` exits 1 `IA_TREE_INVALID` on both committed IA files.
- F4. B4 is real. `parseMetaMapping` returns 0 rows for `IN/rewrite/meta-mapping.md` (header `| Route | SEO Title | ...` at :13, no `## Quick Reference Table`, no H1 column). It returns 6 rows with H1 for `IN/meta-mapping.md:15-22`. Step 5c then fails `H1_MISSING /locations/summit/` (ran it).
- F5. New blocker B5. `prepHandoff('rewrite')` sends the shared `IN/wireframes` (`CW:361`). `read-wireframes.ts --route /services/pelvic-floor/` and `--route /services/post-surgical-rehab/` both exit `ROUTE_STEM_MISSING: no stem brief lists the route`. `IN/wireframes/wireframes/briefs/service.yaml:3-4` lists only `/services/sports-injury/`. With B1 to B4 fixed, Step 5c still halts (ran it: `ROUTE_STEM_MISSING: /services/post-surgical-rehab/`).
- F6. Adding the two routes to the service stem brief alone makes Step 5c pass, but the result is wrong. The stem brief's sources point at `services/sports-injury.md` (`briefs/service.yaml:17-23`), and `sectionBriefs` falls back to the stem brief when a route has no page brief (`_shared/libraries/wireframe/wireframe.ts:371-373`). The carried `pelvic-floor.yaml` spec then holds `ref: services/sports-injury.md`. The rewrite capture plants a pelvic-floor sentence into sports-injury (`CW:163-164`, `:868-878`) and the consumer leaf measures repeats there, so a pelvic-floor page briefed from the sports-injury record would bias that measurement. Each new route needs its own page brief at `briefs/service/services/<slug>.yaml`, as sports-injury has. The records exist: `F/website/business/services/{pelvic-floor,post-surgical-rehab}.md`.
- F7. Stamping the shared plan does not move the happy specs. I stamped a scratch copy of `IN/page-plan.yaml` from an all-roots tree copy of the shared IA rows (`stampPlan(tree, plan, [])`, the same call as `tests/harness/stamped-plan.ts:7-10`). `map-unit-types.ts` exits 0 with the six unit ids the happy recording holds. `carry-wireframe-briefs.ts` on a copy of the recorded happy specs exits 0 and `diff -r` against `F/website/happy/artifacts/.../unit-specs` shows no difference.
- F8. Which cases run prep on the shared plan. `happy` (`CW:588`), and the prep-only cases `stop`, `neutral`, `no-voc`, `no-voc-approved` (`CW:614-617`), all through `prepHandoff` (`CW:363`). `happy`, `neutral` and `no-voc-approved` reach Step 4 and would halt today exactly as rewrite did. `stop` and `no-voc` halt earlier by design (Step 0 `MISSING_VOICE_SOURCE`, Step 0b `NO_CUSTOMER_WORDS`), so the plan does not matter to them. `refine` (`CW:619-644`) and `repair` (`CW:646-674`) run no prep session. They restore the happy recording (`CW:291-293`) and never read the page plan. They do not halt at Step 4.
- F9. Timeline. The rewrite recording is from 2026-11-15 (`4f23bc1f4`), and its recorded prep handoff has no `page_plan_path`. `f5be30184` (2026-11-17) moved the shared wireframes to the stem layout and the shared meta-mapping to H1, and added the unstamped plan. That broke B4 and B5 for rewrite on that day. Happy was re-recorded the same day (`c04f08899`), refine and repair too (`3d90454b3`). `5a5b8299f` (2026-11-19) then required stamps and broke every prep case that reaches Step 4.
- F10. `tests/map-unit-types.test.ts:292-295` reads `IN/ia/ia.md` and keeps only lines that start with `- `, under the comment "The client-voice-spine fixture keeps its flat list". Turning the shared IA into a tree empties that test's input.
- F11. `tests/client-voice-spine.test.ts:3147-3162` joins the recorded happy specs to `IN/wireframes` and `IN/meta-mapping.md`. Changing a shared section brief or H1 breaks it. Adding only routes to a shared stem brief does not (ran the carry with the widened set: no diff), but see F6.
- F12. Other capture cases are stranded the same way, outside `website/inputs`. `ecommercePrepHandoff` sends no `page_plan_path` (`CW:399-414`), which `extract-unit-specs.md` frontmatter lists as required. `F/ecommerce/inputs` has no page plan, a flat `## Page Inventory`, a meta-mapping without H1 and wireframes in the old flat layout (`read-wireframes.ts` throws on it). `capture-local.ts` handoffs carry no `page_plan` key either (grep). Not run further.
- F13. `extract-unit-specs.md` Step 4 documents exit 1 only as `UNMAPPED_IA_PAGE` (:757), while the script also exits 1 for `PAGE_PLAN_UNSTAMPED`. The prep child reported the right code anyway. Not this leaf's business.

## Forks

### K1. Shared plan or a rewrite plan?

- O1. Stamp the shared `IN/page-plan.yaml` in place, and add `IN/rewrite/page-plan.yaml` for the six rewrite routes. `prepHandoff` reads the plan from `iaRoot`, as it already does for the IA and meta-mapping (`CW:357-363`).
- O2. One shared plan with all eight routes. Happy would then spec eight pages. That changes the happy, refine and repair recordings and needs three paid re-records nobody granted.
- O3. Move the rewrite case onto the happy six pages. That removes pelvic-floor, which `PLANT_SOURCE_ROUTE` (`CW:163`), the extraction seed and the consumer leaf's design depend on.
- O4. Rewrite plan only, shared plan left unstamped. Happy stays stranded and the operator lock names the shared plan.

Pick O1. It is the only option that satisfies the lock and touches no recording (F2, F7). Effect on recordings and replay tests: none. Replay tests read recorded outputs, and no test reads `IN/page-plan.yaml` (grep of `tests/*.test.ts`). `client-voice-spine.test.ts:1263` copies all of `IN` into a temp root, so extra files under `IN/rewrite/` are harmless.

### K2. Where do the rewrite wireframes live?

- O1. A rewrite-owned set `IN/rewrite/wireframes/`, with stems for the six rewrite routes and a page brief per service route. `prepHandoff` reads `wireframes_path` from `iaRoot` too.
- O2. Widen the shared set: add the two routes to `briefs/service.yaml` and `_section-source-map/service.yaml`, plus two page briefs. Happy specs stay the same (F11), but the shared set then lists routes that the shared plan and IA do not hold. A later plan-to-wireframe coverage check, or a happy re-record, would trip on it.

Pick O1. The rewrite case then owns its whole input set (IA, meta-mapping, plan, wireframes), and the `iaRoot` switch in `prepHandoff` becomes one rule with no exceptions. Cost: the shared stems are duplicated for home, location and contact. That is fixture data, not logic.

### K3. Does the committed IA become a tree?

- O1. Convert both IA files to `## Page Hierarchy` trees with all rows as roots, and stamp with the real CLI. All-roots keeps `tree_parent` absent and `has_child_pages: false`, which is what F7 proved stable. `map-unit-types.test.ts:292-295` must then read tree rows.
- O2. Keep the flat lists and stamp from a throwaway tree copy. The committed plan could then never be re-stamped from its committed IA with the real script, which is the same stranded-input class this leaf exists to remove.
- O3. Convert only the rewrite IA.

Pick O1. Stamps must be reproducible from committed files with the producer's own script. Risk R2 covers the model-facing side.

### K4. How are the stamps written?

- O1. Run `stamp-page-plan.ts --ia --plan --phrases` on the committed files. It needs a phrases file. No role here borrows (`home`, `service`, `gbp_landing_page`, `hub`, `utility`), so offices are never read, but `readPhrases` must still parse a valid file. None exists under `F/website`.
- O2. Call `stampPlan(iaText, plan, [])` as `tests/harness/stamped-plan.ts` does, and commit the output.
- O3. Type the stamps by hand.

Pick O2 for writing, with a done-check that re-stamping the committed plan from the committed IA is a no-op. Rejected O3: a stamp is text with one right answer and a script already owns it. O1 forces an invented phrases fixture that nothing else reads.

### K5. The lesson's check: this leaf, another leaf, or out of route?

- O1. A done-criterion of this leaf, shown by commands in the report, with no new test.
- O2. A new free test in this leaf that runs the prep validators on every capture case's committed inputs.
- O3. A separate leaf for that test across all capture drivers.
- O4. Out of route.

Pick O1 for this leaf plus O3 as a separate seed. The check compares scripts' exit codes on committed files, so it is text with one right answer and signpost 3a allows it. It is still a separately checkable outcome (signpost 5a), and it cannot go green today: the ecommerce and local capture inputs fail the same validators (F12), and fixing those needs leaves and maybe grants of their own. Putting the test in this leaf would either ship red or silently skip cases. This leaf proves its own two input sets by command, which is all the consumer needs to start N8.

### K6. Do happy, refine and repair get re-recorded?

No. The leaf changes no skill text. The stamped shared plan yields the same specs (F7). The happy recording is already older than the current prep text (`c04f08899` on 2026-11-17, prep text changed 2026-11-19), and that gap belongs to the `5a5b8299f` work, not here. The rewrite recording is re-recorded by repeats-move-to-verify under N8. This leaf has no paid grant and needs none.

## Smallest change (question 2)

- A1. Stamp `IN/page-plan.yaml` in place (K4). Routes and roles unchanged.
- A2. Convert `IN/ia/ia.md` and `IN/rewrite/ia/ia.md` to all-roots `## Page Hierarchy` trees (K3). Adjust `map-unit-types.test.ts:292-295` to read the tree rows.
- A3. Add `IN/rewrite/page-plan.yaml`: six routes, roles as the shared plan uses them (`home` with the summit office, three `service`, `gbp_landing_page`, `utility`), stamped. My scratch version mapped to `homepage`, `sports-injury`, `pelvic-floor`, `post-surgical-rehab`, `summit`, `contact`, the unit ids the 2026-11-15 recording holds.
- A4. Rewrite `IN/rewrite/meta-mapping.md` in the Quick Reference layout with an H1 column. Reuse the shared H1 for the four shared routes so the two sets agree.
- A5. Add `IN/rewrite/wireframes/` (K2), including page briefs for the three service routes (F6).
- A6. In `prepHandoff`, read `wireframes_path` and `page_plan_path` from `iaRoot` (`CW:361`, `:363`). `seedConsumer` already copies all of `IN` (`CW:288`), so no seeding change.
- A7. Update `F/website/README.md:7` to name the rewrite plan and wireframes.

## Proof with no paid call

- P1. `map-unit-types.ts <plan> LOCAL` exits 0 on both committed plans.
- P2. `read-wireframes.ts --wireframes <set> --route <r>` exits 0 for every route of each plan against its own wireframe set.
- P3. `carry-wireframe-briefs.ts` exits 0 on a temp copy of the recorded happy specs with the shared inputs, with no diff against the recording. It exits 0 on a temp copy of the recorded rewrite specs with the rewrite inputs. That second run rewrites old-shape specs, so only its exit code counts.
- P4. Re-stamping each committed plan from its committed IA changes nothing.
- P5. In the three carried service specs, each brief source names its own service record (F6).
- P6. `website-rewrite.test.ts`, `client-voice-spine.test.ts`, `map-unit-types.test.ts`, `batch-lane-rewrite.test.ts` and `capture-ecommerce.test.ts` pass, plus `bun run hooks:typecheck`.

Limit of this proof: it covers the scripted steps (4, 5c). Steps 1 to 3, 5 and 6 are model work and are first exercised by the consumer's N8 run.

## Practitioner questions

- Q1. Who writes the rewrite wireframes? The shared set was hand-written as FIXTURE data in `f5be30184`. Hand-writing is consistent with that and with "recordings, never hand-patched", since inputs are not recordings. The leaf should say so.
- Q2. Does the review session in the rewrite chain read wireframes or the plan through its own handoff (`reviewHandoff`, `LANE_CONFIG.website`)? I found no `wireframes_path` or `page_plan` in the other capture scripts except `capture-local.ts`, but the implementer should confirm the review and verify handoffs take these paths from the prep handoff.
- Q3. Should the rewrite page briefs carry `evidence: {kind: facts_only, reason: no_read}` as sports-injury does? Copy that shape unless the wireframe contract says otherwise.
- Q4. Does prep Step 1 still need anything from the IA that only a flat list gave? Step 1 is a model read (`extract-unit-specs.md` `### Step 1`), and the producer now emits only trees, so a tree is the realistic input.

## Risks

- R1. N8 has two runs. The offline proof cannot show that the model steps pass on the new inputs. A second unknown halt costs half the grant. P1 to P5 remove every scripted refusal I could find.
- R2. Converting the shared IA changes a file the happy prep model reads. It does not change recorded outputs, and no test compares inputs to the recording. It does mean the next happy re-record sees a tree, which is what real projects produce.
- R3. If K2 goes O2 instead, the shared wireframe set drifts from the shared plan and a later happy re-record or coverage check pays for it.
- R4. A flat all-roots tree gives no `tree_parent`. If a later leaf wants child-links coverage in this fixture, it must reshape the tree and re-record. Not needed now: no shared or rewrite section list holds `child-links`.
- R5. The consumer leaf's design says r4, r5 and c2 run unchanged on the re-recorded chain. The rewrite pages now come from stem-layout wireframes and carry briefs, so their section text will differ from the 2026-11-15 recording. Plant logic searches `what-to-expect`, `service-intro`, `faq` (`CW:165`), and the service stem keeps those ids (`IN/wireframes/wireframes/service.md`). Keep those ids in the rewrite set.
- R6. F12 stays open after this leaf. The next ecommerce or local re-record will hit the same wall unless the O3 seed from K5 is filed.

## Answers to the four questions

1. Not all of them. `happy`, `neutral` and `no-voc-approved` halt at the same Step 4. `refine` and `repair` run no prep and never read the plan. `stop` and `no-voc` halt earlier by design. B1 to B4 are all real against the current scripts, B3 also holds for the shared IA, and there is a fifth blocker in the wireframes (F5, F6).
2. A1 to A7. Proof P1 to P6, all free.
3. Both: stamp the shared plan in place and give rewrite its own plan and wireframes (K1 O1, K2 O1). No recording or replay test moves (F7).
4. A done-criterion of this leaf for its own two input sets, shown by command (P1 to P5). The all-cases test is a separate leaf, because it cannot pass until the ecommerce and local inputs are fixed (K5, F12).
