# Implementation report: seo-targets-ia-keyword (slot A)

Status: check.fix repair of review-B F1 complete on `937b2932d2`, `akrogon verify` green, handed to `check.review`. The implement pass ended on `366c9b38a3`. Pass 1 stopped at stage 5, and `grants[1]` cleared it. Pass 2 stopped at plan risk N3, and the operator's worker grant in `grants[0]` cleared it in pass 3.

## Base and head

- Pass 1: base `8333709851`. The refresh did not move the branch. Head at stop `c5856942f4`.
- Pass 2 refresh: rebased onto `origin/main` `1d019a39dc` (prior base `8333709851`, new base `1d019a39dc`; prior head `c5856942f4`, new head `17206107cb`). No conflicts. In the paths the recordings read, main's 59 commits touched only `_shared/schemas/section-shape-contract.md`, `_shared/scripts/family-membership.ts`, `image-slot-assignment.ts` and `status-kind.js`.
- Pass 2 head at stop: `58014fd11a`.
- Pass 3 refresh: rebased onto `origin/main` `32ce6d03d3` (prior base `1d019a39dc`, new base `32ce6d03d3`; prior head `58014fd11a`, new head `cbbbf125b4`). No conflicts. Main's 32 commits touch write-content, hook infrastructure, `test-verify/scripts/check-writing-pages.ts` and fixtures of other suites. No re-record trigger of this leaf's recordings is among them. `bun.lock` and `package.json` unchanged.
- Committed head: `366c9b38a3`. Pass 2 hashes in the commits table are pre-rebase.
- Logs below are under `implementation/` in this leaf folder.

## Commits (on top of the plan commit `30ef51efab`)

| Commit | Unit | What |
|---|---|---|
| `b4b54ebffa` | D9 test side (A) | `test-verify/test/meta-content-coverage.test.ts`: a 69-character title tag is no plan violation |
| `a77fff65eb` | D9 test side (A) | `test-meta-content-coverage-cases.ts`: over-cap title case and emitter removed |
| `4aeece61ce` | D8 test side (A) | `integrations/tests/seo-spider-subroutines.test.ts`: title Character Limits bounds case removed (missed by the plan, recorded under Implementation notes) |
| `991271a5c6` | U4 (A) | schema-spine family IA as `## Page Hierarchy` trees, family plans stamped, README stamp line, `keyword-intent.test.ts` section name |
| `02b30f36a8` | U1 (worker) | `check-seo-plan.ts` reads the stamped plan and emits `SEO_PLAN_KEYWORD`; `SKILL.md` fault list |
| `c5d8efcafd` | U3 (worker) | test-verify: no title tag length cap |
| `e1d92a1b3a` | U2 (worker) | one title tag rule in the guide, P1 keyword source, length targets removed (17 files) |
| `d50d6152e6` | D12 (A) | `keyword-intent.test.ts:216`: e-commerce Target Keyword source is the page plan keyword |
| `389a6f1846` | U5 | stage 4 re-record: buffalo, keyword-intent |
| `e9217179e7` | U5 | stage 4 re-record: titles, ecommerce, audit accept |
| `6b7a1650fb` | U5 | stage 4 re-record: audit refuse |
| `78d6648296` | U5 D12 | `[ia-c2]`, `page-identity.test.ts`, `plan-audit.test.ts` follow the Keyword Cells `/` rule |
| `fc228bbd05` | U5 D14 | ia-spine README national stage 4 exception sentence |
| `17206107cb` (was `c5856942f4`) | U7 | Buffalo evidence scope re-cut, wireframe inputs with the README hand edits |
| `e2f2b4e73e` | U7 | Buffalo stage 5 evidence: 2 new pages parsed under `grants[1]`, digests and reads rebuilt, `meta.json`, `thin_min_usable_page1.source` (mouse page 1 4 -> 5, conclusion at 3 unchanged) |
| `aa03fc4c61` | U7 D12 | `[we-c1]` derives the reference count (98, was 94) and mouse page-1 count (5, was 4) from the fresh marks |
| `fe4c0d8d34` | U8 | stage 6 ecommerce re-record |
| `cdf05fed55` | U6 | producer-local re-record |
| `78f5e69118` | U9 | stage 7 national re-record |
| `740418fded` | U8 | stage 6 buffalo re-record |
| `e1392d1bf4` | U6 | producer-national re-record |
| `ac6553e807` | U9 | stage 7 buffalo re-record |
| `a26269bdb9` | U9 | stage 7 ecommerce re-record |
| `58014fd11a` | U6 | producer-ecommerce re-record |
| `366c9b38a3` | N3 | schema-spine worker re-record (pass 3) |
| `92ac90095a` | trailers | empty trailer-only commit citing the 67 test-path files the recording commits added (the phase guard requires added paths too) |

Commits before `17206107cb` were rebased in pass 2. The hashes above are pre-rebase.

Every commit that changes an existing test-path file carries one `Test-Change:` trailer per path. No commit has a co-author line.

## Worker returns (wave 1)

- U1 `93637eb33f`, cherry-picked as `02b30f36a8`. Report: criteria 1-6 met. Typecheck shows no `check-seo-plan.ts` error. Known limitation: `[seo-c1]` and `[seo-c7]` buffalo and national stay red until stage 7 is re-recorded.
- U2 `96dbd44b3c`, cherry-picked as `e1d92a1b3a`. Report: criteria 1-14 met. Sweep hits explained: description caps, built-site code, the expected `keyword-intent.test.ts:216` red. The mismatch it flagged (`meta-content-coverage.md:74` and `verify-spec-contracts.ts:142` title cap) is U3's surface, already landed.
- U3 `f5d1e98495`, cherry-picked as `c5d8efcafd`. Report: criteria 1-4 met. Steps in `meta-content-coverage.md` were renumbered. Only step 2 is cited by number, and it did not move.
- A read each diff before cherry-picking. All three worktrees were removed.

## Proof results

| Check | Commit | Result | Log |
|---|---|---|---|
| `[seo-c8]` red before U1 (plan.synthesis) | `30ef51efab` | exit 1, `SEO_PLAN_OK pages=4` | `check-seo-c8-red-1795553679502-2434569.log` |
| corrected test-verify expectation red before U3 | `4aeece61ce` | exit 1, `META_PLAN_TITLE_OVERCAP` received | `check-tv-red-before-u3-1795554272306-2875957.log` |
| `[seo-c8]` after U1 | `02b30f36a8` | exit 0, 1 pass | `check-w1-u1-seo-c8-1795554416574-2914957.log` |
| `bun run test:meta-content-coverage` | `c5d8efcafd` | exit 0, 101 pass | `check-w1-u3-meta-coverage-1795554636070-2925959.log` |
| `bun run test:verify-spec-contracts` | `c5d8efcafd` | exit 0 | `check-w1-u3-spec-contracts-1795554636177-2957654.log` |
| `test-verify/test/meta-content-coverage.test.ts` | `c5d8efcafd` | exit 0, 9 pass | `check-w1-tv-test-1795554636448-2957806.log` |
| seo-spider subroutines, skills scan, sections scan (U2 worker) | `96dbd44b3c` | exit 0 each | `check-u2-spider-…2921291.log`, `check-u2-skill-scan-…2921395.log`, `check-u2-sections-…2921484.log` |
| `keyword-intent.test.ts` | `d50d6152e6` | exit 0, 17 pass | `check-w1-keyword-intent-1795554648516-2959235.log` |
| `schema-spine.test.ts` after U1 | `02b30f36a8` | exit 1, 3 producer replays fail `SEO_PLAN_KEYWORD` (recorded Target Keyword `-`), expected until U6 | `check-w1-schema-spine-1795554424129-2916146.log` |
| `ia-spine.test.ts` after stage 4 | `6b7a1650fb` | exit 1, 11 fail: `[ia-c2]` (D12, fixed), stage 5 `[we-c1/c3/c5/c6a/c7]` (stage 5 stale, U7), `[seo-c1/c7]` buffalo and national (U9), `[e2e-c2]` (reads the stage 5 and 6 fixtures, rerun after U8) | `check-s4-ia-spine-1795555645333-3324945.log` |
| `[ia-c2]` after D12 | `78d6648296` | exit 0 | `check-d12-ia-c2-1795555712582-3342194.log` |
| live-site plan-audit and e2e | `78d6648296` | exit 0, 38 pass | `check-d12-live-site-1795555712354-3342049.log` |
| `page-identity.test.ts` | `c5856942f4` | exit 0, 37 pass | `check-u7-page-identity-1795555812100-3351112.log` |
| ia-spine stage 5 | `e2f2b4e73e` | exit 1, `[we-c1]` pinned 94 refs (fresh 98), D12 follow in `aa03fc4c61` | `check-u7-stage5-1795561827998-794185.log` |
| `[we-c1]` | `aa03fc4c61` | exit 0 | `check-u7-we-c1-1795561846329-797187.log` |
| schema-spine producer-local | `cdf05fed55` | exit 0, 4 pass | `check-u6-schema-local-1795562266133-853522.log` |
| ia-spine `-t national` (stage 7 national) | `78f5e69118` working tree, recording only | exit 0, 21 pass | `check-u9-seo-national-1795562721541-1133153.log` |
| ia-spine stage 6 | `e1392d1bf4` | exit 0, 31 pass | `check-u8-stage6-1795563963845-1309001.log` |
| schema-spine producer-national | `e1392d1bf4` | exit 0, 3 pass | `check-u6-schema-national-1795563963990-1312978.log` |

Final proofs on `58014fd11a` (324 s total):

| Command | Result | Wall | Log |
|---|---|---|---|
| `bun test ./.claude/hooks/tests/ia-spine.test.ts` | exit 0, 188 pass (includes `[seo-c1]`, `[seo-c7]`, `[e2e-c2]`, stage 5 and 6) | 24 s | `check-f-ia-spine-1795564610861-1684454.log` |
| `bun test ./.claude/hooks/tests/schema-spine.test.ts` | exit 1, 36 pass, 1 fail (stages 8-9 `@graph`, see blocker) | 3 s | `check-f-schema-spine-1795564613448-1763903.log` |
| live-site plan-audit and e2e | exit 0, 38 pass | 1.5 s | `check-f-audit-1795564615005-1765387.log` |
| `page-identity.test.ts` | exit 0, 37 pass | 1.4 s | `check-f-page-identity-1795564616457-1765611.log` |
| `keyword-intent.test.ts` | exit 0, 17 pass | 0.1 s | `check-f-keyword-intent-1795564616604-1766341.log` |
| `bun run test:meta-content-coverage` | exit 0, 101 pass | 140 s | `check-f-meta-coverage-1795564756617-1766437.log` |
| `bun run test:verify-spec-contracts` | exit 0 | 0.04 s | `check-f-spec-contracts-1795564756720-1812888.log` |
| `[seo-c8]` | exit 0, 1 pass | <1 s | `check-f-seo-c8-1795564756983-1812991.log` |

Pass 3 final proofs on `366c9b38a3` (166 s total, after `bun install`):

| Command | Result | Log |
|---|---|---|
| `bun test ./.claude/hooks/tests/ia-spine.test.ts` | exit 0, 188 pass | `check-g-ia-spine-1795565285625-2090842.log` |
| `bun test ./.claude/hooks/tests/schema-spine.test.ts` | exit 0, 37 pass | `check-g-schema-spine-1795565288140-2105917.log` |
| live-site plan-audit and e2e | exit 0, 38 pass | `check-g-audit-1795565289729-2106699.log` |
| `page-identity.test.ts` | exit 0, 37 pass | `check-g-page-identity-1795565291228-2107153.log` |
| `keyword-intent.test.ts` | exit 0, 17 pass | `check-g-keyword-intent-1795565291366-2108083.log` |
| `bun run test:meta-content-coverage` | exit 0, 101 pass (134 s) | `check-g-meta-coverage-1795565425717-2108196.log` |
| `bun run test:verify-spec-contracts` | exit 0 | `check-g-spec-contracts-1795565425811-2148625.log` |
| `[seo-c8]` | exit 0, 1 pass | `check-g-seo-c8-1795565426071-2148701.log` |

`akrogon verify` on `366c9b38a3`: exit 0, `verify leaf 366c9b38a3856945be4806de47586e1a6b464e25: green`, 22 s.

Criteria status at stop:
- Criterion 1: proven by `[seo-c8]`.
- Criteria 2 and 3: landed in `e1d92a1b3a`. The reviewing seat reads them.
- Criterion 4: stage 4 re-recorded, D12 follows and D14 landed.
- Criterion 5: every stale recording re-recorded by real driver runs and green: stage 5 Buffalo, stage 6 Buffalo and e-commerce (its trigger fired), stage 7 three cases, the three schema-spine producers and the worker.
- Criterion 6: the cost and wall time tables below.

## Paid launches (grant `grants[0]`, readiness.yaml)

Before each launch the operation, target (ia-spine, keyword-intent and schema-spine fixture capture sessions), identity (operator's local Claude Code login) and bounds (none) were compared with `grants[0]`. Every launch runs through `akrogon run-check`. No created IDs outside the fixture tree. Each driver ran its own absence check.

Order refinement of D15 under the lifecycle grant rule ("within one grant entry's operation, one paid launch runs before the operation's other paid launches"):
1. `--case buffalo` ran first, beside `--keyword-intent` (its own operation).
2. `--case titles`, `--case ecommerce` and `--audit accept` ran side by side.
3. `--audit refuse` ran last.

Budget: the capture drivers take no budget parameter. The child session timeout is 30 minutes (`.claude/workflow/scripts/lib/session-trace.ts:14`).

| Case | Grant op | Commit run on | Exit | Cost (`total_cost_usd`) | Wall (`wall_ms`) | Log |
|---|---|---|---|---|---|---|
| ia buffalo | `capture-ia.ts --case buffalo` | `d50d6152e6` | 0 | $2.32 | 243 s | `check-ia-rec-buffalo-1795555293267-2992955.log` |
| keyword-intent | `capture-ia.ts --keyword-intent` | `d50d6152e6` | 0 | $1.56 | 210 s | `check-ia-rec-keyword-intent-1795555260248-2992956.log` |
| ia titles | `capture-ia.ts --case titles` | `389a6f1846` | 0 | $0.86 | 104 s | `check-ia-rec-titles-1795555436520-3309699.log` |
| ia ecommerce | `capture-ia.ts --case ecommerce` | `389a6f1846` | 0 | $1.51 | 194 s | `check-ia-rec-ecommerce-1795555526574-3309700.log` |
| audit accept | `capture-ia.ts --audit accept` | `389a6f1846` | 0 | $0.51 | 50 s | `check-ia-rec-accept-1795555382425-3309701.log` |
| audit refuse | `capture-ia.ts --audit refuse` | `e9217179e7` | 0 | $0.52 | 71 s | `check-ia-rec-refuse-1795555615127-3321679.log` |

Total stage 4 spend: $7.28.

Pass 2 launches. Each ran on a clean committed head. Schema producers ran serially (shared flocked consumer).

| Case | Grant op | Commit run on | Exit | Cost | Wall | Log |
|---|---|---|---|---|---|---|
| stage 5 Buffalo parse (2 pages) | `grants[1]` content-parsing, `--max-cost 0.05` | `17206107cb` | 0 | $0.0003 (DataForSEO) | 2 s | `check-rec-buffalo-1795561774439-787184.log` |
| stage 6 ecommerce | `capture-wireframes.ts --case ecommerce` | `aa03fc4c61` | 0 | $2.62 | 339 s (run-check 348 s) | `check-wf-rec-ecommerce-1795562253829-800423.log` |
| producer-local | `capture.ts --stage producer-local` | `aa03fc4c61` | 0 | not recorded by the driver | 276 s (run-check) | `check-schema-rec-local-1795562181807-800424.log` |
| stage 7 national | `capture-seo-planning.ts --case national` | `cdf05fed55` | 0 | $1.66 | 241 s (run-check 247 s) | `check-seo-rec-national-1795562543424-856131.log` |
| stage 6 buffalo | `capture-wireframes.ts --case buffalo` | `cdf05fed55` | 0 | $10.44 | 1628 s (run-check 1635 s) | `check-wf-rec-buffalo-1795563919437-854597.log` |
| producer-national | `capture.ts --stage producer-national` | `cdf05fed55` | 0 | not recorded by the driver | 310 s (run-check) | `check-schema-rec-national-1795562594590-854599.log` |
| producer-ecommerce (1st) | same | `cdf05fed55` | 1 | $0, refused before launch: `DirtyWorktreeError` (stage 7 national output was uncommitted) | 0.1 s | `check-schema-rec-ecommerce-1795562719338-1155588.log` |
| stage 7 buffalo | `capture-seo-planning.ts --case buffalo` | `e1392d1bf4` | 0 | $2.56 | 447 s (run-check 453 s) | `check-seo-rec-buffalo-1795564405219-1308096.log` |
| stage 7 ecommerce | `capture-seo-planning.ts --case ecommerce` | `e1392d1bf4` | 0 | $1.60 | 256 s (run-check 262 s) | `check-seo-rec-ecommerce-1795564214242-1308097.log` |
| producer-ecommerce | `capture.ts --stage producer-ecommerce` | `e1392d1bf4` | 0 | not recorded by the driver | 342 s (run-check) | `check-schema-rec-ecommerce-1795564294598-1308095.log` |

| schema-spine worker (pass 3) | `capture.ts --stage worker` (operator grant 2026-11-24, N3) | `cbbbf125b4` | 0 | not recorded by the driver | 120 s (run-check) | `check-schema-rec-worker-1795565238635-1975030.log` |

Pass 2 spend with a recorded cost: $18.88 (Claude) plus $0.0003 (DataForSEO). The three producer sessions have no cost field in `meta.json` or the run log.

Order notes:
- Stage 7 national ran first and alone, as the operation's first paid launch, instead of buffalo (D15). National reads only committed inputs that did not depend on stage 6, so it could run while stage 6 buffalo ran. Buffalo and ecommerce followed side by side.
- Stage 6 ecommerce was re-recorded because its trigger fired. The driver stages the e-commerce IA `navigation.md`, which the stage 4 re-record changed. Its stage 5 evidence is byte-identical.

Fresh recording observations:
- Buffalo `/` is `pest control western new york` (`market_regions[0]`, `covers_all: true`), with 0 "near me" cells.
- The driver already stamped `page-plan.yaml`, and rerunning the stamp changed nothing.
- E-commerce keeps the kept read `united-states--sencha-green-tea` (D16 cut-scope condition holds).
- Accept verdict `pass`, refuse verdict `fail`.

## Cases left valid (D13)

- National stage 4: README exception (`fc228bbd05`).
- National and e-commerce evidence scopes: `cut-scope.ts` output is byte-identical.
- E-commerce stage 5 evidence: `parse-list.yaml` and `content-parsing-tasks.json` byte-identical on rebuild.
- National stage 6: inputs unchanged. Its replays are green on `58014fd11a`.
- Stages 1-3.
- Schema-spine `worker`: not left valid. The fresh producer-local plan turned its stages 8-9 replay red (N3), so it was re-recorded in pass 3.

## Finding for a later chart (D10)

The built site appends ` | Brand` to every title tag, so a planned ` - ` title tag renders with a pipe.
- Astro: `dev-build-astro/kit/pattern-layout-template.astro:49` `fullTitle`, fed by `shared-data-prepass.md:198-201`, `content-extraction.md:156` and `pattern-page-template.astro:66`.
- EmDash: `getSeoMeta` default `" | "` (`node_modules/emdash/dist/seo/index.mjs:48,57`), `route-families.ts:226`, `build-seed.ts:591`.
- `test-verify` `meta-content-coverage.md` expects an exact rendered match.

Not this leaf's surface.

## Operator blockers (resolved)

- Pass 1 (D16, stage 5): the fresh Buffalo `parse-list.yaml` added 2 competitor pages that needed a DataForSEO call. Resolved by `grants[1]` ($0.0003).
- Pass 2 (D16, N3): `schema-spine.test.ts:534` stages 8-9 `@graph` replay red after the producer-local re-record. The recorded worker page held the old Service description. Only `capture.ts --stage worker` could fix it, and it was not granted. Resolved by the operator adding it to `grants[0]` on 2026-11-24, then the pass 3 worker capture (`366c9b38a3`).

## check.fix 2026-11-25 (slot A): locked-decision stop on F1

- Refresh: `git fetch origin`. The branch is already on `origin/main` `32ce6d03d3`. Head `ff4071331e` (B's F2 and F3 repairs on top of reviewed head `92ac90095a`). No move.
- Input: `review-B.md` "2026-11-25 check.repair", Handed to A: F1 only.
- Finding (B F1): the stamped Buffalo plan gives the covering region as the keyword for `/` and the ten service hubs (`ia/buffalo/run/page-plan.yaml`, for example `pest control western new york`, `bed bug exterminator western new york`). The stage 7 recording writes `Pest Control - Western New York - Call Us Today!` (`seo-planning/buffalo/output/meta-mapping.md:57,75`). Its log, line 35, records the choice: "Region keywords keep `Western New York` in full so every keyword word appears in the title. City and area keywords use `City, NY`."
- Why A cannot repair it inside the pass: the locked inputs conflict for a region keyword.
  - Seed decision #707 item 2 (operator, verbatim in design.md): local commercial pages, "home/office landing, service, …", have "place is `City, ST`, written once".
  - Seed item 6 with its correction, and item 7: the title tag holds every word of the plan keyword, and the keyword is the IA cell. Brief criterion 4 requires the IA `/` and `/<service>` cells to hold the `market_regions` region.
  - A city in the place slot drops the keyword words `western new york`, which the item 6 check faults. Keeping the region departs from item 2's `City, ST`. Brief criterion 2's "the place words of the keyword form the place segment" fits the region reading, but design.md wins over the brief, and item 2 names home pages explicitly.
  - Picking either side changes how a locked operator decision applies, so this takes the locked-decision `failed` stop.
- Name: seed decision #707 item 2 (`City, ST` place slot) against items 6 and 7 plus brief criterion 4 (region keyword cells).
- Attempted operation: the check.fix repair of F1 (guide text, then a possible stage 7 re-record).
- Identity: none used. No launch was made.
- Owner: operator.
- Options for the operator:
  - O1 (recommended): a region keyword keeps its region words as the place segment, once. A city or area keyword keeps `City, ST`. The current recordings already follow this (log line 35). The repair is one line in `on-page-elements-guide.md` "Mapping Guidelines" and the local P2 slot line, then the stage 7 re-records the guide change triggers, under `grants[0]` (recorded stage 7 cost about $5.8 for three cases).
  - O2: the place slot stays `City, ST` (for example the office city), and the title tag also holds the region words. That puts two places in one title tag, which item 2's "written once" rules out unless the operator allows it.
  - O3: region keywords leave the IA `/` and hub cells, so they hold a city keyword. That reverses brief criterion 4 and market-region-pick's output, and means re-recording stage 4 onward.
- Next action: the operator records the choice as a correction to seed item 2 in design.md (or the chart fork), then re-dispatches `implement-issue seo-targets-ia-keyword slot=A phase=check.fix`.

## check.fix 2026-11-25 (slot A), second pass: F1 repaired

- Decision: design.md "Correction 2026-11-25" to seed item 2 (O1, the watch's pick under the operator's overnight grant, pending operator review). A region keyword's region words form the place segment, written once. A city or area keyword keeps `City, ST`. plan.md `## Implementation notes` "2026-11-25 (check.fix, F1)" records how it refines D4 and D5.
- Repaired head before refresh: `ff4071331e` (B's F2 and F3 repairs on reviewed head `92ac90095a`).
- Refresh after the repairs: rebased onto `origin/main` `52f3f686f4` (prior base `32ce6d03d3`, new base `52f3f686f4`; prior head `1f1d91b438`, new head `937b2932d2`). No conflicts. Main's 6 commits touch only satellite code (`page-evidence.ts`, `satellite-page-unit.ts`, `unit-outcomes.ts`, `satellite-page-currency.test.ts`), which no recorded stage reads. `bun.lock` unchanged.

Commits (post-rebase hashes):

| Commit | What |
|---|---|
| `8bae551501` | `on-page-elements-guide.md` local commercial line and place-segment sentence, plus the local P2 slot line in `meta-tag-generation.md`: region keyword keeps its region words |
| `aefc13f17d` | stage 7 buffalo re-record |
| `4ffec874e5` | producer-local re-record |
| `2982074eb4` | stage 7 national re-record |
| `9ca346a1db` | stage 7 ecommerce re-record |
| `7fedf3da06` | producer-national re-record |
| `268f948cef` | producer-ecommerce re-record |
| `937b2932d2` | worker re-record |

Why the re-records: the local P2 edit fires the stage 7 trigger ("the `test-audit-technical-seo` planning subroutines") for all three cases, and the schema-spine trigger ("a planning subroutine") for the producers and the worker. Every recording commit cites each changed, deleted and added path.

Launches (grant `grants[0]`, each on a clean committed head, producers serial, worker after them):

| Case | Commit run on | Exit | Cost | Wall | Log |
|---|---|---|---|---|---|
| stage 7 buffalo | `a6157b0ba9` | 0 | $2.56 | 454 s (run-check 460 s) | `check-seo-rec2-buffalo-1795567089885-2721688.log` |
| producer-local | `a6157b0ba9` | 0 | not recorded by the driver | 319 s (run-check) | `check-schema-rec2-local-1795566949009-2721689.log` |
| stage 7 national | `e6548263bf` | 0 | $1.64 | 246 s (run-check 251 s) | `check-seo-rec2-national-1795567367720-2823390.log` |
| stage 7 ecommerce | `e6548263bf` | 0 | $1.59 | 252 s (run-check 257 s) | `check-seo-rec2-ecommerce-1795567373719-2823391.log` |
| producer-national | `e6548263bf` | 0 | not recorded by the driver | 308 s (run-check) | `check-schema-rec2-national-1795567424849-2823392.log` |
| producer-ecommerce | `88bbc86484` | 0 | not recorded by the driver | 302 s (run-check) | `check-schema-rec2-ecommerce-1795567740866-2878395.log` |
| worker | `dd9ac5c037` | 0 | not recorded by the driver | 127 s (run-check) | `check-schema-rec2-worker-1795567874302-2986935.log` |

Spend with a recorded cost: $5.79. The run-on hashes are pre-rebase.

Recorded choice (read by the reviewing seat, no script check under item 6): stage 7 Buffalo writes `Pest Control - Western New York - Call Us Today!` for `/`, `Bed Bug Exterminator - Western New York - Call Us Today!` for `/bed-bugs`, and `Pest Control - Amherst, NY - Call Us Today!` for a city page. Its log: "Region keyword pages (home and the 12 service hubs, keyword `... western new york`) use `Western New York`. City and area pages use `City, NY`."

Proofs:
- Cheap, on `a6157b0ba9`: keyword-intent 17 pass (`check-x-keyword-intent-1795566628962-2603345.log`), skills scan exit 0 (`check-x-skill-scan-1795566629192-2721126.log`), `[seo-c8]` 1 pass (`check-x-seo-c8-1795566629466-2721275.log`).
- After batch 1, on the working tree with the new recordings: ia-spine `-t buffalo` 5 pass (`check-x-s7-buffalo-1795567097225-2820029.log`), schema-spine `-t producer-local` 4 pass (`check-x-schema-local-1795567097389-2821136.log`).
- Final, on `937b2932d2` (450 s total):

| Command | Result | Log |
|---|---|---|
| `bun test ./.claude/hooks/tests/ia-spine.test.ts` | exit 0, 188 pass | `check-h-ia-spine-1795568203917-3229217.log` |
| `bun test ./.claude/hooks/tests/schema-spine.test.ts` | exit 0, 37 pass | `check-h-schema-spine-1795568206653-3390574.log` |
| live-site plan-audit and e2e | exit 0, 38 pass | `check-h-audit-1795568208251-3392330.log` |
| `page-identity.test.ts` | exit 0, 37 pass | `check-h-page-identity-1795568209812-3392729.log` |
| `keyword-intent.test.ts` | exit 0, 17 pass | `check-h-keyword-intent-1795568209963-3393665.log` |
| `bun run test:meta-content-coverage` | exit 0, 101 pass | `check-h-meta-coverage-1795568354950-3393761.log` |
| `bun run test:verify-spec-contracts` | exit 0 | `check-h-spec-contracts-1795568355059-3456055.log` |
| `[seo-c8]` | exit 0, 1 pass | `check-h-seo-c8-1795568355339-3456149.log` |
| `integrations/tests/seo-spider-subroutines.test.ts` (B's F2 repair) | exit 0, 25 pass | `check-h-seo-spider-1795568355462-3456313.log` |

`akrogon verify` on `937b2932d2`: `verify leaf 937b2932d22ec1e962ddf999de9dede24f14beb5: green`, 26 s.
