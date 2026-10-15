# Historical worker failure outputs 6

Source: `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-hook-replays-u6--/2026-10-14T19-55-29-134Z_01a13bfb-efee-7012-b87e-5f5df6a0cfe7.jsonl`. These include implementation iterations as well as planted breaks. Match each result with the worker return and mutation trace. Commands with reporting pipelines did not preserve the test exit status. Current repair receipts are recorded separately.

## Result 19c05c43

Invocation:

```text
const oldText = "      return { root, briefs: preparedBriefs(root) };";
const newText = "      const briefs: Map<string, string> = preparedBriefs(root);\n      briefs.delete([...briefs.keys()][0]);\n      return { root, briefs };";
await tools.edit({ path: '.claude/hooks/tests/client-voice-spine.test.ts', edits: [{ oldText, newText }] });
notify(await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u6 && bun test ./.claude/hooks/tests/client-voice-spine.test.ts 2>&1 | grep -E '^\\(fail\\)|pass$|fail$|Ran' | tail -12", timeout: 300 }));
```

Observed output:

```text
Script completed
(fail) stage 4: write > satellite lane (recorded claude-sonnet-5-5/high run on the Summit seed) > (a) real prepare-briefs on the seed reproduces the recorded briefs [397.72ms]
(fail) stage 4: write > satellite lane (recorded claude-sonnet-5-5/high run on the Summit seed) > (a) real prepare-briefs on the seed reproduces the recorded briefs [397.72ms]
 134 pass
 1 fail
Ran 135 tests across 1 file. [4.17s]

```

## Result bc2030bd

Invocation:

```text
notify(await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u6 && rm /tmp/commitmsg.txt; time bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/check-satellite-live-replay.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/docs-identity-proof.test.ts ./.claude/hooks/tests/extract-worker-reads-proof.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts 2>&1 | tail -10", timeout: 300 }));
```

Observed output:

```text
Script completed
(pass) gate-route-binding build-verify recording > composition-coverage precedes architecture-compliance when both run [0.03ms]
(pass) gate-route-binding build-verify recording > commands.json mirrors the transcript-derived list [0.07ms]

1 tests failed:
(fail) proof render > writer-generated typed payloads verify from built HTML [1.78ms]

 185 pass
 1 fail
 1099 expect() calls
Ran 186 tests across 8 files. [7.62s]

real	0m7.628s
user	0m9.810s
sys	0m1.888s

```

## Result b4d0069d

Invocation:

```text
notify(await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u6 && bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/check-satellite-live-replay.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/docs-identity-proof.test.ts ./.claude/hooks/tests/extract-worker-reads-proof.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts 2>&1 | grep -E 'fail|pass$|Ran' | tail -12", timeout: 300 }));
```

Observed output:

```text
Script completed
(pass) stage 3: prep > website lane (replayed happy prep) > check-batch-reads passes on the created items and fails when a source path is missing [42.31ms]
(pass) spine checkers > plantResults fails a gone check when the planted claim is reinserted [0.28ms]
(pass) e2e-failure.json exits non-zero with e2e-failure [49.95ms]
(fail) proof render > writer-generated typed payloads verify from built HTML [1.09ms]
1 tests failed:
(fail) proof render > writer-generated typed payloads verify from built HTML [1.09ms]
 185 pass
 1 fail
Ran 186 tests across 8 files. [6.82s]

```

## Result 95404e18

Invocation:

```text
notify(await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u6 && bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts 2>&1 | grep -A40 'proof render > writer-generated' | head -60", timeout: 300 }));
```

Observed output:

```text
Script completed
(fail) proof render > writer-generated typed payloads verify from built HTML [0.74ms]

1 tests failed:
(fail) proof render > writer-generated typed payloads verify from built HTML [0.74ms]

 149 pass
 1 fail
 973 expect() calls
Ran 150 tests across 2 files. [5.03s]

```

## Result 8fa1f428

Invocation:

```text
notify(await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u6 && bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts 2>&1 | grep -B60 '1 tests failed' | tail -50", timeout: 300 }));
```

Observed output:

```text
Script completed
(pass) spine checkers > retiredNameHits flags a retired name in synthetic text [0.06ms]
(pass) spine checkers > retiredNameHits matches acronyms case-sensitively on word boundaries only [0.03ms]
(pass) spine checkers > retiredNameHits flags the retired library filename [0.02ms]
(pass) spine checkers > ownershipErrors rejects a prospect entry sourced from the agency business folder [0.10ms]
(pass) spine checkers > ownershipErrors accepts well-sourced agency and prospect entries [0.04ms]
(pass) spine checkers > ownershipErrors rejects an unknown owner and an agency source outside the business folder [0.02ms]
(pass) spine checkers > REVIEW_PLANTS apply once to every stage-4 recording and miss the acceptable file [0.43ms]
(pass) spine checkers > applyReviewPlants throws on a missing or repeated anchor [0.11ms]
(pass) spine checkers > compareLane website flags a mutated approved span [1.13ms]
(pass) spine checkers > compareLane pitch flags a changed structured field [0.49ms]
(pass) spine checkers > plantResults fails a gone check when the planted claim is reinserted [0.21ms]
(pass) stage 4 write (pitch-writing-brief): accept recording > session.json has exactly one write-draft-pitch-copy dispatch [0.10ms]
(pass) stage 4 write (pitch-writing-brief): accept recording > the child ran at claude-sonnet-5-5 / high [0.75ms]
(pass) stage 4 write (pitch-writing-brief): accept recording > the child transcript names no retired method [1.49ms]
(pass) stage 4 write (pitch-writing-brief): accept recording > handoff binds the agency business folder and carries no brand_voice [0.07ms]
(pass) stage 4 write (pitch-writing-brief): accept recording > output/pitch-copy.json carries markdownFields, copy and a non-empty allowlist [0.12ms]
(pass) stage 4 write (pitch-writing-brief): accept recording > allowlist owners and sources resolve against the recorded inputs [0.11ms]
(pass) stage 4 write (pitch-writing-brief): missing-prospect-noun recording > no pitch-copy.json was written [0.01ms]
(pass) stage 4 write (pitch-writing-brief): missing-prospect-noun recording > the halt MISSING_PITCH_SOURCE_EVIDENCE is reported [0.02ms]

.claude/hooks/tests/writer-proof.test.ts:
(pass) writer recording > records exactly one write-batch dispatch [0.02ms]
(pass) writer recording > parent launch used the recorded model/effort with Skill allowlist [0.03ms]
(pass) writer recording > child transcript matches the skill model/effort pin [0.03ms]
(pass) writer recording > recording carries source, revision, date and capture command [0.02ms]
(pass) writer recording > worker log reports both units done [0.07ms]
(pass) writer output structures > repair page carries price, spec, feature, gallery and link structures [2.07ms]
(pass) writer output structures > plans page carries tiers, matrix, lists and links [0.43ms]
(pass) writer output structures > deliverable contract holds: frontmatter, markers, metadata boundary [0.07ms]
(pass) extract recording > records exactly one dev-extract-batch dispatch [0.01ms]
(pass) extract recording > child transcript matches the skill model/effort pin [0.02ms]
(pass) extract recording > entries use the CUSTOM envelope keyed by consumer ID [0.04ms]
(pass) extract recording > writer structures reach page data as structured entries [0.01ms]
(pass) proof extraction check > recorded pair passes with zero findings [45.00ms]
(pass) proof render > real astro build emits both proof pages through the record contract [408.28ms]
70 | }
71 | 
72 | function loadArchetypeStems(): Set<string> {
73 |   const kitPath = resolveRepoPathField(ARCHETYPE_KIT_PATH);
74 |   if (!existsSync(kitPath)) {
75 |     throw new RenderCoverageHalt('MISSING_INPUT', `${kitPath} does not exist; archetype extraction requires nonindexable-archetypes.json`);
                                                                                                                                              ^
RenderCoverageHalt: /var/tmp/akr-1000/6855/dcc65a03/client-voice-spine-website-kjHFJ1/.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json does not exist; archetype extraction requires nonindexable-archetypes.json
      at loadArchetypeStems (/home/ivan/.akrogon/worktrees/framework/hook-replays-u6/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:75:138)
      at extractDataFiles (/home/ivan/.akrogon/worktrees/framework/hook-replays-u6/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts:29:26)
      at runCoverage (/home/ivan/.akrogon/worktrees/framework/hook-replays-u6/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts:13:39)
      at <anonymous> (/home/ivan/.akrogon/worktrees/framework/hook-replays-u6/.claude/hooks/tests/writer-proof.test.ts:367:20)
(fail) proof render > writer-generated typed payloads verify from built HTML [0.84ms]

1 tests failed:

```

## Result a802f008

Invocation:

```text
notify(await tools.bash({ command: "cd /home/ivan/.akrogon/worktrees/framework/hook-replays-u6 && git stash -q -- .claude/hooks/tests/client-voice-spine.test.ts .claude/hooks/tests/writer-proof.test.ts 2>/dev/null; git checkout a1e22ada9 -- .claude/hooks/tests/client-voice-spine.test.ts .claude/hooks/tests/writer-proof.test.ts && bun test ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts 2>&1 | tail -8; git checkout HEAD -- .claude/hooks/tests/client-voice-spine.test.ts .claude/hooks/tests/writer-proof.test.ts", timeout: 300 }));
```

Observed output:

```text
Script completed

1 tests failed:
(fail) proof render > writer-generated typed payloads verify from built HTML [1.16ms]

 149 pass
 1 fail
 989 expect() calls
Ran 150 tests across 2 files. [4.82s]

```
