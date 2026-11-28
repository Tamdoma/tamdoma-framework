# Implementation report: claims-need-a-record

Mode: serial-solo (every plan wave holds one unit). A implemented alone, with no workers.

- Base: `5351fc6f3f095b03762fc1a6a092e3b45156797e`. Committed head: `8c4b9cba7c1b56c0eb51020ac6ec7e5ba25d9646` (tree `638596e3e56f`).
- Log paths below are relative to `implementation/` in the leaf folder.

## Refreshes

- R1, 2026-11-24 12:22 UTC. Prior base `9948b97f87` → new base `5351fc6f3f`. Prior head `9948b97f87` → new head `5351fc6f3f`. No leaf commits yet. Main's 6 commits (market-region-pick) touch only stage 2 phrases, which neither capture driver reads (checked by grep).
- R2 (13:05) and R3 (13:45): fetched, main still at `5351fc6f3f`, so the branch did not move.

## Changed files

| Commit | Files | Why |
|---|---|---|
| `20851b56a4` | `arch-create-wireframe/subroutines/patterns/topic-card.md`, `subroutines/finalize/pool-stems.md`, `subroutines/definition/section-skeleton.md`, `kit/contracts.md` | D1 to D7: claim subject is its own topic, and card briefs assert no business fact. pool-stems reads every md/yaml under `business_data_path` except `voc/` and `brand/`, hosts a claim topic only with a record, waives it otherwise (whole topic for a claim sub-point), and logs hosted claims with their record in `## Decisions`. The first-sentence rule is gone from all six homes. §Card has the rerun note |
| `da7891ba9f`, `d4ad0b2429`, `92ffb7277a` | `.claude/hooks/tests/fixtures/ia-spine/wireframes/{ecommerce,national,buffalo}/` | Stage 6 re-records, script output only |
| `e2d52c2e53`, `66f859b11b`, `3204c8e18a` | `.claude/hooks/tests/fixtures/ia-spine/seo-planning/{ecommerce,national,buffalo}/` | Stage 7 re-records, script output only |
| `8c4b9cba7c` | none (empty) | 329 `Test-Change:` trailers, one per changed, added or deleted recording path |

U4 (D9 test follow-ups): none needed. The suite passed on the new recordings with no test edit. The Buffalo location sidecar still hosts `Wasp removal service` in `services-grid`, and `[e2e-c2]` stayed green. Fixture README: no change (D10).

Docs: the four agent docs above were updated in `20851b56a4`. No human doc changed.

## Paid runs (grant 0, `readiness.yaml` `grants[0]`, `by: standing` 2026-11-23, bounds none)

Before each launch, the operation, target (the claude sessions the two capture scripts start), identity (host claude CLI login) and bounds matched the grant. The capture scripts take no session or minute parameter, so no `n`/`m` was passed (plan D11). Every run ended with the driver's absence check: case dir absent, evidence root absent, 0 trust entries.

| Run | Command | Commit run on | Result | Wall | Cost USD | Log |
|---|---|---|---|---|---|---|
| wf-rec-ecommerce | `akrogon run-check --name wf-rec-ecommerce -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --case ecommerce --evidence-root <scratch>` | `20851b56a4` | exit 0, PASS section traceability | 5m23s | 2.50 | `check-wf-rec-ecommerce-1795523390742-1953341.log` |
| wf-rec-national | same, `--case national` | `da7891ba9f` | exit 0, PASS section traceability | 8m51s (run 8m50s) | 3.13 | `check-wf-rec-national-1795523942338-1995317.log` |
| wf-rec-buffalo (1st) | same, `--case buffalo` | `d4ad0b2429` | cut off by the A session ending during the first finalize. No `check` line, incomplete evidence | about 10 min | unknown (no meta) | `capture-wf-rec-buffalo-d4ef294f-…-out.log`, cleared in `cleared-d4ef294f-3786-4e24-b099-78faff87ccb7.md` |
| wf-rec-buffalo | same, `--case buffalo` | `d4ad0b2429` | exit 0, prep, round 1, reconcile-add, rewrite, sync, finalize-rerun all 0, PASS section traceability | 24m58s (run 24m51s) | 8.93 | `check-wf-rec-buffalo-1795526966355-50685.log` |
| seo-rec-ecommerce | `akrogon run-check --name seo-rec-ecommerce -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case ecommerce --evidence-root <scratch>` | `92ffb7277a` | exit 0, `SEO_PLAN_OK pages=1` | 4m14s | 1.57 | `check-seo-rec-ecommerce-1795527241425-220193.log` |
| seo-rec-national | `… capture-seo-planning.ts --case national` | `e2d52c2e53` | exit 0, `SEO_PLAN_OK pages=2` | 3m53s | 1.58 | `check-seo-rec-national-1795527481272-249028.log` |
| seo-rec-buffalo | `… capture-seo-planning.ts --case buffalo` | `66f859b11b` | exit 0, `SEO_PLAN_OK pages=42` | 7m12s | 2.50 | `check-seo-rec-buffalo-1795527918945-274261.log` |

Total recorded spend: 20.21 USD, plus the cut-off run's unrecorded spend. `seo-rec-ecommerce` passed `--evidence-root <scratch dir>`, which the grant's stage 7 operation does not list. The flag only moves the driver's default mkdtemp scratch root into the session scratchpad. That is within the grant's effect "writes only the scratch root and the fixture folders". The other two stage 7 runs used the grant's exact form.

The cut-off Buffalo run was a session end, not a product red, so the paid-launch red rule did not stop further launches. It was recovered before the rerun (`cleared-…md`).

Slow-run record:
- In-branch fixes: none.
- Reused stages: stage 1 to 5 fixtures at base `5351fc6f3f`, unchanged. Each stage 6 case feeds its stage 7 case, the stage 8 carry and stage 9, and each stage 7 case feeds stage 8.
- Blocked checks: none.

## Proofs on the committed tree

| Criterion | Command | Commit | Result | Log |
|---|---|---|---|---|
| C1 freshness, stage 6 | `fresh-stage6` (plan.md §C1) | `92ffb7277a` (no stage 6 input changed after it) | exit 0, FRESH for buffalo `d4ad0b24`, national `da7891ba`, ecommerce `20851b56` | `check-fresh-stage6-1795526982677-219885.log` |
| C1 freshness, stage 7 | `fresh-stage7` (plan.md §C1) | `3204c8e18a` | exit 0, FRESH for buffalo `66f859b1`, national `e2d52c2e`, ecommerce `92ffb727` | `check-fresh-stage7-1795527926248-319125.log` |
| C1 replay suite | `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` | `3204c8e18a` | exit 0, 184 pass, 0 fail, 22 s | `check-ia-spine-1795527949583-319287.log` |
| C1 recording consumer | `akrogon run-check --name page-identity -- bun test ./.claude/hooks/tests/page-identity.test.ts` | `3204c8e18a` | exit 0, 37 pass | `check-page-identity-1795527951022-329741.log` |
| C1 no hand patch | `git log --stat 5351fc6f3f..HEAD -- <six recording folders>` (reviewer read) | `8c4b9cba7c` | Each recording folder is touched by exactly one recorder commit. Each commit message cites its run-check log | n/a |
| C3 old rule gone | `akrogon run-check --name no-first-sentence -- sh -c '! grep -rn -i -E "first[- ]sentence" .claude/skills/arch-create-wireframe'` | working tree of `20851b56a4` | exit 0 (planning red: exit 1, six hits) | `check-no-first-sentence-1795523035168-1940271.log` |
| checks | `akrogon run-check --name cheap -- …framework:verify:cheap` | `20851b56a4` | exit 0, 19 s | `check-cheap-1795523060396-1940765.log` |
| verify | `akrogon verify` | `3204c8e18a`, reused for `8c4b9cba7c` (same tree `638596e3`) | `verify leaf 3204c8e18a…: green`, then `reuse receipt 8573c115-4bd1-44fb-88ef-db8024c279ce` | receipt `8573c115-4bd1-44fb-88ef-db8024c279ce` |

`8c4b9cba7c` is an empty commit, so every proof above still covers the head tree.

## C2 (model choice, for the reviewing seat)

No test, as plan D12 states. Recorded outputs to read are in the paths under plan.md §C2. Pointers A noticed, offered as places to look and not as verdicts:
- ecommerce: `log.md` finalize `## Decisions` lists no hosted claim topics and 5 waived claim topics. One is `Organic certification`, whose waiver reason names the missing certification record (`_section-source-map/` sidecar). The education topics are hosted with briefs that say no record ties them to the shop's sencha.
- national: finalize `## Decisions` names hosted claim topics with their records (`business/info.md`, `solutions/*.md`, `industries/*.md`).
- buffalo: finalize `## Decisions` hosts "Satisfaction guarantee" on home and location on `facts/trust.yaml#guarantees`, and waives it on service stems because a rodent card adds a "Follow-up visits" sub-point. It lists 52 unique waived claim texts on service stems and 7 on home and location, each naming a record gap (reviews, ownership, years, plans, response times, discounts, termites and others).

Unproven, as plan.md §C2 states:
- A claim the model fails to recognise.
- A record listing a claim as unverified or conflicting (no fixture holds one).

## Removals, corrections, reproductions

None. No test was written or edited, and no proof command was corrected.

## Known limitations

- The C2 quality is the reviewing seat's read. No script checks claim words (design: no new gate).
- The freshness commands need the recorded `source_revision` commits in the object store. They are reachable on this branch now. A later rebase leaves them reachable only through the reflog until the re-record that rebase would require anyway.

## check.fix round 1 (A, 2026-11-24)

Prior reviewed base/head `5351fc6f3f` / `8c4b9cba7c`. Handed-off base/head `5351fc6f3f` / `a05833e5cb`. No refresh: `origin/main` is still `5351fc6f3f` after fetch.

### Items repaired

1. A/F1 (Buffalo claim sub-points). `pool-stems.md` item 2: a sub-point stated as this business's practice is a claim, a topic carrying an unbacked one is waived whole, a `resolution_brief` that narrows it does not save it, a record backs a claim only as stated, and an operator licence backs no staff claim. `topic-card.md` step 3: claim subjects are their own topics, and process, FAQ and property sub-points stay general. Commits `a2b4debc4c`, `1d288e3a1f`.
2. B/F1 (technician credentials). Same `1d288e3a1f` sentence. Buffalo now waives "Licensed and insured technicians" naming `facts/trust.yaml#licences`/`#insurance` as operator-only (`wireframes/buffalo/run/.../_section-source-map/service.yaml:479-480`).
3. B/F2 (unread records). Step 2 now requires every business record read whole, in parts when long, and the log cites only records read (`a2b4debc4c`). Buffalo finalize opened `niagara-falls-ny` and `sanborn-ny` `geo-areas.md` in both passes.
4. B/F3 (/tmp writes). Scratch rule in `arch-create-wireframe/SKILL.md` §Execute The Route (`93292d1462`). Stage 7 showed the same harm (below), so the same rule went into `test-audit-technical-seo/SKILL.md` §Prohibited Operations (`3338157367`).
5. Test expectation correction, `[e2e-c2]` (`aa8f37079e`, `Test-Change:` trailer). See Removals, corrections below.
6. Trailer-only commit `a05833e5cb`: 322 `Test-Change:` lines, one per fixture path changed since `8c4b9cba7c`.

### Paid runs (grant 0, standing, bounds none)

Committed and current. Wall time and cost are from each `meta.json`.

| Recording | Commit | Recorded on | Log | Wall | USD |
|---|---|---|---|---|---|
| stage 6 buffalo | `e3dc195d8c` | `1d288e3a1f` | `check-wf-rec-buffalo-1795536066685-1295966.log` | 25 min | 8.79 |
| stage 6 ecommerce | `3e27eac6b1` | `e3dc195d8c` | `check-wf-rec-ecommerce-1795536520385-1478311.log` | 7 min | 2.46 |
| stage 6 national | `2326ddd3e9` | `3e27eac6b1` | `check-wf-rec-national-1795536997777-1543480.log` | 7 min | 2.87 |
| stage 7 ecommerce | `4a5ad7d38c` | `3338157367` | `check-seo-rec-ecommerce-1795537571108-2136332.log` | 4 min | 1.67 |
| stage 7 national | `c30efbf52d` | `4a5ad7d38c` | `check-seo-rec-national-1795537798372-2204896.log` | 3 min | 1.50 |
| stage 7 buffalo | `d32a819224` | `c30efbf52d` | `check-seo-rec-buffalo-1795538235422-2230225.log` | 7 min | 2.68 |

Current total USD 19.97, 15 sessions.

Superseded by a later prose fix (committed, then replaced):

| Recording | Commit | Log | Wall | USD | Why superseded |
|---|---|---|---|---|---|
| stage 6 ecommerce | `70688d2cd6` | `check-wf-rec-ecommerce-1795529091865-441543.log` | 6 min | 2.58 | `93292d1462` scratch rule |
| stage 6 national | `8acd1a38e3` | `check-wf-rec-national-1795529587873-492202.log` | 7 min | 2.90 | same |
| stage 6 ecommerce | `ca577c6b49` | `check-wf-rec-ecommerce-1795531512027-793665.log` | 5 min | 2.44 | `1d288e3a1f` staff-record rule |
| stage 6 national | `44e47fc472` | `check-wf-rec-national-1795532105698-840806.log` | 9 min | 3.42 | same |

Discarded uncommitted (cost not recorded, output removed with `git checkout`/`git clean` on the case folder):

1. Stage 6 buffalo, `check-wf-rec-buffalo-1795531082487-560099.log`, exit 0, about 25 min (step leases 14:14-14:32 UTC). Prep wrote `/tmp/cp-out.txt`. Led to `93292d1462`.
2. Stage 6 buffalo, `check-wf-rec-buffalo-1795533711803-896720.log`, exit 0, about 25 min (leases 14:57-15:17 UTC). Hosted "Licensed and insured technicians" on operator records. Led to `1d288e3a1f`.
3. Stage 6 buffalo, `check-wf-rec-buffalo-1795534453263-1182330.log`, exit 1, 11 min (15:23-15:34 UTC). Finalize halted in `count-topics.ts` with `TOPIC_MAP_INVALID`. The wireframing worker wrote page id `cb8f8062c197344` for digest page `cb8fe8062c197344` (a dropped `e`) in all 13 mosquito-card heading ids. Product behavior was correct: the script refused an invalid citation and finalize stopped. Free reproduction on the kept partial workspace: `count-topics.ts` exits 1 on the recorded card and 0 with only that id corrected. Evidence kept in `implementation/red-wf-rec-buffalo-1795534453263/` (failed step, steps, finalize log, card). The next launch was the named diagnostic of whether a model copy slip recurs. It did not, and it ran green as the committed recording. The absence check showed the root left behind with no trust entries. The root was removed by hand after the evidence was copied.
4. Stage 7 ecommerce, `check-seo-rec-ecommerce-1795537270153-1746281.log`, exit 0, 4 min. Wrote `/tmp/seo-plan-build/` and `/tmp/lf-check.ts`, outside grant 0's write bound. The base and implement-pass stage 7 recordings did the same (`5351fc6f3f`: ecommerce and national `/tmp/lf-check.ts`, buffalo `/tmp/seogen`. `8c4b9cba7c`: ecommerce `/tmp/seo-gen`, buffalo `/tmp/seogen`, `/tmp/seoview`). Led to `3338157367`.

### Proofs on `a05833e5cb` (or the commit named)

| Proof | Command | Ran on | Result |
|---|---|---|---|
| fresh-stage6 (K1) | plan.md §C1 command | `a05833e5cb` tree via `d32a819224` | exit 0, FRESH buffalo/national/ecommerce, `check-fresh-stage6-1795538250008-2312207.log` |
| fresh-stage7 (K2) | plan.md §C1 command | same | exit 0, FRESH all three, `check-fresh-stage7-1795538250133-2312378.log` |
| ia-spine | `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` | `aa8f37079e` | 184 pass, 0 fail, 24 s, `check-ia-spine-1795538489276-2339385.log` |
| page-identity | `akrogon run-check --name page-identity -- bun test ./.claude/hooks/tests/page-identity.test.ts` | `d32a819224` | 37 pass, 0 fail, `check-page-identity-1795538275812-2325528.log` |
| C3 | `akrogon run-check --name no-first-sentence -- sh -c '! grep -rn -i -E "first[- ]sentence" .claude/skills/arch-create-wireframe'` | `aa8f37079e` | exit 0, `check-no-first-sentence-1795538513406-2350810.log` |
| typecheck | `bun run hooks:typecheck` | `3338157367` | exit 0, `check-cheap-1795537328300-2136053.log` |
| /tmp scope | `grep -rn -o '/tmp/[^" \\]*'` over every `wireframes/<case>/session/**/transcript-child.jsonl` and `seo-planning/<case>/transcript-child.jsonl` | `d32a819224` | no match in any of the six |
| Buffalo writes | `file_path` of every tool_use in Buffalo stage 6 transcripts, outside `<consumer>/` | `e3dc195d8c` | none |
| akrogon verify | `akrogon verify` | `a05833e5cb` | green, 16:42-16:42 UTC |

ia-spine was red once on `d32a819224`: `[e2e-c2]` 183/1, `check-ia-spine-1795538274295-2312532.log`. The cause is in this leaf's new recording, fixed by the expectation correction below. A free fresh-stage6 run at 16:16 used an empty helper script, so it proved nothing and is not cited. The plan command above replaced it.

### Removals, corrections, reproductions (check.fix)

- `[e2e-c2]` expectation correction (`aa8f37079e`). Real output: the recorded Buffalo finalize rerun re-sources the service stem's `services-grid` from card topic "Other pests treated" to `client_fact services/` with the same `resolution_brief` (`wireframes/buffalo/{first,run}/.../_section-source-map/service.yaml`). Twelve first-round page briefs change only in that section's `source`, which `sectionBriefs` (`_shared/libraries/wireframe/wireframe.ts:371-374`) drops from the carry. `kit/contracts.md:265` and `[wf-c4a]` define CHANGED as every existing brief whose content changed, so assembly names them. The old line `expect(changedRoutes).toEqual(differs)` held only when no uncarried field changes. New: CHANGED equals the routes whose joined page brief differs, every carried-input change is inside CHANGED, and the voided units are the added plus CHANGED units. Deliberate break (assembly never prints CHANGED) turns `[e2e-c2]` red, reverted. No other case changed.
- No test, check or gate removed.

### C2 notes per handed item (recordings on the current head)

- A/F1: Buffalo page briefs carry no follow-up, monitoring, re-treatment, guarantee, licensing or technician topic. The only keyword hit is the ant behavior topic "Following the trail". Home waives "Satisfaction guarantee": `facts/trust.yaml#guarantees` states only "100% service commitment" (`home.yaml:66-67`). Service waives 82 topics and hosts 86.
- B/F1: "Licensed and insured technicians" waived (`service.yaml:479-480`). Licensing and insurance reach pages only through the `trust-signals` `client_fact` section, worded as the operator.
- B/F2: the Buffalo log lists records read whole. `facts/local.md` was read lines 1-1009 and 3700-4047 (the body, which restates the front matter entries). Lines 1010-3700 were searched, not read (known limitation below).
- B/F3: no `/tmp` path in any of the six transcripts.
- Waived claim topic named for C2: ecommerce "Organic certification" (no certification record). Hosted claim topics with records: ecommerce "Sencha product overview" on `products/departments/green-tea.md` and `products/sample-products/sencha-100g.md`, and Buffalo "Other pests treated" on `services/*.md`. National hosts no claim topic, waives 28 with the gap named, and keeps general topics ("How small business payroll works", "Choosing a payroll service").

### Known limitations (check.fix)

- Buffalo `facts/local.md` (4,047 lines) front matter lines 1010-3700 were searched, not read whole, despite the whole-read rule. The front matter is a `scope:` snapshot of other records, and the body the model read restates its entries. No hosted claim rests on `local.md`.
- A brief change in a field the carry drops (a section's `source`) still names the page CHANGED, so a rewrite run would re-spec units whose carried inputs match. That is the documented contract, not a fault this leaf adds. Changing the contract is outside scope.
- Unproven, as planned: a claim the model fails to recognise, and an unverified or conflicting record (no fixture holds one).

## check.fix round 2 (A, 2026-11-24)

Prior reviewed base/head `5351fc6f3f` / `a05833e5cb`. Handed-off base/head `5351fc6f3f` / `97cbf4a264`. No refresh: `origin/main` is still `5351fc6f3f` after fetch. Input: B's `Handed to A` (B/F2 remainder, B/F4).

### Repairs

1. B/F2 (records not read whole in each pass). `pool-stems.md` Step 2 now says every finalize pass, a rerun included, reads each record whole. A long record is read in consecutive parts from first line to last. A preview, search, filtered listing or an earlier log's summary is not a read. The checklist has a matching line. Commit `e792f328ec`.
2. B/F4 (hero brief claimed homes and businesses). `pool-stems.md` item 6 now applies item 2's record rule to `resolution_brief` text: the same fact, no wider, and property types, staff or terms need a record. The checklist covers brief text. Same commit.
3. Plan correction: `plan.md` "2026-11-24 (A, check.fix round 2)" names both corrected rules and the executable check for B/F2.
4. Executable check for B/F2: `implementation/check-record-reads.ts`, kept in the leaf folder, not on the branch and not a product gate. Each finalize transcript must show every non-blank line of every record under the case's business folder (except `voc/`, `brand/`) in that pass's tool results. Red before the fix on the round 1 Buffalo recording: `facts/local.md` 2613/3990 (04-finalize) and 68/3990 (06-finalize-rerun).
5. Trailer-only commit `97cbf4a264`: 323 `Test-Change:` lines, one per fixture path changed since `a05833e5cb`.

### Paid runs (grant 0, standing, bounds none)

| Recording | Commit | Recorded on | Log | Wall | USD |
|---|---|---|---|---|---|
| stage 6 buffalo | `985b6a508b` | `e792f328ec` | `check-wf-rec-buffalo-1795540628978-2423682.log` | 26 min | 10.28 |
| stage 6 ecommerce | `8489560599` | `985b6a508b` | `check-wf-rec-ecommerce-1795541013371-2643494.log` | 5 min | 2.39 |
| stage 6 national | `a063347de7` | `8489560599` | `check-wf-rec-national-1795542185234-2994526.log` | 9 min (13 min run-check wall) | 3.32 |
| stage 7 ecommerce | `6198bc358e` | `a063347de7` | `check-seo-rec-ecommerce-1795542486358-3472964.log` | 4 min | 1.68 |
| stage 7 national | `2d83385224` | `6198bc358e` | `check-seo-rec-national-1795542766355-3515683.log` | 4 min | 1.98 |
| stage 7 buffalo | `1b7effa3f6` | `2d83385224` | `check-seo-rec-buffalo-1795543298559-3558810.log` | 8 min | 2.99 |

Current total USD 22.64, 15 sessions. The round 1 recordings (USD 19.97) are superseded by these.

Red, not committed: stage 6 national on `8489560599`, `check-wf-rec-national-1795541316832-2678944.log`, exit 1, 5 min (17:23-17:28 UTC), cost not recorded. The card worker wrote `efdf678f64b2eff` for digest page `efdfd678f64b2eff` in all 17 heading ids, and `count-topics.ts` refused it (`TOPIC_MAP_INVALID`). This is the same class as the round 1 Buffalo red. Free reproduction on the kept partial workspace: exit 1 on the recorded card, exit 0 with only the id corrected. The product's refusal is correct, and no per-unit card reference check exists (adding one is outside the owned surfaces and against the design's "no new gate"). Evidence: `implementation/red-wf-rec-national-1795541316832/`. The absence check showed the root left with no trust entries. It was removed after the evidence was copied. The next launch was a live-only diagnostic, recorded in `plan.md` before launch, with one named observation: whether the slip repeats on the same unit input. It did not, and that run is the committed national recording. In both slips one character dropped inside a repeated-looking run of the id.

### Proofs

| Proof | Command | Ran on | Result |
|---|---|---|---|
| record reads, buffalo | `akrogon run-check --name record-reads-buffalo -- bun <leaf>/implementation/check-record-reads.ts --business .claude/hooks/tests/fixtures/ia-spine/buffalo/business <04-finalize and 06-finalize-rerun transcripts>` | `985b6a508b` | exit 0, every record READ in both passes, `local.md` 3990/3990 each, `check-record-reads-buffalo-1795540643206-2642185.log` |
| record reads, national | same form | `a063347de7` | exit 0, 8 READ, `check-record-reads-national-1795542196168-3463611.log` |
| record reads, ecommerce | same form | `a063347de7` | exit 0, 9 READ, `check-record-reads-ecommerce-1795542197391-3463956.log` |
| fresh-stage6 (K1) | plan.md §C1 | `a063347de7` | exit 0, FRESH all three, `check-fresh-stage6-*.log` (latest) |
| fresh-stage7 (K2) | plan.md §C1 | `1b7effa3f6` | exit 0, FRESH all three, `check-fresh-stage7-1795543322109-3632970.log` |
| ia-spine | `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` | `1b7effa3f6` | 184 pass, 0 fail, `check-ia-spine-1795543348680-3633114.log` |
| page-identity | `akrogon run-check --name page-identity -- bun test ./.claude/hooks/tests/page-identity.test.ts` | `1b7effa3f6` | 37 pass, 0 fail, `check-page-identity-1795543350321-3647395.log` |
| C3 | plan.md §C3 grep | `e792f328ec` tree | exit 0, `check-no-first-sentence-1795539003109-2418501.log` |
| typecheck | `bun run hooks:typecheck` | `e792f328ec` | exit 0, `check-cheap-1795539017908-2420415.log` |
| /tmp scope | `grep -o '/tmp/…'` over all six recordings' transcripts | `1b7effa3f6` | no match |
| Buffalo writes | tool_use `file_path` outside `<consumer>/` | `985b6a508b` | none |
| akrogon verify | `akrogon verify` | `97cbf4a264` | green, 18:02-18:03 UTC |

### C2 notes (current recordings)

- B/F4: the Buffalo home hero `resolution_brief` in both rounds is now "a pest control service for Buffalo and nearby towns, with offices in Buffalo, Niagara Falls and Sanborn, and give the phone number" (`wireframes/buffalo/{first,run}/.../_section-source-map/home.yaml:12`). No property type is named. No Buffalo section brief in either round names homes and businesses, residential or commercial work, technicians, guarantee terms, follow-up or hours. "Prepare the home" (treatment prep) and "older Buffalo housing" (how pests enter) are general reader guidance.
- Buffalo hosts "Licensing" and "Licensing and insurance" topics on the rat and rodent service-location briefs. Their section brief says the business is a licensed and insured operator and "Say nothing about the licences, certification or insurance of individual technicians or staff". The log names `facts/trust.yaml#licences`/`#insurance`.
- National hosts record-backed briefs: the IRS reporting agent, E&O insurance and penalty promise (`facts/trust.yaml:3-7`), restaurants and construction contractors (`industries/overview.md:7`). It waives 25 claim topics for a record gap, and general payroll topics stay hosted.
- Ecommerce waives "Organic certification of the tea", "Brand heritage and story" and "Customer reviews" for a record gap. All 12 hosted card topics are general sencha knowledge.

### Known limitations (round 2)

- A card worker can mistype a 16-hex page id when copying heading ids (2 of 14 stage 6 launches across check.fix rounds 1 and 2). Finalize refuses loudly, but the capture driver does not rerun the unit, so the run is red. Not caused by this leaf. A per-unit reference check would remove it and belongs to a separate issue.
- Unproven, as planned: a claim the model fails to recognise, and an unverified or conflicting record.
