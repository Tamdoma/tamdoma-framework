# Review B: ia-skill-revamp

Date: 2026-11-17. Phase: check.review. Verdict: **fix**.

Base: `2c4eb98406fdfa98a820b2efa8805ea49ea76d38`. Reviewed head: `4cfb50cbf207137e250143a617111cf5e3f810e8`.

Initial review, whole diff. No peer review read or peer contact. No code changed and no commits made.

## Fixes

### F1. The architecture audit's prescribed page-plan command passes a file as a directory

- Location: `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md:31`.
- Realistic source: the architecture audit of the committed Buffalo IA, exactly the user action criterion 11 names. Its new Page Plan rule prescribes `--competition <report.yaml>`. The checker passes this value to `readReport`, which appends `report.yaml` (`ia-plan.ts:149`, `competition-reads.ts:145`).
- Consequence today: running that documented command against the real Buffalo recording exits 1 with `ENOTDIR` on `.../report.yaml/report.yaml`. The rule says any nonzero result is Critical, so a valid plan can receive a false failing audit. The recorded model's ability to use a corrected command does not repair the instruction later audits receive.
- Contract: criterion 11 and plan D8/D10/D15, which require a working audit of the new page plan.
- Evidence: `check b-audit-documented-command: 1 implementation/check-b-audit-documented-command-1794888963997-1316230.log`. Keeping every other argument unchanged and using the competition **folder** gives `check b-audit-competition-directory: 0 implementation/check-b-audit-competition-directory-1794889103261-1319868.log`. Both logs read back with `akrogon log`.
- Repair: correct the audit rule's argument to the competition run directory. Keep the checker directory contract already used by the skill and tests. A command correction needs before/after evidence, not a prose-wording test.

### F2. The loaded geo guide and architecture audit still impose the replaced SAB county model

- Locations: `.claude/skills/arch-create-ia/libraries/geo-hierarchy-guide.md:5,26,45` and `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md:53-66`.
- Realistic source and trace: the default route's `mapping/local-pages` loads `geo-hierarchy-guide` through its context-loading map. That guide still says to create county SERVICE-AREA pages and replace city pages. The new selection instead supplies each office's recorded geo areas. The committed Buffalo run includes the SAB office `sanborn-ny` and its town geo pages, and the real audit already emits `CAT-001 Sanborn SAB geo pages target town level` in `fixtures/ia-spine/audit/accept/report.md:41` because the old county rule remains.
- Consequence today: permitted record-driven town pages receive a false audit finding. SAB runs also receive instructions to create county pages that are absent from the selection. The audit's SAB navigation rule still demands a Service Areas menu, although the new local contract uses Locations when there is more than one office city and omits that group for one city. These are active competing instructions, not historical text.
- Contract: brief Geo-area pages and Locations, design F10a/F10e/J1/J7, and plan D6/D13. Every recorded area with its own office facts is judged as a candidate, without a county-only restriction. The audit must judge that behavior under criterion 11.
- Repair: align the guide and the IA audit's SAB rules with the office and fact-based model, including the one-city navigation case. Do not alter the recorded audit to erase its false finding. Model-facing changes require the affected recordings to be refreshed under the recorded-output rule.

### F3. A one-city default build puts geo pages outside the binding locations prefix

- Locations: `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md:26,44,57`, `kit/contracts.md` Local URL patterns, `kit/architecture-template-service-area-business.md` Page Hierarchy, and `scripts/ia-plan.ts:351,454`.
- Realistic source: a normal default-route build for a client whose offices share one city and whose office geo-area rows have local facts. This is an explicitly supported business case, and design N5 names the main Buffalo office as the single-location case. The trace is entirely in the live instructions and checker: the one-city branch selects `/` as the landing page, the geo instruction appends the area to that landing route, and the worked row explicitly emits `/kenmore`. `childRoute('/', 'Kenmore')` likewise yields `/kenmore`; `geoProblems` requires that result and rejects the prescribed `/locations/<location-slug>/kenmore` route.
- Consequence today: the skill directs this supported build to root-level geo URLs and its blocking checker enforces them. Both violate the brief's geo URL contract and design J4/Leaf architecture, which specify `/locations/<location-slug>/<area-slug>/`. Keeping the homepage as the GBP landing page does not require deriving a URL path from its parent link. The contracts already distinguish tree/link parents from URL segments.
- Contract: brief Geo-area pages and design J4/Leaf architecture. Plan D6 currently repeats the deviation and needs an implementation-note correction against the binding design. Buffalo's three-city recording does not exercise the one-city branch, so its green result cannot disprove this trace.
- Repair: preserve the one-city homepage landing behavior and the office parent link while honoring the required geo URL contract. Correct the relevant instructions, templates and checker together. Add the smallest boundary regression for this real supported branch and refresh affected model recordings when their inputs change.

## Verification evidence

- Read the brief, design, full plan with implementation notes, report, readiness, reference index and relevant live contracts. No `AREA.md` is in the reviewed diff, so no changed-area path listing is required. No lesson-line removal is in this diff.
- Reused the completed configured check on the same tree: `check cheap: 0 implementation/check-cheap-1794888815376-1296869.log` (timings run `845f679d-65cc-451c-91c6-163b80ac79ba`, 2026-11-17 04:13:35Z). Read the kept log. The preceding cheap failure was the leaf's forEach lint defect, fixed in `cc78c4f76a`; no known-red claim is needed. No full suite rerun was warranted on unchanged code.
- The full spine rerun after the last test-helper change is green: `check lint-fix-spine: 0 implementation/check-lint-fix-spine-1794888791836-1292906.log`, 76 pass. The stage-4 run is `check final-stage4: 0 implementation/check-final-stage4-1794888697251-1279419.log`, 19 pass. Read both through `akrogon log`.
- Keyword replay: `check final-kwi: 0 implementation/check-final-kwi-1794888697395-1280045.log`, 15 pass and 2 pre-existing skips. The skips remain outside this leaf's criterion 12, which checks the re-recorded IA case. No planned proof was filtered, disabled or replaced since planning. `--test-name-pattern 'stage 4'` is the exact planned criterion 13 command; the full spine also ran.
- Reported map-unit-types, context-loading, contracts, URL-depth and typecheck commands match the planned commands. Their completed green logs are retained under `implementation/`. The final test change was only the braced helper callback. Its dependent full spine ran afterward. Later commits only add trailers and do not change the tree.
- `check b-review-provenance-current: 0 implementation/check-b-review-provenance-current-1794889089826-1319010.log` compares every capture's source revision with this head for the IA skill, audit skill, settings, business folders, phrases, reads and hand inputs. All seven report zero changed model-facing input files. Read back with `akrogon log`.
- The first `b-review-provenance` attempt supplied Python over stdin, which the runner did not forward. Its empty exit-0 log proves nothing and is excluded. The current run uses `python3 -c` and records its actual results. Every review command printed its completed `check` line. No abandoned capture recovery is needed.
- Review setup used the configured frozen install under `akrogon-install.lock` before the dependency-using proof. No paid model session, browser read or covered live operation was launched during review.

## Grant audit

`grants[0]`: seven recorded model launches of ten. The report's seven count lines match the seven `check-u4-<case>-*.log` paid capture logs, their completed `issues/timings.jsonl` rows, and seven distinct session IDs in metadata. All seven launch exits are 0. Total recorded cost is $8.567924, consistent with the report's rounded $8.57. There is no count overrun or unexplained extra paid launch in these artifacts. The local review provenance and command proofs consume no grant unit.

## Test-Change judgment

The rule is the installed akrogon `src/test-files.ts` path matcher. All 15 modified/deleted existing test paths have a matching trailer. The 104 trailers in `<target>..HEAD` are listed below, including added-file trailers and later trailer-only commits.

- The original planning commit adds stage 4, retargets keyword-intent to the new recorded input contract (D21), and moves the documented route test off deleted mappings (D23). Those sources support the changes. The route table's expected count changes from two rows in each old file to three rows in the replacement file.
- `4463b01d88` fixes section extraction against the real Buffalo `### Open` output. It does not weaken an expectation.
- `dfa4402f1b` removes the false null-volume expectation. The recorded title suggestion is the fixture term `bed bug treatment`, whose saved volume is 210. D7 requires that volume, not null.
- `a92e38930a` removes the BUYING-GUIDE existence requirement contradicted by the new case's two-product catalog and the existing subroutine's five-product guide threshold. The schema-spine fixture still carries the independent guide/meta checks. Its two old skips are unchanged.
- `cc78c4f76a` braces the helper callback for the real cheap-check lint failure. The full spine passed after that change.
- Fixture replacements and catalog deletion are supported by criterion 12 and D20/D21's real re-recording. Coverage and stage metadata changes follow the replaced subroutine set and new stage. New recording/driver trailers cite the planned capture and grant. No existing regression is removed without its cited source.

```text
86f1328959 Test-Change: .claude/hooks/tests/ia-spine.test.ts adds the stage 4 describe (tests tagged [ia-c1]..[ia-c15], [ia-c13a]), its helpers and a header paragraph; no existing expectation changed
86f1328959 Test-Change: .claude/hooks/tests/keyword-intent.test.ts criterion 1 head term now comes from the ia-spine e-commerce phrases.yaml homepage term and the head-term row must be planned for home or the offering page queried by it; the recording must hold output/page-plan.yaml (design ia-speed and page-plan: IA reads phrases and reads, catalog.md goes; plan D21)
86f1328959 Test-Change: .claude/hooks/tests/map-unit-types.test.ts documented location routes read mapping/local-pages.md (three type rows) instead of the deleted plb-locations.md and sab-service-areas.md (design ia-speed; plan D13, D23)
4463b01d88 Test-Change: .claude/hooks/tests/ia-spine.test.ts handoffSection slice fix; real output: the recorded Buffalo arch-create-ia run (fixtures/ia-spine/ia/buffalo/run/ia.md:139, log.md:50) writes '### Open' under '## Handoff Notes' as SKILL.md Final Step says, and [ia-c4]/[ia-c10] read '#' instead of the section; no expectation changed
dfa4402f1b Test-Change: .claude/hooks/tests/ia-spine.test.ts [ia-c6] bed-bugs volume expectation; real output: fixtures/ia-spine/ia/titles/run/suggestions.yaml (term 'bed bug treatment', volume 210, title 'Bed Bug Heat Treatment Buffalo | Heat Bros') contradicts the hard-coded null; brief D7 rule kept
a92e38930a Test-Change: .claude/hooks/tests/keyword-intent.test.ts criterion 1 BUYING-GUIDE expectation removed; real output: fixtures/keyword-intent/output/log.md:47 'No buying guides ... no category has 5 or more recorded products' on input ia-spine/ecommerce/business/products/catalog-overview.md:7 '2 sample products' (plan D21) contradicts it
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md stage 4 section added (plan D20); no existing expectation changed
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/ia-spine/stages.json stage 4 row added (plan D20, criterion 13); no existing row changed
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/README.md rewritten for the new inputs and driver (plan D20, D21)
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/catalog.md deleted: the new IA reads phrases.yaml and a competition report, not catalog.md (plan D21)
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/handoff.json re-recorded by capture-ia.ts --keyword-intent on the ia-spine e-commerce inputs (plan D20, D21; brief criterion 12), real session 2026-11-17, not hand-patched
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/meta.json re-recorded by capture-ia.ts --keyword-intent on the ia-spine e-commerce inputs (plan D20, D21; brief criterion 12), real session 2026-11-17, not hand-patched
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/output/ia.md re-recorded by capture-ia.ts --keyword-intent on the ia-spine e-commerce inputs (plan D20, D21; brief criterion 12), real session 2026-11-17, not hand-patched
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/output/log.md re-recorded by capture-ia.ts --keyword-intent on the ia-spine e-commerce inputs (plan D20, D21; brief criterion 12), real session 2026-11-17, not hand-patched
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/output/navigation.md re-recorded by capture-ia.ts --keyword-intent on the ia-spine e-commerce inputs (plan D20, D21; brief criterion 12), real session 2026-11-17, not hand-patched
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/result.json re-recorded by capture-ia.ts --keyword-intent on the ia-spine e-commerce inputs (plan D20, D21; brief criterion 12), real session 2026-11-17, not hand-patched
b8bb1a1292 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/transcript-child.jsonl re-recorded by capture-ia.ts --keyword-intent on the ia-spine e-commerce inputs (plan D20, D21; brief criterion 12), real session 2026-11-17, not hand-patched
cc78c4f76a Test-Change: .claude/hooks/tests/ia-spine.test.ts forEach callback body braced to satisfy the cheap check's biome error rule; no expectation or fixture changed
8a4ffdc23b Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by scan-context-loading.ts after the arch-create-ia subroutine set changed (plan D1, D23; commit 3992878511); scan --check exits 0 on it
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/meta.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/report.md added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/captures/posttool-toolu_01CcyoXE1oe85XufSNrhFuGU.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/captures/pretool-toolu_01CcyoXE1oe85XufSNrhFuGU.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/captures/subagentstop-a4054413728650be5.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/claude-result.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/draft-report.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/handoff.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/operator-values.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/session.json added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/accept/session/transcript-child.jsonl added: real test-audit-deliverable session output, capture-ia.ts --audit accept, grants[0] launch 5/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/meta.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/report.md added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/captures/posttool-toolu_01Yavm7pPquqBoS1G6ZYVbAK.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/captures/pretool-toolu_01Yavm7pPquqBoS1G6ZYVbAK.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/captures/subagentstop-a2f497c761d6e0124.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/claude-result.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/draft-report.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/handoff.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/operator-values.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/session.json added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/audit/refuse/session/transcript-child.jsonl added: real test-audit-deliverable session output, capture-ia.ts --audit refuse, grants[0] launch 6/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/meta.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/competitors.yaml added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/ia.md added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/log.md added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/navigation.md added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/suggestions.yaml added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/captures/posttool-toolu_01XR3LVWpgmJ84zNSpuFLiGx.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/captures/pretool-toolu_01XR3LVWpgmJ84zNSpuFLiGx.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/captures/subagentstop-af22b595585367bdb.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/claude-result.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/draft-report.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/handoff.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/operator-values.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/session.json added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/session/transcript-child.jsonl added: real arch-create-ia session output, capture-ia.ts --case buffalo, grants[0] launch 1/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/meta.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/run/competitors.yaml added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/run/ia.md added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/run/log.md added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/run/navigation.md added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/run/page-plan.yaml added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/run/suggestions.yaml added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/captures/posttool-toolu_012gMfHUDRNgbpcQwTCZzssk.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/captures/pretool-toolu_012gMfHUDRNgbpcQwTCZzssk.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/captures/subagentstop-af3a6efbd612b6ca5.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/claude-result.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/draft-report.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/handoff.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/operator-values.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/session.json added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/ecommerce/session/transcript-child.jsonl added: real arch-create-ia session output, capture-ia.ts --case ecommerce, grants[0] launch 3/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/meta.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/run/competitors.yaml added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/run/ia.md added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/run/log.md added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/run/navigation.md added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/run/page-plan.yaml added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/run/suggestions.yaml added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/captures/posttool-toolu_01TLonqSUw1L6Un7W7EbuSkT.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/captures/pretool-toolu_01TLonqSUw1L6Un7W7EbuSkT.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/captures/subagentstop-a769409fe772bc86a.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/claude-result.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/draft-report.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/handoff.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/operator-values.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/session.json added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/national/session/transcript-child.jsonl added: real arch-create-ia session output, capture-ia.ts --case national, grants[0] launch 2/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/meta.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/run/competitors.yaml added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/run/log.md added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/run/suggestions.yaml added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/captures/posttool-toolu_018FRP5JaYzymkUjvsr2RYYQ.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/captures/pretool-toolu_018FRP5JaYzymkUjvsr2RYYQ.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/captures/subagentstop-a3ee1c78b5ba1ccb2.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/claude-result.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/draft-report.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/handoff.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/operator-values.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/session.json added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/ia/titles/session/transcript-child.jsonl added: real arch-create-ia session output, capture-ia.ts --case titles, grants[0] launch 4/10 (plan D20)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts added: stage 4 and keyword-intent recording driver (plan D20, brief-4)
4cfb50cbf2 Test-Change: .claude/hooks/tests/fixtures/keyword-intent/output/page-plan.yaml added: real keyword-intent session output, capture-ia.ts --keyword-intent, grants[0] launch 7/10 (plan D21)
```

## Nits

None retained.

## Operator actions

None. All three Fixes are repository changes and use the existing proof tools and grants.

## Verdict

**fix**. Request `check.repair` for slot B. The existing green checks stand, but they do not catch F1-F3.

## check.repair — 2026-11-17

Starting head `4cfb50cbf207137e250143a617111cf5e3f810e8`. Read both initial reviews. A has no Fixes. Repairing B F1-F3. F3 implements the binding geo prefix without changing the homepage landing decision or design. The plan Implementation notes now records that missing step. No test expectation correction or new live action is required.

Prior grant use is established as 7/10 by the implementation report, seven captures and timings. Planned replays use the existing driver, fixture inputs, harness identity and cleanup. Count warnings will precede any launch past 10.

### Repair commits and initial evidence

- F1: `f04ebe4e2`, audit command now takes the competition directory. Before: `--competition <report.yaml>` and review log `check-b-audit-documented-command-1794888963997-1316230.log` exit 1. After: directory command in `check-b-audit-competition-directory-1794889103261-1319868.log` exit 0. Audit recordings will be refreshed after all edits.
- F2: `bfd750fa7`, guide and audit replace the county-only and Service Areas menu mandates with the office selection and one-city/multi-city rules. Before: guide "one geo level UP" and audit "SAB service areas target PARENT GEO (county, not city)"; real audit CAT-001. After: guide follows `plan-pages.ts`; audit uses the same fact gate and office-city navigation. Fresh audit proof pending.
- F3: reproduction `8e5d39b99`, product/instruction repair `9706700fa`. `check b-f3-red: 1 implementation/check-b-f3-red-1794889372309-1324155.log` refuses all sixteen valid Buffalo-office geo URLs when parent is `/`. `check b-f3-green: 0 implementation/check-b-f3-green-1794889391916-1324478.log` accepts them and refuses the old root-level URLs. No existing expectation changed. The new test is B's only reproduction test. The planned stage-4 and capture proofs remain required.

### Repair capture launches

All use grants[0], operation recorded skill test run, framework harness login (no credential value), the named fixtures, `capture-ia.ts` commands from plan D20, and its existing consumer/trust cleanup. No browser, client project run or outside API call. Prior count 7.
- grants[0] launch 8/10: buffalo, prior 7, unit recorded skill test runs, 2026-11-17T04:23:57.443302+00:00; outcome pending.
- grants[0] launch 9/10: national, prior 8 including the in-flight Buffalo invocation, unit recorded skill test runs, 2026-11-17T04:23:57.492658+00:00; outcome pending.
- grants[0] launch 10/10: ecommerce, prior 9 including the in-flight invocations, unit recorded skill test runs, 2026-11-17T04:23:57.540870+00:00; outcome pending.
- WARNING: grants[0] launch 11 exceeds the repeat-count bound 10; prior 10 including three in-flight invocations. Continue under lifecycle-rules repeat-count warning rule. Same paid model operation, hand-written title fixture and criterion 6, no widened target or live effect.
- grants[0] launch 11/10: titles, prior 10, unit recorded skill test runs, 2026-11-17T04:24:50.159316+00:00; outcome pending.

Launch 11 completed: exit 0, session `547c300d-405f-48b6-9347-eb3ee861a076`, cost $0.865056, source `9706700faf08b283e0eb356575a532bafcc6bb2d`. `check b-capture-titles: 0 implementation/check-b-capture-titles-1794889608979-1330653.log`. Driver absence read: consumer and root absent, 0 trust entries. Title suggestions and marks are unchanged real outputs.

Launch 10 completed: exit 0, session `0e087377-1f61-4e6c-8f01-547bee039a92`, cost $1.633201, source `9706700faf08b283e0eb356575a532bafcc6bb2d`. `check b-capture-ecommerce: 0 implementation/check-b-capture-ecommerce-1794889678805-1325501.log`. Consumer/root absent and 0 trust entries by driver read-back. Recording commit `c9dfa9264`.
- WARNING: grants[0] launch 12 exceeds repeat-count bound 10; prior 11, including two in-flight full-route invocations. Continue under lifecycle-rules count-warning rule. Same e-commerce fixture, keyword-intent criterion 12, harness identity and cleanup, no widened operation.
- grants[0] launch 12/10: keyword-intent, prior 11, unit recorded skill test runs, 2026-11-17T04:28:51.590617+00:00; outcome pending.

Launch 8 completed: exit 0, session `ee4e8b0a-fe26-4d91-ba93-4cc28ccebc13`, cost $2.320973, source `9706700faf08b283e0eb356575a532bafcc6bb2d`. `check b-capture-buffalo: 0 implementation/check-b-capture-buffalo-1794889732045-1325401.log`. Driver read-back: consumer/root absent and 0 trust entries. Recording commit `ecd710ddf7`.

Launch 9 completed: exit 0, session `1cda351f-103f-448b-870b-74dee3ac22da`, cost $1.961976, source `9706700faf08b283e0eb356575a532bafcc6bb2d`. `check b-capture-national: 0 implementation/check-b-capture-national-1794889730869-1325446.log`. Driver read-back: consumer/root absent and 0 trust entries. Recording commit `39546b752c`.

The first launch-12 preparation stopped before any model session: Buffalo/national finished copying their recordings between the clean commit and the new driver's archive check. `check b-capture-keyword-intent: 1 implementation/check-b-capture-keyword-intent-1794889731821-1339782.log` reports dirty-worktree, with consumer/root absent and 0 trust entries. It consumes no paid unit. Current paid count remains 11, and the completed recordings are now committed before retry.

- WARNING: grants[0] paid launch 12 exceeds repeat-count bound 10; prior paid count 11. Keyword-intent retry after pre-model preparation failure, unchanged planned command, fixture, identity and effects.
- grants[0] launch 12/10 retry: keyword-intent, prior 11, unit recorded skill test runs, 2026-11-17T04:29:41.478158+00:00; outcome pending.
- WARNING: grants[0] launch 13 exceeds repeat-count bound 10; prior 12 including the in-flight retry. Audit accept replays plan D20 on the refreshed Buffalo recording, same harness login and existing cleanup, no widened target or operation.
- grants[0] launch 13/10: audit accept, prior 12, unit recorded skill test runs, 2026-11-17T04:29:41.526587+00:00; outcome pending.
- WARNING: grants[0] launch 14 exceeds repeat-count bound 10; prior 13 including the in-flight invocations. Audit refuse replays plan D20 on the refreshed Buffalo recording with page-plan.yaml withheld, same harness login and cleanup.
- grants[0] launch 14/10: audit refuse, prior 13, unit recorded skill test runs, 2026-11-17T04:29:41.574278+00:00; outcome pending.

Launch 13 completed: exit 0, session `3f6f6c08-a410-4224-9fc2-0b069b99547c`, cost $0.429079, source `39546b752c58f9963a8ce15cce506babd132fb6b`. `check b-capture-audit-accept: 0 implementation/check-b-capture-audit-accept-1794889837593-1340649.log`. Driver absence read: consumer/root absent and 0 trust entries. Fresh audit verdict pass with zero findings; old CAT-001 is gone through a real recording, proving F2.

Launch 14 completed: exit 0, session `3583104e-cb98-446b-81a8-808235adf464`, cost $0.552901, source `39546b752c58f9963a8ce15cce506babd132fb6b`. `check b-capture-audit-refuse: 0 implementation/check-b-capture-audit-refuse-1794889865423-1340707.log`. Driver absence read: consumer/root absent and 0 trust entries. Fresh audit verdict fail names the missing page plan. Commit `580bfb663`.

### Planned proof results after repair

- `check b-repair-stage4: 0 implementation/check-b-repair-stage4-1794889886620-1350815.log`: all 20 stage-4 cases pass on the refreshed three IA cases, title case and audit cases. These include A's original planned proofs for criteria 1-11, 13, 13a, 14 and 15. They accept the repairs independently of B's added regression.
- `check b-repair-spine: 0 implementation/check-b-repair-spine-1794889893843-1350820.log`: all 77 cases pass, stages 1-4.
- `check b-repair-map: 0 implementation/check-b-repair-map-1794889463460-1328987.log`: 15 pass.
- `check b-repair-scan: 0 implementation/check-b-repair-scan-1794889463409-1328986.log`: 104 skills classified.
- `check b-repair-url: 0 implementation/check-b-repair-url-1794889463233-1328988.log`: 4 pass.
- `check b-repair-contracts: 0 implementation/check-b-repair-contracts-1794889491273-1330678.log`: contracts ok, existing unrelated warnings unchanged.
- `check b-repair-tsc: 0 implementation/check-b-repair-tsc-1794889410249-1324953.log`: typecheck after B's only test change.
- `check b-f1-after: 0 implementation/check-b-f1-after-1794889525584-1332812.log`: documented directory argument on the repaired checker.

The F3 instance search covered `childRoute`'s only call and all live IA `landing route`, `/kenmore` and `/[area-slug]` rules. The checker, canonical URL rule, local mapping and one-city SAB template are corrected together. The PLB multi-city template still follows its location landing route, as before. A's N4 is the same one-city mechanism and is resolved by keeping the parent link separate from the geo URL. No design decision changed. No new reusable Nit is held by B.

Launch 12 retry completed: exit 0, session `68fb7797-f317-4eba-b924-16b0581beef9`, cost $1.415265, source `39546b752c58f9963a8ce15cce506babd132fb6b`. `check b-capture-keyword-intent-retry: 0 implementation/check-b-capture-keyword-intent-retry-1794890010333-1340603.log`. Consumer/root absent and 0 trust entries by driver read-back. Commit `a1dfbda80`. `check b-repair-keyword-intent: 0 implementation/check-b-repair-keyword-intent-1794890025235-1357092.log`: 15 pass, the same 2 pre-existing skips.

### Final repair verification

- Head `5a26de02a601f1e1f0f7e755b4a641f71cd7f24b`, tree `9e5031ba44f1813579a4d3ffdaee74dbfbf5cac0`.
- `akrogon verify` is green on `a1dfbda804f35cb01de9893c620f13fb32e31b96`, the identical tree. `check cheap: 0 implementation/check-cheap-1794890051119-1357437.log`, completed 2026-11-17T04:34:11Z. The later `5a26de02a` commit only adds trailers for 18 newly named capture files. `akrogon phase ia-skill-revamp merge --slot B --check` returns `ok` on the final head, confirming the receipt and frozen-test citations apply. No merge_checks run.
- `check b-repair-provenance: 0 implementation/check-b-repair-provenance-1794890057883-1369505.log` checks each recording's source revision against the final model-facing inputs and capture driver; audits also compare the refreshed Buffalo output they consumed. All seven have zero changed inputs.
- Paid count is 14 total: original 7 plus 7 replacement recordings. Launches 11-14 each had the required advance warning in this file and the visible reply. The one dirty-source preparation failure reached no model session and consumes zero. All 15 capture completion logs match timings and exist. Repair cost $9.178452; total leaf cost $17.746376. No spend cap is in this grant. No operator-only bound or stop line was crossed.
- Every paid run's cleanup read confirms its consumer and evidence root absent and 0 trust entries. No fixture or external resource remains to delete. No command ended without its completed `check` line. Kept proof and capture logs cited in this repair entry were read back with `akrogon log`.
- No existing test expectation was corrected. B added only the F3 reproduction. Recording replacements are real planned capture output, unedited, with Test-Change citations. No uncommitted source changes or temporary helper files remain.

### Repair outcome

F1 repaired by `f04ebe4e2` and the working directory command plus fresh audit. F2 repaired by `bfd750fa7`, with fresh accepting/rejecting audits in `39f30e926` and `580bfb663`. F3 reproduced in `8e5d39b99`, repaired in `9706700fa`, and accepted by A's planned proofs on the refreshed recordings (`0d96f80f1`, `c9dfa9264`, `ecd710ddf`, `39546b752`, `a1dfbda80`). Trailer-only commit `5a26de02a` records the added capture paths.

Handed to A: none. Operator actions: none. Reusable Nits held by B: none. All three Fixes are repaired and all required proofs are green. Request merge for slot B.

## merge — 2026-11-17, red handoff

Attempt `f0808da7-860f-4589-b9d6-6f071d7f6c0b`. Applied top and tested head `5a26de02a601f1e1f0f7e755b4a641f71cd7f24b`, tree `9e5031ba44f1813579a4d3ffdaee74dbfbf5cac0`. Recorded rebase target / batch built_on / holder base `2c4eb98406fdfa98a820b2efa8805ea49ea76d38`. No rebase conflict, fetch, source edit or commit in this pass. The branch still matches the handed-off top and the worktree is clean.

The command-owned land verify run `6cfcf32f-e989-471b-912e-a31ee4ab2c3a` ran the configured merge command exactly as `bun run framework:verify`, exited 1, and completed by the runner's own verdict (2026-11-17T04:36:18.385Z through 04:46:03.109Z). Its receipt and kept log were inspected with `akrogon log`:

`implementation/check-verify-1794890762247-1372316.log`.

The receipt names two failing hook tests. The log also records a remote-image assertion failure that is absent from the receipt's parsed test-name list. The hook runner completed with 5328 pass, 9 skip, 2 fail. The enclosing core and full verify scripts both exited 1.

### F4. The blanket URL scan rejects the required geo exception

- Failing test: `criterion 2: owned files outside contracts.md keep no old URL depth or pattern form > criterion 2: no route with 3 or more segments`, `.claude/hooks/tests/url-rule.test.ts:43,116-122`.
- Its `FORMS` regex bans all three-segment routes outside contracts.md. The real merge output reports exactly these new, required examples:
  - `skills/arch-create-ia/kit/architecture-template-service-area-business.md:29`: `/locations/[office]/[area-slug]`.
  - `skills/arch-create-ia/subroutines/mapping/local-pages.md:57`: `/locations/buffalo-ny/kenmore`.
- Failure output: expected `[]`, received those two hits.
- Cause is in this leaf: F3's correct location-prefixed examples expose an older expectation that predates the exception. Brief Geo-area pages / criterion 5, design J4 / Leaf architecture and plan D19 require the location-prefixed geo routes. `kit/contracts.md` states that exception explicitly. Removing or disguising the examples would hide the contract and is not a repair.
- A must correct the existing test expectation against that cited source, retaining rejection of genuinely forbidden routes. This is the merge skill's test-expectation exception, not a mechanical repair B may make. The existing URL-depth proof in the plan did not cover this separate scan in the full merge suite.
- Narrow reproduction for A through run-check: `bun test --isolate ./.claude/hooks/tests/url-rule.test.ts --test-name-pattern 'route with 3 or more segments'`.

### F5. The fixed-list lesson retirement assertion also fails

- Failing test: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, `.claude/hooks/tests/skills-typecheck-switch.test.ts:58-63`.
- Failure output: `LESSONS.md must no longer name the fixed-list history file`, expected `false`, received `true` for the fixed history reference `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`.
- The leaf changes neither this test nor the lesson files. No base failure is claimed without a completed base proof. A needs the narrow retry/base judgment under lifecycle-rules before treating it as known-red, or a valid repair if its cause is established. This pass does not remove or edit a lesson to satisfy an assertion.
- Narrow reproduction for A through run-check: `bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts --test-name-pattern 'fixed-list lesson'`.

### F6. The log contains a separate remote-image assertion failure

- Nested configured script: `test:remote-image`, invoked as `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/probe-ignore.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`.
- Output: `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` followed by `remote-image: 1 assertion(s) failed`.
- These remote-image sources are untouched by this leaf. No base-red or inconsistency conclusion is established here. A must preserve this output when reproducing the narrow script rather than relying solely on the receipt's two parsed test names.
- Narrow reproduction for A through run-check: `bun run test:remote-image`.

### Merge disposition

The merge command has a concrete cause in this leaf (F4), so rerunning the unchanged ten-minute full suite cannot remove the necessary expectation correction and is not the no-cause retry branch. B corrects no test expectation at merge. Hand F4 and the other observed red units to A under merge-issue Shared endings. A reproduces the narrow commands through `akrogon run-check`, never by rerunning the configured full merge command there. No new paid or live operation was launched. Existing paid count remains 14.

Requested next phase: `check.fix` with the same attempt. No push or merged call has run. No completion owner has finished in this pass, so no broadcast is due.

## check.review re-check — 2026-11-17

Verdict: **ready** for the repair. Prior reviewed/rejected merge head `5a26de02a601f1e1f0f7e755b4a641f71cd7f24b`; prior base and handed-off base `2c4eb98406fdfa98a820b2efa8805ea49ea76d38`; reviewed repair head `34a89738c79a788c63351e4ebf89d56f108f6a27`.

Read the current brief, design, plan/notes and implementation report. Scope is only the repair after the rejected merge. `check b-recheck-range: 0 implementation/check-b-recheck-range-1794891231631-1703687.log` independently compares `2c4eb98406..5a26de02a` with `2c4eb98406..34a89738c7`: every prior commit is unchanged and only `34a89738c7` is added. The worktree is clean. There was no rebase or conflict resolution and no AREA file changes.

### F4 resolved: URL scan expectation

The only source diff changes `.claude/hooks/tests/url-rule.test.ts` so its existing three-segment scan exempts the exact location/area form in brief Geo-area pages, design J4 and plan D19. Read the live `kit/contracts.md` URL Rule, including its three-level geo exception. No documented behavior changed in this repair. The scan still rejects other three-segment forms and longer location routes. The current guard evidence exercises the real regex, including `/services/x/y`, `/shop/a/b` and a four-segment location route, and reports `guard ok`.

The exception is a correction of an expectation contradicted by the real merge output, not a deletion of a regression check. Its Test-Change trailer supplies the actual source:

```text
Test-Change: .claude/hooks/tests/url-rule.test.ts 'route with 3 or more segments' form exempts exactly /locations/<location>/<area>[/]; real output: merge verify run 6cfcf32f (implementation/check-verify-1794890762247-1372316.log) fails it on kit/architecture-template-service-area-business.md:29 /locations/[office]/[area-slug] and subroutines/mapping/local-pages.md:57 /locations/buffalo-ny/kenmore, the geo form kit/contracts.md:71 permits
```

The report records the original configured `bun run framework:verify` red, run `6cfcf32f`, rejected base/head and kept failing output. It also records the exact narrow reproduction, its red result on the rejected head, the repaired head and its green rerun. Evidence read through `akrogon log`:

- `check a-f4-repro: 1 implementation/check-a-f4-repro-1794890952518-1686549.log`: two required geo examples fail on rejected head `5a26de02a6`.
- `check a-f4-guard: 0 implementation/check-a-f4-guard-1794891031904-1689293.log`: permitted forms exempted, forbidden forms retained.
- `check a-f4-after: 0 implementation/check-a-f4-after-1794891032072-1689359.log`: entire URL-rule file, 20 pass and 5 pre-existing skips.
- `check a-f4-rerun: 0 implementation/check-a-f4-rerun-1794891101800-1700833.log`: same narrow reproducing command on committed head `34a89738c79a788c63351e4ebf89d56f108f6a27`. This run follows the final change. No helper or fixture used by it changed afterward.

No proof command was corrected. Product code, model inputs, recordings and runner configuration are unchanged, so the existing green done-criterion proofs remain current. No test was disabled or filtered out of its planned runner. The narrow reproducing run is intentionally scoped to the rejected unit; the whole file also passed.

### F5 confirmed as a base red

I read the head, retry and base logs in full. Each is a complete Bun run ending with its own summary, one failing real test title, and the same assertion: `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, expected false, received true for the fixed history reference. No process was killed, crashed or timed out. The leaf and repair diffs do not touch that test or its inputs.

- Head: `check a-f5-repro: 1 implementation/check-a-f5-repro-1794890952652-1686619.log`.
- Retry: `check a-f5-retry: 1 implementation/check-a-f5-retry-1794890999850-1688308.log`.
- Base `2c4eb98406`: `check a-f5-base: 1 check-a-f5-base-1794891001462-1688461.log` (at the leaf root).

I agree with the causal-fit and log-completeness judgment for this narrow base failure. A found the existing report rather than opening a duplicate. Read GitHub issue https://github.com/Tamdoma/tamdoma-framework/issues/640 through the connected GitHub tool and confirmed it is open and describes the same failing title and resurrected history reference. No lesson list was used as review input or changed here.

This does not claim the full merge suite is green or supply its next merge receipt. The merge turn still runs its required verify/retry/known-red judgment on the new top. The current configured leaf check is green, and this known base failure is not a new defect in the repair.

### F6 withdrawn: expected negative control

My earlier merge handoff misclassified the remote-image `[FAIL]` text as a separate failing unit. `proxy-control.js:35-48` deliberately injects a build-time fetch, prints the child's output and asserts the child exits 1. The control then reports `remote-image proxy control: attempted fetch rejected`. The probe-ignore and normal remote-image run both report all assertions passed. `check a-f6-repro: 0 implementation/check-a-f6-repro-1794890955092-1686693.log` completed successfully, as its timing row confirms. No repair was needed. F6 is not a retained finding or Nit.

### Configured checks and disposition

`akrogon verify` receipt `c770d9ed-dea2-4f6d-bc11-57d52c9985c0` is green on reviewed head `34a89738c79a788c63351e4ebf89d56f108f6a27`, tree `97045940b5b55170261eb68dd8964be950c0fd6f`: `check cheap: 0 implementation/check-cheap-1794891096886-1690712.log`. Read the kept output. The receipt follows the final test change. No additional test run was warranted during review because current evidence already covers the one-file repair.

No source changes or commits in this review. No paid or covered operation launched; paid count stays 14 with the prior warnings and cleanup evidence unchanged. No operator action, new repair defect or reusable Nit is retained. Request merge with verdict ready.


## Merge attempt 6bba763d (2026-11-17)

Applied top and unchanged tested head: `34a89738c79a788c63351e4ebf89d56f108f6a27`, tree `97045940b5b55170261eb68dd8964be950c0fd6f`; recorded base `2c4eb98406fdfa98a820b2efa8805ea49ea76d38`. No fetch, rebase or code edit.

The land command's red run `ac26fc1b-1379-4fbc-b046-1a15131db02b` ran `bun run framework:verify`, exit 1; log `implementation/check-verify-1794891895034-1705223.log`, read through `akrogon log`. Two real failing titles:

- F5, `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`: expected false, received true at `skills-typecheck-switch.test.ts:63`. Same confirmed base failure as the preceding pass, tracked at https://github.com/Tamdoma/tamdoma-framework/issues/640.
- F7, `capture enforces its settle bound while a page task blocks the order proof`: `deploy-core.test.ts:10950` expected elapsed <1800 ms, received 2557 ms. Its test sets a 500 ms capture settle bound with a 2500 ms page load handler. The leaf diff changes neither this test nor the capture implementation or its dependencies. No plausible leaf cause found. The run ended with the runner's summaries (hooks and cf-workers each one failed test).

Required unchanged-head retry launched as `akrogon verify --attempt 6bba763d-585d-4e22-ab17-13513a48fed0` in HC terminal `t20s` (`ia-merge-retry`). No paid model or live fixture launch in this pass. Prior grant count remains 14 recorded launches, $17.746376.

Retry complete: merge receipt `8c0687a8-9191-4b04-a060-5cac396ae40c`, unchanged head/tree, `bun run framework:verify`, exit 1, log `implementation/check-verify-1794892622571-2017995.log` read through `akrogon log`. The sole failing real title is F5. F7 passed in 540.82 ms and is recorded inconsistent across the two runs, with no repair. The runner completed its full summaries and returned its own exit 1.

Started `akrogon verify --attempt 6bba763d-585d-4e22-ab17-13513a48fed0 --known-red` in `t20t` (`ia-merge-known-red`) to compare the completed red head with the base in merge scope.

Lifecycle filing lookup for F5: read the failing test and the lesson it reads; root `akrogon.yaml` routes to `Tamdoma/tamdoma-framework`. Both read-only lookups succeeded (all-state own reports since 2026-11-15, limit 15; all-state `fixed-list lesson`, limit 5). Read issue 640's whole body and confirmed it remains open and covers the same resurrected lesson line. No post made.
Last operation: found report https://github.com/Tamdoma/tamdoma-framework/issues/640
Next: none existing report found

Known-red comparison complete, exit 0: `verify known-red 34a89738c79a788c63351e4ebf89d56f108f6a27: pass`. Base merge receipt `677a75da-3a00-4fa0-852f-48c666639c32` compares completed head receipt `8c0687a8-9191-4b04-a060-5cac396ae40c`; base `2c4eb98406fdfa98a820b2efa8805ea49ea76d38`, tree `5718e3509c1494c96a0c23034bdcec64ede73b3d`. Base command `bun run framework:verify`, exit 1, log `implementation/check-verify-1794893212809-2324123.log`, read with `akrogon log`.

B agrees with the judgment: each run names exactly one real failing title, `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, and both show the same assertion at line 63 (expected false, received true). Both runners finish their own summaries and script exit 1, with no killed, crashed or incomplete command. No blocked command. The leaf changes neither the failing test nor `learnings/LESSONS.md`; the resurrected base lesson is the cause, already covered by open issue 640. The base also passes F7 in 541.58 ms. No additional defect to file.

All leaf criterion proofs remain independently passing as recorded in the preceding review: 20 stage-4 tests, 77 full IA-spine tests, keyword-intent 15 pass/2 pre-existing skips, mapping 15 pass, URL depth 4 pass, context loading, contracts and typecheck. F4 changed only the URL-rule test, which has its own committed-head green proof. The current leaf cheap receipt is green and this pass changes no code or model inputs. No new model launches or cleanup fixtures.

Completion owner: epic `ia-revamp`; gathered all seven leaf briefs (`dataforseo-keyword-commands`, `business-facts-records`, `keyword-research-skill`, `keyword-intent-geo`, `provider-marking`, `competition-read-skill`, `ia-skill-revamp`). All six siblings are merged. Completion sender setup: `check b-broadcast-setup: 0 implementation/check-b-broadcast-setup-1794892937861-2556833.log`, read back; dependency install changed nothing.

`akrogon phase ia-skill-revamp merged --slot B --check --attempt 6bba763d-585d-4e22-ab17-13513a48fed0` returned `ok` (exit 0), accepting current receipt, ancestry and Test-Change trailers. Proceeding to the command-owned push and owner completion.
