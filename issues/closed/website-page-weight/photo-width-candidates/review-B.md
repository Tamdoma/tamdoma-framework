# Review B: photo-width-candidates

Date: 2026-10-29. Phase: `check.review`. Verdict: **fix**.

Base: `ce138ba63478e5b7c7b2ef732d08e257042187dc`.
Reviewed head: `58333d96c9c256cc26d1ae6a1639589139171f80`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/photo-width-candidates`.

Reviewed the full base-to-head diff, brief, locked design, plan, implementation report, affected phase/contract/checklist pages, reference index and area entry points. No peer review was read. No code or tests were changed, and no commits were made.

## Fixes

### F1: The largest published file is absent from the candidate list

Location: `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts:680-700`.

Source and trace: a published 1600×900 reviewed photo, and the criterion-1 pool fixture, produce candidates at 640 and 1024 only. `planMedia` builds the list exclusively from `candidateOf` items and never appends `{url: entry.url, width: entry.width}`. Wiring copies that list verbatim and OptimizedImage emits it verbatim as a width-descriptor `srcset`.

Consequence today: a desktop or high-density layout needing more than 1024 pixels cannot select the published 1600-pixel original from the responsive list. With width descriptors, the original `src` does not add a width candidate. This violates brief criterion 1 and locked Q1's largest-last requirement. The existing satellite precedent explicitly appends the source at `site-dist.ts:641`.

The new publisher assertions (`site-media-publisher.test.ts:1287`, `:1335`, `:1393`), remote-image expectations and map/wiring examples encode the incomplete list. Plan D1/D3 and the report's claim of compliance therefore do not satisfy the locked contract.

Required result: candidate-bearing entries include the largest published URL at its actual width last, without another encoded file. Preserve the no-candidate behavior for photos with no smaller rendition. Correct the affected expectations/examples. The first-paint gate must still require a **smaller** candidate, rather than accepting the largest member merely because it already appears in `img.src`.

Evidence: `check review-b-publisher-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation/check-review-b-publisher-proof-1793278215008-2636534.log`, read back with `akrogon log`.

### F2: Reviewed composition identities lose their photo candidates

Location: `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts:577` and `:692`.

Realistic source: the real `assignImageSlots` producer writes a reviewed CUSTOM composition's `/.spec/shared/mockup/bundle/assets/photos/home/hero.webp` identity. This is the established producer-to-publisher path already exercised by `site-media-publisher.test.ts:711`, not an invented alias shape.

Trace: the bundle lane derives candidates under `assets/photos/home/hero.webp`. The reviewed-assignment branch copies the parent item to the producer's identity, but candidate lookup later keys only by that new identity. The delivered-path entry has candidates and the alias entry has the same URL and dimensions but no candidates.

Consequence today: image-prop-wiring resolves the composition's exact identity and copies no candidates. OptimizedImage consequently emits the largest file without a srcset. The first-paint gate then rejects the route because the delivered-path map entry identifies that same URL as candidate-bearing. Normal reviewed composition builds cannot complete the requested flow. This violates the every-published-photo contract and brief criteria 1, 2 and 4. The report's known-limitation note does not authorize this omission.

Required result: every identity for the same resolved photo receives its candidate list. Add a regression through the real assignment producer and map/publish consumer, including the alias entry that wiring actually reads.

Evidence: the same kept proof invokes `assignImageSlots`, computes the map and publishes the actual fixture bytes. Its output shows:

```text
largestOffered: false
aliasOffersCandidates: false
```

Reproduction: `akrogon run-check --name review-b-publisher-proof -- bun <leaf>/implementation/review-b-publisher-proof.ts`. The saved proof cleans its temporary tree in `finally` on both success and failure.

### F3: The planned deliberate-break evidence is missing

Source: plan's Condition trace ends by requiring implementation-time breaks for D1's tamper ordering, D4's phone source and D5's candidate guard. Standing design also requires a deliberate break for new behavior.

Observed gap: `implementation/report.md` records green runs and planning-time base failures, but no kept run for any of those three planned breaks. The evidence inventory likewise contains ordinary unit/pick/final runs, with no report mapping a broken implementation to a red case and restoration to green. In particular, the planning component failure occurs before either new component form builds, so it does not demonstrate that deleting only the phone source fails the picture assertion.

Consequence: the required proof that those individual behaviors are protected is missing. This is a material verification gap against the plan and standing design, independent of the passing normal suites. Run the existing planned cases with the named temporary breaks, restore the code, and record the red and restored-green receipts. Rerun any proof after changes to its tests, helpers or fixtures.

## Verification

The report's planned command names and scopes match the plan. Tests were last changed in planning commit `5845808ccee7aac56539343e7c5899a98864384f`, before the final reported runs. No planned test, runner configuration, filter or skip was changed afterward. No proof-command correction was recorded or needed for the normal runs.

Read back these kept logs through `akrogon log`:

- `check smp: 0 implementation/check-smp-1793277932876-2563030.log`: 45 pass, 0 fail. Its green result does not cover F1/F2.
- `check spine: 0 implementation/check-spine-1793278021759-2603255.log`: 20 pass, 0 fail.
- `check remote-image: 0 implementation/check-remote-image-1793277939159-2566210.log`: actual Astro builds and image assertions pass. The intentional proxy-control negative run explains its embedded failed-network assertion. Existing remote/ImageMetadata rendering branches preserve their prior attribute behavior by diff inspection.
- `check hero-first-paint: 0 implementation/check-hero-first-paint-1793278008717-2569348.log`: plain/offer rejection, wired/picture/no-map acceptance, existing hidden-hero and sentinel/external/missing-runtime cases pass. Shared `serveStatic` is used and the private server is removed.
- `check wiring: 0 implementation/check-wiring-1793278023854-2608981.log`: 19 fixture rows pass.
- `check cheap: 0 implementation/check-cheap-1793278048965-2612215.log`: required configured check from `akrogon verify`; log records this review's base/head and successful checks. No reason to repeat the full configured check on the unchanged head.

Additional missing-evidence run in this review:

`akrogon run-check --name review-b-unchanged-suites -- bun test --isolate ./.claude/hooks/tests/photo-intake-optimizer.test.ts ./.claude/hooks/tests/validate-photo-intake.test.ts ./.claude/hooks/tests/mockup-bundle.test.ts ./.claude/hooks/tests/image-slot-assignment.test.ts`

`check review-b-unchanged-suites: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation/check-review-b-unchanged-suites-1793278247278-2637952.log`: 74 pass, 0 fail. Read back with `akrogon log`.

The publisher proof is intentionally red for leaf-caused F1/F2, so the unrelated-red retry/known-red rules do not apply. No paid, external or credentialed operation was needed. No operator action is open.

## Documentation and scope

The affected entry-shape, wiring, component, performance and gate documentation was opened. Wiring and its singular alias explicitly copy candidates/dimensions and preserve the satellite shape. Component-build covers doubled heroes, limits phoneSrc to covered full-bleed heroes and replaces their preload with fetchpriority. The checklist names the phone-source exception and removes both generic hero budgets. F1 covers the incorrect candidate examples. No `AREA.md`, index pointer or lesson file changed in this diff.

## Test-Change trailers

All trailers are in `5845808ccee7aac56539343e7c5899a98864384f`; the three product commits have none. The changed-file classification was checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`.

Exact trailers in `<base>..HEAD`:

```text
Test-Change: .claude/hooks/tests/site-media-publisher.test.ts plan-issue slot A — new criterion tests for photo candidates
Test-Change: .claude/skills/dev-build-astro/test/remote-image/run.js plan-issue slot A — assertions for /media and phoneSrc markup
Test-Change: .claude/skills/dev-build-astro/test/remote-image/site/src/pages/index.astro plan-issue slot A — mediaPhoto fixture cases
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/run.js plan-issue slot A — candidate-check gate cases and static-http source pin
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/src/pages/media-plain.astro plan-issue slot A — unwired /media photo page
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/src/pages/media-wired.astro plan-issue slot A — fully wired /media photo page
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/src/pages/media-picture.astro plan-issue slot A — art-direction picture tag page
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/src/pages/offers/promo.astro plan-issue slot A — offer-scoped unwired photo page
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/site-media-map.json plan-issue slot A — candidate-bearing bundle map fixture
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/offers/promo/site-media-map.json plan-issue slot A — candidate-bearing offer map fixture
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/media/photos/hero.webp plan-issue slot A — real webp fixture bytes
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/media/photos/hero-640w.webp plan-issue slot A — real webp fixture bytes
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/media/photos/hero-1024w.webp plan-issue slot A — real webp fixture bytes
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/offers/promo/media/photos/hero.webp plan-issue slot A — real webp fixture bytes
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/offers/promo/media/photos/hero-640w.webp plan-issue slot A — real webp fixture bytes
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/offers/promo/media/photos/hero-1024w.webp plan-issue slot A — real webp fixture bytes
```

Judgment: publisher fixture conversion from text bytes to real raster bytes is justified by criterion 1's mandatory decoding, with prior byte-preservation assertions retained over the real bytes. Moving the existing PNG helper reuses it. New remote fixture/assertions implement criterion 3, subject to F1/F3. New hero cases/maps/assets implement criterion 4 and the shared-server switch. No existing regression assertions were removed or weakened beyond replacing their former invalid photo inputs. F1 requires correction of the newly introduced expectations, not restoration of the invalid byte fixtures.

## Nits and operator actions

None. Verdict remains **fix** for F1, F2 and F3.

## 2026-10-29 check.repair

Read both initial reviews and the current brief, design, plan and report. Review A has no Fixes. Original reviewed head: `58333d96c9c256cc26d1ae6a1639589139171f80`. Repair head: `a5196e2f2c7741b52317a733f31b4fda230b42b9`. Base remains `ce138ba63478e5b7c7b2ef732d08e257042187dc`.

### F2 repaired

Reproduction commit: `32f57eb11160dd3bb1ac451124bf57b87ed0b343`. Added two assertions to the existing real `assignImageSlots` → publisher test: the reviewed composition identity must offer its 640-pixel rendition and must carry the delivered-path entry's candidate list. These assertions add the proven regression without changing any existing expectation.

Fix commit: `a5196e2f2c7741b52317a733f31b4fda230b42b9`. Candidate lists are indexed by the resolved published URL before photo entries are built. This removes the identity mismatch for reviewed aliases and covers byte-identical photo identities sharing a destination. Non-photo entries still receive no candidate list. Both map computation and publishing use this shared `planMedia` path; both derivation lanes were checked. The source search found one candidate-to-entry lookup, now corrected.

Red/green evidence, each read back through `akrogon log`:

- `check repair-b-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation/check-repair-b-f2-red-1793278503821-2815456.log`: planned publisher command, 44 pass / 1 fail before the product fix. The real reviewed-assignment test fails because its alias candidates are absent.
- `check repair-b-smp: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation/check-repair-b-smp-1793278556517-2835818.log`: the same planned command on the committed repair head, 45 pass / 0 fail.
- `check repair-b-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation/check-repair-b-spine-1793278557366-2835816.log`: unchanged planned consumer proof authored before this repair, 20 pass / 0 fail, including actual map/publish/check, offer output and Astro build.
- `akrogon verify` completed with `verify leaf a5196e2f2c7741b52317a733f31b4fda230b42b9: green` and wrote its receipt. No merge checks were run.

Current proof scope: publisher and its media-intake consumer were rerun after the final code change. Component, remote-image fixture, first-paint gate and its committed fixture maps, wiring fixture and instruction files were unchanged, so their prior green runs remain applicable. The four unchanged source suites retain review B's earlier 74-pass proof. F1 and F3 remain unresolved, so this is not a merge-ready verdict. No operator actions or new Nits are open.

New repair trailer, justified by F2's real reviewed CUSTOM assignment source:

```text
Test-Change: .claude/hooks/tests/site-media-publisher.test.ts review-B F2: real image-slot-assignment reviewed CUSTOM identity must receive its published photo candidates
```

### Handed to A

- F1 — Correction of existing test expectations: publisher/remote-image expectations and fixture maps omit the original from candidate lists. A must correct those expectations and examples, implement the largest-last list, preserve the gate's smaller-candidate requirement, and rerun affected proofs. This is the check.repair test-expectation exception, not a requested change to the locked design.
- F3 — Missing captures for criteria 1, 3 and 4: the existing publisher, remote-image and hero-first-paint runners can execute the plan's tamper-ordering, removed-phone-source and disabled-candidate-check breaks. Record each missing red capture and restored-green result. This is the check.repair missing-case/capture exception; no new proof machinery is needed.

## 2026-10-29 check.review after check.fix

Verdict: **ready**. F1, F2 and F3 are closed. No new blocking finding, retained B Nit or operator action.

Prior reviewed base/head: `ce138ba63478e5b7c7b2ef732d08e257042187dc` / `58333d96c9c256cc26d1ae6a1639589139171f80`.
Handed-off and reviewed base/head: `80d3383bb9eb240101a01873853fe05abbf05493` / `70cc5ba315b6f13ccab9a0c8ab49d103b43423a3`.

Computed the required range comparison independently:

```text
git range-diff ce138ba63478e5b7c7b2ef732d08e257042187dc..58333d96c9c256cc26d1ae6a1639589139171f80 80d3383bb9eb240101a01873853fe05abbf05493..70cc5ba315b6f13ccab9a0c8ab49d103b43423a3
```

`check recheck-b-range: 0 implementation/check-recheck-b-range-1793279340503-3113944.log`, read back with `akrogon log`, shows the original four commits unchanged and three added repair commits: `c070ff340f` (F2 regression, formerly `32f57eb111`), `711b791042` (F2 fix, formerly `a5196e2f2c`) and `70cc5ba315` (A's F1 fix, formerly `34e9447f2`). Reviewed these repair changes, including the preserved B repair. No conflict resolution or changed original commit was shown. Main's added commits were excluded from the review.

### Findings confirmed

- **F1 closed:** the publisher appends the original published URL at its actual width after the smaller renditions, while omitting candidates for photos with no smaller rendition. The corresponding publisher assertions, remote fixture/srcset assertions, root/offer maps and contract/wiring examples now match. The gate excludes `photo.url` when looking for an offered smaller rendition, so the original already present in `img.src` cannot satisfy it. The list still comes from verified source bytes and no extra encoded file is added for the original.
- **F2 closed:** the URL-indexed candidate lookup survives the rebase and A's change. The actual reviewed composition identity and delivered identity both receive `[640, 1024, 1600]` for the same 1600-pixel fixture. Non-photo entries remain excluded.
- **F3 closed:** read the three red captures and three restored-green logs listed below. D1 fails specifically on the tampered-source error contract, D4 fails specifically on the missing phone-source attributes, and D5 fails because the unwired root/offer routes incorrectly pass. The restored runs pass those cases. These are the planned breaks, not command substitutions or omitted cases.

The saved real assignment → map → publish proof was rerun without alteration on the reviewed head:

`check recheck-b-publisher-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/website-page-weight/photo-width-candidates/implementation/check-recheck-b-publisher-proof-1793279412696-3142035.log`, read back with `akrogon log`. Both `largestOffered` and `aliasOffersCandidates` are now true, versus false in the original red proof. Its temporary fixture tree was cleaned by its existing `finally` block.

### Evidence checked

All paths below are relative to this leaf; all logs were read using `akrogon log`.

| Kept check | Result | Log |
| --- | --- | --- |
| `break-d1-tamper` / `break-d1-restore` | 1 (44 pass, 1 intended fail) / 0 (45 pass) | `implementation/check-break-d1-tamper-1793278979019-2927049.log`; `implementation/check-break-d1-restore-1793278989637-2928425.log` |
| `break-d4-phone` / `break-d4-restore` | 1 (phone-source media/srcset assertions) / 0 | `implementation/check-break-d4-phone-1793278996567-2929768.log`; `implementation/check-break-d4-restore-1793279004010-2930410.log` |
| `break-d5-guard` / `break-d5-restore` | 1 (plain root/offer cases) / 0 | `implementation/check-break-d5-guard-1793279081379-2932895.log`; `implementation/check-break-d5-restore-1793279151464-2941145.log` |
| `smp` | 0, 45 pass | `implementation/check-smp-1793279163491-2951968.log` |
| `remote-image` | 0, all image assertions pass | `implementation/check-remote-image-1793279169223-2954804.log` |
| `hero-first-paint` | 0, all cases pass | `implementation/check-hero-first-paint-1793279242696-2955194.log` |
| `spine` | 0, 20 pass | `implementation/check-spine-1793279249898-3028569.log` |
| `wiring` | 0, 19 rows pass | `implementation/check-wiring-1793279252450-3040968.log` |
| `cheap` through `akrogon verify` | 0; current base/head recorded inside the log | `implementation/check-cheap-1793279281066-3049101.log` |

Final proof runs follow the latest test/fixture changes and the refresh. Their commands retain the plan's runner, arguments and case scope. No skip, filter, disabled case, runner change or proof-command correction was introduced. The remote-image suite's embedded rejected-network run is its intentional proxy-control negative case, as in the initial review; the normal image assertions pass. Required verification evidence exists for the current head, so the unchanged suites and configured check were not rerun without cause.

Opened the current site-media-map contract, SectionImage contract and first-paint phase documentation. Their candidate-copy and smaller-candidate rules agree with the repair. The repair changes no AREA file, index pointer or lesson file. No B Nit remains to record as a lesson. The worktree is clean; this re-check changed no code, test, command or commit.

### Repair Test-Change trailers

The earlier trailer judgments still apply to the unchanged commits. B's F2 trailer is preserved in `c070ff340f` and remains justified by the real reviewed CUSTOM identity. A's `70cc5ba315` adds these five trailers:

```text
Test-Change: .claude/hooks/tests/site-media-publisher.test.ts review-B F1: candidate expectations gain the published file last at its width
Test-Change: .claude/skills/dev-build-astro/test/remote-image/run.js review-B F1: srcset assertions gain the largest member
Test-Change: .claude/skills/dev-build-astro/test/remote-image/site/src/pages/index.astro review-B F1: mediaPhoto fixture lists the published file last
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/site-media-map.json review-B F1: fixture map gains the published-file member
Test-Change: .claude/skills/dev-build-astro/test/hero-first-paint/site/public/offers/promo/site-media-map.json review-B F1: fixture map gains the published-file member
```

Each is justified by F1's original-file omission and criterion 1's largest-last contract. They correct the incomplete responsive-list expectations without deleting a regression test or weakening the gate's refusal. Classification was checked against `src/test-files.ts` in the registered akrogon checkout. Verdict: **ready**.
