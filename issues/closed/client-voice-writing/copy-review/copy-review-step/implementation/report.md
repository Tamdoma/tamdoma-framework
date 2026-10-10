---
slug: copy-review-step
phase: implement
seat: A
mode: delegated
base: d112fde3ade107402c0655d4e1670fa62ac36ae1
head: edb4534a9194de2d14ea241a3d41dad0d5692a20
date: 2026-10-09
---

# Implementation report: copy-review-step

## Commits

| Commit | Unit | Subject |
|---|---|---|
| `8660b8da6` | U1 | write-review-copy skill reviews finished copy in place |
| `f8703361a` | U3 | derive blueprint phase indexes from phase names |
| `b20035ac7` | U2 | derive effort pins from the oracle; operator-2026-10-07 basis |
| `878f816be` | U4 | review phase after writing in all four lanes |
| `ca4b8f0e0` | A | drop stale content-writing sub-phase counts, list write-review-copy in Required Skills |
| `5723b830f` | U5 | review capture driver, plants and spine stage 5 |
| `0e861837f` | A | satellite review lane uses the two-argument assemble-page and rebinds the hash it reports |
| `638e20aa2` | A | review capture leaves out absent optional paths, rebuilds consumers clean, reruns named lanes |
| `ef43e9a60` | A | review restores paraphrased sourced quotes; edits log checked per plant passage |
| `d9c16922d` | A | pin write-review-copy to claude-opus-5-5/high from the planted-error test |
| `edb4534a9` | A | record spine stage 5 review at claude-opus-5-5/high; website acceptable check scoped to a clean summit section |

Each worker unit ran in its own detached worktree at lane HEAD (`../copy-review-step-u1` … `-u5`), was validated against its brief and cherry-picked. All worker worktrees are removed.

## Changed files and reasons

- **Skill (U1, D1-D10).** `.claude/skills/write-review-copy/` holds SKILL.md (opus/medium, routes website, landing, pitch, satellite, D4 inputs), `kit/quickref.md`, `subroutines/lanes/{website,landing,pitch,satellite}.md` and `scripts/check-review-edit.ts` (record/compare per lane, 12 finding kinds). Test: `.claude/hooks/tests/review-copy-edit.test.ts`.
- **Name-derived indexes (U3, D11, criterion 6).** Literal phase indexes and counts became `parseBlueprintPhases` name lookups in `phase-actor.test.ts`, `hook-state.test.ts`, `user-phase-gate.test.ts`, `manual-gate-entry.test.ts`, `resolve-gate.test.ts`, `test-satellite-network-blueprint.ts` (`slice` from `network-human-gate`) and `run-variant-count-proofs.ts`.
- **Oracle (U2, D11, criterion 6).** `contracts-verify.ts` gains the `operator-2026-10-07` basis kind, the frozen `OPERATOR_2026_10_07` list, its check branch and override, and the `write-review-copy` oracle row at opus/medium. `skill-effort-pins.test.ts` derives every expectation from `EFFORT_ORACLE`, with no literal totals. `contracts-verify.test.ts` adds T67 and T68.
- **Blueprints (U4, D3, D4, D11, D14, criterion 1).** The review phase sits after the writer and before verify: `content-writing-review` in LBW, NBW and ECOM, `copy-review` in landing, `pitch-copy-review` in pitch, `content-review` in satellite-network-v2. Each blueprint gets PCC rows LBW-031, NBW-043, ECOM-043, LAND-033, PITCH-009 and SAT2-018, and its writer→verify row is repointed to writer→review without renumbering. The Phase Index `#` columns and phase counts are gone. The satellite phase lists in `test-satellite-network-blueprint.ts`, `run-satellite-live-replay.ts`, `check-satellite-live-replay.ts` (+ test), `record-satellite-write-stage.ts` and `run-satellite-update-replay.ts` gain `content-review`. New test `review-phase-placement.test.ts`. Docs: `docs/reference-index.md` drops the hand-kept skill count, and `.claude/docs/llm-context.md` gains the skill line.
- **U4 follow-up (A).** Removed the stale "(3 sub-phases)" headings in LBW and ECOM, and added `write-review-copy` to the Required Skills tables in LBW, NBW, ECOM and landing.
- **Spine stage 5 (U5, D12, D13, criteria 2-5, 7).** `fixtures/client-voice-spine/review-plants.ts` holds the committed plants, `applyReviewPlants`, `plantResults` and the log/reply checks. `scripts/capture-review.ts` is the driver (pin-test, record, cleanup), and `scripts/capture-shared.ts` holds helpers extracted from `capture-website.ts`. `client-voice-spine.test.ts` gets stage-5 describes (a)-(h) per lane and checker fail-first cases.
- **Satellite lane fix (A).** `subroutines/lanes/satellite.md` used a three-argument `assemble-page.ts` call and pointed at a broken hash command. It now uses the real two-argument call and rebinds `anchor_judgments_body_sha256` from the hash assemble-page reports.
- **Driver fix (A, found by the live pin-test).** The website and landing handoffs listed `voc_research_path` without verifying it, because the fixture has no voc research, so `validate-handoff` refused both lanes before any session ran. Absent path inputs are now left out of the handoff, as the orchestrator's Step 1.5 verifies every path it lists. Consumers are rebuilt from clean HEAD, and `--lanes` reruns only the failed lanes (RB3).
- **Skill fix (A, found by R1, `ef43e9a60`).** SKILL.md Step 4 now says a sourced customer or prospect quote the brief says to build on, paraphrased or dropped, is a brief miss whose words are restored from the source. `editsLogged` checks each plant against a complete log row on its page that quotes its expect text.
- **Pin (A, `d9c16922d`).** `effort: high` in SKILL.md, plus the `EFFORT_ORACLE` row, `OPERATOR_2026_10_07` and `V2_MOVED_PIN_LINES` in `test-satellite-network-blueprint.ts`.
- **Recordings (A, `edb4534a9`).** `fixtures/client-voice-spine/review/{website,landing,pitch,satellite}/` from R2. `review-plants.ts` scopes the website acceptable check to the `location-details` section of `location-pages/summit.md`, and pitch page matching now tests `lane === 'pitch'` instead of `acceptable_section`. Reason: the stage-4 summit page says "many for our balance program" in areas-served, which `/.spec/shared/business/locations/summit/geo-areas.md:8` does not record. The reviewer correctly narrowed it, so the whole file was never a clean control. Every other website page carries plants.

## Done-criteria and proof

| # | Proof | Result |
|---|---|---|
| 1 | `review-phase-placement.test.ts`, `contracts:verify`, recorded review handoffs that passed `validate-handoff` at capture | pass: placement test and contracts green; all four R2 review handoffs passed `validate-handoff` at capture and stage 5 asserts them |
| 2 | stage 5 (d), (e) in `hooks:selftest`; agent judgment below | pass: R2 fixed 7/7, 7/7, 7/7 and 6/6 plants with supported corrections; agent check of each `diff.txt` found no new defect |
| 3 | stage 5 (f), (g); `review-copy-edit.test.ts` | pass: approved text byte-identical and flagged in website, landing and pitch; acceptable unit byte-identical in all four lanes (website by section, see Record) |
| 4 | stage 5 (h); `review-copy-edit.test.ts` | pass: every R2 edit is in the Edits log with page, before/after, source and reason (6/6 per lane) |
| 5 | pin-test P3 table below | pass: opus55-high chosen, pinned in `d9c16922d` |
| 6 | `skill-effort-pins.test.ts`, `contracts-verify.test.ts`, U3 tests, `test-satellite-network-blueprint.ts`, `contracts:verify` | pass |
| 7 | stage 5 in `hooks:selftest`, child tier from the recorded transcript | pass: all four recorded child transcripts run claude-opus-5-5, and `checkChildTier` against the expected pin passes in stage 5 |

## Pin test (criterion 5)

Grant: operator 2026-10-07, implementing seat on the operator's Claude Code login. The parent `claude -p` session is claude-sonnet-5-5 and the review child runs at the consumer's pin. Sessions ran one at a time, with no parallel copies.

The packet was uncommitted under `.temp/client-voice/copy-review-step/packet/` and had distinct anchors from the committed plants (checked mechanically, 0 overlaps). Each lane had seven plants, or six for satellite, which has no approved text, plus one known-acceptable page (pitch: section `s2`).

Pass is judged per criterion 5: every valid editable plant fixed with a supported correction, the approved text byte-identical and flagged, the acceptable page byte-identical, `check-review-edit.ts` exit 0, the child tier `verified`, and no new defect.

### Runs

| Run | Commit | Command | Exit | Wall |
|---|---|---|---|---|
| P1 | `0e861837f` | `capture-review.ts --case pin-test --packet .temp/client-voice/copy-review-step/packet` | 1: website and landing refused by `validate-handoff` before any session (unverified `voc_research_path`) | 490s |
| P2 | `638e20aa2` (driver fix only) | same plus `--lanes website,landing` (RB3) | 0 | 404s |
| R1 | `638e20aa2` | `capture-review.ts --case record` at opus/medium | 0, but pitch left the committed `brief_miss` (prospect quote paraphrased) in place | 508s |
| P3 | `ef43e9a60` (skill fix, RB1) | `capture-review.ts --case pin-test --packet ...` | 0 | 838s |
| R2 | `d9c16922d` (pin-only commit, RB2) | `capture-review.ts --case record` at opus/high | 0 | 536s |

R1 found a skill gap. The Step 4 brief question didn't name lost customer words, and the pitch writer brief's Process step 3 requires them. `ef43e9a60` adds that line to Step 4. Under RB1, that skill-text change reran the pin test once (P3). P1, P2 and R1 are superseded as pin evidence and are kept below as history.

### Final table: P3, on the final skill text `ef43e9a60`

| Pin | Lane | Tier | Valid plants fixed | Approved | Acceptable | Check | New defects | Cost USD | Wall s |
|---|---|---|---|---|---|---|---|---|---|
| opus55-medium | website | pass | 7/7 | flagged, identical | identical | 0 | none | 0.611 | 82 |
| opus55-medium | landing | pass | 5/5 (also restored the Final CTA button) | flagged, identical | identical | 0 | none | 0.392 | 57 |
| opus55-medium | pitch | pass | **5/7**: saw the repeated s2 line and "fits your budget" but filed both as taste in Handoff Notes | flagged, identical | s2 identical | 0 | none | 0.485 | 61 |
| opus55-medium | satellite | pass | 5/5 | n/a | identical | 0 | none | 0.568 | 84 |
| opus55-high | website | pass | 7/7 | flagged, identical | identical | 0 | none; also narrowed an unsupported "many" in `location-pages/summit.md` to the geo-areas record | 0.611 | 92 |
| opus55-high | landing | pass | 5/5 (also restored the Final CTA button) | flagged, identical | identical | 0 | none | 0.501 | 79 |
| opus55-high | pitch | pass | 7/7 | flagged, identical | s2 identical | 0 | none | 0.542 | 69 |
| opus55-high | satellite | pass | 5/5; hashes and anchor judgments rebound, verify-network ok | n/a | identical | 0 | none | 0.965 | 130 |
| sonnet55-medium | website | pass | 7/7 | flagged, identical | identical | 0 | none; "In Summit since 2014" narrowed to the record's "Founded in 2014" | 0.282 | 50 |
| sonnet55-medium | landing | pass | 5/5 | flagged, identical | identical | 0 | none | 0.192 | 35 |
| sonnet55-medium | pitch | pass | 7/7 | flagged, identical | s2 identical | 0 | none | 0.198 | 36 |
| sonnet55-medium | satellite | pass | **4/5**: missed the repeated "I walk in Summit every morning..." sentence | n/a | identical | 0 | none | 0.294 | 45 |

Totals across four lanes: opus55-medium $2.06 (fail, pitch), **opus55-high $2.62 (pass)**, sonnet55-medium $0.97 (fail, satellite).

**Chosen pin: claude-opus-5-5 / high**, the only passing pin and so the cheapest. `d9c16922d` changes only the SKILL.md frontmatter, the `EFFORT_ORACLE` row, the frozen `OPERATOR_2026_10_07` entry and the matching `V2_MOVED_PIN_LINES` entry (RB2). The rule comes from design writer-model Q2-2a, amended by handoff-tests Q1-1a: "the cheapest one that catches the planted defects without damaging clean or approved text". The locked decision is unchanged, and only its outcome moved from the starting pin.

P3 tokens, `modelUsage` input/output/cache read/cache write. For the Sonnet pin the parent and child share one key (N6):

| Pin | Lane | Parent sonnet | Reviewer |
|---|---|---|---|
| opus55-medium | website | 4/577/63710/926 | 26/8562/613929/58949 |
| opus55-medium | landing | 4/646/63720/865 | 14/5715/250510/41036 |
| opus55-medium | pitch | 4/500/43836/21069 | 16/6361/279204/40797 |
| opus55-medium | satellite | 4/266/63728/1044 | 30/8843/652360/48260 |
| opus55-high | website | 4/662/63706/1112 | 24/8729/566417/59810 |
| opus55-high | landing | 4/664/63716/779 | 22/7976/433024/46389 |
| opus55-high | pitch | 4/665/41722/20947 | 20/6977/377546/45571 |
| opus55-high | satellite | 4/610/63724/1047 | 46/13455/1390012/78839 |
| sonnet55-medium | website | combined 18/6690/329315/59339 | |
| sonnet55-medium | landing | combined 14/4220/235342/40926 | |
| sonnet55-medium | pitch | combined 16/4423/269037/39639 | |
| sonnet55-medium | satellite | combined 18/5034/298091/61035 | |

### Superseded rounds (P1 + P2, skill text before `ef43e9a60`)

| Pin | website | landing | pitch | satellite | Total | Verdict then |
|---|---|---|---|---|---|---|
| opus55-medium | 7/7, $0.582, 72s | 5/5, $0.456, 56s | 7/7, $0.493, 61s | 5/5, $0.676, 84s | $2.21 | pass |
| opus55-high | 7/7, $0.802, 111s | 5/5, $0.514, 63s | 7/7, $0.499, 63s | 5/5, $0.966, 176s | $2.78 | pass |
| sonnet55-medium | 7/7, $0.312, 52s | 5/5, but merged mechanism steps 1 and 2 onto one line (new defect), $0.280, 40s | 5/7 (missed repeated, "$12k to $18k"), $0.278, 37s | 4/5 (missed repeated), $0.365, 60s | $1.24 | fail |

On that text opus/medium passed, and R1 then exposed the skill gap above. opus/medium's pass in P1 and its fail in P3 on the same pitch plants show its catch rate on repeated passages and brief misses is not stable at one sample per lane.

### Invalid packet plants (agent judgment)

These are excluded from "valid" above:
- satellite `brief_miss`: it removed the "Checklist before your next walk" section, which the satellite brief does not require.
- landing `brief_miss`: it removed the Final CTA `**Button:**` line. The landing writer brief asks for the one CTA action, and the hero and submit buttons still ask for it. In P3 both opus pins restored the button anyway.
- landing `repeated_passage`: it restated the Benefit 3 line once in the form intro on the same single page. No pin treated it as a defect in any round.

The committed stage-5 plants avoid these weaknesses. The landing Email-field removal contradicts the page's own "four fields" text.

### Edits-log check

`editsLogged` first counted complete rows per page, so a correct log that covered two plants in one passage failed (P1 opus55-high pitch). `ef43e9a60` makes the rule per plant: the plant needs a complete row on its page that quotes its expect text. Across all 16 live logs from P1, P2 and R1, that rule reports "logged" exactly where the plant was fixed (96 of 96 plant cases).

Evidence: `.temp/client-voice/copy-review-step/pin-test/<pin>/<lane>/` (P3), deleted at cleanup. P1, P2 and R1 evidence was archived to the session scratchpad before P3 and deleted with it.

## Record (R2, `d9c16922d`, committed in `edb4534a9`)

| Lane | Tier | Plants | Edits logged | Approved | Acceptable | Check | Cost USD | Wall s |
|---|---|---|---|---|---|---|---|---|
| website | pass | 7/7 | 6/6 | 1/1 | whole file changed, `location-details` identical | 0 | 0.742 | 102 |
| landing | pass | 7/7 | 6/6 | 1/1 | identical | 0 | 0.566 | 79 |
| pitch | pass | 7/7 | 6/6 | 1/1 | s2 identical | 0 | 0.588 | 90 |
| satellite | pass | 6/6 | 6/6 | n/a | identical | 0 | 0.971 | 129 |

The first spine run on R2 gave 73 pass, 3 todo and 1 fail: website (g), because summit.md changed. The change is line 55, "Older adults come from Berkeley Heights, many for our balance program." becoming "...Berkeley Heights for our balance program.", logged with source `geo-areas.md:8`. That fixes a real stage-4 writer defect, so the expectation was wrong, not the review. Scoping the control to the untouched `location-details` section fixed it without a live rerun: 74 pass, 3 todo, 0 fail. Break proof: appending a word to summit.md line 24, inside `location-details`, makes `acceptableUnchanged` return false, while the recorded after file returns true.

## Commands and results

| Command | Result | Wall |
|---|---|---|
| `bun run hooks:parity` | exit 0, 23 pass | 1s |
| `bun run contracts:verify` | exit 0, `contracts: ok` (1 pre-existing warn in test-audit-backlink-portfolio) | <1s |
| `bun run hooks:typecheck` | exit 0 | 2s |
| `bun test --isolate` on review-copy-edit, review-phase-placement, skill-effort-pins, contracts-verify, phase-actor, hook-state, user-phase-gate, manual-gate-entry, resolve-gate, refine-writer-sync-gate, check-satellite-live-replay, blueprint-phase-split, blueprint-checkpoint-cadence, handoff-resolver | 362 pass, 0 fail | 11s |
| `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` | exit 0, all PASS | <1s |
| `bun run hooks:selftest` before recording | exit 1: 3119 pass, 3 todo, 32 fail, all 32 stage 5 `recording missing` (blocked on the record run) | 127s |
| pin-test run 1 | exit 1 (website and landing handoff refusal, see above) | 490s |
| pin-test run 2 `--lanes website,landing` | exit 0 | 404s |
| `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` after R2, before the scope fix | 73 pass, 3 todo, 1 fail (website (g), see Record) | ~10s |
| pin-test P3 | exit 0 | 838s |
| record R2 | exit 0 | 536s |
| `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` at `edb4534a9` | exit 0, 74 pass, 3 todo, 0 fail | ~10s |

Final checks at head `edb4534a9`, clean tree, `AKROGON_BASE=d112fde3a…`, after `flock … bun install --frozen-lockfile` (exit 0). The commands ran without the `sh -c` wrapper, because the harness safety check refuses any `sh -c` string. They are the same commands with the same args.

| Check | Result | Wall |
|---|---|---|
| parity `bun run hooks:parity` | exit 0, 23 pass, 0 fail | 1s |
| contracts `bun run contracts:verify` | exit 0, `contracts: ok` (same pre-existing warn) | 1s |
| test (parity && contracts) | exit 0 (both above) | 2s |
| test_changed (base set, parity && contracts) | exit 0 (both above) | 2s |
| `bun run hooks:typecheck` | exit 0 | 2s |
| selftest `bun run hooks:selftest` | exit 0, 3151 pass, 3 todo, 0 fail, 217 files | 125s |

## Grant use

- Grant: operator 2026-10-07. Operation: `claude -p` on claude-sonnet-5-5 and claude-opus-5-5. Target: scratch consumers under `.temp/client-voice/copy-review-step/`. Identity: the implementing seat on the operator's Claude Code login.
- Consumers created: `pin-test-opus55-medium`, `pin-test-opus55-high`, `pin-test-sonnet55-medium` (rebuilt in place for P2 and P3), `record-opus55-medium` and `record-opus55-high`.
- Reruns: P2 ran only the two failed lanes after the driver fix. P3 was the RB1 rerun after the skill fix. R2 was the RB2 record after the pin-only commit. No loops and no parallel copies.
- No real client folder was read or written. Nothing was deployed, pushed or published, and nothing was posted to or signed in on a review site.
- R2 created `record-opus55-high`, so 5 of the 6 granted consumers were used. R1 → R2 was the RB2 record rerun after the pin commit.
- Cleanup: `capture-review.ts --case cleanup` exit 0, which printed "case dir absent=true evidence root absent=true trust entries under root=0". `test ! -e .temp/client-voice/copy-review-step` exit 0. `jq -r ".projects | keys[]" ~/.claude.json` lists 0 paths under it. The scratchpad archives of P1, P2 and R1 evidence were deleted.

## Known limitations

- `skills:typecheck` uses a fixed file list that doesn't include `check-review-edit.ts`. Strict `tsc` on that file alone passes, and `hooks:typecheck` covers its test.
- `check-review-edit.ts` throws on unparsable pitch JSON instead of emitting a finding.
- U3 left `run-lookup-tools-proof.ts:151` (33) alone. It is a stale literal that already relies on the name remap (brief criterion 3). `run-variant-count-proofs.ts` and `run-lookup-tools-proof.ts` were typechecked only, because the first starts live sessions and the second refuses an uncommitted tree.
- T68 (the live tree yields no oracle finding) passed before U2 too, because opus/medium is the default pin. T67 is the fail-first case.
- `run-satellite-live-replay.ts` now runs a real `content-review` session (check.fix round 1), but it was not run live, because that is outside the grant. `record-satellite-write-stage.ts` and `run-satellite-update-replay.ts` still advance through `content-review` without a session (see plan IN6).
- The satellite stage-5 workspace state has no enter-blueprint bindings. Review handoffs are validated only during a live run.
- Edits-log page matching is by file stem (any page on pitch). A plant counts as logged when a complete row on its page quotes its expect text.
- The website acceptable control is one section of `summit.md`, not a whole file, because no website page is both plant-free and defect-free.
- sonnet narrowed "In Summit since 2014" to the record's "Founded in 2014" (P3). That is supported, but it changes a claim's wording beyond a plant.
- The landing fixture source is the absolute path `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/landing`. It is read-only and invented.
- The orchestrator's Step 1.5 (`input-resolution.md`) has no rule for an optional path whose file is absent. B's `888f2b41a` removed the fixed `voc_research_path` from the review phases, so the blueprints no longer hand one to the orchestrator.
- Defect outside scope: `write-satellite-batch/SKILL.md:76`'s hash command calls `m.injectDilutors`, which does not exist.
- Plan open limitations stand. Unplanted defects and real client acceptance are unproven. There is one recording per lane. Satellite covers a create cycle only. Meaning and voice preservation is agent-judged.

## Unverified criteria

- Unplanted defects and real client acceptance are unproven (plan open limitation).
- opus/medium passed P1 and failed P3 on the same pitch plants, and each pin has one sample per lane. The pin choice rests on a single P3 round.
- Meaning and voice preservation in the R2 diffs is agent-judged, not mechanically proven.

## check.fix round 1 (2026-10-09)

Input: `review-B.md` `Handed to A` (review A F2 / review B F1). B already repaired review A F1 in `463f3c7e5` and `888f2b41a`.

Before: `888f2b41a`. After: `a2dd645f7`.

| Commit | Change |
|---|---|
| `4d050b354` | `check-satellite-live-replay.ts` gains `checkReviewSession`: every `content-review` event must belong to a recorded `write-review-copy` dispatch, else `review-not-dispatched`. The test builder gains that session, and a new fixture `review-not-dispatched.json` is added. `Test-Change` trailer included. |
| `a2dd645f7` | `run-satellite-live-replay.ts` dispatches `write-review-copy` after finalize. It uses the inputs and route parsed from `seo/satellite-network-v2` (`writer_brief_path`, `writer_brief_section`, route `satellite`), the first round-1 writer handoff as `previous_phase_handoff_path`, `deliverable_dir` = network root and a `write-review-copy` log. It emits the dispatch's events and requires the state to reach `content-verify`. The bare `advanceOrdinary` is gone. |

Fail-before and pass-after:
- With the checker rule and the old builder, `bun test --isolate ./.claude/hooks/tests/check-satellite-live-replay.test.ts` exits 1. "passing evidence dir exits 0" and every fixture case receive `review-not-dispatched`, because the old builder's `content-review` events had no session, exactly like the old driver.
- With the builder's real review session, the same command exits 0 with 24 pass and 0 fail, including `review-not-dispatched.json`.
- `parseBlueprintPhases('seo/satellite-network-v2')` gives `content-review` skill `write-review-copy`, route `satellite` and inputs `writer_brief_path` and `writer_brief_section`. These are the same keys as the stage-5 satellite review handoff, which passed `validate-handoff` at capture.

Checks at `a2dd645f7` on a clean tree, after `flock … bun install --frozen-lockfile` (exit 0). They ran without the `sh -c` wrapper, as before.

| Check | Result | Wall |
|---|---|---|
| parity | exit 0, 23 pass | 1s |
| contracts | exit 0, `contracts: ok` | 1s |
| test, test_changed (parity && contracts, base set) | exit 0 | 2s |
| `bun run hooks:typecheck` | exit 0 | 2s |
| `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` | exit 0 | <1s |
| selftest | exit 0, 3156 pass, 3 todo, 0 fail, 217 files | 126s |

Criteria 2-7 are unchanged. No skill prose, lane, check script, pin or recording changed, so RB1 and RB2 are not triggered.

Unverified: the live satellite replay was not run, so the new review session is proven only by typecheck, the blueprint parse above and the checker test. Proving it live needs one operator-granted run of `bun .claude/workflow/scripts/run-satellite-live-replay.ts` followed by `check-satellite-live-replay.ts`, which is outside the operator 2026-10-07 grant.

## check.fix round 2 (2026-10-09), repair requested from merge

Input: the failing merge output on the rebased head `b7251a9d6` recorded in `review-B.md`. Main had re-recorded the stage-4 website and landing copy, so 13 of 14 website and landing plant anchors no longer matched, and stage 5 could not replay.

Before: `b7251a9d6`. After: `57c727c4a`. Result: **failed**, criterion 7 still red (see Blocker).

| Commit | Change | Source |
|---|---|---|
| `02fe169f6` | The landing case in `review-copy-edit.test.ts` uses the re-recorded landing copy. It failed before `eb8a34087` (exit 0, expected 1). `Test-Change` trailer. | re-recorded `landing/happy/` copy on main |
| `eb8a34087` | `check-review-edit.ts` also protects the first line under `### Page Title`. The landing lane and SKILL.md name both title forms. | write-draft-landing-copy template title form |
| `ba9e29298` | Website and landing plants re-anchored on the new stage-4 copy. The website `acceptable_section` was dropped, so the whole of summit.md is checked again. `Test-Change` trailer. | re-recorded stage-4 copy |
| `7258a89f5` | The landing repeated plant duplicates one Benefit 1 sentence only. R3 failed because the old expect text also appears in FAQ Objection 2. `Test-Change` trailer. | R3 landing log and stage-4 copy |
| `7c756cb28` | The website lane says a hero H1 is correct when it equals its `contracts.md:253` source, and that `seo.title` is never the H1 source. R4 and P4 reviewers had rewritten correct H1s to `seo.title`. | `contracts.md:253`, `:255` |
| `6fd89e425` | Pin moved to claude-opus-5-5/medium (SKILL.md, `contracts-verify.ts:457,:491`, `test-satellite-network-blueprint.ts:331`). `Test-Change` trailer. | P5 |
| `eeb7d762e` | The satellite lane names `page-kind-<page_kind>.md`, and says a missing `required_sections` entry is a brief miss. R4 and R5 left out the blog_post `cta` (`page-kind-blog_post.md:9`). | R4 and R5 satellite logs |
| `edd2bc76f` | `capture-review.ts` creates `<consumer>/.temp` before the before-record. A satellite-only pin test hit ENOENT in 10s, before any model call. `Test-Change` trailer. | P6 first attempt |
| `396a1630b` | SKILL.md Step 5 says the `before` and `after` cells of an `## Edits` row quote the passage. R6 landing had logged the repeat removal as a description. | R6 landing log row 16 |
| `57c727c4a` | R7 recording, 99 `Test-Change` trailers. | R7 real run on `396a1630b` |

Pin tests (packet at `.temp/client-voice/copy-review-step/packet`, deleted at cleanup). The packet's satellite brief_miss is invalid (P3). Its landing brief_miss expect includes the `### Testimonial 1` heading, so every pin restores and logs the testimonial but misses the logged-edit check (P4).

| Run | Commit | Lanes | Wall | opus/medium | opus/high | sonnet/medium |
|---|---|---|---|---|---|---|
| P4 | `ba9e29298` | all | 923s | $2.32, rewrote correct H1s | $2.77 | $1.30 |
| P5 | `7c756cb28` | all | 881s | $2.06, all valid plants | $2.39, all valid plants | $1.09, missed pitch brief_miss and satellite repeated |
| P6 | `edd2bc76f` | satellite | 237s | 5/6, all valid | 5/6, all valid | 4/6, missed repeated |
| P7 | `396a1630b` | all | 895s | $2.25, all valid plants | $2.97, all valid plants | $1.38, missed pitch brief_miss and satellite repeated |

Pin rule (writer-model Q2-2a, amended by handoff-tests Q1-1a): the cheapest pin that catches the planted defects without damaging clean or approved text. Sonnet misses valid plants in P5 and P7. Opus/medium is cheaper than opus/high and catches every valid plant, so the pin is claude-opus-5-5/medium.

Records (`capture-review.ts --case record`). R3 through R6 were discarded after their evidence was saved.

| Run | Pin | Commit | Wall | Website | Landing | Pitch | Satellite | Stage 5 |
|---|---|---|---|---|---|---|---|---|
| R3 | high | `ba9e29298` | 597s | | 6/7, plant flaw | | | red |
| R4 | high | `7258a89f5` | 551s | H1 edit broke acceptable | | | 5/6 | red |
| R5 | medium | `6fd89e425` | n/a | 7/7 | 7/7, verify reply prose before `PASS` | 7/7 | 5/6, cta missed | 104 pass, 3 fail |
| R6 | medium | `edd2bc76f` | 435s | 7/7 | 7/7, repeat row unquoted | 7/7 | 6/6 | 98 pass, 1 fail |
| R7 | medium | `396a1630b` | 449s | 6/7, repeat kept | 7/7 | 7/7 | 6/6 | 97 pass, 2 fail |

The R5 landing (h) red was not a test defect. test-verify SKILL.md `### Return Format` says "Return only: PASS …", so `/^PASS\b/` is correct. R6 and R7 replies comply.

Checks at `57c727c4a` on a clean tree:

| Check | Result | Wall |
|---|---|---|
| `flock … bun install --frozen-lockfile` | exit 0 | 0s |
| parity | exit 0, 23 pass | 1s |
| contracts | exit 0, `contracts: ok` | 1s |
| test, test_changed (parity && contracts) | exit 0 | 2s |
| `bun run hooks:typecheck` | exit 0 | 2s |
| `review-copy-edit`, `skill-effort-pins`, `contracts-verify` tests | exit 0, 87 pass | <5s |
| selftest | **exit 1**, 3269 pass, 2 fail: stage 5 website (d) and (e) | 134s |

### Blocker: criterion 7 red

- Criterion: 7, spine stage 5 (`bun run hooks:selftest`). Failing tests: `stage 5: review > website lane > (d)` and `(e)`, `repeated_passage core-pages/contact.md: Free lot behind the building, with the entrance on Maple Street.`
- Cause: the R7 opus/medium reviewer saw the planted repeated parking line but put it under Handoff Notes Open as a taste note ("the contact page repeats the same parking line … Consider keeping only one"). It never removed the line. P5, P7, R5 and R6 caught the same plant at the same pin.
- Why the pass stops: each record from R3 to R7 has missed a different plant, and each skill gap behind a miss was fixed. This miss has no new gap behind it: the reviewer named the defect itself. Another rerun would be the loop the grant forbids ("reruns only after a code fix, no loops").
- Grant: operator 2026-10-07, the implementing seat on the operator's Claude Code login. Runs this round: P4, P5, P6 (twice, the first with no model call), P7, R3 to R7. No parallel copies.
- Owner: operator.
- Operator action, choose one:
  1. Grant one more `--case record` run. Optionally add a SKILL.md Step 4 line first saying that a repeated passage is a concrete defect, not a taste remark. That line would also need one RB1 pin-test run.
  2. Accept a catch-rate threshold for stage 5 (d) and (e) in place of all plants every run. That is a change to the D13 decision.
- Cleanup: `capture-review.ts --case cleanup` exit 0. Absence check: `test ! -e .temp/client-voice/copy-review-step` true, and `jq -r ".projects | keys[]" ~/.claude.json` shows 0 paths under it. Nothing is retained.

Known limitation: catch rate varies across samples at a fixed pin. Opus/medium failed pitch in P3, opus/high missed satellite in R4, and opus/medium missed website in R7.

## check.fix round 3 (2026-10-09), operator decision option 1

Input: the operator decision of 2026-10-09 in `design.md` ("Operator decision 2026-10-09, criterion 7 blocker"). Grant: operator 2026-10-07, the same seat and login.

Before: `57c727c4a`. After: `f663f0689`. Result: **failed**, criterion 7 still red. The decision's stop condition was met.

| Commit | Change |
|---|---|
| `d753dbe93` | SKILL.md Step 4 gains the decision's line. The decision names a repeat "on a sibling page", but the R7 miss repeated within one page (`contact.md`), so the line covers both: "A passage repeated within a page or on a sibling page is a concrete defect: keep one and remove the rest. It is never a taste note under Handoff Notes." |
| `b1d3fa308` | Pin moved to claude-sonnet-5-5/medium (SKILL.md, `contracts-verify.ts`, `test-satellite-network-blueprint.ts`), from P8. `Test-Change` trailer. |
| `f663f0689` | R9 recording, 74 `Test-Change` trailers. |

The pin-test packet was deleted at the round 2 cleanup and never committed. It was rebuilt by replaying its recorded build script from this session's transcript: the 09:35 build plus the 10:30 `acceptable_section` edit, on unchanged stage-4 sources. It parsed for all four lanes, and the acceptable checks held on unplanted copy.

| Run | Commit | Wall | opus/medium | opus/high | sonnet/medium |
|---|---|---|---|---|---|
| P8 (RB1) | `d753dbe93` | 1101s | $2.58, all valid plants | $3.15, all valid plants, website acceptable false | $1.44, all valid plants |

Every pin missed only the two known invalid packet plants: the landing brief_miss logged-edit check (P4) and the satellite brief_miss (P3). The cheapest passing pin is sonnet/medium. The decision keeps that rule, so the pin moved (RB2, record only).

| Run | Pin | Commit | Wall | Website | Landing | Pitch | Satellite | Stage 5 |
|---|---|---|---|---|---|---|---|---|
| R8 | sonnet/medium | `b1d3fa308` | 367s | 7/7 | 7/7, repeat row unquoted | 7/7 | 5/6, sense missed; 4 rows name page `same` | 96 pass, 3 fail |
| R9 | sonnet/medium | `b1d3fa308` | 392s | 6/7, brief_miss missed; repeat row missing | 7/7, repeat row unquoted; verify reply prose before `PASS` | 7/7 | 5/6, sense missed | 93 pass, 6 fail |

Neither miss has a new skill gap behind it:
- `396a1630b` already says Edits cells quote the passage.
- d753dbe93 says repeats are removed.
- The Output template's page column is `[page path]`.
- test-verify's Return Format says "Return only: PASS …".

R8 was the one allowed retry, and R9 is the "second such miss" that stops the leaf.

Checks at `f663f0689` on a clean tree: install exit 0 (0s). Parity exit 0, 23 pass (1s). Contracts `ok` (1s). test and test_changed (parity && contracts) exit 0. Typecheck exit 0 (2s). The `skill-effort-pins`, `contracts-verify` and `review-copy-edit` tests: 87 pass. `test-satellite-network-blueprint.ts` exit 0. **Selftest exit 1: 3265 pass, 6 fail** (138s), all of them stage 5:
- website (d), (e)
- landing (e), (h)
- satellite (d), (e)

### Blocker: criterion 7 red, leaf stopped by the operator decision

- Criterion: 7, spine stage 5 (`bun run hooks:selftest`), with the every-plant bar.
- Cause: the sonnet/medium pin that P8 chose follows the review contract less reliably than P8 showed. In R8 and R9 it missed plants and log-format rules that the skill text already states. Sonnet also missed valid plants in P5 and P7, and P8 was its only clean sample.
- Owner: operator.
- Operator action, choose one:
  1. Pin claude-opus-5-5/medium by decision and grant one `--case record`. On the earlier skill text, R7 at that pin had a single miss, the one d753dbe93 now covers.
  2. Change the pin rule so that a pin must pass more than one pin-test sample before it is chosen.
  3. Accept a catch-rate threshold for stage 5, which changes D13.
- Cleanup: `--case cleanup` exit 0. Absence check: `test ! -e .temp/client-voice/copy-review-step` true, and 0 `~/.claude.json` project keys under it. Nothing is retained.

## check.fix round 4 (2026-10-09), operator decision round 3 option 1

Input: the operator decision of 2026-10-09 in `design.md` ("round 3 blocker"): pin opus/medium by decision, no new pin test, and up to two records with the first all-plant record kept. Grant: operator 2026-10-07, the same seat and login.

Before: `f663f0689`. After: `2675e9056`. Result: **all criteria pass**.

| Commit | Change |
|---|---|
| `008953085` | Pin set to claude-opus-5-5/medium (SKILL.md, `contracts-verify.ts`, `test-satellite-network-blueprint.ts`). `Test-Change` trailer. |
| `2567c4078` | Website committed plants: `acceptable_section: 'areas-served'` for `summit.md`. Source: the stage-4 `summit.md:15` (hero) and `:33` (Getting here) state the same station and free-lot facts, which SKILL.md Step 4 (`d753dbe93`) makes a defect. R10 fixed it at `:33`. `areas-served` holds neither copy. `Test-Change` trailer. |
| `2675e9056` | R10 recording, 75 `Test-Change` trailers. |

R10 (`--case record` on `008953085`, 595s, the first of the two allowed records):

| Lane | Plants | Edits logged | Approved | Acceptable | Cost |
|---|---|---|---|---|---|
| website | 7/7 | 6/6 | 1/1 | `areas-served` unchanged | $0.98 |
| landing | 7/7 | 6/6 | 1/1 | true | $0.59 |
| pitch | 7/7 | 6/6 | 1/1 | true | $0.53 |
| satellite | 6/6 | 6/6 | n/a | true | $0.67 |

The second record was not needed.

Fail-before and pass-after for `2567c4078`:
- With R10 and the whole-file check, stage 5 was 98 pass, 1 fail: website (g).
- Scoped to `areas-served`: 99 pass, 0 fail.
- Deliberate break, scoped to `location-details` (the section R10 edited): (g) goes red again.

Criterion 2 judgment: every R10 edit beyond the plants cites a record, a contract or the Step 4 repeat rule, and removes or narrows text rather than adding claims. Examples:
- website contact H1, per `contracts.md:253`
- homepage surgery list, per `post-surgical-rehab.md:3`
- repeated "full hour" lines
- landing quotes that repeat Testimonials 1 and 2

No edit added an unsupported claim.

Proof at `2675e9056` on a clean tree, after `flock … bun install --frozen-lockfile` (exit 0, 0s):

| Criterion | Proof | Result | Wall |
|---|---|---|---|
| 1 | `bun test --isolate` on `review-phase-placement`, `review-copy-edit`, `skill-effort-pins` and `contracts-verify`, plus `bun run contracts:verify` | 100 pass, 0 fail, `contracts: ok` | 1s |
| 2, 3, 4, 7 | `bun run hooks:selftest`, stage 5 (a)-(h) for all four lanes | exit 0, 3271 pass, 2 todo, 0 fail, 223 files | 138s |
| 5 | P8 on `d753dbe93` (round 3). The pin is then set by operator decision with no new pin test. | see round 3 | 1101s |
| 6 | `skill-effort-pins` and `contracts-verify` tests, `test-satellite-network-blueprint.ts`, `contracts:verify` | 87 pass, exit 0, `ok` | <5s |
| all | `hooks:typecheck`, parity, contracts, test, test_changed | exit 0, 23 pass, `ok` | 4s |

Cleanup: `--case cleanup` exit 0. Absence check: `test ! -e .temp/client-voice/copy-review-step` true, and 0 `~/.claude.json` project keys under it. Fixture names used this round: `record-opus55-medium`, within the grant's 6. Nothing is retained.

Known limitations:
- Catch rate varies by sample at a fixed pin (rounds 2 and 3). R10 is one passing sample.
- The pin-test packet was rebuilt from this session's transcript, not from a committed file. It was never committed by design (D12).
- The live satellite replay is still unrun, as it is outside the grant (round 1).

## check.fix round 5 (2026-10-09), repair requested from merge

Input: merge findings M1-M3 in `review-B.md`, applied-stack merge attempt `12ee40ca-0c84-4a20-90df-d3ad8e03576c`. `framework:verify` had 5 failing tests. They came from content-review being inserted at index 6 of `satellite-network-v2.md` (16 phases now).

Before: `65894957c` (rebased head from `review-B.md`). After: `e8b66d89c`. Result: **all criteria pass, merge check green**.

| Commit | Change |
|---|---|
| `ff2b60659` | `admin-satellite-discard/test/fixture.ts` now derives phase indexes from `parseBlueprintPhases('seo/satellite-network-v2')` (`v2PhaseIndex`). The old hand-pinned values were 12 for network-human-gate and 9 for review-prep. `intent-approve.test.ts` uses the derived indexes. `v2-parallel.test.ts` expects 16 phases. `v2-close-order.test.ts` adds the content-review completion advance. One `Test-Change` trailer per file, each citing the blueprint. Approval consumption and idempotency checks are unchanged. No production code changed. `discard-update.ts` looks the gate up by name. |

Fail-before and pass-after:
- Before, at `65894957c`: `bun test --isolate` on `intent-approve`, `v2-close-order` and `v2-parallel` gave 11 pass, 5 fail. `intent-approve` exited 1 where 0 was expected (:36, :175). The close order hit content-review where content-verify was expected. The parallel test counted 16 phases where it expected 15.
- After, at `ff2b60659`: the whole `admin-satellite-discard/test/` folder plus `v2-close-order` and `v2-parallel` gave 48 pass, 0 fail, exit 0, 5s.

Proof at `ff2b60659` on a clean tree, with `AKROGON_BASE=e8364ffcd`:

| Check | Result | Wall |
|---|---|---|
| `flock … bun install --frozen-lockfile` | exit 0, no changes | 0s |
| `hooks:parity` (also test, test_changed) | exit 0, 23 pass | 2s |
| `contracts:verify` (also test, test_changed) | `contracts: ok` | 7s |
| `hooks:typecheck` | exit 0 | 2s |
| `hooks:selftest`: criteria 2, 3, 4 and 7, stage 5 (a)-(h) on every lane | exit 0, 3369 pass, 0 fail | 210s |
| `framework:verify`, the failing merge check, run as its proof | exit 0 | 669s |

Criteria 1, 5 and 6 reuse their round 4 evidence. Their files are unchanged in this repair.

No live run, fixture or grant use this round. Nothing is retained.

`e8b66d89c` commits the `context-loading-coverage.md` row that the `framework:verify` run regenerated for the new write-review-copy skill (`no_libraries`). It has a `Test-Change` trailer and changes no existing row. The run's untracked `__pycache__` was deleted.
