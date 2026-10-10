# Review B

Date: 2026-10-09. Phase: check.review (initial blind review).
Base: `9722632da1f732838e7a627376ec23a97ad38ad5`.
Reviewed head: `7f1526128e29fb6f4b869eea7fe1b8b41959f405`.
Verdict: **fix**.

## Fixes

### F1: Stage 4 does not replay the recorded delivery through the real media chain

Location: `.claude/hooks/tests/media-intake-spine.test.ts:204-237` and `:239-265`.

Source and trace: the committed builder transcripts contain the real HTML Write payloads, and the prep artifacts contain the real assignments and provenance. However, stage 4 constructs a separate one-photo/one-logo source tree, optimizes it independently, and runs staging and the adapter without consuming those recorded HTML payloads or stage 1's pool. The recording assertions only check session identity, binary-write calls, and historical request-path prefixes. They never validate the recorded HTML's staged references or join its delivered paths to the real staging/adapter output. The fixture tree has no standalone HTML or derivative files, and the test does not reconstruct them from transcripts.

Consequence today: the green spine does not prove that builder/assembler output consumes the bundle produced by the media chain. A recorded HTML reference to a missing or incorrect derivative is invisible to the replay. The report's claimed static containment verification and staged-path-reference replay are absent.

Criterion: brief 8 and 9, plan D8 and AC8/AC9 explicitly require recorded builder/assembler output replayed through real staging, provenance and adapter, with stage 1's pool feeding stage 4. This is a missing acceptance proof, not an extra coverage request.

Repair: connect the stage 1 pool to stage 4 and consume the recorded HTML and assignment outputs, validating their delivery references against real staged bytes and adapter results. Preserve recording provenance. Show a deliberate broken delivery reference makes the replay fail.

### F2: The child-tier check accepts Opus recordings against the required Sonnet pin

Location: `.claude/workflow/scripts/record-mockup-bundle.ts:273-284` and `.claude/hooks/tests/media-intake-spine.test.ts:174-185`.

Source and trace: all four committed sessions report child model `claude-opus-5-5`. Both capture and replay derive the expected model/effort from the same child transcript they check. The launch argv pins the parent to Sonnet, but the live skill manifests select Opus for the fork. Calling the real `checkChildTier` on each committed dispatch/transcript with `{model: 'claude-sonnet-5-5', effort: 'medium'}` returned `{pass:false, failure:'model-mismatch'}` for prep, b1, b2 and finalize. Each stored check nevertheless says `pass:true`.

Consequence today: `all_tier_pass` certifies identity consistency rather than the required model tier. The recordings fail the binding Sonnet-child requirement while selftest reports success.

Criterion: design's model-stage and media-chain rules and plan D7/D8 require a Sonnet 5.5 child and a replayed tier pin. An observed tier is evidence, not its own acceptance target.

Repair: compare children with an independently declared required pin, fail capture on a mismatch, and obtain compliant recordings. If the intended child tier is Opus, A must reconcile the binding plan/design instead of silently accepting it. Recordings must not be hand-patched.

### F3: The actual delivered logo is missing from provenance and the adapter

Location: `.claude/skills/_shared/scripts/mockup-bundle.ts:128-146`, prep `variant-planner.md` Steps 10/10.5, and recording `buildDeliveryFolders`.

Source and trace: the recorded prep copies the real brand logo to `assets/logo.svg`. Both units' committed prep manifests list that path alongside four pool derivatives. Finalize's captured filesystem listing confirms `assets/logo.svg` exists, and its captured HTML inspection shows both designs referencing it in header/footer. Both delivered provenance artifacts contain only the four `assets/photos/...` entries. `buildDeliveryFolders` copies the complete assets directory into each folder, while `resolveReviewedBundle` returns only provenance entries.

Consequence today: the logo shown in both reviewed designs has no source/hash binding and is omitted from the bundle-to-build adapter. The adapter can return a successful bundle even when that reviewed logo is absent or changed. The synthetic stage-4 test misses this because it has only a pool logo and no separately staged brand logo.

Criterion: brief 2 requires provenance for every staged file, brief 4 requires staged logos to be hash-bound, and brief 6 requires reviewed derivatives through the adapter. This is demonstrated by the real recorded walk, not a crafted input.

Repair: include the actual staged brand logo in provenance and adapter coverage, or make the production builder use a hash-bound staged logo already represented by provenance. Verify the real delivery's asset inventory against the map and show missing/corrupt reviewed-logo bytes fail.

## Verification

- Read brief, plan, design, report, ponytail guidance and affected skill/kit/prep/build/finalize/inline docs. Read unchanged input-resolution ownership, worker lane and Lens publishing contracts. No AREA.md changed, so no changed-area path listing was required. No debate artifacts exist (`debate: no`). No peer review was read.
- Clean worktree at the reviewed head. No code changes or commits during review.
- Ran configured dependency setup under the install lock, then `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/business-write-process.test.ts`: **28 pass, 0 fail, 286 assertions**, exit 0. Rerun justified by the specific replay/provenance concerns above.
- Ran the real child-tier verifier against the four committed sessions with the required independent Sonnet pin: all four returned `model-mismatch`. This is a criterion-specific proof, not a failed configured check or a base-code test failure, so no detached-base run applies.
- Compared committed prep manifest asset paths with provenance and traced the omitted logo through finalize tool results and HTML references.
- Reused the report's completed parity, contracts, selftest and typecheck evidence. It records 3045 passing selftests after repairing the leaf-caused browser-policy failure. No new code changes or missing configured-check results justify repeating the full suite.
- Documentation now teaches bundle-relative photo references. The remaining problem is the provenance gap for the real logo, not the removed media_path rule. Worker refusal covers the current Lens binary extensions and its boundary tests pass.
- `git diff --check` reports one extra blank line at the new test file's EOF. Cosmetic only, no blocking finding.

## Test-Change trailers

Reviewed all trailers in base..HEAD:

1. `.claude/hooks/tests/business-write-process.test.ts`: plan D5 cited for added worker binary-refusal cases. Existing expectations unchanged. Citation valid.
2. `.claude/hooks/tests/media-intake-spine.test.ts`: plan D8 / brief 9 cited for replacing the stage-4 stand-in. Citation valid, but F1 means the replacement does not yet satisfy the claimed outcome.
3. `.claude/hooks/tests/mockup-bundle.test.ts`: plan D9 / brief 7 cited for the added removed-rule scan. Existing expectations unchanged. Citation valid.
4. `.claude/hooks/tests/fixtures/media-intake/stage-4-mockup-bundle.standin.json`: plan D8 / brief 9 cited for deletion in the final citation commit. Deletion is authorized, but real replacement proof remains incomplete under F1.

## Operator actions

None. Status reports no missing required values. No external mutation, fixture creation on a live service, or credential access was needed.

## 2026-10-09 check.repair

Read both initial reviews for `7f1526128e29fb6f4b869eea7fe1b8b41959f405`. A reported ready with no Fixes. B's F1-F3 remain open. The code worktree is clean and unchanged from the reviewed head. No repair commits were made.

### Handed to A

- **F1:** The planned stage-1-to-stage-4 replay is missing. Stage 1 seeds `hero/home.jpg` and `team/lead.png`, whereas the recording seeds three differently named home photos and a pool logo. The repair must establish a shared real intake source and replay the recorded assignments/HTML against its staged paths and hashes, without rewriting recorded model output. This is the missing planned chain proof, coupled to F2/F3's replacement recording, rather than an isolated assertion fix.
- **F2:** A required live recording must replace all four Opus child runs, or A must explicitly reconcile the binding Sonnet-child plan/design with the skills' Opus frontmatter. B cannot edit plan/design in this pass. Capture and replay must check an independently declared required child pin, and capture must fail on mismatch before claiming success. Do not hand-patch the existing sessions.
- **F3:** Plan D2 currently restricts staging/provenance to photo-map entries and exposes no source input for the separately copied brand logo. A must reconcile that interface with the every-staged-file/logo criteria, or route the production logo through an already hash-bound entry. This changes producer instructions and therefore requires a new real recording under the design's recording rule. Include the actual reviewed logo in adapter coverage and verify missing/corrupt bytes fail.

These handoffs should be completed together so the recordings, provenance, HTML references and spine consume the same final implementation. The existing session capture already provides the concrete failure evidence for F2 and F3. For F1, demonstrate that an incorrect delivery reference turns the connected replay red.

### Evidence and disposition

No code changed, so no checks were rerun. The initial review's 28 passing targeted tests and the implementation report's passing configured checks remain applicable to this unchanged head. They do not establish the unmet acceptance outcomes in F1-F3. C2/C4/C6 remain unproven for the actual copied logo, C8 fails the binding child-tier requirement, and C8/C9 lack the connected replay. A must run every done-criterion proof and configured check after completing the repairs, with fresh recordings for changed model instructions. No operator-only action or reusable Nit remains.

Requested next phase: `check.fix`, slot A, because all remaining Fixes require the implementation owner's planned-unit/design/live-proof work.

## 2026-10-09 check.review after check.fix

Repair base: `7f1526128e29fb6f4b869eea7fe1b8b41959f405`.
Reviewed repair head: `9460a432b77bd776a1e4d999e97522d676f98aa3`.
Scope: repair diff only, earlier findings, amended plan and implementation report.
Verdict: **fix**.

### Earlier findings

- **F1 resolved for connected delivery replay.** The test now runs real intake on the recorded source pool, stages its output, verifies adapter bytes, and checks the real recorded HTML's local asset references against provenance. Both committed HTML files are byte-for-byte equal to their original builder transcript Write payloads. The negative case changes an actual photo reference and detects the missing derivative. The amended D8 explicitly describes this recorded-source chain rather than sharing the separate initial stage-1 test's pool.
- **F2 remains open at the binding requirement.** Capture and replay now compare with independent skill frontmatter, and capture fails on mismatch, so the self-derived expectation defect is repaired. However, A amended plan D7 to permit Opus children while design.md's model-stage paragraph and media-chain paragraph still explicitly require Sonnet 5.5 children. The unchanged recordings are still Opus. The report's statement that the plan was reconciled does not reconcile the binding design. Complete the authorized design/plan reconciliation or obtain the required compliant recordings. The README also still labels Sonnet simply as the model pin, without identifying it as the parent tier.
- **F3 code repaired, required recorded proof remains open.** Staging now includes prep-copied logo/font bytes and the adapter rejects missing/corrupt logo bytes. The amended plan documents the new asset kind. But variant-planner, page-planner and the inline producer instructions changed, and the recording still identifies source revision `90360490b804d585c71218f073d32f6857d2df71`. Its provenance still has four entries and omits `assets/logo.svg`. The replay explicitly adds the logo entry to the expected historical map in memory. This proves the new module against old output, not a real prep walk producing the corrected map. The binding no-hand-patching/re-record rule and brief 8 require a fresh capture covering the changed producer/staging behavior. Preserve the historical recording until a real replacement is available.

### F4: The repaired replay rejects a fresh recording from the repaired capture script

Location: `.claude/hooks/tests/media-intake-spine.test.ts`, connected replay assertion `expect(liveMap.entries).toHaveLength(recorded.files.length)` and construction of `expected`; `.claude/workflow/scripts/record-mockup-bundle.ts`, `buildDeliveryFolders` delivery export.

Realistic source and trace: the sanctioned recording command now runs the repaired staging module. Prep copies `assets/logo.svg`, staging produces four pool entries plus one `kind: 'asset'` entry, and `buildDeliveryFolders` exports that complete five-entry map as `delivery/assets/provenance.recorded.json`. Replay regenerates the same four-entry photo pool but demands its entry count equal the five-entry full provenance. It also assumes historical provenance predates the logo repair and unconditionally adds a logo entry. The current fixture passes only because it still contains the old four-entry map.

Verification: ran real `runPhotoIntake` and `stageMockupBundle` over the committed recorded sources with the actual recorded logo pre-copied as prep does. Output: `{"pool_entries":4,"captured_provenance_entries":5,"replay_length_assertion_would_pass":false}`. The probe's temporary tree was removed in `finally`.

Consequence today: completing the required fresh recording immediately makes the repaired connected-replay selftest fail. The new capture output and replay disagree on the same provenance interface. This defect was introduced by the repair and blocks brief 8/9 and amended D8.

Repair: compare pool entries with the pool subset of recorded provenance, validate the complete recorded map against real staging including its recorded asset entries, and remove the assumption that recorded provenance always lacks the brand logo. Verify against the freshly captured corrected delivery, without modifying the historical recording by hand.

### Verification and trailers

- Clean code worktree at the reviewed head. No review code edits or commits.
- Dependency setup completed under the configured install lock. `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts`: **17 pass, 0 fail, 224 assertions**, exit 0. Rerun justified by the repair changes.
- Both delivered HTML fixtures compared directly with their original transcript Write contents: exact matches. Historical recorded provenance still has four entries and no brand-logo entry.
- Reused A's report of passing repair typecheck, parity, contracts and full selftest (3048 pass). Full rerun adds no evidence for the missing fresh recording or design conflict. No configured command failed, so the detached-base rule does not apply.
- Repair trailers for `media-intake-spine.test.ts` and `mockup-bundle.test.ts` cite review-B findings and amended U6. Those sources authorize changing the replay and adding asset assertions. The existing-test changes are relevant to the repairs.
- No AREA.md changed. Changed prep docs explain absorption of asset copies. The unchanged recording documentation and binding design conflict are accounted for above. No operator-only action or reusable Nit.

Next requested phase: `check.repair`, because F2/F3 remain open and repair-introduced F4 must be fixed.

## 2026-10-09 check.repair round 2

Input head: `9460a432b77bd776a1e4d999e97522d676f98aa3`.
Repair head: `5e333695c`.
Latest open Fixes: F2, F3 and F4 from the re-check above. A's initial review had no Fixes. F1 remains resolved.

### F4 repaired

- Test commit `e4dc29c09`: moved the existing pool comparison unchanged into `verifyRecordedPool`, then exercised it with the complete provenance produced by real staging of the committed recording sources plus the prep-copied logo. No recording fixture was modified.
- Fail-before: `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` exited 1, **7 pass / 1 fail**. `F4: a fresh capture map includes the brand logo beside its pool entries` failed at the shared count assertion with **Expected length: 5; Received length: 4**.
- Fix commit `5e333695c`: pool comparisons use only recorded `photo`/`logo` entries and match the exact bundle-relative derivative path. Expected copied-asset entries come from the committed delivery asset bytes, rather than unconditionally appending a logo to historical provenance. Every recorded row, including copied-asset rows from a future complete capture, must equal its live staged row. The full staged inventory and adapter bytes remain checked.
- Pass-after: the same command exited 0, **8 pass / 0 fail, 140 assertions**. Both the historical connected replay and the real five-entry fresh-capture regression passed. Each commit has its own `Test-Change:` trailer citing F4. Only the spine test changed.

### Handed to A

- **F2:** The independent frontmatter check is fixed, but the binding design still says Sonnet children while amended plan D7 allows Opus. Required plan/design reconciliation or a compliant live recording belongs to A. B did not edit either document. Make parent and child tiers explicit in recording metadata.
- **F3:** The logo/adapter code is fixed, but the changed producer instructions and corrected provenance have not been recorded in a new real walk. This required live run belongs to A. The unchanged historical recording still omits the brand-logo provenance entry. Rebuild the consumer from the final committed implementation and record the corrected outputs without hand-patching evidence. F4's fix now permits a complete captured map with the copied logo.

No operator-only action or reusable Nit. No live recording or external mutation was attempted by B.

### Final verification

Every configured `checks` command ran with its printed install-lock setup and exited 0: `parity`, `contracts`, `test`, `test_changed` (with the configured AKROGON_BASE), and `selftest`. Parity: 23 pass. Contracts: ok, with the existing backlink-portfolio warnings. Selftest: **3049 pass, 5 todo, 0 fail, 20462 assertions**, 122.92 seconds. Additional hook typecheck exited 0.

Done-criterion replay/boundary command: `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/photo-intake-resolve.test.ts` exited 0: **36 pass, 0 fail, 367 assertions**. This covers staged-file hashes and logos (C2/C4), prep/pool currency and binary refusal (C3), pool-rerun independence and adapter failures (C5/C6), removed media_path rule (C7), and connected recording replay/stand-in replacement (C8/C9). C1's historical browser logs replay successfully. The required fresh live C1/C8 proof and design tier reconciliation remain the explicit F2/F3 handoffs, not claimed complete by these passing tests.

Check logs: `/tmp/akrogon-1000/mockup-asset-bundle-55ac5df48b1e/mockup-bundle-repair-checks-99r31zjv/` (`parity.log`, `contracts.log`, `test.log`, `test_changed.log`, `selftest.log`, `typecheck.log`, `criteria.log`). No command failed after repair, so no detached-base comparison applies. No merge checks were run. Temporary regression-test trees are removed in `finally`; no iteration-created helper files remain. The code worktree is clean at `5e333695c`.

Next requested phase: `check.fix`, slot A, for F2/F3 only. F4 is repaired and F1 remains resolved.

## 2026-10-09 final check.review after check.fix

Repair base: `5e333695c4a7ebd097d3fbbf168acdeaad0c4115`.
Reviewed head: `c376505318e218950d8a2f10742d1592d290cd65`.
Scope: latest repair diff, remaining F2/F3 and F4's compatibility with the new capture.
Verdict: **ready**.

### Finding disposition

- **F2 resolved.** Both binding design paragraphs now distinguish the Sonnet/medium parent launcher from children running the skill-declared Opus/medium pin, matching amended plan D7 and the independent capture/replay checks. The generated README explicitly records both tiers. All four fresh child sessions pass the declared pin in replay.
- **F3 resolved.** A replaced the recording with a real walk captured at `fb535e3ade16f2523cc234549e372251789c0206`, timestamp `2026-10-09T12:03:25.896Z`. Prep and both final delivery maps now include `assets/logo.svg` as the fifth entry. Its SHA-256 is `445faedbad1e7ecf8ff133420b8526528e494840aafd501f207a3b38387fda79`. All five committed delivered assets hash to their provenance entries. Both per-folder maps equal the recorded delivery map. The connected real intake/staging/adapter replay passes on these corrected outputs.
- **F1/F4 remain resolved.** Both freshly recorded HTML fixtures exactly match their corresponding child transcript Write payloads. The connected reference check passes, its deliberate missing-photo negative passes, and the five-entry capture regression passes. The fresh recording works with the repaired pool/copy partition.

### Verification

Dependency setup completed under the configured install lock. `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts` exited 0: **18 pass, 0 fail, 241 assertions**. Rerun justified by the replaced recording fixtures.

Independently compared both committed HTML pages with the recorded builder Write contents, hashed all five delivery assets, compared the complete per-folder provenance maps, and inspected both mount logs for each folder. Each mount has five non-favicon requests, all HTTP 200 and contained within that folder prefix. The committed Playwright output reports **2 passed** with fresh traces, and the walk metadata identifies the final repaired source revision and four new session IDs.

Reused A's completed full selftest evidence for this fresh recording: **3049 pass, 0 fail**. B's prior configured parity/contracts/test/test_changed/typecheck checks passed for the repaired code. The latest executable-code change only clarifies generated recording metadata. No further rerun or detached-base comparison is warranted. No merge checks ran in review.

Latest `Test-Change:` trailer cites the recording fixture tree as a batch and names F2/F3 plus brief criterion 8. That source authorizes replacing the old recording after the producer/provenance repair, including obsolete page, session, log and trace artifacts. Fresh session IDs and exact transcript-to-HTML matches support the replacement recording claim. No AREA.md changed. The changed recording docs match the reconciled design. No new repair-introduced defect, reusable Nit, or operator action remains.

No code edits or commits during this review. Code worktree clean at the reviewed head. Requested next phase: `merge`, slot B.

## 2026-10-09 merge solo rebase

Attempt: `1833a293-b2d9-4889-bd7d-fc97d7e70114`. Prior reviewed head: `c376505318e218950d8a2f10742d1592d290cd65`. Old base: `9722632da1f732838e7a627376ec23a97ad38ad5`. Fetched/rebased target and refreshed AKROGON_BASE: `67cad2b48441842fab5990b4b7c03b8928a78322`. Resolved head: `8445f495a512f45bcef58a8892c27342a91fd687`.

Conflicts: business-write-process.test.ts appended video and mockup cases, both preserved; media-intake-spine.test.ts imports/stage declarations and appended stage-3/stage-4 tests, both preserved. Stage 2/3 stand-ins remain deleted by their landed owners, and this leaf deletes only stage 4. A scoped follow-up commit preserves the original top-level stage-3 test closure and registers stage 4 separately, with a Test-Change citation. No assertion or recording bytes were changed. Automatic upstream doc context changes remain preserved.

Range comparison before checks:

```text
 1:  f8e592693 =  1:  ab4632ac0 feat: add mockup bundle staging, provenance map and build adapter
 2:  8cb15ad9f !  2:  92126c8f4 fix: refuse worker binary writes under declared output windows
    @@ Commit message
         Test-Change: .claude/hooks/tests/business-write-process.test.ts plan D5/AC1-AC4 added worker binary-write refusal cases; no existing expectation changed
     
      ## .claude/hooks/tests/business-write-process.test.ts ##
    -@@ .claude/hooks/tests/business-write-process.test.ts: test('photo intake: unattributed writes unchanged during optimizer window', () =
    +@@ .claude/hooks/tests/business-write-process.test.ts: test('video intake: unattributed writes unchanged during optimizer window', () =
          expectAllow(runWrite('.spec/shared/business/brand/voice.md', '# hello'), 'unattributed Write');
        });
      }, { timeout: 60000 });
 3:  6a3928ddc !  3:  685f17be9 docs: drop media_path resolution rule for staged mockup bundles
    @@ .claude/skills/design-create-mockup/SKILL.md: execution_log_entry:
     +| Delivery folder containment | Every `<img src>` resolves inside the delivery folder (`assets/…` relative to the HTML file); workers never write binaries. | `build/variant-builder`, `build/page-builder`, `finalize/variant-assembler` |
      | Page mode lock | Page Mockups Mode preserves the chosen variant aesthetic and component classes. | `prep/page-planner`, `build/page-builder`, `finalize/page-assembler` |
      | Output contracts | Preserve variant HTML, notes, and photo treatment deliverables. | `finalize/variant-assembler`, `finalize/page-assembler` |
    - | Refine shared-string parity | Every applied content edit writes one shared replacement string into both the HTML and the paired writer deliverable in the same step. | `phases/whole-skill-mockup-refine` |
    + | Refine shared-string parity | Refine writes one shared replacement string into the HTML and records it in the round block. The writer applies that string to the paired writer deliverable after refine returns. Refine never writes the writer deliverable. | `phases/whole-skill-mockup-refine` |
     
      ## .claude/skills/design-create-mockup/kit/contracts.md ##
     @@ .claude/skills/design-create-mockup/kit/contracts.md: Canonical checklist used by `build/page-builder` (self-check) and `finalize/page
 4:  24de5704f =  4:  5d77a39ca test(mockup-bundle): record mockup bundle walk with prefix escape proof (U4)
 5:  a12c40c4a !  5:  159e0e87e test: land media spine stage 4 mockup bundle replay
    @@ .claude/hooks/tests/fixtures/media-intake/stage-4-mockup-bundle.standin.json (de
     
      ## .claude/hooks/tests/media-intake-spine.test.ts ##
     @@
    -  *   | 5. Video group: builder output for video uses, then the typed video group through staging and the adapter | mockup-video-delivery | Builder replays a recorded real run. The extension of staging and the adapter runs real. |
       *   | 6. Site publisher: assignment manifest and pool to `public/`, then a fixture Astro build that consumes the URLs | site-media-publisher | real |
       *
    -- * Stage 1 runs real here (photo-intake-optimizer); stages 2-6 are labelled
    -- * hand-written stand-ins until each owner leaf lands and replaces its own.
    -+ * Stage 1 runs real here (photo-intake-optimizer); stage 4 replays the
    -+ * committed mockup-bundle recordings and runs staging plus the adapter real
    -+ * (mockup-asset-bundle); the other stages are labelled hand-written stand-ins
    -+ * until each owner leaf lands and replaces its own.
    +  * Stages 1-2 run real here (photo-intake-optimizer, video-intake-optimizer);
    +- * stage 3 replays the assignment recordings and runs assign/check real.
    +- * Stages 4-6 remain labelled hand-written stand-ins.
    ++ * stage 3 replays assignment recordings and runs assign/check real, and
    ++ * stage 4 replays mockup recordings with real staging and the adapter.
    ++ * Stages 5-6 remain labelled hand-written stand-ins.
       */
      import { describe, expect, test } from 'bun:test';
    - import { createHash } from 'node:crypto';
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: import {
    -   runPhotoIntake,
    -   type PhotoMap
    - } from '../../skills/_shared/scripts/photo-intake-optimizer';
    -+import { resolveReviewedBundle, stageMockupBundle } from '../../skills/_shared/scripts/mockup-bundle';
    -+import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
    -+import { LENS_MOCKUP_CONTENT_TYPES } from '../../../integrations/lens/mockup-types';
    + import { spawnSync } from 'node:child_process';
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: import { createRequire } from 'node:module';
    + import * as os from 'node:os';
    + import * as path from 'node:path';
    + import sharp from 'sharp';
    +-import { checkChildTier } from '../../workflow/scripts/lib/session-trace';
    +-import type { SkillDispatchRecord, TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
    + import {
    +   MANAGED_PHOTOS_REL,
    +   PHOTO_MAP_REL,
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: const FFPROBE = (require_('ffprobe-static') as { path: string }).path;
    +  * written against them for pass two, mirroring the real review cycle. */
    + const REVIEW_RE = /video revision ([0-9a-f]{64}), caption revision (\S+)\)/;
      
    - const FIXTURE_DIR = path.resolve(import.meta.dir, 'fixtures', 'media-intake');
    ++import { resolveReviewedBundle, stageMockupBundle } from '../../skills/_shared/scripts/mockup-bundle';
    ++import { checkChildTier, type TranscriptEntry, type SkillDispatchRecord } from '../../workflow/scripts/lib/session-trace';
    ++import { LENS_MOCKUP_CONTENT_TYPES } from '../../../integrations/lens/mockup-types';
    ++
     +const MOCKUP_FIXTURE = path.resolve(import.meta.dir, 'fixtures', 'mockup-bundle');
     +const MOCKUP_RECORDINGS = path.join(MOCKUP_FIXTURE, 'recordings');
     +const MOCKUP_EVIDENCE = path.join(MOCKUP_FIXTURE, 'evidence', 'mockup-bundle');
    @@ .claude/hooks/tests/media-intake-spine.test.ts: import {
     +  fs.mkdirSync(path.dirname(abs), { recursive: true });
     +  fs.writeFileSync(abs, bytes);
     +};
    - 
    ++
      const STANDINS: { file: string; owner: string }[] = [
    -   { file: 'stage-2-video-intake.standin.json', owner: 'video-intake-optimizer' },
    -   { file: 'stage-3-assignment.standin.json', owner: 'image-slot-assignment' },
     -  { file: 'stage-4-mockup-bundle.standin.json', owner: 'mockup-asset-bundle' },
        { file: 'stage-5-video-group.standin.json', owner: 'mockup-video-delivery' },
        { file: 'stage-6-site-publisher.standin.json', owner: 'site-media-publisher' }
      ];
     @@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    -     expect(map.entries.find((e) => e.source_path.endsWith('hero/home.jpg'))!.width).toBe(1920);
    +     expect(rejected.map.holds[0].reason).toContain(degraded.verdict);
        }, { timeout: 120000 });
      
    --  test('C9 stages 2-6: labelled hand-written stand-ins await their owners', () => {
    +-  test('C9 stages 4-6: labelled hand-written stand-ins await their owners', () => {
     +  test('C9 unowned stages: labelled hand-written stand-ins await their owners', () => {
          for (const { file, owner } of STANDINS) {
            const abs = path.join(FIXTURE_DIR, file);
            expect(fs.existsSync(abs), `${file} committed`).toBe(true);
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    -       expect(standin['owner'], `${file} owned`).toBe(owner);
    -     }
    -   });
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
    +   } finally {
    +     fs.rmSync(tmp, { recursive: true, force: true });
    +   }
     +
     +  // Stage 4 (mockup bundle): the four recorded sessions replay as evidence —
     +  // dispatch skill, transcript-derived tier pin, no binary Write/Edit in a
 6:  36e4cc51a =  6:  615627d19 fix: allowlist mockup-bundle e2e spec under default browser policy
 7:  7f1526128 =  7:  114b6bba8 test: cite mockup bundle stage-4 stand-in deletion
 8:  9460a432b !  8:  f2a9cf91d fix: bind brand logo in mockup provenance, declare tier pin, replay recorded delivery
    @@ .claude/hooks/tests/fixtures/mockup-bundle/delivery/sources/logos/logo.png (new)
     
      ## .claude/hooks/tests/media-intake-spine.test.ts ##
     @@ .claude/hooks/tests/media-intake-spine.test.ts: import {
    -   runPhotoIntake,
    -   type PhotoMap
    - } from '../../skills/_shared/scripts/photo-intake-optimizer';
    --import { resolveReviewedBundle, stageMockupBundle } from '../../skills/_shared/scripts/mockup-bundle';
    +   type QualityJudgment,
    +   type VideoMap
    + } from '../../skills/_shared/scripts/video-intake-optimizer';
     +import { resolveReviewedBundle, stageMockupBundle, type BundleFileEntry } from '../../skills/_shared/scripts/mockup-bundle';
    - import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
    ++import { checkChildTier, type TranscriptEntry, type SkillDispatchRecord } from '../../workflow/scripts/lib/session-trace';
     +import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
    - import { LENS_MOCKUP_CONTENT_TYPES } from '../../../integrations/lens/mockup-types';
    ++import { LENS_MOCKUP_CONTENT_TYPES } from '../../../integrations/lens/mockup-types';
      
      const FIXTURE_DIR = path.resolve(import.meta.dir, 'fixtures', 'media-intake');
    + const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: const FFPROBE = (require_('ffprobe-static') as { path: string }).path;
    +  * written against them for pass two, mirroring the real review cycle. */
    + const REVIEW_RE = /video revision ([0-9a-f]{64}), caption revision (\S+)\)/;
    + 
    +-import { resolveReviewedBundle, stageMockupBundle } from '../../skills/_shared/scripts/mockup-bundle';
    +-import { checkChildTier, type TranscriptEntry, type SkillDispatchRecord } from '../../workflow/scripts/lib/session-trace';
    +-import { LENS_MOCKUP_CONTENT_TYPES } from '../../../integrations/lens/mockup-types';
    + 
      const MOCKUP_FIXTURE = path.resolve(import.meta.dir, 'fixtures', 'mockup-bundle');
      const MOCKUP_RECORDINGS = path.join(MOCKUP_FIXTURE, 'recordings');
      const MOCKUP_EVIDENCE = path.join(MOCKUP_FIXTURE, 'evidence', 'mockup-bundle');
    @@ .claude/hooks/tests/media-intake-spine.test.ts: import {
      
      const writeSourceFile = (specRoot: string, rel: string, bytes: Buffer): void => {
        const abs = path.join(specRoot, SOURCE_PHOTOS_REL, rel);
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    -   });
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
    +   }
      
        // Stage 4 (mockup bundle): the four recorded sessions replay as evidence —
     -  // dispatch skill, transcript-derived tier pin, no binary Write/Edit in a
    @@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', (
        interface MockupSession {
          session_id: string;
          dispatch: {
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
            .filter((line) => line.trim() !== '')
            .map((line) => JSON.parse(line) as TranscriptEntry);
      
    @@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', (
        // Same extension contract record-mockup-bundle.ts scans with: every staged
        // type minus text types, plus .svg (binary-shaped to the write gate).
        const BINARY_WRITE_EXTS = new Set(
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
              const entries = readMockupTranscript(dir);
              const assistants = entries.filter((entry) => entry.type === 'assistant');
              expect(assistants.length, dir + ' has assistant entries').toBeGreaterThan(0);
    @@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', (
            }
            expect(walk.all_tier_pass).toBe(true);
            expect(walk.stages.map((s) => s.name)).toEqual(STAGE4_SESSIONS.map((s) => s.dir));
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
            }
          });
      
 9:  e4dc29c09 !  9:  a5d9a9f01 test: reproduce fresh mockup capture provenance mismatch
    @@ Commit message
         Test-Change: .claude/hooks/tests/media-intake-spine.test.ts review-B F4: reproduce four pool entries versus five captured provenance entries using real staging
     
      ## .claude/hooks/tests/media-intake-spine.test.ts ##
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
          return { bundleDir, provenanceFiles: provenance.files, recorded };
        };
      
    @@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', (
        // Same extension contract record-mockup-bundle.ts scans with: every staged
        // type minus text types, plus .svg (binary-shaped to the write gate).
        const BINARY_WRITE_EXTS = new Set(
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
      
            // Stage 1 reproduces the recorded pool: each map output basename lands
            // in the recorded provenance with the same derivative hash.
    @@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', (
      
            // Live staging equals the recorded provenance plus the absorbed
            // assets/logo.svg 'asset' entry (F3): the recorded provenance predates
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
            }
          }, { timeout: 120000 });
      
10:  5e333695c ! 10:  314e3421e fix: replay pool and copied mockup assets separately
    @@ Commit message
         Test-Change: .claude/hooks/tests/media-intake-spine.test.ts review-B F4: complete captured provenance includes copied assets beyond the photo pool and must retain their recorded hashes
     
      ## .claude/hooks/tests/media-intake-spine.test.ts ##
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
        };
      
        const verifyRecordedPool = (liveMap: PhotoMap, recordedFiles: BundleFileEntry[]): void => {
    @@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', (
            expect(provEntry, entry.output_path + ' reproduced in recorded provenance').toBeDefined();
            expect(provEntry!.derivative_hash).toBe(entry.output_hash);
          }
    -@@ .claude/hooks/tests/media-intake-spine.test.ts: describe('media intake spine', () => {
    +@@ .claude/hooks/tests/media-intake-spine.test.ts: test('two-member template family binds distinct picks through assignment, repair
            const liveMap = JSON.parse(fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8')) as PhotoMap;
            verifyRecordedPool(liveMap, recorded.files);
      
11:  fb535e3ad = 11:  4b2c6f189 fix: record child tier and parent pin separately in walk README
12:  c37650531 = 12:  75149a223 test: re-record mockup bundle walk with logo-bound provenance
 -:  --------- > 13:  8445f495a fix: preserve stage boundaries after media spine rebase
```

### Merge check failure

Tested head: `8445f495a512f45bcef58a8892c27342a91fd687`. Rebase target: `67cad2b48441842fab5990b4b7c03b8928a78322`.

The configured `parity` command exited 1 during its mandatory `bun install --frozen-lockfile` setup, before parity tests ran. The npm `bun` dependency postinstall attempted to download the pinned canary platform package and received:

```text
404: https://registry.npmjs.org/@oven/bun-linux-x64/-/bun-linux-x64-1.4.2-canary.20261007.1+bd599f5.tgz
Error: Failed to install package "bun"
error: postinstall script from "bun" exited with 1
```

Log: `/tmp/akrogon-1000/mockup-asset-bundle-55ac5df48b1e/mockup-bundle-merge-checks-d2kmypnp/parity.log`. No remaining check or merge-check ran after this failure. No tested-head authorization or push occurred. This is a failed configured check, not an operator-only permission problem. Per the merge red-check rule, hand to A through `check.fix` with the merge attempt ID. A must repair the unavailable pinned dependency using a real installable package/source, then rerun all configured checks and merge checks before landing. Do not bypass frozen-lockfile setup or silently skip the failed postinstall.

## 2026-10-09 check.review of merge dependency repair

Repair base: `8445f495a512f45bcef58a8892c27342a91fd687`.
Reviewed head: `36d3c7f9839f3c18df466ef03f80581b744dd6ee`.
Verdict: **ready**.

Scope: only the dependency repair since the failed merge. The exact Bun devDependency and corresponding platform lock entries move from `1.4.2-canary.20261007.1` to `1.4.2-canary.20261008.1`. The runtime regression test changes only its required revision prefix from `bd599f5af` to `620b50f6a`. The actual spawnSync/GC regression scenario and its assertions remain intact. The lockfile now records Bun's existing package.json trusted-dependency declaration. No unrelated code changed.

The merge-install blocker is resolved. B ran the configured install setup under its install lock: `bun install --frozen-lockfile` exited 0 with no lock changes. The installed project runtime reports revision `620b50f6a`. Under `node_modules/.bin/bun`, the runtime-pin tests passed **2/2**, including the deterministic spawnSync/finalizer reproduction that motivates this dependency.

`bun run hooks:parity` passed **23/23** under the project runtime. The mockup bundle, integrated media spine and business-write process suites passed **42 tests, 0 failures, 451 assertions**, including all rebased video/assignment stages and the mockup replay/F4 regression. No assertion or stage was lost in the solo rebase.

Reused A's report of successful clean frozen install, contracts and full selftest (**3308 pass, 0 fail**) for this repaired head. This review did not run merge-only checks. The merge seat must complete its full configured check set before pushing. No failed check or specific unresolved concern requires a detached-base run or another full review rerun.

The single new `Test-Change:` trailer names `.claude/hooks/tests/bun-runtime-pin.test.ts` and cites the observed merge-install failure and installed fixed build as its source. This is a valid change to the old build-specific expectation, preserving the actual regression protection. Read the runtime test's contract and package script wiring. No documented behavior changed, and no AREA.md changed. F1-F4 remain resolved. No new Fix, reusable Nit, or operator action.

Code worktree clean at the reviewed head. No review code edits or commits. Requested next phase: `merge`, slot B.

## 2026-10-09 merge applied top verification

Attempt: `4dcb6807-40fa-4c5e-8746-bfaadad256af`.
Recorded and tested top: `36d3c7f9839f3c18df466ef03f80581b744dd6ee`.
Refreshed AKROGON_BASE / batch base: `67cad2b48441842fab5990b4b7c03b8928a78322`.
Batch has no carried members. Worktree was clean and HEAD matched the supplied top. No fetch, rebase or code commit occurred in this applied-top pass.

Every configured check and merge check ran with its printed frozen-lockfile install setup under the install lock, and exited 0:

- `parity`: 23 pass, 0 fail.
- `contracts`: contracts ok, with existing backlink-portfolio warnings.
- `test`: parity and contracts passed.
- `test_changed`: required AKROGON_BASE set to the refreshed batch base; parity and contracts passed.
- `selftest`: 3308 pass, 3 todo, 0 fail, 21718 assertions, 142.37 seconds.
- Merge `verify`: full `bun run framework:verify` completed successfully, including its selftest, deployment/rendering integrations, version migration, factory, content and runner-reporting suites. Final core result exited 0 (436.27 seconds for core).

Logs: `/tmp/akrogon-1000/mockup-asset-bundle-55ac5df48b1e/mockup-bundle-merge-checks-3viey6fx/` (`parity.log`, `contracts.log`, `test.log`, `test_changed.log`, `selftest.log`, `verify.log`). No check failure or advisory command. No live fixture mutation or operator action.

Completion-owner context inspected: mockup-build ISSUE.md and mockup-delivery EPIC.md. This batch lands only mockup-asset-bundle. The sibling mockup-video-delivery remains in plan.synthesis, so neither parent owner is completed by this landing. Broadcast only if the merged command nevertheless reports a completion owner.

The first `merged --check` refused the test-generated untracked `scripts/__pycache__/verify-canonical-pull-fixture.cpython-314.pyc` under test-audit-backlink-portfolio. Removed only that generated cache, verified its contents were Python bytecode, and removed the now-empty cache directory. No tracked code changed. The same `merged --check` then returned `ok`, recording this tested top and accepting its Test-Change citations.

Final `akrogon phase mockup-asset-bundle merged --slot B --attempt 4dcb6807-40fa-4c5e-8746-bfaadad256af` exited 0 and returned `moved merged`. The command owned the push and state transition. It printed no issue-complete or epic-complete line, so no completion broadcast was due.
