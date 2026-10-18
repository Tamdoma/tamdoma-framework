# Review B: image-delivery

Date: 2026-10-18. Phase: check.review. Verdict: fix.
Base: cd84da88317d8ea41a020832ad63d16d67e81ae1
Reviewed head: 94aefb442059696fb6a5f3459a00c9fd3e155e00

Initial blind review. Debate was off, so there are no positions-B/rebuttal-B artifacts. No peer review was read. No code changed or commits made. No external mutations or fixtures were needed. Local probe scripts were removed on exit.

## Fixes

### F1: Header parsing accepts corrupt delivery bodies

Location: `.claude/skills/dev-build-emdash/scripts/lib/compare.ts:decodesAsImage`.

The named corrupt-image outcome in brief criterion 4 is not satisfied. `sharp(bytes).metadata()` does not decode compressed pixels, as the installed `node_modules/sharp/dist/input.mjs` documents. With an intact approved original and HTTP 200 rendition truncated to 62 bytes from a generated 355-byte PNG, metadata succeeds, full `raw().toBuffer()` fails with `vipspng: libpng read error`, and the actual HTTP capture/comparison emits no image issues (`deliveryFailed: false`). Thus a corrupt served image passes conversion today. This is a criterion failure, not an assertion about a production incident.

Evidence: `check review-b-contract-probes: 0 implementation/check-review-b-contract-probes-1792289250681-1748573.log`, read back through `akrogon log` in `check review-b-final-evidence: 0 implementation/check-review-b-final-evidence-1792289259322-1752135.log`. Excerpt: `header parses, full decode fails ... n: 62, total: 355`; `corrupt ... deliveryFailed:false ... []`.

Repair the decode check to actually decode the image. The existing corrupt-byte test only uses an invalid header, so it cannot detect this failure. A regression must keep a parseable header and corrupt/truncate compressed pixels.

### F2: Non-media transforms are incorrectly treated as failed original fetches

Location: `.claude/skills/dev-build-emdash/scripts/lib/compare.ts:transformOriginal/capturePage` and `.claude/skills/dev-build-emdash/test/unit/compare.test.ts` test `transform with missing, malformed or non-media href fails image-digest`.

The brief's comparison contract recognizes only same-origin transforms whose href resolves to the same-origin media-file route. Other sources retain served-byte sha1. Plan D3 explicitly says a valid href outside the media route is ordinary. Current capture treats every same-origin `/_image` as recognized, then turns any valid non-media target into `fetchFailed: true` and a null digest without attempting served-byte comparison.

Real source: Astro image rendering of imported assets is supported by `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` (`Image` from `astro:assets`, imported `ImageMetadata`), and core EmDash's `resolveImage`/`buildResponsiveImage` also invokes the configured image service for authorized explicit sources. These transforms need not name an EmDash media-file route. Crawl captures every img from both the generated and approved pages, so such legitimate output reaches this branch, including on the approved side. The current behavior can reject byte-identical valid delivery during conversion.

Concrete HTTP probe: `/_image?href=%2Fimages%2Fa.png&w=1920&f=webp` returns the exact valid PNG served at the approved `/images/a.png`. Capture records `fetchFailed:true`, `sha1:null`, and compare emits `image-digest`. Evidence: the same kept probe/read-back logs as F1. This probe demonstrates the branch, with the real source and contract above establishing its relevance.

Preserve served-byte comparison for valid non-media hrefs. Keep missing/invalid href rejection for transforms covered by the contract. The new test's non-media failure expectation contradicts D3 and the brief and must be corrected. Under the repair split, that existing expectation correction belongs to A.

### F3: C3 proof predates a product helper change

The report attributes its C3 green run to ba9a0b2f3 and calls it product-identical. Commit 8c34ef92f subsequently changed `pattern-emdash-image.astro` (malformed-src handling). `write-profile` copies that wrapper into the generated project exercised by crawl-compare, so this is a dependency of the planned C3 proof. The full crawl proof has no recorded run after that change. A green run before a helper changes does not prove the final helper. Criterion 3 needs a current `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` run after repairs. No new runner or case is needed. Under the repair split, the missing recording belongs to A unless B's required post-repair rerun supplies it first.

## Verification

Read the complete changed behavior, tests and fixtures against the brief, design and plan. The adapter implementation matches C1 and keeps record metadata. Wrapper probes and existing assertions are retained. Kit/fixture adapter and wrapper copies compare byte-identical. No AREA.md or lesson-file changes exist in the diff. Read the affected kit README/quickref, runtime guide, conversion docs and compare/crawl headers. The documented compare behavior requires F1/F2 corrections. No additional doc/index edits are requested here.

Existing proof logs were read back, not merely accepted from the report:

- C1: `check c1-adapter: 0 implementation/check-c1-adapter-1792288342956-1074600.log`, 16 pass.
- C2: `check c2-e2e: 0 implementation/check-c2-e2e-1792288946116-1518834.log`, full `bun run test:e2e:emdash-kit`, 16 pass.
- C3: `check c3-crawl: 0 implementation/check-c3-crawl-1792288489257-1074830.log`, full crawl-compare file, 4 pass including local/base-url and swapped images.
- C4: `check c4-compare: 0 implementation/check-c4-compare-1792288343115-1074677.log`, 20 pass, but misses F1 and encodes F2.
- Required checks: `akrogon verify`, green cheap log `implementation/check-cheap-1792289155427-1653033.log`, read through `check review-b-evidence: 0 implementation/check-review-b-evidence-1792289211544-1704297.log`.
- C5 deliberate breaks were read through `check review-b-break-evidence: 0 implementation/check-review-b-break-evidence-1792289276897-1754629.log`: adapter unit red (2 failures), adapter e2e red at raw pathname, served-byte digest red at crawl exit, null-equal digests red at missing image-digest.

The last commit 94aefb442 is trailer-only: its tree equals 434f0205c. The C3 test itself was not changed after ba9a0b2f3, but its wrapper dependency changed, as F3 records. C2/C1/C4 and cheap evidence are after the latest relevant edits. No planned runner is skipped or disabled by the diff. Existing green results are retained as evidence of their recorded versions, with the current C3 run still required.

Two initial diagnostic probes failed from reviewer setup (wrong Sharp entry point, then too-short header), not from required checks. The corrected probe completed successfully and demonstrates both findings. No known-red disposition is needed for those diagnostic attempts.

## Test-Change trailers

Read `src/test-files.ts` in the registered akrogon checkout. It includes any path with a test/fixture segment, so fixture copies and seed changes are included. The trailers below cite C1-C4 and the supported conversion-source repairs. The original short-path citations are supplemented by the exact-path citation commit 7ae9ca45b. The explicit-source probe correction cites the actual EmDash remotePatterns restriction, and the fixture-copy trailers cite byte parity. Those sources support the changes, except the non-media expectation identified in F2. Existing gallery assertions still cover both gallery images and the hero after adding probes. The composition-map argument and locations hero fixture repair restore the real pipeline rather than disabling a test.

```text
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/components/EmDashImage.astro image-delivery plan — fixture copy stays byte-identical to kit/emdash/pattern-emdash-image.astro (unwrap delivery src)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/adapters.ts image-delivery plan — fixture copy stays byte-identical to kit/emdash/adapters.ts (/_image delivery URL)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts EmDash remotePatterns authorize only /_emdash/api/media/file/** in dev, so the explicit non-adapter src is a file route; gallery filter excludes the hero; probe.png drop reverts the now-unneeded file
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/components/blocks/PlainImage.astro same fix - explicit probe src set to a file route
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts explicit-probe needs a real /images/probe.png for Astro's local-file transform; gallery check filters to the seeded gallery images now that plain_image adds imgs to the page
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts image-delivery plan C1 — /_image delivery-URL cases (stored record, file-route string, unchanged values)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts image-delivery plan C2 — adapter-fed <img> delivery test and wrapper probes (keyed record, string-derived, explicit src, transformed input, no nested /_image)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed-fill.json image-delivery plan C2 — plain_image block type and >1920px seeded media fixture
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed/seed.json image-delivery plan C2 — plain_image block type and >1920px seeded media fixture
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/block-registry.ts image-delivery plan C2 — plain_image registered in the block registry
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts image-delivery plan C3 — /_image assert on crawled page, same-sized swap image-digest case, write-profile --composition-maps repair
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/index.html image-delivery plan C3 — second same-sized gallery image for the swap case
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/data/pages/home.json image-delivery plan C3 — second gallery entry /images/gallery-2.jpg
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/pages/locations/[slug].astro image-delivery plan — pre-existing fit break: import aligned to the composition map's comp-hero (REPLACED_FILE_EXTRA)
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts image-delivery plan C4 — transform-unwrap, image-delivery, malformed-href, failed-fetch cases
Test-Change: adapters.test.ts gains the /_image delivery-URL cases (stored record, file-route string, unchanged values) for brief C1 per image-delivery plan.
Test-Change: e2e.spec.ts gains the adapter-fed <img> delivery test plus wrapper probes (keyed record, string-derived, explicit src, transformed input, no nested /_image) for brief C2; the kit fixture gains the plain_image block type and >1920px seeded media per image-delivery plan.
Test-Change: compare.test.ts gains the transform-unwrap, image-delivery, malformed-href and failed-fetch cases for brief C4 per image-delivery plan.
Test-Change: crawl-compare.test.ts asserts the crawled page serves /_image URLs and adds the same-sized image-swap image-digest case for brief C3; fixture gains gallery-2.jpg and the locations page import is aligned to its composition map (unblocks write-profile fit, pre-existing break since the Oct 16 fit check plus missing --composition-maps).
```

## Operator actions

None.

## Verdict

fix. Request check.repair for F1 and the product portion of F2. Hand the F2 existing-test expectation correction and any still-missing F3 current proof recording to A under the skill's repair split. No nits are retained.


## 2026-10-18 check.repair, slot B

Starting reviewed head: `94aefb442059696fb6a5f3459a00c9fd3e155e00`.
Repaired head: `e09d1c9c1f9b71af9eafd3ef1265e8630cd5d880`.
Base remains `cd84da88317d8ea41a020832ad63d16d67e81ae1`.
Read both initial reviews, the brief, design, plan and implementation report again. A reported no Fixes. B's F1-F3 are addressed below. No operator actions, external mutations, new grants or retained fixtures were required.

### Repairs and commits

- F1 repaired: `9c134d4c5` adds one HTTP reproduction with a parseable PNG header and truncated compressed pixels. It first proves metadata parses and a full pixel decode fails, then requires `image-delivery` from the real capture/comparison boundary. `002f0e98d` changes delivery validation from metadata inspection to full `raw().toBuffer()` decoding. The test commit carries its exact-path Test-Change trailer citing F1 and brief criterion 4.
- F2 product repair: `985616abd` adds one HTTP reproduction using an Astro imported-asset-shaped `/_image?href=/_astro/...` URL, requiring served-byte identity on either comparison side. `e09d1c9c1` distinguishes invalid targets, ordinary targets and same-origin media originals. Ordinary targets retain served bytes, invalid targets fail, and media targets fetch their originals. The test commit carries its exact-path Test-Change trailer citing F2's Astro source, the brief and plan D3. Existing assertions were not changed.
- F3 resolved: the full planned C3 command ran on the repaired committed head after all wrapper and compare changes, with 4 passing tests. The earlier report's C3 evidence is superseded by this current run.

### Kept verification evidence

Each cited log was read back with `akrogon log`. F1/F2 and C4 read-back: `check repair-b-proof-readback: 0 implementation/check-repair-b-proof-readback-1792289429972-1908192.log`. C3 was read back through the recorded `repair-b-final-readback` command. Required cheap output was read back through `check repair-b-checkpoint: 0 implementation/check-repair-b-checkpoint-1792289490621-2010945.log`.

| Proof | Command / outcome | Kept log |
|---|---|---|
| F1 red before fix | `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts -t "delivery with a valid image header"`: exit 1, expected image-delivery but got no issues | `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792289367086-1805643.log` |
| F1 green after fix | Full planned `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts`: exit 0, 21 pass before the separate F2 repair | `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792289373840-1815607.log` |
| F2 red before fix | `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts -t "non-media transforms compare"`: exit 1 at fetchFailed false | `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1792289390962-1847584.log` |
| F2 green after fix | Same reproduction command: exit 0, 1 pass | `check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1792289402408-1855952.log` |
| C3 on final head | Full planned `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts`: exit 0, 4 pass, 263 assertions, including generated local/base-url parity and swapped-image rejection | `check repair-b-c3-crawl: 0 implementation/check-repair-b-c3-crawl-1792289592018-1873933.log` |
| C4 on final head | Full planned `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts`: exit 1, 21 pass / 1 fail in the existing expectation handed to A below | `check repair-b-c4-compare: 1 implementation/check-repair-b-c4-compare-1792289412094-1873945.log` |
| Required checks | `akrogon verify`: exit 0, `verify leaf e09d1c9c1f9b71af9eafd3ef1265e8630cd5d880: green`; cheap command passed | `verify cheap: 0 implementation/check-cheap-1792289468595-1873960.log` |

The planned C3 proof was written before this repair pass and was not edited by B, satisfying the requirement for acceptance by an existing planned proof. C1 adapter and C2 kit e2e retain their earlier green evidence because neither their code nor their inputs changed in this pass. No merge_checks ran.

C5 reruns for the changed compare input: a detached worktree at the repaired head was deliberately broken twice. Restoring served-byte identity made the existing crawl local/base-url test fail at its exit-zero assertion. Removing the failed-fetch condition made the existing both-fetches-fail assertion lose image-digest. Both child commands exited 1 and their own statuses were recorded. The second run also retained the already-known F2 expectation failure, separately identifiable in the log. `check repair-b-c5-executed: 0 implementation/check-repair-b-c5-executed-1792289520167-2005322.log`; read back through `check repair-b-c5-readback: 0 implementation/check-repair-b-c5-readback-1792289543150-2058790.log`. The unchanged adapter deliberate-break evidence is retained. Both injected changes disappeared with the scratch worktree, and directory absence plus `git worktree list` confirmed cleanup. An earlier empty stdin-based C5 invocation executed no script and is excluded from proof.

The C4 red is caused by the intended F2 behavior change and the existing contradictory expectation, not an unrelated failure. It is not claimed green or known-red. No retry or base comparison applies. Required cheap checks are green independently of the pending C4 correction. The worktree has no uncommitted changes.

### Handed to A

- F2 existing-test expectation correction, the skill's explicit exception: correct `test/unit/compare.test.ts` test `transform with missing, malformed or non-media href fails image-digest` to match the brief and D3. A valid non-media href must retain served-byte comparison. Its supposed malformed `href=%%%` also parses as a relative URL through the specified URL parser, so use an actually URL-unparseable href to preserve criterion 4's invalid-href check. Keep the missing-href check. Rerun the full planned C4 command after changing these existing assertions/inputs. Current red evidence and its exact failing input are recorded above.

No other handoff, operator action or retained Nit remains. F1 and the F2 product behavior are repaired. F3 has current green proof. Destination requested: check.fix for A's existing-test correction.


## 2026-10-18 check.review re-check after check.fix, slot B

Verdict: ready.
Prior reviewed base/head: `cd84da88317d8ea41a020832ad63d16d67e81ae1` / `94aefb442059696fb6a5f3459a00c9fd3e155e00`.
B repair handoff head: `e09d1c9c1f9b71af9eafd3ef1265e8630cd5d880`.
Handed-off and reviewed base/head: `630ddf37a77b3de68d0700be5221dc4e7d96f725` / `98ae6133bf61ce5a89fb272b5c13ffdaf3c8df73`.

Read the skill, ponytail reference, brief, design, plan, implementation report and prior B repair findings again. Re-check scope is the repair diff, not main's incoming commits. No code was edited and no commit was made.

### Refresh and repair scope

Computed `git range-diff cd84da88317d8ea41a020832ad63d16d67e81ae1..94aefb442059696fb6a5f3459a00c9fd3e155e00 630ddf37a77b3de68d0700be5221dc4e7d96f725..98ae6133bf61ce5a89fb272b5c13ffdaf3c8df73` through `check recheck-b-range-diff: 0 implementation/check-recheck-b-range-diff-1792289735821-2164518.log`. All nine original commits match with `=`. The added commits are B's four reproduction/fix commits plus A's expectation correction. Comparing the B repair handoff to HEAD for compare.ts and compare.test.ts confirms the only further change is A's invalid-href expectation/input correction. No conflict resolution altered the product repair.

The incoming main changes affect image-slot assignment, media publishing and motion probes, with no changes to the adapter, wrapper, compare pipeline, their helpers, fixtures or lockfiles. Those commits are not reviewed as repair. Their changed-file inventory and the complete repair diff are kept in `check recheck-b-evidence: 0 implementation/check-recheck-b-evidence-1792289742184-2168501.log`.

### Findings resolved

- F1 resolved: full pixel decoding remains in compare.ts and the parseable-header/truncated-pixels reproduction passes in the current full C4 run.
- F2 resolved: the ordinary/media/invalid distinction remains intact. A's `98ae6133b` removes the contradictory non-media failure expectation, replaces parseable `%%%` with URL-unparseable `http://a b`, and retains missing-href coverage. The existing `non-media transforms compare their served bytes` reproduction still covers the removed case. The correction follows the brief and plan D3 rather than weakening the product contract. All 22 compare tests pass.
- F3 resolved: B's recorded full C3 run on e09d1c9c1 had 4 passing tests. The relevant product/pipeline sources and fixtures are unchanged by A's correction and the clean rebase, so that proof remains applicable.

No new Fix or retained Nit was found in the repair. There are no operator actions or remaining handoffs. No AREA.md, lesson file, documented interface or behavior changed in this repair. Opened the unchanged compare/crawl behavior descriptions while checking the repaired contract. No doc/index changes are needed for the test correction.

### Verification evidence

Read A's current logs back via `akrogon log` in `check recheck-b-evidence: 0 implementation/check-recheck-b-evidence-1792289742184-2168501.log`:

- C4 full planned compare file: `check c4-fix: 0 implementation/check-c4-fix-1792289679940-2123871.log`, 22 pass / 0 fail, 70 assertions. It includes the F1/F2 reproductions, corrected missing/unparseable href cases and failed fetch cases. The run follows the final test edit. No skip/filter/runner change was introduced.
- Required `akrogon verify` cheap check on 98ae6133b: `verify cheap: 0 implementation/check-cheap-1792289715376-2127524.log`, green as recorded by A's report and phase handoff. No merge check ran in this re-check.
- C1/C2 retained green evidence is unchanged. C3 and deliberate-break evidence remain as recorded in B's preceding repair entry. The current rebase does not change their exercised inputs. No additional rerun is justified by the narrow expectation correction.

### Test-Change trailers for repair commits

Read the live `src/test-files.ts` path rule again. All three added/changed test commits identify the exact existing test path. Original implementation trailers are already listed in the initial review above and remain unchanged under range-diff. Repair trailers in target..HEAD are:

```text
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts review-B F1 and brief criterion 4 require rejecting HTTP 200 corrupt image pixels even when the header parses
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts review-B F2 traces Astro imported-asset transforms to capturePage; brief comparison contract and plan D3 require served-byte identity for non-media hrefs
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts review-B F2 — valid non-media hrefs keep served-byte comparison per brief and plan D3 (covered by 'non-media transforms compare their served bytes'); %%% decodes to a parseable relative URL so the invalid case uses an actually unparseable href (http://a b); missing-href case kept
```

Each citation supports its test change. The previous red-before/green-after evidence stands for the product fixes. A's change corrects an existing expectation under the documented repair exception. The worktree is clean. Request merge with verdict ready.


## 2026-10-18 merge attempt c65d7f42-8adf-43f2-b95c-89fde139e95a

Applied stack, no fetch/rebase/commit performed by B. Built-on base: `00ea78f4ceb4bc77414484f39ff8230140d59485`. Tested head: `97cb65a88e64a59fbefe9a484da8c055a0d48dfc`, matching the prompt and batch top. Members: media-range, forms-declaration-scope, preflight-transition, producer-walk-check, shown-prop-coverage, extracted-entries, run-binding, url-serving, frozen-assignment, dilutor-liveness. The live worktree was clean before and after checks.

### Verification red

Ran exactly `akrogon verify --attempt c65d7f42-8adf-43f2-b95c-89fde139e95a` on the applied top. The configured merge command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '''bun install --frozen-lockfile --backend=copyfile''' && akrogon guard own-modules && sh -c '''bun run framework:verify''''
```

Result: `verify verify: 1 implementation/check-verify-1792315010407-1340870.log`; `verify merge 97cb65a88e64a59fbefe9a484da8c055a0d48dfc: red`. The failing inner stage was `hooks:selftest`, invoked by `bun run framework:verify:fast` under `bun run framework:verify`. Its test runner finished with 4276 pass and 2 fail, so this is completed failing evidence, not a stopped run. Both failing tests were read from the kept log using `akrogon log` in `check merge-b-red-cause: 0 implementation/check-merge-b-red-cause-1792315021271-1417687.log`.

### Judged cause

- M1: `.claude/hooks/tests/prereq-fails.test.ts:142`, test `real-cloudflare.test.ts leaves merge coverage with the reason recorded > test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path`. `expect(cmd).not.toContain('smoke')` fails because url-serving adds the offline `test/url-smoke.test.ts` to the package test command. The assertion blocks that valid filename even though the same test requires every offline file to be included and only the separate live `smoke/real-cloudflare.test.ts` to be excluded. Failing output: `Expected to not contain: "smoke"`, received command includes `./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts`.
- M2: `.claude/hooks/tests/validate-handoff-schema.test.ts:1937`, test `input-manifest-vocabulary > every live skill and subroutine manifest uses the shared vocabulary`. The live vocabulary scan itself passes, but its reviewed workspace-artifact-root list lacks url-serving's new url-smoke entries: `dev-cf-pages-deploy/validation/url-smoke.inputs.optional.network_root`, `dev-cf-pages-deploy/validation/url-smoke.inputs.variants[deploy_mode=pitch].pitch_root` and `dev-cf-pages-deploy/validation/url-smoke.inputs.variants[deploy_mode=satellite].site_root`. Failing output names `Workspace artifact-root manifest bindings should match the reviewed semantic sweep` and shows these extra actual entries.

Both failures have a direct cause in this stack: commit `c6aa1ebf6` adds the URL-smoke manifest and appends its offline test path to package.json. Checked the base-to-top diffs and the actual assertions in `check merge-b-red-trace: 0 implementation/check-merge-b-red-trace-1792315031075-1421131.log`. These are not unrelated baseline failures, so no unchanged-head retry or known-red base run applies. Both corrections involve existing test expectations and belong to the repair flow. This member-bearing top permits no repair commits by B.

Completion-owner issue briefs and epic context were gathered under the merge-b completion/owner logs, but no completion was attempted and no broadcast was sent. No remote mutation or push occurred. Request the attempt-aware check.fix ending, which rejects this stack and restarts the holder alone rather than moving this holder to A's check.fix.


## 2026-10-18 merge attempt 85f8fec0-9df6-45ea-88de-b257bcb53d04

Memberless applied top. Rebase target/built-on base: `00ea78f4ceb4bc77414484f39ff8230140d59485`. Rejected/tested head: `1a413a6f8f49775464ba73cc6616045ea5601c32`, matching the prompt and current batch. No fetch, rebase, source edit, commit, push or external fixture mutation was performed by B. The worktree remains clean.

Ran `akrogon verify --attempt 85f8fec0-9df6-45ea-88de-b257bcb53d04`. The configured merge-check command, with its exact arguments, is:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: exit 1, `verify merge 1a413a6f8f49775464ba73cc6616045ea5601c32: red`. Kept command log: `implementation/check-verify-1792315891895-1443481.log`, read back using `akrogon log` in `check merge-b-solo-red-cause: 0 implementation/check-merge-b-solo-red-cause-1792315899717-2080292.log`. The full run completed; it was not stopped. Its failure is in `framework:verify:rest-b` → `test:meta-content-coverage` → `spaced-checkout.test.ts` test `checkout under a path with space, #, % and + > all consumers resolve their paths and pass`.

### M3: Changed location-page fixture contradicts the existing fixture structure expectation

The spaced-checkout test runs the real `.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` consumer from its copied checkout. That consumer's `U10 fixture comp-* components are static-shaped and used by pages` fails at line 254. The location page now imports/renders `comp-hero` instead of `comp-hero-location`, an intentional fixture change from this leaf's planned conversion-pipeline repair. The existing assertion still requires the old component name. This is a direct cause in the leaf's diff, not an unrelated baseline red. Trace: `check merge-b-solo-fixture-trace: 0 implementation/check-merge-b-solo-fixture-trace-1792315914695-2085278.log` shows the base-to-head fixture diff, the stale assertion and the caller that records this failing consumer.

Failing output excerpts:

```text
(fail) U10 fixture comp-* components are static-shaped and used by pages
Expected: true
Received: false
(fail) checkout under a path with space, #, % and + > all consumers resolve their paths and pass
+ "./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts"
```

Small reproducing command on the rejected head, after the configured locked setup:

```sh
bun test ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts
```

It exits 1 with 8 pass / 1 fail at the same assertion: `check merge-b-solo-fixture-red: 1 implementation/check-merge-b-solo-fixture-red-1792315914886-2085419.log`, read back through the `merge-b-solo-red-readback` kept command. The exact planned full merge runner remains `akrogon verify --attempt 85f8fec0-9df6-45ea-88de-b257bcb53d04`; the small reproduction does not replace it.

The correction involves an existing test expectation or revisiting the leaf's fixture change, so the merge skill's exception routes it to A. B changes no expectation at merge. No unchanged-head rerun or known-red base comparison applies because the cause is in this leaf. A must record the same reproducing command green after the repair with the rejected base/head above and the rerun base/head, then rerun required verification before re-check.

Completion context was gathered from the current emdash-speed epic, image-delivery issue and brief. Broadcast dependencies were prepared, but no issue/epic completion occurred and no message was sent. No operator action is needed. Request memberless check.fix for M3.


## 2026-10-18 check.review re-check of merge repair M3

Verdict: ready.
Base: `00ea78f4ceb4bc77414484f39ff8230140d59485`.
Prior merge-rebased/rejected head: `1a413a6f8f49775464ba73cc6616045ea5601c32`.
Reviewed repaired head: `2c8b634a3bedfd802bda5c601026b5f0d62136ab`.

Re-read the skill, ponytail reference, brief, design, plan, implementation report and previous rejection. Scope is only the repair after the rejected merge head. A reports no refresh was needed; base is unchanged and the diff is one line in fixture-structure.test.ts. No rebase/range-diff is required for this pass. B made no code edits or commits.

M3 resolved: commit 2c8b634a3 changes the location-page expectation from comp-hero-location to comp-hero. The source is real and current: `fixture/inputs/composition-maps/templates/locations.json:8` declares comp-hero, and `fixture/src/pages/locations/[slug].astro` imports and renders it. The test still checks the hero, body, FAQ and location-data usage. No assertion was removed or skipped. Reviewed the original test's fixture path setup and the actual page/map contract. No documented behavior, AREA.md, index or lesson file changed in this repair.

Evidence kept through `check recheck-b-m3-evidence: 0 implementation/check-recheck-b-m3-evidence-1792316069878-2204992.log` and `check recheck-b-m3-source: 0 implementation/check-recheck-b-m3-source-1792316074545-2216803.log`:

- Read back `implementation/check-m3-fixture-structure-1792316000347-2122925.log` with akrogon log: the exact reproducing command `bun test ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` is green, 9 pass / 0 fail, after the final expectation edit.
- Read back `implementation/check-cheap-1792316043429-2128771.log` with akrogon log: A's required `akrogon verify` cheap check passed on the repaired head.
- Implementation report's check.fix pass 2 records the rejected merge command and attempt, exact reproducing command and arguments, rejected full base/head, rerun base/head and green reproduction result. The shorthand rerun SHAs resolve to the full base/head above. This satisfies the red-merge rerun-evidence requirement. The full merge suite is still for the next merge attempt; this re-check does not claim it green.

The exact-path Test-Change trailer in the repair commit is:

```text
Test-Change: .claude/skills/dev-build-emdash/test/fixture-structure.test.ts review-B M3 — the locations template map draws comp-hero and the page renders it since the fit repair; the expectation naming comp-hero-location is stale. The data-file component fields mirror the same descriptive name and stay unused
```

Re-read the live src/test-files.ts rule. The trailer covers the changed existing test and its map/page source supports the correction. Earlier trailers and F1-F3 resolutions remain recorded above. The previous stacked-attempt M1/M2 findings concerned url-serving and are outside this memberless repair; they were not reintroduced here.

The worktree is clean. No new blocking finding, retained Nit, operator action or handoff remains. Retain unchanged product and criterion proof evidence. Request merge with verdict ready.


## 2026-10-18 merge attempt cba72bf6-5fde-45ec-9ed0-200c60961ba1

Applied stack. Built-on/rebase base: `5f0162a20b83b77cb5ce878bb58789ec4dee3c65`. Tested/rejected top: `65eb63f3d1eaad5e36c1692cab87a156cebc05b5`, matching the prompt and batch. Members: registered-rule-loading, project-status-pages, purchase-facts, formspark-settings-update, shown-prop-coverage, export-ingest, url-serving. B made no fetch, rebase, edit, commit, push or external mutation. The worktree was clean before and after checks.

### Completed verification red

Ran `akrogon verify --attempt cba72bf6-5fde-45ec-9ed0-200c60961ba1`. The configured merge command was:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `verify verify: 1 implementation/check-verify-1792332218615-2092201.log`, `verify merge 65eb63f3d1eaad5e36c1692cab87a156cebc05b5: red`. The full hooks:selftest stage completed with 4339 pass / 2 fail, causing framework:verify:fast and framework:verify to exit 1 before the later full-suite stages. This was not a stopped run. Read both failing outputs back with `akrogon log` in `check merge-b-cba-red-cause: 0 implementation/check-merge-b-cba-red-cause-1792332226580-2168801.log`.

### Judged causes in stack members

- M4, purchase-facts: `.claude/hooks/tests/validate-handoff-schema.test.ts:2050`, test `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads`, reports `.claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`. The added validator reads `spec.inputs.purchase_facts` from its CLI-supplied unit spec. The required runner-input audit classifies this as an undeclared owning-skill input read. Its reported output is `New runner input reads undeclared by the owning skill manifest` with that single path/key. The trace establishes the audit conflict; it does not establish an actual missing outer handoff input. The new source was introduced by stack commit `b2f29165a`. The required check must be reconciled with the real unit-spec boundary rather than silently accepted as green.
- M5, formspark-settings-update: `.claude/hooks/tests/scratch-root-inventory.test.ts:285`, test `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout`, reports four checkout-write sites in `integrations/tests/formspark-update.test.ts:123,124,130,131`. `makeRepo()` anchors fixtureBase at `path.join(REAL_INTEGRATIONS, '..', '.temp')`, then mkdir/mkdtemp and fixture writes under it. The new test was introduced by `929877e48` and subsequently changed by this member's repair commits. Failing output lists `checkout-write` for fixtureBase, the generated repo directory, its library directory and spam-words fixture file. Its dependency-resolution comment explicitly explains why it chose the checkout, confirming the source of the violation.

Trace evidence: `check merge-b-cba-red-trace: 0 implementation/check-merge-b-cba-red-trace-1792332238086-2170277.log` contains both source snippets, the input-audit assertion and the base-to-top changed-file/commit trace. Both failures are caused by new member files absent from the built-on base. They are not unrelated baseline failures, so no unchanged-head retry or known-red base comparison applies. No repair commit is allowed on a top carrying members.

The earlier holder M3 fix remains present. M1/M2 from the prior url-serving stack are not reported by this run. Completion-owner briefs and issue/epic context were gathered in `check merge-b-cba-owner-briefs: 0 implementation/check-merge-b-cba-owner-briefs-1792332132561-2092406.log`; there is no completed owner to broadcast because no completion/push occurred. No operator action is required.

Request the attempt-aware check.fix ending to record this stack red and restart the holder alone, as the merge command specifies.


## 2026-10-18 merge attempt 7aca50f8-599e-42f3-a432-de55144399da

Memberless applied top. Built-on base: `5f0162a20b83b77cb5ce878bb58789ec4dee3c65`. Tested head: `ea05f1d589a86c7b1484d3b76748860281b58b64`, matching the prompt and batch. No fetch, rebase, code edit or commit performed by B. Worktree is clean.

Ran `akrogon verify --attempt 7aca50f8-599e-42f3-a432-de55144399da`. The configured full merge command (locked dependency setup, own-modules guard and `bun run framework:verify`) completed successfully. `verify verify: 0 implementation/check-verify-1792333076986-2187724.log`; `verify merge ea05f1d589a86c7b1484d3b76748860281b58b64: green`. The later test group completed in 688.37 seconds. Read the kept log back through `akrogon log` in the recorded merge-b-7aca-green-readback command. No advisory commands are configured and no new Nit is retained.

Progress probes only read captured output. The final progress probe raced normal capture cleanup and found its temporary log already removed; the verifier itself completed green and its durable log above is the acceptance evidence. No process was stopped or retried.

Completion context gathered: emdash-speed EPIC.md, image-delivery ISSUE.md and the leaf brief. Only image-delivery is in this batch; the page-cache proof remains held and is outside this leaf's shipped outcomes. No live grant or external fixture action was required. Proceed to attempt-aware merged --check and command-owned push.
