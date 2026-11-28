# Plan: claims-need-a-record

Base `9948b97f875b17a3cd6a0375dd1ebb3abc973769`. All four blockers are closed and on base. Serial-solo: every wave holds one unit, so A implements with no workers.

## Read first

- `docs/reference-index.md` → `.claude/hooks/tests/fixtures/ia-spine/README.md` §Stage 6, §Stage 7, §Stage 9 (recording layout, capture command, restart triggers).
- `.claude/skills/arch-create-wireframe/subroutines/patterns/topic-card.md`, `subroutines/finalize/pool-stems.md`, `subroutines/definition/section-skeleton.md`, `kit/contracts.md` §Card, §Sidecar, §Omission Waivers, §Locks.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts:207-220` (sidecar shape, `reason: text`).
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts:445-470`, `capture-seo-planning.ts:215-235` (dirty refusal, whole-folder replace).
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:188` and its test `.claude/hooks/tests/satellite-replay-consumer.test.ts:168` (dirty-worktree refusal).
- `.claude/hooks/tests/ia-spine.test.ts` stage 6 to 9 (`:4513-6551`).
- `learnings/LESSONS.md:194` (do not parse model prose as a layout contract) and `:277` (capture inputs stranded by a contract change show only at the next paid capture).
- Gap: none. Every named resource exists.

## Notes for review

- N1. Brief vs design, sidecar `resolution_brief`. The brief's What says no sidecar `resolution_brief` asserts what the business does or offers. Design forks/claim-hosting.md point 1 says the record rule binds the sidecar `resolution_brief`, so a record-backed fact may appear there, and criterion 2 reads "a fact ... the case's records do not state". The design wins: card briefs never assert a business fact (D5), sidecar briefs assert one only when a record states it (D3).
- N2. Rerun note home. Design correction 1 names `kit/contracts.md` §Card and the SKILL's rerun notes. Correction 2 (D X3) and the brief name §Card only. The note goes in §Card only (D7).

## Decisions

- D1. Records pool-stems reads. pool-stems Step 2's read list adds every markdown and YAML file under `business_data_path` except `voc/` and `brand/`. No file list, so national `solutions/`, `industries/` and ecommerce `products/` are covered without drift.
- D2. Claim hosting, pool-stems Step 2 item 2. A card topic that asserts a fact about the business (ownership, years, pricing policy, discounts, a treatment or service it does) is hosted only when a record states it. Otherwise it goes into `omission_waivers` with `source_tier` per item 5 (`consensus` or `rare`) and a `reason` naming the missing record, or the record that lists the claim as unverified or conflicting. A topic whose `required_topics` carries a claim sub-point no record states is waived whole, the reason naming that sub-point. Lock topics keep item 3 and §Locks. No new key, reason value or gate.
- D3. Item 6. Drop "opening with the first-sentence answer". The section `resolution_brief` states what the section resolves on every page of the stem, and states a fact about the business only when a record states it (N1).
- D4. Log record. pool-stems tells the model to name each hosted claim topic with the record path it rests on in the finalize log's existing `## Decisions` section, and adds one Validation line for it. No script parses it (lesson `:194`, design "no new gate").
- D5. topic-card. Step 3 adds: a subject that asserts a fact about this business is its own topic, never a sub-point or brief sentence of another topic. Step 5 `resolution_brief`: what the searcher needs resolved, and it never asserts what this business does or offers. Card Shape placeholder becomes `<what to resolve>`. The Validation first-sentence line is replaced by a line for the step 3 and step 5 rules.
- D6. section-skeleton Output placeholder becomes `[what the section resolves]`.
- D7. `kit/contracts.md` §Card. Placeholder becomes `<what to resolve>`. Add the step 3 and step 5 rules in one sentence and point to `finalize/pool-stems` for hosting. Add the rerun note: a card holding a claim as another topic's sub-point loses that whole topic at finalize, so a project reruns that read's topic-card unit to regain the topic's neutral points. Current state wording, no leaf name.
- D8. Recording order. Commit D1 to D7 first. Then stage 6 `ecommerce`, `national`, `buffalo`, then stage 7 `ecommerce`, `national`, `buffalo`. Each green case is committed alone before the next run, because the next consumer build refuses the dirty tree (`satellite-replay-consumer.ts:188`). No model-facing input of stage 6 changes after the first stage 6 run, and no stage 6 recording changes after the first stage 7 run. `ecommerce` goes first because it is the cheapest case and ran green at base (readiness proofs, 2026-11-24).
- D9. Open for the plan: which stage 6 to 9 assertions name recorded output. Scan of `ia-spine.test.ts:4090-6551`, cited lines spot-checked:
  - `:5986` `KEPT_LOCK.section_id = 'services-grid'`, used at `:6130` on `replayOf('buffalo')`, names the recorded Buffalo `location` sidecar section that hosts `Wasp removal service`. It follows the recording. If the re-recorded section id differs, `:6130` takes the id read from the replayed Buffalo sidecar. The hand-set use at `:6197` keeps its hand id.
  - `:6446` (`untouched.length > 0`) and the comment at `:6447-6449` describe the model's round-2 re-picks. Model-choice reading: a count over model choices with no named source. If the re-record turns it red, drop that line, keep `expect(changedRoutes).toEqual(differs)`, and make the comment state the recorded outcome.
  - These stay, because each has a one-right-answer source: `:5514-5515` `local-area` (§Local Area), `:5529` `client_fact` waiver with `ref` (§Locks), and the stage 7 block markers and table shape (`:5758-5912`, the SEO kit templates). A red there means the recording broke a contract. That is a product red, never a test edit.
  - `[seo-c1]` (`:5818`, `check-seo-plan.ts` `SEO_PLAN_SECTION_MISSING`) follows through the stage 7 re-record, never through a test edit.
  - `page-identity.test.ts:301` reads the recorded national `route-facts.yaml` (`plan-units.ts` output). Rerun it after the stage 6 re-record. If it goes red it follows the recording.
  - Stage 8 carry and `[e2e-c2]`/`[e2e-c3]` compare against the recordings at runtime and need no edit.
- D10. Fixture README. The stage 6 and 7 layout, commands and triggers do not change, so the README gets no edit. If a stage 6 or 7 line turns false during implementation, fix that line only.
- D11. Paid runs. Grant: `readiness.yaml` `grants[0]` (`by: standing`, 2026-11-23). Its operations are exactly the six run-check commands in U2 and U3. Bounds: none. Stop line: no live DataForSEO call, no consumer repo write, no hand patch. The capture scripts take no session or minute parameter (no budget flag in either script), so no `n`/`m` is passed. Expected size from `issues/timings.jsonl` green rows: stage 6 buffalo up to 18.6 min, national 7.2, ecommerce 5.6, and stage 7 buffalo up to 8.2 min, national 5.1, ecommerce 7.0. Last cost about 19.1 USD in total. `wf-rec-ecommerce` runs alone first. After any red paid run, no further run of that script until a free reproduction of the cause passes after repair (kept workspace under `--evidence-root`).
- D12. Criterion 2 is a model choice and gets no test, case or break. The reviewing seat reads it (Observations C2).

## Interfaces

No shape change. Card, sidecar, brief and log shapes stay. A claim waiver is a card-topic waiver: `{section_id, source_tier: consensus | rare, source_name: <topic text>, reason: <names the record gap or the claim sub-point>, template}`.

## Waves

Serial-solo. No unit shares a wave.

- W1 / U1, prose. Owns `topic-card.md`, `pool-stems.md`, `section-skeleton.md` and `kit/contracts.md` under `.claude/skills/arch-create-wireframe/`. Shared resource: none. Needs: none. Covers criterion 3, D1 to D7.
- W2 / U2, stage 6 re-record. Owns `.claude/hooks/tests/fixtures/ia-spine/wireframes/{ecommerce,national,buffalo}/`. Shared resource: the host claude login under grant 0. Needs U1 committed. Per case, from a clean tree: `akrogon run-check --name wf-rec-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --case <case> --evidence-root <scratch dir>`, then commit that case folder alone, citing the run-check log. Covers criterion 1.
- W3 / U3, stage 7 re-record. Owns `.claude/hooks/tests/fixtures/ia-spine/seo-planning/{ecommerce,national,buffalo}/`. Shared resource: the claude login under grant 0. Needs U2. Per case: `akrogon run-check --name seo-rec-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case <case>`, then commit that case folder alone. Covers criterion 1.
- W4 / U4, test follow-ups. Owns `.claude/hooks/tests/ia-spine.test.ts` (and `page-identity.test.ts` only if it goes red). Needs U2 and U3. Only the D9 edits that the re-records turn red. The commit carries the `Test-Change` trailer.

Restart boundaries: one case. A committed green case is never rerun. A failed case resumes at that case.

Docs, one line each:
- `topic-card.md`, agent doc: claim subject is its own topic, card brief never asserts a business fact, first-sentence rule gone (U1).
- `pool-stems.md`, agent doc: records read, claim hosting or waiver, whole-topic waiver for a claim sub-point, log Decisions, first-sentence rule gone (U1).
- `section-skeleton.md`, agent doc: Output placeholder (U1).
- `kit/contracts.md` §Card, agent doc: rules and rerun note (U1).
- Fixture README, human doc: no change (D10).

## Observations per criterion

### C1. Recordings by real runs from the leaf's committed tree, suite passes

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O1.1 | Six recorder runs exit 0 | Real claude sessions. Before: recordings at old revisions. After: each `meta.json` `source_revision` is a leaf commit | Recorder or prose that cannot produce a set the gate accepts | U2 and U3 commands | minutes (4 to 19 each) | See below |
| O1.2 | Stage 6 freshness | Git tree vs each `wireframes/<case>/meta.json` `source_revision`. Before red (log below), after green | Recording made before the prose commit, or a model-facing edit after recording | `fresh-stage6` command below | seconds | Any commit after recording |
| O1.3 | Stage 7 freshness | Git tree vs each `seo-planning/<case>/meta.json` `source_revision`. Before red, after green | Stage 7 run on the old stage 6 wireframes, or a stage 6 change after stage 7 | `fresh-stage7` command below | seconds | Any commit after recording |
| O1.4 | Replay suite passes on the new recordings | Stage 6 to 9 replays | Recordings that break a contract the replays check (`[seo-c1]` ids, §Locks, §Local Area) | `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` (base: 182 pass, `implementation/check-ia-spine-base-1795522795792-1902116.log`) | seconds (22 s) | Any recording or replay script change |
| O1.5 | Recording consumer outside the suite | `page-identity.test.ts:301` on the national route facts | Follow-up missed | `akrogon run-check --name page-identity -- bun test ./.claude/hooks/tests/page-identity.test.ts` (base: 37 pass, `implementation/check-page-identity-base-1795522797212-1914693.log`) | seconds | Stage 6 national re-record |
| O1.6 | No hand patch | Reviewer reads `git log --stat 9948b97f87..HEAD -- .claude/hooks/tests/fixtures/ia-spine/wireframes/{buffalo,national,ecommerce} .claude/hooks/tests/fixtures/ia-spine/seo-planning/{buffalo,national,ecommerce}`. Every touching commit is one recorder commit citing its `wf-rec-*` or `seo-rec-*` log | Hand-edited recording | git log above | seconds | Never |

`fresh-stage6`:

```bash
akrogon run-check --name fresh-stage6 -- sh -c 'F=.claude/hooks/tests/fixtures/ia-spine; s=0; for c in buffalo national ecommerce; do r=$(jq -r .source_revision $F/wireframes/$c/meta.json); if git diff --quiet "$r" -- .claude/skills/arch-create-wireframe ":(exclude).claude/skills/arch-create-wireframe/test" .claude/skills/arch-template-build-batch $F/ia/$c $F/evidence/$c $F/$c $F/wireframes/buffalo/inputs; then echo "FRESH stage6 $c $r"; else echo "STALE stage6 $c $r"; s=1; fi; done; exit $s'
```

`fresh-stage7`:

```bash
akrogon run-check --name fresh-stage7 -- sh -c 'F=.claude/hooks/tests/fixtures/ia-spine; s=0; for c in buffalo national ecommerce; do r=$(jq -r .source_revision $F/seo-planning/$c/meta.json); if git diff --quiet "$r" -- $F/wireframes/$c/run/deliverables/architecture/wireframes/$c .claude/skills/test-audit-technical-seo ":(exclude).claude/skills/test-audit-technical-seo/test"; then echo "FRESH stage7 $c $r"; else echo "STALE stage7 $c $r"; s=1; fi; done; exit $s'
```

Both compare the recorded revision with the working tree, so uncommitted edits count too. Sanity at planning: the stage 6 diff is green with `r=HEAD`, and red after a one-line uncommitted edit to `topic-card.md` (edit reverted, tree clean).

Rerun trigger and recorded-output rule. Stage 6 model-facing inputs: `arch-create-wireframe` prose and session-read scripts, the `arch-template-build-batch` SKILL, the case `ia/`, `evidence/`, business folder and Buffalo `inputs/`. Recording: `wireframes/<case>/`. Consumers that replay it: ia-spine stages 6, 8 and 9, and `page-identity.test.ts`. Stage 7 model-facing inputs: `test-audit-technical-seo` planning prose and the recorded stage 6 wireframes. Recording: `seo-planning/<case>/`. Consumers: stage 7 `[seo-*]` and stage 8 carry. A fresh paid run is needed only when O1.2 or O1.3 goes red (lifecycle grant rule).

Conditions checked against criterion 1:

- K1. Stage 6 stays fresh: recorded on the final prose. Decision D8. Case: `fresh-stage6`. Red at planning on the base recordings (recordings older than the place-pages prose): `STALE stage6 buffalo 2b545dc6…`, `STALE stage6 national e42d2fe4…`, `STALE stage6 ecommerce e42d2fe4…`, exit 1, `implementation/check-fresh-stage6-1795522763129-1900977.log`.
- K2. Stage 7 runs on the re-recorded stage 6. Decision D8. Case: `fresh-stage7`. Red at planning: `STALE stage7 buffalo f3a73d7d…`, `national 6b3bf54a…`, `ecommerce 600d090b…`, exit 1, `implementation/check-fresh-stage7-1795522763255-1901116.log`.
- K3. Recorded from the committed tree. Traced reason it cannot break: both drivers build the consumer with `createReplayConsumer` and no `allowDirtySource` (`capture-wireframes.ts:453`, `capture-seo-planning.ts:220`). The consumer refuses a dirty tree (`satellite-replay-consumer.ts:188`, tested at `satellite-replay-consumer.test.ts:168`) and records `source_revision` = HEAD.
- K4. One real run per case, not stitched. Traced reason: a green run removes the case folder and copies the whole run in (`capture-wireframes.ts:466-468`, `capture-seo-planning.ts:227`). A failed run writes nothing into the fixture.
- K5. Never hand-patched. No mechanical observation tells script bytes from hand bytes after a commit, so the case is O1.6, a reviewer read. Nothing to show red.

### C2. Model choice: claims hosted only with a record (reviewing seat reads)

Model-choice reading, recorded under standing-design's model-choice line. "Names at least one claim topic waived" is the reviewer naming a case or listing the check unproven. It is not a count gate. No test, case or deliberate break holds what the model chose or wrote.

Run: the six recordings of U2 and U3. The reviewing seat reads, per case:
- Cards: `.claude/hooks/tests/fixtures/ia-spine/wireframes/<case>/run/deliverables/architecture/evidence/<case>/cards/*.yaml`
- Sidecars: `.../run/deliverables/architecture/wireframes/<case>/_section-source-map/*.yaml` (`topics`, `resolution_brief`, `omission_waivers`)
- Page briefs: `.../wireframes/<case>/wireframes/briefs/**/*.yaml`. Section text comes from the sidecar only (page-briefs-take-the-stem-brief).
- Finalize log: `wireframes/<case>/log.md`, `# arch-create-wireframe finalize` `## Decisions`. Buffalo also has `first/` and the finalize rerun.
- Records: `.claude/hooks/tests/fixtures/ia-spine/<case>/business/**` (minus `voc/`, `brand/`). Buffalo uses `wireframes/buffalo/inputs/gbp-profiles.yaml` over `facts/gbp-profiles.yaml`.

Record function checks (the waiver is a product artifact). All covered by existing checks, so no new case:
- Exists: every card topic is hosted or waived. `verify-section-traceability.ts:190` runs in every replay (`expectReplayPasses`, `ia-spine.test.ts:4507-4509`).
- Keys: strict sidecar keys (`[wr-c12]`, `wireframe.test.ts:170`).
- States: `source_tier` is `oneOf(SOURCE_KINDS)` (`wireframe.ts:211`).
- Reason not blank: `reason: text` (`wireframe.ts:213`) is one tier-independent field, and `[wf-p4]` (`ia-spine.test.ts:5071`) shows assembly and the gate refusing a blank reason.
- The log `## Decisions` entry is prose the reviewer reads. A parser for it would be a new gate the design excludes (lesson `:194`).

Unproven, stated by the reviewer:
- A claim the model fails to recognise.
- A record that lists a claim as unverified or conflicting (no fixture holds one).
- The pool-stems record check itself, if no claim topic is waived for a record gap across the three cases.

### C3. Rule homes (reviewing seat reads)

The reviewer reads the four files against D1 to D7. Supporting command (no home of the old rule remains):

```bash
akrogon run-check --name no-first-sentence -- sh -c '! grep -rn -i -E "first[- ]sentence" .claude/skills/arch-create-wireframe'
```

Red at planning, six hits (`kit/contracts.md:122`, `section-skeleton.md:38`, `pool-stems.md:64`, `topic-card.md:34,51,70`), exit 1, `implementation/check-no-first-sentence-1795522852429-1920864.log`. Size: seconds. Rerun trigger: any edit under `arch-create-wireframe/`.

## Criterion tests

No new test file. C1 is proven by the six recorder runs, the existing ia-spine suite and the two freshness commands. C2 is a model choice, and its record is covered by existing checks. C3 is a reviewer read with a grep. So there is no test commit before product code. U4 edits only the existing assertions D9 names, and only after the recordings land.

## Credentials

The design names no variable. `akrogon status claims-need-a-record` prints no `Missing:` line. The paid runs use the host claude CLI login (grant 0, holder host). No blocker.

## Risks

- R1. Buffalo stage 6 round 2 (reconcile, rewrite, sync, finalize rerun) has not run at base. Only ecommerce stage 6 and national stage 7 did (lesson `:277`). D8 runs ecommerce first. A red Buffalo case takes a free reproduction on its kept workspace before any paid rerun.
- R2. The model may host a claim the records lack. That is a C2 finding for the reviewer, and the case is re-recorded within the grant. No script gate.

## Implementation notes

### 2026-11-24 (A, implement)

- Refreshed onto main `5351fc6f3f` before U1. Main's changes touch only stage 2 phrases, which neither capture driver reads, so plan D8 to D11 stand.
- U4 needed no edit: the replay suite passed on the new recordings (184 pass). D9's follow-up branches did not trigger.
- The first Buffalo stage 6 run was cut off when the A session ended. It was cleared per the run-recovery rule (`implementation/cleared-d4ef294f-3786-4e24-b099-78faff87ccb7.md`) and rerun green. The cut-off was not a product red.

### 2026-11-24 (A, check.fix round 1)

Handed to A in `review-B.md` `## 2026-11-24 check.repair`: A/F1, B/F1, B/F2 (C2 recorded choices) and B/F3 (C1 scratch scope). Each is a model-facing instruction change plus a re-record. No decision, criterion or test changes.
- A/F1. pool-stems item 2 names which sub-points are claims (a step, visit, term or schedule stated as this business's own practice) and says a guarding `resolution_brief` does not save the topic. topic-card step 3 widens the claim list and keeps process, FAQ and property sub-points general.
- B/F1. pool-stems item 2: a record backs a claim only as it states it, the same fact about the same party.
- B/F2. pool-stems Step 2: read each record whole, in parts when long. A file list, heading list or excerpt is not a read, and the log cites only records read.
- B/F3. pool-stems §Paths: helper and backup files go under `.temp/wireframe-finalize/` in the project, never `/tmp`. The project is the capture consumer under the evidence root, inside grant 0.
- Re-record: the prose change stales `fresh-stage6` for all three cases, so all six recordings are redone under grant 0 in the plan's order (D8). Proof adds a read of each new transcript for writes outside the evidence root (`grep -n '/tmp/'` over `wireframes/<case>/session/**/transcript-child.jsonl`, each hit judged).
- Correction, same day: the first round-1 Buffalo re-record (`check-wf-rec-buffalo-1795531082487-560099.log`, from `8acd1a38e3`) had clean finalize transcripts, but its prep session wrote `/tmp/cp-out.txt` (`session/01-prep/transcript-child.jsonl:49`). The scratch rule moves from pool-stems §Paths to `SKILL.md` "Execute The Route", which every phase loads. That recording is discarded uncommitted as stale, and all three stage 6 cases are re-recorded again.
- Correction 2: the second round-1 Buffalo re-record (`check-wf-rec-buffalo-1795533711803-896720.log`, from `44e47fc472`) wrote nothing outside the consumer, kept no follow-up, re-treatment or guarantee sub-point and opened all three offices' geo-areas. But it hosted `Licensed and insured technicians` again on the operator records, with "The section brief limits the claim to the operator" (`log.md:453`). pool-stems item 2 now says an operator licence or insurance backs no staff claim, and that the topic text and sub-points reach the writer as written, so a narrowing `resolution_brief` saves neither. That recording is discarded uncommitted as stale, and all three stage 6 cases are re-recorded again.
- D8 refinement for this re-record round: stage 6 runs `buffalo` first, then `ecommerce`, `national`, because the only open harm is in Buffalo and a red Buffalo then costs no other rerun. Each case is still committed alone before the next run, every case is recorded on the same final prose `1d288e3a1f`, and stage 7 still follows all three.
- Correction 3, same day: the first stage 7 ecommerce re-record (`check-seo-rec-ecommerce-1795537270153-1746281.log`, exit 0) wrote `/tmp/seo-plan-build/` and `/tmp/lf-check.ts`, outside grant 0's write bound, as the base and implement-pass stage 7 recordings also did. This is B/F3's harm in stage 7. `test-audit-technical-seo/SKILL.md` §Prohibited Operations now sends any helper script, backup copy or saved output to `.temp/seo/` in the project. The output was discarded uncommitted. The change stales stage 7 only, so all three stage 7 cases are recorded on it, and the stage 6 recordings stay.

### 2026-11-24 (A, check.fix round 2)

Handed by B (`review-B.md` "check.repair after check.fix round 1"): B/F2 remainder and B/F4. Neither changes a locked decision.

- Corrected rule, B/F2 (repeated skipped input). Refines D1 and the round 1 whole-read sentence. Every finalize pass, a rerun included, reads each record whole. A long record is read in consecutive parts from its first line to its last, each part starting where the last ended. A preview, a search, a filtered listing or a prior log's summary is not a read. Home: `pool-stems.md` Step 2.
- Corrected rule, B/F4 (claim in a section brief). Refines D3. Item 6's record condition takes item 2's record rule: the same fact about the same party, no wider. A brief naming the property types served, the staff or any term needs a record stating it. The validation checklist covers `resolution_brief` text as well as topics.
- Executable check for B/F2: `implementation/check-record-reads.ts`, a proof aid kept in the leaf folder, not on the branch and not a product gate. For each finalize transcript, every non-blank line of every record under the case's business folder (except `voc/` and `brand/`) must appear in that pass's tool results. Command: `akrogon run-check --name record-reads-<case> -- bun <leaf>/implementation/check-record-reads.ts --business .claude/hooks/tests/fixtures/ia-spine/<case>/business .claude/hooks/tests/fixtures/ia-spine/wireframes/<case>/session/*finalize*/transcript-child.jsonl`. Red on the current Buffalo recording: `facts/local.md` 2613/3990 (04-finalize) and 68/3990 (06-finalize-rerun), every other record READ. National 8 and ecommerce 9 records READ in every pass.
- B/F4 has no executable check, because it is a model choice (standing-design). The reviewing seat reads it on the re-recorded Buffalo home sidecar and briefs.
- Re-record: the prose change stales all three stage 6 cases (K1) and so stage 7 (K2). D8 order with Buffalo first, as in round 1.
- Red, same day: stage 6 national on `8489560599` (`check-wf-rec-national-1795541316832-2678944.log`, exit 1). The card worker wrote `efdf678f64b2eff` for digest page `efdfd678f64b2eff` in all 17 heading ids, and `count-topics.ts` refused it (`TOPIC_MAP_INVALID`). This is the same class as the round 1 Buffalo red (`cb8fe8062c197344` written as `cb8f8062c197344`). Free reproduction: exit 1 on the recorded card, exit 0 with only the id corrected. The product's refusal is correct. No per-unit card reference check exists, and adding one is outside this leaf's owned surfaces and against "no new gate". Next launch is a live-only diagnostic with one named observation: whether the slip repeats on the same unit input (`united-states--payroll-services-for-small-business`, green in four earlier national runs). A repeat means the slip is tied to that input and ends paid launches of this operation under the operator-blocker stop. A green run is the national recording.

- 2026-11-24 (B, merge conflict repair). C1 and K1 compare stage 6 with its own inputs. Use the corrected K1 command in `review-B.md` §K1 corrected proof command after main added `buffalo/office-coordinates.yaml`, a file staged only by the stage 7 driver. Old command red on Buffalo, corrected command green on all three, and the same corrected command red on all three with a temporary change to pool-stems. C1 and K2 require the three stage 7 captures on the combined schema instructions and wireframes.
