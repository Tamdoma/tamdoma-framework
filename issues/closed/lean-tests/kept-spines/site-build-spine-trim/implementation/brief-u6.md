# Sub-brief U6 — Media chain trim (media-intake spine + mockup-video + mockup-bundle)

Worktree: /home/ivan/.akrogon/worktrees/framework/site-build-spine-trim-u6. Creation commit: a68771f027cb807fdd90e9891556d4f9f59483f2.

## 1. Goal

Trim the media-intake spine and the two mockup fixture folders. Decision IDs from the leaf plan: D1/D2 (outcome definition, ledger), D4 (planted reds), D5/D6 (fixture trim, transcript contract), plan §4.4 (media keep list). You own exactly:

- `.claude/hooks/tests/media-intake-spine.test.ts`
- `.claude/hooks/tests/fixtures/mockup-video/`
- `.claude/hooks/tests/fixtures/mockup-bundle/`

## 2. Numbered acceptance criteria

1. `media-intake-spine.test.ts` trimmed per the binding keep list in section 4; after-run green via junit; normalized testcase diff vs `implementation/baseline/media-intake-spine.xml` (20 cases) matches the ledger exactly.
2. Both fixture folders hold only files a reader or capture names, proven by deletion run: every reader in section 6's list green after deletions. Transcripts in `recordings/` stripped per consumer contract, ≥70% byte-reduction target per transcript.
3. T4 frozen paths byte-unchanged: `mockup-video/delivery/**` (38 files) and `mockup-bundle/delivery/**` (13 files) are capture inputs — sha256 verified against `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/baseline/t4-frozen-paths.txt` at the end, all equal. NOTHING under either `delivery/` tree is deleted or modified — the freeze covers them entirely. (Duplicate removal therefore applies only outside delivery/; a duplicate pair whose both copies live under delivery/ stays, ledgered as frozen.)
4. Duplicate scan resolution: inventory lists byte-identical groups (in implementation/inventory.md — read it). For each group where copies exist OUTSIDE delivery/: delete copies no reader/capture/provenance names, proven by deletion run. Groups entirely inside delivery/ stay frozen.
5. Size sweep: after trim, list every file over 512KB remaining in the two folders with its waiting reader in the ledger. Candidates you should resolve: `mockup-bundle/e2e/**/trace.zip` (367KB+280KB — playwright traces of past manual runs; if no reader consumes them they are deletable), `delivery/media/videos/tour/intro-clip.mp4` (548KB) and `delivery/media/videos/hero/bg-loop.mp4` (405KB) — delivery files are frozen; if over 512KB they go on the exception list, not the bin.
6. Planted red recorded: flip one byte in a committed pool photo copy in place → stage-4 provenance hash red; capture, `git checkout` restore. The spine's existing negative cases (ghost url etc.) count as planted-defect proofs by construction — name them in the ledger.
7. Unwired e2e specs: attempt `npx playwright test .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts` and the mockup-video spec ONCE each, exactly as their header comments direct, through run-check. If they are unrunnable in this harness (missing server, missing env), record the exact error in the ledger — no repair, wiring is out of scope. Do not install anything beyond the repo's own deps to make them run.
8. No file added outside owned paths.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/media-intake-spine.test.ts` (whole file)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/inventory.md` — exact reader lists, duplicate scan, consumer contract
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/baseline/media-intake-spine.xml` and `baseline/t4-frozen-paths.txt`
- `.claude/hooks/tests/fixtures/mockup-video/README.md`, `mockup-bundle/README.md` — provenance contracts (if your deletions make these READMEs describe files that no longer exist, update the README line minimally — they live inside your owned folders; this is the one doc edit allowed)

## 4. Change list and needed interfaces

**Test trim (20 → ~14)**, binding keep list:

- KEEP: stage-1 photo intake; stage-2 video intake; stage-3a audit gaps; stage-3a repair identity; stage-3a provenance collapsed to one tier case; stage-3b real assign incl. the UNASSIGNED_PAGE refuse; by_page family; recorded template repair pre-assembly; two-member distinct fills; stage-4 collapsed tier case, connected replay + red arm + walk folders case; stage-5 same shape; stage-6 all three (map/publish/check/build, brand lane, red restore).
- DROP: the stage-4 binary-write scan (R-REC — transcript hygiene, not a pipeline outcome).
- Classes: R-DUP same-outcome duplicate, R-FORM text pin, R-DETAIL internal step, R-REC recording hygiene, R-MERGE collapse, R-STANDIN, R-SCRATCH. KEEP means objective pipeline result: verdict, finding code, required field, byte/value equality, refuse behavior.

**Fixture trim** per folder:

1. Static scan first: `git grep` for file/dir names across the tracked tree; readers for these folders include `mockup-bundle.test.ts`, `site-media-publisher.test.ts`, `driver-failure-mode.test.ts`, `recorder-proof-isolation.test.ts`, `scratch-writer-isolation.test.ts`, `recording-driver-cleanup.test.ts`, `context-acceptance-consumer-lock.test.ts` (+ lib `context-acceptance-consumer.ts`), `browser-owner.test.ts` (in `.claude/skills/_shared/libraries/browser-owner/`), playback-probe lane (`test:playback-probe` runs `bun test .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`), capture/record scripts (frozen, never run), `integrations/lens/scripts/prove-mockup-video.ts`, `.claude/skills/_shared/scripts/mockup-bundle.ts`, `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — determine what each actually reads before deleting anything.
2. Transcript strip: recordings in both folders — keep envelope `type`, `agentId`, `sessionId`, `effort`, `message.model`; keep `message.content` blocks only where a test inspects them (grep media-intake-spine and the other readers first).
3. Deletion run: delete candidates; run every reader green (section 6); restore on red, ledger as read.
4. Duplicates per criterion 4.

**Interfaces**: `akrogon run-check --name <label> -- <cmd>` for all evidence; ledger to `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/ledger-u6.md`.

## 5. Do-not, reasons and exceptions

- Do not write new test files or permanent tests. Exception: none.
- Do not edit outside your three owned paths. Exception: the two fixture README one-line updates allowed in section 3; nothing else. A red outside reader means restore, never fix the reader.
- Do not modify or delete anything under either `delivery/` tree — byte-frozen as capture inputs. Exception: none.
- Do not run the record/capture scripts — paid live calls. Exception: none.
- Do not weaken assertions to reach green. Exception: none — red you cannot explain is a mismatch return.
- Never `git stash`; commit WIP and squash with `git reset --soft <creation commit>` before returning. Reason: one stash shared across all worktrees.
- Unattended commands only: no human waits, no poll/sleep loops, slow commands once in the foreground with timeout above expected run time. Harness denials re-expressed inside the same grant only; no permitted formulation is a mismatch with the denial verbatim. Reason: no human answers a seat's command.
- Mismatch instead of scope/interface change; exception is a revised brief from A.
- Planted-red mutations are temporary in-place edits restored with `git checkout` immediately after capture — never committed.
- No `pkill -f`/`killall`/pattern kills — they hit other leaves' processes; use `akrogon stop-run <run-id>` if a run you started must stop.

Restated: delivery trees, other people's files and assertion strength are untouchable; the only escape is a mismatch return to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read inventory.md, baselines, the test file, the READMEs.
2. Grep media-intake-spine + all readers for what they read in both folders; write the exact keep-map.
3. Trim the test file per the keep list; run green + junit; normalized diff vs baseline must equal ledger (criterion 1).
4. Planted red per criterion 6; capture; restore (evidence).
5. Transcript strips; duplicate resolution; deletion run with readers green: `media-intake-spine.test.ts`, `.claude/hooks/tests/mockup-bundle.test.ts`, `.claude/hooks/tests/site-media-publisher.test.ts`, `.claude/hooks/tests/driver-failure-mode.test.ts`, `.claude/hooks/tests/recorder-proof-isolation.test.ts`, `.claude/hooks/tests/scratch-writer-isolation.test.ts`, `.claude/hooks/tests/recording-driver-cleanup.test.ts`, `.claude/hooks/tests/context-acceptance-consumer-lock.test.ts`, `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts`, and the playback-probe lane `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` — each through run-check (criteria 2-4).
6. Unwired e2e attempts per criterion 7.
7. T4 hash re-verification over both delivery trees vs baseline manifest (criterion 3).
8. Size sweep per criterion 5.
9. README one-line updates if inventory changed.
10. Write ledger-u6.md: KEEP/DROP/MERGE lines, deletions/restorations, duplicate decisions per group, transcript byte counts, red-proof and e2e-attempt log paths, >512KB exception list.
11. `git reset --soft` + single commit ending with `Test-Change: .claude/hooks/tests/media-intake-spine.test.ts leaf plan D1/§4.4 trim` trailer. Fill report lines.

Advisory size: about 3 files plus deletions, under 110 turns.

## 7. Commands

- `bun test --isolate --reporter=junit --reporter-outfile=<path> ./.claude/hooks/tests/media-intake-spine.test.ts`
- Reader tests: `bun test --isolate ./<path>` per file
- All evidence through `akrogon run-check`; never `akrogon verify`.

## 8. Done-when, evidence and report

Done when all criteria hold with run-check citations, ledger written, one commit carries everything.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
