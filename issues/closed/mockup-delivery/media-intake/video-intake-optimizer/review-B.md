# Review B: video-intake-optimizer

Date: 2026-10-09
Base: 9722632da1f732838e7a627376ec23a97ad38ad5
Reviewed head: 47c2ddaf90626ebb24415de993733bfef3129adb
Verdict: fix

Initial blind review. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review read. No code changed or committed.

## Verification

Read brief, complete plan including implementation notes, design, implementation report, check-issue/ponytail.md, reference-index and affected area entry points. Traced optimizer, CLI, approval integration, write lane, changed documentation, tests, recordings and capture driver.

- Dependency setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`, exit 0.
- Specific concerns warranted rerunning `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts ./.claude/hooks/tests/video-intake-recordings.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/business-write-process.test.ts`: exit 0, 56 pass, 0 fail, 422 assertions, 5.24 seconds.
- Additional temporary probe generated an AAC/H.264 clip with project-local ffmpeg, ran the actual optimizer and actual evaluateVideoIntakeGate against a temporary project, then cleaned up. Saved terminal evidence: `review-B-evidence.txt`. The input scenarios are the operator review, caption correction, role correction and source replacement actions the blueprint and brief prescribe, rather than arbitrary internal states.
- Reused report evidence for full hooks:selftest (3073 pass, 5 todo, 0 fail), parity (23 pass), contracts and typecheck. No code changes or additional concern requires repeating those whole suites in this review. No merge checks run.
- Changed docs describe the managed pool and new blueprint intake action. The blueprint command is the actual source of F4 below. No AREA.md changed. Deleted stage-2 stand-in has no remaining live reference (`STANDINS` removes its entry).

## Fixes

### F1: A negative or unresolved listening review releases the hold

Location: `.claude/skills/_shared/scripts/video-intake-optimizer.ts:674-680`.

Realistic source: the named operator listens to a content video's audio and records that supplied captions cover only part of the speech. That is an explicit brief C6 scenario. The review schema also permits unknown meaning, which the brief says must remain unresolved.

The optimizer checks only video_revision and caption_revision. It never evaluates speech_or_meaningful_sound or captions_cover_whole_track, nor requires a nonempty reviewer or validates audio_track against the evaluated track. The gate trusts the resulting no-hold map.

Evidence: real encode with a 0.2-second caption for a 1-second clip, then a bound operator review with speech_or_meaningful_sound=true and captions_cover_whole_track=false yields produced=1, held=0. The actual gate returns approved=true. Both hash bindings were correct.

Consequence today: explicitly incomplete captions approve instead of holding. A hashes-only review or unknown assessment can also release the hold without the named listening assessment.

Criterion: brief C6, design listening-review rule. Existing C6 test checks missing/stale hashes only, and gate tests seed holds by hand. Add a real-boundary regression for partial coverage and unknown assessment, and validate review identity/track and assessment at intake.

### F2: Approval ignores edits to declared uses and original captions

Location: `.claude/hooks/validation/validate-video-intake.ts:103-125,214-240,257-269`.

Realistic source: the operator corrects the supplied WebVTT, changes a role after the brief is clarified, changes the source_path for an existing use_id, or removes an existing use. These are normal info-gathering edits and later-caption intake is specifically required.

The gate reads only use ids, source paths and caption paths. It hashes the old map's source and managed captions, never the declared caption originals. It checks only declared ids missing from the map, not removed ids or agreement of declarations with map entries. Role, review, text alternative and poster changes are absent from freshness checks.

Evidence: after producing a real map, overwrite the declared original WebVTT without touching its managed copy: gate still approved=true. Change the same declaration's role: gate still approved=true. Source caption paths are merely added to the known-file set.

Consequence today: corrected captions and their required new review can be skipped, and an earlier background encode can remain approved after the use becomes content, retaining stripped audio.

Criterion: brief C2/C6/C7 and plan D11 current-use membership/freshness contract. Existing gate cases cover managed-caption tampering and a new id, not source-caption edits or existing declaration changes. Bind the complete intake inputs and enforce exact membership.

### F3: New encodes overwrite the prior revision before map publication

Location: `.claude/skills/_shared/scripts/video-intake-optimizer.ts:253-256,519-534,465-473,674-683,718-724`.

Realistic source: rerun intake after replacing a source or correcting a caption, while a consumer reads the prior map, or the rendered-comparison callback fails before the final map rename. Those actions are intrinsic to the intake/review cycle.

Output names depend only on use_id and source path. The new mp4, poster and captions replace old names immediately, before the map switch. Later failures can also delete files that the still-current map names. Successful caption additions overwrite the same names rather than preserving prior revision bytes.

Evidence: start with a completed map, replace its source using a real second ffmpeg encode, and observe the old map from the next run's judge callback. The probe records sameRevision=true, outputExists=true, hashStillMatches=false. Throwing from the callback leaves that old map published with mismatching output bytes.

Consequence today: consumers observe a broken prior revision during intake, and interrupted runs leave the published map inconsistent. The claimed prepare-then-switch behavior does not hold.

Criterion: brief C7 and plan D3 prepare-then-switch. Current C7 test checks only revision change and current captions. Use revision-specific derivative names/staging so the old map's bytes cannot be replaced before publication, with an interruption regression.

### F4: The documented CLI flow deletes the files needed for quality and listening review

Location: `.claude/skills/_shared/scripts/video-intake-optimizer.ts:407-414,565-570,681-691,722-724`, four blueprints' new info-gathering step.

Realistic source: the orchestrator runs the exact new blueprint command `bun .claude/skills/_shared/scripts/video-intake-optimizer.ts --spec-root <project>` for a newly supplied video. No judgments argument or env setup is described, and no production comparison stage produces the verdict file before the synchronous directoryJudge lookup.

The default CLI encodes, finds no judgment, deletes the derivative and publishes a hold. Even with an acceptable injected judgment, a newly supplied content clip has no bound listening review and its output and captions are deleted. The remedy requests a review of revisions whose files are unavailable after the command returns. Only hashes in a hold survive. The staged proof skill exists only in the recording consumer, not the production flow.

Evidence: existing C9 CLI test intentionally expects a hold on the exact no-judgments command. The real probe with an acceptable judge and missing review records files=[] in the managed video directory. Existing tests manufacture a review from hold hashes without listening to a retained encoded artifact.

Consequence today: the shipped automatic intake command cannot complete the specified rendered comparison/listening-review cycle for new videos. The orchestrator has no concrete reviewable artifact at the named revisions.

Criterion: brief C6/C9, plan D1/D10/D13. Provide the actual production comparison handoff and retain review candidates with their hashes while approval remains held. Update the blueprint command/steps to that executable flow.

### F5: CLI judgments can approve a different video revision

Location: `.claude/skills/_shared/scripts/video-intake-optimizer.ts:409-421,565-570`.

Realistic source: the normal rerun after the operator replaces a video under the same use_id. A previously accepted `<use_id>.json` remains in the judgments directory.

The CLI consumes only verdict, reasons and an optional recording string. It checks no source/output hash or compared revisions. The old acceptable verdict therefore approves the newly encoded bytes without a new comparison. The committed recording format already contains compared.source/output.sha256, but the production consumer ignores this contract.

Evidence: C9 CLI test accepts `{verdict:'acceptable', reasons:['looks right'], recording:'cli-rec'}` without any revision binding. directoryJudge uses only the deterministic use_id filename, so source replacement takes that same accepted file.

Consequence today: quality judgment for old content is attached to new output and approval can release without comparison of that output against its original.

Criterion: brief C9, plan C9 proof explicitly requires a judgment bound to the output. Validate the judgment's actual compared source/output revisions and require rejudgment on mismatch. Add a CLI source-replacement regression.

### F6: Spine stage 2 still uses a handwritten quality verdict

Location: `.claude/hooks/tests/media-intake-spine.test.ts:118-120`.

Criterion source: brief C11 explicitly requires the spine stage to replay recorded real quality judgment. The new stage returns a literal acceptable verdict, reasons=['spine fixture'], recording='fixture:quality-acceptable'. It reads no recording.

Consequence today: changing or removing the recorded acceptable judgment does not affect the spine. The report's claim that stage 2 quality judgment is replayed is false. Separate recording tests elsewhere in selftest do not make the spine consume the recording.

Criterion: brief C11 and plan D14/C11. Load the recorded verdict/reasons through the stage-2 judge seam and prove a deliberately rejected replay blocks that stage.

## Test-Change trailers

Target/base..HEAD trailers and source assessment:

- ba2cf3711: `.claude/hooks/tests/business-write-process.test.ts` — added video lane cases, no prior expectation changed. D12 supports this addition.
- 13448961c: `.claude/hooks/tests/fixtures/video-intake/` — additions only, no existing test changed, so the directory trailer is unnecessary rather than a violation of the existing-file rule.
- 023665c06: `.claude/hooks/tests/media-intake-spine.test.ts` — D14/C11 requires replacement of stage 2. Existing stages 3-6 still covered by the named remaining-stand-ins test. Source valid, implementation has F6.
- 33ddb2499: `.claude/hooks/tests/validate-photo-intake.test.ts` — seed empty video map for sibling gate. D11/D13 require video intake in the same approval boundary. Existing photo assertions retained.
- 47c2ddaf9: `.claude/hooks/tests/fixtures/media-intake/stage-2-video-intake.standin.json` — exact deleted path, citing leaf design and its real-stage replacement. Valid source for removal. Trailer is on a follow-up commit rather than the deletion commit, but evidence for deletion is clear and this creates no behavior defect.

Path rule inspected at registered akrogon `src/test-files.ts`. No other existing matched test file changed. New tests and fixtures need no cited prior-expectation source.

## Operator actions

None. All findings are implementation work, with no required missing credentials or external mutation.

## Phase result

Ran `akrogon phase video-intake-optimizer check.repair --slot B --verdict fix`: exit 0, result `recorded`. B verdict is recorded. The command waits for the remaining initial review before aggregating verdicts. Requested check.repair is not yet proof of phase movement.


# check.repair B — 2026-10-09

Repair base (initial reviewed head): 47c2ddaf90626ebb24415de993733bfef3129adb
Repair head: fa13d7e02
Read both initial review files. References below use A-Fn/B-Fn to distinguish the seats' same-number findings. Code-only scope: five files. No plan/design changes, live model captures, external mutations or peer contact.

## Repaired

- **B-F1** — test commit `27b8ddb08`, fix `83cbfb45c`. Parse the listening review once at intake, require named reviewer/date and current revisions, validate the preserved first audio track, and hold unknown meaning or incomplete caption coverage. Known nonmeaningful sound needs no caption-coverage claim. Test runs real AAC/H.264 intake with partial WebVTT, false coverage, unknown assessments, blank reviewer, wrong audio track and hashes-only review.
  - Before: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t B-F1`, exit 1: `Expected length: 0; Received length: 1` on the partially covered review, 0 pass/1 fail.
  - After: same command, exit 0: 1 pass/0 fail, 13 assertions.
- **A-F1** — test `449271d57`, fix `08c630597`. High-depth pixel classification now includes 9/14-bit planar, 48/64-bit packed RGB/RGBA and float-32 formats. Alpha regex handles RGBA64 and YA16 and removes the false pal8 alpha classification. Regression generates real PNG-codec MOV exports at rgb48be and rgba64be, independently probes both formats, and requires holds with no managed output.
  - Before: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t A-F1`, exit 1: `Expected length: 0; Received length: 2`, 0 pass/1 fail.
  - After: same command, exit 0: 1 pass/0 fail, 6 assertions.
- **B-F6** — test `ee0c41f87`, fix `6630f422e`. The actual spine stage reads the committed acceptable recording and records its verdict/reasons/path. The same stage also runs the degraded recording and verifies rejection, replacing the handwritten acceptable judgment.
  - Before: `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts -t 'stage 2'`, exit 1: expected recorded reasons, received `['spine fixture']`, 0 pass/1 fail.
  - After: same command, exit 0: 1 pass/0 fail, 24 assertions. Switching the stage's judge input from acceptable to the deliberately degraded recording produces zero accepted uses, establishing the required rejection behavior.
- **B-F5** — test `eec4f8e41`, fix `f440ea105`. CLI judgment lookup uses the explicit use_id from the judge context and requires compared.source.sha256/compared.output.sha256 to match the actual current source/output. A mismatched or missing comparison binding produces a named hold. Bound comparison fields stay in the recorded map judgment. Invalid verdict envelope shape raises an error naming the file. Existing unbound CLI fixture changed because its old accepted result contradicts brief C9 and the realistic replacement-source flow recorded in B-F5.
  - Before: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t B-F5`, exit 1 after replacing the real source under the same use_id: `Expected length: 0; Received length: 1`, 0 pass/1 fail.
  - After: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t 'B-F5|C9 CLI'`, exit 0: 2 pass/0 fail, 14 assertions. Valid current bindings still pass, stale source bindings hold.
- **B-F2** — test `0b237f01b`, fixes `879ddec4d`, `fa13d7e02`. Gate reuses the optimizer's parsed declarations and compares exact current use source/role/alternative/review, caption membership/language/label plus original caption hash, and mapped poster declaration. Removed uses now invalidate approval. Media modules remain lazy inside the actual media gate path. Completed fixture declaration now includes the bound review that actual intake copied, while held fixtures omit it. This fixture correction is required by brief C6/C7 and B-F2, and retains all old approval assertions.
  - Before: `bun test --isolate ./.claude/hooks/tests/validate-video-intake.test.ts -t B-F2`, exit 1: original-caption correction expected `invalid-gate`, received `resolved`, 0 pass/1 fail.
  - After: `bun test --isolate ./.claude/hooks/tests/validate-video-intake.test.ts`, exit 0: 9 pass/0 fail, 57 assertions. Cases include source caption, existing role, replacement source path, removed use and removed review.
  - An intermediate fixture correction placed review hashes in the common declaration helper and broke held fixtures that intentionally have no outputs. The final fix moves the review into seedBaseline only. Both held cases pass again.
- **B-F3** — tests `949bf6af6`, `f8c135eb3`, fix `8a70e156a`. Derivative names bind source bytes, role, recipe, caption input declarations/bytes and poster declaration. Changed inputs therefore stage under distinct names. Existing managed files cannot be deleted before the map switch, and re-encodes reuse an existing filename only when the encoded bytes match. An actual differing-byte filename collision holds instead of overwriting. The single map rename still precedes retirement of unlisted old derivatives. Existing caption-addition path assertion changed because reuse of the prior filename contradicts brief C7 and B-F3's proven interrupted-run source.
  - Before source-replacement regression: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t B-F3`, exit 1: prior hash expected `832c7eba...`, observed `5e258e82...` while its original map remained published.
  - Before rejected-unchanged-output regression: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t 'rejecting an unchanged'`, exit 1: previous output existence expected true, received false before map publication.
  - After: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t 'B-F3|C7:'`, exit 0: 3 pass/0 fail, 20 assertions. Interrupted comparison retains the exact old map and old output hash. Rejecting an unchanged output leaves it readable until the map switches.

All changed existing test files have exact-path Test-Change trailers citing the review finding and brief/design outcome. No existing past-regression assertions were deleted. New tests reproduce the real operator edit/review/export actions or the explicit spine criterion. No recordings were patched.

## Handed to A

- **B-F4** — missing planned production unit: D10's live comparison producer and the reviewable candidate lifecycle are absent. Retaining candidates while approval is held changes the optimizer publication/map and gate contract, which must be settled in plan/design and proved through the real orchestrator path. B cannot repair this by writing a verdict file or an unshipped fixture instruction. A must ship the concrete rendered-comparison handoff, retain candidate video/captions with exact revisions for quality/listening review, update blueprint instructions, and capture/replay the changed live model stage where required.
- **A-F2** — same missing production judgment flow as B-F4. Updating only the judgments flag/filename prose would still leave deleted review files and no live producer. Handed together with B-F4 for the complete production behavior and its docs.

## Verification and remaining criteria

Targeted proof command after repairs: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts ./.claude/hooks/tests/video-intake-recordings.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/validate-photo-intake.test.ts`: exit 0, 72 pass, 0 fail, 514 assertions, 6.72 seconds. Final subsequent lazy-import-only change is covered by the full selftest below.

Done-criterion proof outcomes:

- C1/C2: real 4K60 HEVC+AAC content, 50fps background, uncertain audio, independent output probe/faststart checks pass.
- C3: generated photo-recipe poster and declared photo-map poster pass.
- C4: real mov_text conversion with cue timings plus image-subtitle classification/approval holds pass.
- C5: HDR, bit depth, alpha, six-channel and oversize holds pass, including newly proven real 16-bit RGB/RGBA exports. Existing oversize seam/image-subtitle stub limitations remain as previously reported.
- C6: missing/stale review, partial/unknown assessment, wrong track and caption-duration refusal pass mechanically. Production listening at the retained output revision remains blocked by B-F4.
- C7: caption addition changes the intake revision, interrupted replacement preserves prior bytes/map, current-input freshness catches caption edits. Successful map publication still retires unlisted derivatives under the existing D3 policy.
- C8: missing project-local binaries fail by dependency name, no PATH fallback, tests pass.
- C9: CLI source/output binding and verdict/recording consumption pass mechanically. Production rendered-comparison producer remains blocked by B-F4/A-F2.
- C10: existing three unmodified real recordings replay and their metadata bindings pass. They do not prove the missing production flow handed to A.
- C11: real media spine stage now actually replays both recorded quality verdicts and passes.

`bun run hooks:typecheck`, `bun run skills:typecheck` and explicit strict tsc on the optimizer/capture driver pass. Printed configured checks parity, contracts, test and test_changed each run with their exact setup/arguments and exit 0. AKROGON_BASE is the initial leaf base. Full command logs and saved exit statuses: `implementation/repair-B-checks/`. Contract warnings are the same pre-existing backlink-portfolio doc warnings. No merge_checks run.

Full configured selftest: exit 0, 3079 pass, 5 existing todo, 0 fail, 20578 assertions, 126.78 seconds. Terminal result and complete output saved in `implementation/repair-B-checks/selftest.log`; runner preserves exit 0 in results.txt. No base-comparison run needed because every configured check passed.

## Repair operator actions

None. No required external mutation or credential is missing. A's producer/retention work is implementation work, not an operator action.

## Repair phase result

All required repair checks passed. Ran `akrogon phase video-intake-optimizer check.fix --slot B`: exit 0, actual result `moved check.fix`. Worktree clean and diff --check passed before movement. Remaining owner: A, for B-F4/A-F2.


# check.review B re-check — 2026-10-09

Repair base: fa13d7e027f73085e4bd5f17b1a789836ee2f31d (short reference fa13d7e02, B's recorded repair head).
Reviewed head: a78d27777d083be820b8e0223331492963b420de
Scope: only A's two repair commits 2484a5000/a78d27777 and their nine-file diff. Earlier findings are not reopened except to confirm the handed production flow. No code changes or commits.
Verdict: fix

## Evidence

- Read A's check.fix report and plan implementation notes, then traced the changed candidate producer, candidate gate schema and CLI/default-directory wiring against the four changed blueprint steps.
- Setup `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`: exit 0.
- Specific concerns warranted rerun: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts ./.claude/hooks/tests/validate-video-intake.test.ts ./.claude/hooks/tests/video-intake-recordings.test.ts`: exit 0, 47 pass, 0 fail, 336 assertions, 4.81 seconds.
- A's recorded whole-suite evidence: hooks:selftest 3082 pass/0 fail, parity 23, contracts/typecheck pass. No new whole-suite rerun needed for these boundary gaps. No merge checks run.
- A temporary probe generated actual AAC/H.264 output using the project-local ffmpeg, ran the production CLI and module, passed the optimizer's own map to the actual gate, and cleaned up its files/project. Full result: `review-B-recheck-evidence.txt`.
- No AREA.md changed. Changed blueprint behavior is reviewed below. No recording skill/instruction artifact changed, so unchanged existing captures remain valid for their original comparison/role work; they do not substitute for the missing CLI/default and candidate-caption tests.

## Earlier findings

B-F1/B-F2/B-F3/B-F5/B-F6 and A-F1 are unaffected by this repair diff. B-F4/A-F2 are partially addressed: real candidate bytes are now retained, a conventional judgment location and rendered-comparison cycle are documented, and an explicit --judgments run can consume a valid bound file. The exact documented default command still fails F7, and the newly added candidate gate integration fails F8.

## New repair defects

### F7: The documented CLI ignores the conventional judgments directory

Location: `.claude/skills/_shared/scripts/video-intake-optimizer.ts:514,840`.

Realistic source: the four newly repaired blueprint instructions run the CLI without --judgments, tell the orchestrator to write `.spec/shared/business/media/video-judgments/<use_id>.json`, and rerun the same CLI. They describe --judgments as an optional override.

The new default is set inside runVideoIntake only when opts.judge is absent. The CLI always supplies directoryJudge(cli.judgments), and cli.judgments stays undefined with neither a flag nor an environment override. Consequently the new default is unreachable on the documented CLI path.

Actual evidence: real background encode -> retained candidate -> write an acceptable conventional-dir verdict with matching source/output hashes -> rerun CLI with only --spec-root. Result: produced=0, held=1, `quality judgment 'missing': no judgment file found`. Same files and bound verdict, adding `--judgments <project>/.spec/shared/business/media/video-judgments` gives produced=1, held=0.

Consequence today: the exact new automatic producer/review/rerun instructions still cannot release the quality hold. This continues the remaining B-F4/A-F2 outcome and is specifically introduced by the repair's default-directory wiring claim.

Criterion: brief C9 and repaired plan D10/D13 production flow. Existing CLI test supplies an explicit flag on its successful branch and never tests a populated conventional dir. Fix the actual CLI to use the same default as the module, with a CLI-boundary regression covering no flag/env, a conventional bound verdict and a successful rerun.

### F8: The optimizer's retained caption format is rejected by the gate

Location: `.claude/skills/_shared/scripts/video-intake-optimizer.ts:783`, `.claude/hooks/validation/validate-video-intake.ts:109-118`.

Realistic source: a client supplies a content video with sound and an English WebVTT. Its quality verdict is acceptable, but the required operator listening review has not yet been recorded. This is the explicit C6 listening-review hold scenario, now using A's retained-candidate path.

The producer writes candidate.captions as `{path, hash}` and declares that same shape in HoldCandidate. The new candidate gate instead calls isMapCaption, which also requires language and label. Every nonempty candidate.captions array produced by this path therefore invalidates the complete map.

Actual evidence: real AAC/H.264 intake with supplied in-duration English WebVTT and acceptable judgment creates a listening-review hold with retained caption bytes and `{path,hash}` in candidate.captions. Passing the actual emitted map to the actual gate returns `approved:false` and `video intake result failed: ... is not a valid video map; rerun the video intake optimizer`, instead of syncing the listening-review hold into triage. Rerunning without the review repeats that invalid map.

Consequence today: captioned review candidates cannot enter the required listening-review triage flow, and candidate caption hash checks are unreachable for this normal producer output. The gate's new unit fixture uses captions=[] and misses the producer/consumer mismatch.

Criterion: brief C6, plan D11, repaired candidate-retention/gate contract for B-F4. Align producer and consumer caption schemas, and test the actual optimizer map with a nonempty retained caption list through the approval boundary, including caption-hash drift.

## Repair Test-Change trailers

Both 2484a5000 and a78d27777 list the three changed old test files: video-intake-optimizer.test.ts, video-intake-recordings.test.ts, validate-video-intake.test.ts. The fix trailers reference the reproduction commit, whose body and trailers cite B-F4/A-F2.

The changed degraded-recording assertion previously expected no output. B-F4's required reviewable-candidate retention is a concrete cited outcome that contradicts that assertion, so retaining the candidate is authorized. Other changes add assertions/cases and retain old expectations. No unsupported past-regression deletion found.

## Re-check operator actions

None. F7 and F8 are doable code/contract repairs without operator-only access. No reusable Nit held by this seat.

## Re-check phase result

Ran `akrogon phase video-intake-optimizer check.repair --slot B --verdict fix`: exit 0, actual result `moved check.repair`.


# check.repair B, round 2 — 2026-10-09

Repair base: a78d27777d083be820b8e0223331492963b420de
Repair head: 7ae1b01f81f68f69585a99f918bc4ef1147844dc
Scope: F7/F8 from the latest B re-check entry. Earlier repaired findings stay repaired. No code outside the two affected modules and their existing test files changed. No plan/design edits, live recapture or external mutation.

## F7 repaired

Test commit: 694366184. Fix commit: 726519040.

The CLI now leaves opts.judge unset when no judgments flag/environment override is supplied. runVideoIntake owns the conventional directory default, so module and CLI cannot choose different defaults. Explicit overrides retain their original behavior.

Regression uses the actual documented CLI with no judgment flag/environment: encode a real background video, read the retained candidate, write a revision-bound acceptable verdict into the conventional project directory, rerun the exact CLI, and require one produced use with no holds and the recorded judgment.

- Fail before: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t 'F7:'`, exit 1, 0 pass/1 fail. Output: `Expected length: 0; Received length: 1` for the remaining hold after the conventional verdict was supplied.
- Pass after: `bun test --isolate ./.claude/hooks/tests/video-intake-optimizer.test.ts -t 'F7:|C9 CLI'`, exit 0, 2 pass/0 fail, 15 assertions. Both conventional directory and explicit-flag flows pass. Missing verdicts still hold.

## F8 repaired

Test commit: 15d67a434. Fix commit: 7ae1b01f8.

Candidate gate typing now imports the optimizer's HoldCandidate contract. The boundary schema requires each retained caption's actual path/hash fields instead of demanding final-use language/label metadata that the candidate producer does not emit. Existing final-use caption schema and both candidate output/caption hash checks remain enforced.

Regression runs the real project-local ffmpeg, the real optimizer with an acceptable comparison verdict and a supplied WebVTT, and the actual resolveCheckpointGate approval path. With no listening review, the resulting nonempty retained caption list reaches triage. After changing the retained caption bytes, the same approval path refuses on the caption hash mismatch.

- Fail before: `bun test --isolate ./.claude/hooks/tests/validate-video-intake.test.ts -t 'F8:'`, exit 1, 0 pass/1 fail. Expected a listening-review hold, received `video intake result failed: ... is not a valid video map; rerun the video intake optimizer` from the actual emitted map.
- Pass after: same command, exit 0, 1 pass/0 fail, 7 assertions, including one actual triage problem and refusal of retained-caption drift.

Both existing test files have exact-path Test-Change trailers citing the realistic review finding and its brief/plan outcome. No old assertions or fixtures were changed or deleted. Fixtures are generated in temporary test projects. No temporary scripts remain.

## Verification

Full command logs and saved independent exit statuses: `implementation/repair-B-round2-checks/`.

- All six targeted media/write/approval files: 77 pass, 0 fail, 547 assertions, 6.79 seconds.
- hooks:typecheck, skills:typecheck and explicit strict tsc on optimizer/capture driver: exit 0 each.
- Configured parity, contracts, test and test_changed commands run exactly with their printed setup/arguments: exit 0 each. Parity: 23 pass. Contracts: ok with previously recorded, unrelated backlink-portfolio warnings. AKROGON_BASE remains 9722632da1f732838e7a627376ec23a97ad38ad5.
- Full configured selftest: exit 0, 3084 pass, 5 existing todo, 0 fail, 20611 assertions, 127.14 seconds. Complete terminal output and exit status are saved in selftest.log/results.txt. No base comparison needed because every configured check passed.
- No merge_checks run. Working tree clean and git diff --check passes.

## Done-criterion proof

- C1/C2: real 4K60 HEVC+AAC content, silent 50fps background, uncertain sound retention, independent output probes and faststart pass.
- C3: photo-recipe generated poster and declared photo-map poster pass.
- C4: real embedded text-subtitle conversion/timing and image-subtitle holds pass.
- C5: HDR, high-depth RGB/RGBA, alpha, six-channel and oversize holds pass. Original documented image-subtitle stub/oversize seam limitations are unchanged.
- C6: bound/missing/stale/partial/unknown listening assessments and cue-duration refusal pass. Retained captioned candidate now reaches actual listening-review triage, and retained-caption tampering refuses.
- C7: caption addition, prior-output preservation during interrupted source replacement, and source/declaration freshness pass.
- C8: missing project-local binary tests fail by dependency name with no system fallback, as required.
- C9: recorded/bound quality verdict consumption, stale CLI binding rejection, retained review candidates and the exact documented conventional-directory CLI cycle pass.
- C10: the original three unmodified recorded real role/quality runs replay with their metadata and revision bindings. No model-stage instruction artifact changed by these two mechanical fixes.
- C11: real media spine stage replays the acceptable and deliberately degraded recorded judgments and passes.

## Handed to A

None. F7 and F8 are fully repaired. The earlier B-F4/A-F2 handoff is satisfied by A's candidate/blueprint cycle plus these integration fixes.

## Operator actions and Nits

None. No operator-only permission or credential is needed, and this seat holds no reusable Nit requiring a lesson entry.

## Round 2 phase result

Every required repair check passed. Ran `akrogon phase video-intake-optimizer merge --slot B`: exit 0, actual result `moved merge`. The committed repair diff passes git diff --check and the worktree is clean.


# merge B — 2026-10-09

Attempt: 6226c3b4-6c99-420d-a07c-4d471bea2518
Assigned/applied top: d222993ba02c17add8a870d1a0977a846e90228e
Refreshed AKROGON_BASE / built-on origin/main: 9b49ea69e2141ac0ac2501b5a880fa1866bb854e
Prior reviewed/repaired head before command-owned restack: 7ae1b01f81f68f69585a99f918bc4ef1147844dc
Batch members: none.

HEAD equals the assigned top. Worktree clean. No commits, fetch, rebase or manual push performed. Configured merge_covers is empty, so every configured checks command runs, followed by merge_checks.verify. The command owns the rebased stack and push.

Logs/exit statuses: `implementation/merge-6226c3b4-checks/`. Configured parity, contracts, test and test_changed each exited 0 on this top (parity 23 pass). Setup ran under the configured installation lock. Contract warnings remain in unrelated backlink-portfolio docs. selftest exited 1; framework:verify was not started because the configured selftest failed. No advisory commands configured.

Completion-owner audit: this batch contains only video-intake-optimizer. Its media-intake sibling photo-intake-optimizer is merged, but the parent mockup-delivery epic still has mockup-asset-bundle in implement and mockup-video-delivery in plan.synthesis. Therefore this batch cannot finish the epic and has no expected completion-owner broadcast. The command determines actual completion lines and GitHub closure.

Merge disposition: red checks require check.fix under this attempt. Nothing pushed.

## Merge failure requiring A repair

Configured command: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:selftest'`.
Exit: 1. Result: 3262 pass, 3 todo, 1 fail, 21309 assertions, 139.39 seconds.
Failing test: `.claude/hooks/tests/validate-video-intake.test.ts:261`, `AC1: a current complete result approves and advances`.

Output: expected `/phase: information-architecture/`, received a resolved state with `phase: info-gathering-research`, current_phase_index 2. Approval itself resolves and clears its gate correctly. The new main blueprint inserts info-gathering-research after info-gathering, making the leaf test's next-phase assertion outdated. Actual source: `.claude/workspaces/website/blueprints/local-business-website.md` current phase sequence. A must update the expected next phase against this live blueprint contract, retain the approval/cleared-gate assertions, and cite the live source in the Test-Change trailer.

Rebase target: 9b49ea69e2141ac0ac2501b5a880fa1866bb854e.
Tested/applied head: d222993ba02c17add8a870d1a0977a846e90228e.
Full failing output and independent exit status: implementation/merge-6226c3b4-checks/selftest.log and results.txt.

The applied-top form forbids commits/rebase here. No attempt-bound --check or merged push was performed. Routing the failed check to A through the command.

Ran `akrogon phase video-intake-optimizer check.fix --slot B --attempt 6226c3b4-6c99-420d-a07c-4d471bea2518`: exit 0, actual result `moved check.fix`. No completion-owner lines or broadcasts.


# check.review B after merge repair — 2026-10-09

Repair base / prior rebased head: d222993ba02c17add8a870d1a0977a846e90228e
Reviewed head: 3242386419a56d085d85285bceda02e49a800d2c
Scope: only commit 324238641's two-line diff in validate-video-intake.test.ts and the live blueprint phase contract it cites.
Verdict: ready

The merge failure is resolved. The live local-business-website phase list at lines 15-23 goes from info-gathering to info-gathering-research and then information-architecture. The test now expects the actual next phase and still asserts successful approval and a cleared gate. No production behavior changed. No new repair defect, operator action or reusable Nit found. Earlier repaired findings remain resolved.

Test-Change trailer: `.claude/hooks/tests/validate-video-intake.test.ts`, citing the actual blueprint phase list and merge failure. This is a valid real source contradicting the old expected phase, so changing the assertion is authorized.

Proof: configured dependency setup exited 0; `bun test --isolate ./.claude/hooks/tests/validate-video-intake.test.ts` exited 0, 11 pass, 0 fail, 69 assertions, 162ms. Committed repair diff passes git diff --check. A's report also records the full hook suite at 3263 pass/0 fail, parity 23, contracts ok and typecheck clean. No material evidence gap warrants another full suite during this re-check. Full framework merge check remains for the merge phase.

Ran `akrogon phase video-intake-optimizer merge --slot B --verdict ready`: exit 0, actual result `moved merge`.


# merge B attempt c81653f4 — 2026-10-09

Attempt: c81653f4-3ab3-4332-b415-7d9ca64aa13b
Applied/tested top: 3242386419a56d085d85285bceda02e49a800d2c
Refreshed AKROGON_BASE / built-on origin/main: 9b49ea69e2141ac0ac2501b5a880fa1866bb854e
Batch members: none.

HEAD matches the assigned top, worktree clean, current phase/attempt verified. No commits, fetch, rebase or manual push performed. Every configured checks command runs because merge_covers is empty, then framework:verify. No advisory commands configured.

Logs and independent exit statuses: `implementation/merge-c81653f4-checks/`. Parity, contracts, test and test_changed exit 0. Remaining terminal results pending. The previous merge failure's stale next-phase expectation is fixed and reviewed at this exact head.

Completion-owner audit remains unchanged: holder-only batch finishes media-intake's leaves, but its parent mockup-delivery epic still has other open leaves. No completion-owner broadcast expected unless the command actually prints an issue/epic complete line.

Attempt disposition: pending checks and attempt-bound --check/merged calls.

Selftest exit 0: 3263 pass, 3 todo, 0 fail, 21309 assertions, 140.11 seconds. Full framework verification remains running.

Full framework:verify exit 0, 588.24 seconds. All configured checks and merge_checks passed at 3242386419a56d085d85285bceda02e49a800d2c on base 9b49ea69e2141ac0ac2501b5a880fa1866bb854e. Existing contract documentation warnings are unrelated and non-failing. Final result statuses and full logs are saved in implementation/merge-c81653f4-checks/.

First merged --check exit 1: clean-worktree guard found only an untracked Python __pycache__/verify-canonical-pull-fixture.cpython-314.pyc created by framework verification. Removed this test-generated cache. No source changed and the successful check evidence remains valid.

Attempt-bound merged --check exit 0: ok. Tested top recorded by the command. Completion-owner phases rechecked: mockup-asset-bundle is implement and mockup-video-delivery is plan.synthesis, so this holder-only merge cannot close the epic.

Attempt-bound merged exit 0: moved merged. The command pushed the tested top and completed the leaf transition. No issue complete or epic complete line was printed, so no broadcast was run.
