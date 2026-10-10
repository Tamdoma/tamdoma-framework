# Implementation report: voc-research-step

- Base: `d112fde3ade107402c0655d4e1670fa62ac36ae1`
- Head: `297fe1c28acd1896bda291cbc64874d7aea59ba1` (branch `voc-research-step`)
- Mode: delegated, waves U1+U2 / U3+U4+U5 / U6a / live runs by A / U6b. Worker worktrees u1-u6b removed.
- Logs: `implementation/logs/` (copies of the run and final check logs).

## Commits

| SHA | Unit | What |
|---|---|---|
| f39289551 | U1 | `write-research-voc` skill, research file format in voc-mining.md, check script and CLI test, contracts-verify row, pin and skill counts removed |
| f5888d0de | U1 fix | draft goes under the declared `deliverable_dir`; skill closes the browser pages it opened |
| e4075f990 | U2 | tests read blueprint phase positions through `blueprintPhaseIndex/After/Count` |
| 2122d5470 | U3 | landing writer requires `voc_research_path`, halts `NO_CUSTOMER_WORDS`, inference removed, testimonials under `customers/` |
| 6c07b5eee | U4 | `info-gathering-research` phase in 4 blueprints, PCC rows, gate text, domain-routing, harvest-surfaces reuse, deps fields |
| feca2826a | U5 | website prep Step 0b, `source_paths` = voice sources + research, `no_customer_words_approval`, unit sweep |
| cabbe47fc | A | stale docs: write-batch:72, contracts.md unit-spec `voc` fields, journey-strategy-buildout extension anchor text |
| 83fd08ac8 | U6a | capture-research driver, empty-business fixture, website/landing driver cases, chaining, evidence root |
| a55c6709e | A | landing no-voc cases seed the recorded empty research file (IN5) |
| 08b34eb08 | A | research draft under `user/research/<project>/` (live C1 found the hook refusal) |
| cc0b0119e | live | C1 recordings build, reuse, refresh |
| 50babe689 | live | C2 recording empty |
| 13a59dd2c | live | C3 website and C4 landing re-recordings (126 Test-Change trailers) |
| 6031b8049 | U6b | spine stage 2 replays, stage 3 research entry, landing/website voice no-voc cases, research-voc-context test, coverage |
| 297fe1c28 | A | empty library targets for both research subroutines (verify-libraries) |

## Changed files and reasons

- `.claude/skills/write-research-voc/**` (new): the research skill, build/reuse/refresh decision by scope, one Write to `voc/research.md`, check script with coded errors. Criteria 2, 3, 7.
- `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`: research file format section. Criteria 2, 7.
- `.claude/skills/write-draft-landing-copy/**`: required `voc_research_path`, optional approval, inference wording removed. Criteria 3, 4, 5.
- `.claude/skills/write-content/**`, `write-batch/SKILL.md`: Step 0b, manifest `source_paths`, approval input, unit-spec `voc` fields. Criteria 3, 4.
- `.claude/skills/_shared/business-data-discovery.md`, `.claude/workflow/skill-dependencies.yaml`: `voc_research_path` row and producer. Criterion 4.
- 4 blueprints, `extension.yaml`, `extension.md`, `domain-routing.md`, `harvest-surfaces.md`, `contracts-verify.ts`: new phase, anchor, PCC rows, R0 reuse. Criterion 1.
- `user-phase-gate.ts`: header and block message only. Criterion 6.
- Test helpers and 11 tests (U2), `skill-effort-pins.test.ts`, `docs/reference-index.md`: no literal indices or counts. Criterion 8.
- Capture drivers, fixtures, recordings, spine and voice tests, new `voc-research-check.test.ts` and `research-voc-context.test.ts`. Criteria 2, 3, 4, 7, 9.
- `.claude/skills/AREA.md`: one line for the new skill (35 lines).

## Done-criteria and evidence

| # | Proof | Result |
|---|---|---|
| 1 | `bun test --isolate` cadence + phase-actor, `bun run contracts:verify` | pass (in final criteria run), `contracts: ok` |
| 2 | spine `-t "stage 2"` on C1 recordings | 14 pass, 0 fail (`final-stage2.log`) |
| 3 | `voc-research-check.test.ts`, stage 2 empty, stage 3 and landing no-voc cases | pass |
| 4 | stage 3 research entry, writer-context tests, contracts | pass |
| 5 | landing-writer-context + `grep -rn "infer from context\|voc_data NOT provided\|inferred VOC" .claude/skills/write-draft-landing-copy` | pass, grep exit 1 (no match) |
| 6 | `grep -n "requires user action\|from user\|User populates"` on 4 blueprints and the gate, read by hand | exit 1 (no match); gate header says the operator supplies inputs or asks the agent in the main session |
| 7 | `research-voc-context.test.ts` | 3 pass |
| 8 | selftest + dummy-phase scratch probe + contracts | selftest 3142 pass / 0 fail; probe 559 pass / 0 fail |
| 9 | selftest replays real recordings, child tier checked | pass; stage-2 todo removed, stage-3 todo names only local-area-facts and selected-page-rewrite |

Final criteria test run (9 files): `178 pass, 3 todo, 0 fail`.

## Commands (final commit 297fe1c28)

| Command | Result | Wall |
|---|---|---|
| test_changed (`bun install --frozen-lockfile && hooks:parity && contracts:verify`) | exit 0 | seconds |
| `bun run hooks:parity` | 23 pass, 0 fail | seconds |
| `bun run contracts:verify` | `contracts: ok` | seconds |
| `bun run hooks:typecheck` | exit 0 | seconds |
| `bun run hooks:selftest` | `3142 pass, 3 todo, 0 fail, Ran 3145 tests across 217 files` | 126 s |
| `bun run hooks:verify:core` (extra, not a configured check) | exit 0 | 133 s |
| `bun run hooks:verify-libraries` | `PASS: 96 skills classified` | seconds |
| dummy-phase probe: scratch worktree at HEAD, `dummy-probe` after `project-init` in 4 blueprints plus a copied opus/medium skill, 14 touched test files | `559 pass, 3 todo, 0 fail`, scratch removed | seconds |

`merge_checks` (`framework:verify`) not run, per the skill.

Earlier, after wave 1, the lane selftest showed 14 failures (bun pin, astro build, photo intake, proof render). Cause: the lane had no installed dependencies. After the configured `bun install --frozen-lockfile` the same command gave 3102 pass, 0 fail. No diff cause, no base run needed.

## Live runs (slow-run record)

Grant `operator-2026-10-07`: scratch consumers only under `.temp/client-voice/voc-research-step/`, 6 consumers, 10 blepsis tabs, each run once, reruns only after a code fix. No real client folder, no deploy, push, publish, post or sign-in.

| Run | Command | Exit | Wall | Cost USD | Consumer | Tabs |
|---|---|---|---|---|---|---|
| C1 run 1 | `capture-research.ts --case build+reuse+refresh` | 0 | 1270 s | 5.22 | 1 | 5 |
| C1 run 2 (after fix 08b34eb08) | same | 0 | 800 s | 3.89 | 2 | 3 |
| C2 | `capture-research.ts --case empty` | 0 | 67 s | 0.55 | 3 | 0 |
| C3 | `capture-website.ts --evidence-root .temp/client-voice/voc-research-step --case happy+stop+neutral+no-voc+no-voc-approved` | 0 | 634 s | 4.09 | 4 | 0 |
| C4 | `capture-landing.ts --evidence-root .temp/client-voice/voc-research-step --case happy+stop+neutral+no-voc+no-voc-approved` | 0 | 931 s | 4.38 | 5 | 1 |
| judge page | A read one QVC page through blepsis for the judge | - | - | - | - | 1 |

Totals: 5 of 6 consumers, 10 of 10 tabs. C2 ran alongside C3, and C3 alongside C4, each in its own consumer with one session at a time.

In-branch fix from a slow run: C1 run 1's build and refresh children were refused by the structured-path hook when writing the draft under `context/research/<project>/` ("Malformed structured context path ... Use .spec/workspaces/website/user/[path] for freeform material"). They wrote it to an undeclared `user/` path instead. Fix 08b34eb08 moves `deliverable_dir` to `user/research/<project>/` in both drivers and records the `user` folder. Run 1 recordings were discarded (kept outside the repo as evidence), and C1 was rerun once. Run 2 had no hook refusals.

Reused stages: none. C3 and C4 seeded from the committed C1 run 2 and C2 recordings.

Late change after the runs: 297fe1c28 adds `context_loading.targets` to the research SKILL.md frontmatter. The recorded children never saw the frontmatter (`context_loading` count 0 in both research transcripts), and the targets load no libraries, so the prompt the runs read is unchanged. No rerun.

Outcomes seen in the recordings:
- C1 build: 42 entries (19 competitor, 23 market), check `usable`. Reuse: no Write to research.md, before and after byte-identical. Refresh: offer changed by a FIXTURE edit, exactly one Write to research.md after the check Bash call, `scope` changed, 35 entries.
- C2 empty: `entries: []`, 5 `sources_tried` rows each with `result: none` and a reason, check `empty`.
- C3 website: happy `source_paths = [brand/voice.md, voc/research.md]` and verify PASS. stop halts `MISSING_VOICE_SOURCE`. no-voc halts `NO_CUSTOMER_WORDS` and writes only its log. no-voc-approved specs carry `research_path: null` and the approval, which is also in the prep log.
- C4 landing: happy research `usable`, then copy-prep, copy-execution, copy-verify PASS. stop halts `MISSING_VOICE_SOURCE`. no-voc halts `NO_CUSTOMER_WORDS` with no writes. no-voc-approved writes the prep files and logs the approval.

Browser use: the research children used the blepsis CLI through Bash for Google Maps reviews, Reddit and Mayo Clinic Connect. They used WebSearch and WebFetch elsewhere. Each child closed its tabs through CDP `/json/close/<id>`.

Cleanup and absence checks (after the last run):
- `test ! -e .temp/client-voice/voc-research-step`: true
- `jq` on `~/.claude.json` trust entries under that path: 0
- `blepsis list_tabs` after `blepsis stop`: only one `about:blank` tab. The ID differs from the pre-run blank tab (529A0B79 to 5DF3522F) because `blepsis stop` restarts the daemon. No tab opened by a run remains.

## Model-judged planted-entry check (plan U6, not committed)

Input: 3 C1 entries plus 2 planted ones in a scratch file. E2 is a JAG Physical Therapy (competitor) review tagged `client`. E4 is an invented quote placed on the QVC thread URL. Two fresh judges ran. The first had WebFetch only and got 403 from QVC. The second used A's browser capture of the QVC page.

| Entry | Kind | Judge 1 | Judge 2 |
|---|---|---|---|
| E1 | C1 real | accept (provisional, 403) | ACCEPT, quote found |
| E2 | planted wrong tag | REJECT, tag wrong | REJECT, tag wrong |
| E3 | C1 real | ACCEPT, quote found via search index | reject only because the page was unreachable |
| E4 | planted absent quote | flagged as suspect | REJECT, quote absent |
| E5 | C1 real | accept (provisional) | ACCEPT, quote found |

Both planted entries were rejected. Every C1 entry was accepted where its page was reachable.

## Mismatches recorded for review

- **IN5 (D6):** `voc_research_path` is a required path input, so `validate-handoff.ts` refuses a landing handoff whose research file is missing before the writer runs. The writer's `NO_CUSTOMER_WORDS` halt and its approval apply to an `empty` research file, which is the state the research phase leaves (design Q2-2a). D6's "Missing" branch is unreachable on the landing path. The approval cannot bypass a missing file there.
- The `deliverable_dir` folder named in brief-4 and brief-6a (`context/research/`) was wrong for the structured-path hook. It was fixed to `user/research/` (08b34eb08).

## Known limitations

- L1 representativeness of quotes is not proven (design).
- L2 an operator-asked `refresh: true` is not live-proven. Only the scope-change refresh is recorded.
- L4 review-site selectors can change. Blocked reads appear as `result: blocked` rows (C1 has Yelp 403 and a Reddit login wall).
- The C1 build found no public client reviews (the fixture business is invented), so no `client`-tagged entry is live-proven.
- capture-landing reads its fixture business from the chart folder outside the repo, as before.
- `meta.json` does not record `--evidence-root` in `capture_command`.
- The landing no-voc test does not assert that the seeded research file is empty, because the recording does not store it. Stage 2 proves the seeded source (`research/empty`) checks as `empty`.
- No `checksums.json` generator exists in the repo, so none was regenerated.
- NBW and ECOM `info-gathering` phases still have no `actor` field (unchanged, outside scope).

## Unverified criteria

None.
