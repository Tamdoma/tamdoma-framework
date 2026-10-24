# Review B: sourced-page-titles

Date: 2026-10-21
Base: `6e35a47d87923b895ca84898d4b6f997bd4bab1c`
Reviewed head: `f1c30ffdbec7f8a80d5d16b74336eff46264fe10`
Verdict: **ready**

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed the whole initial diff blind. Debate is disabled, so B position/rebuttal files are absent as expected. No lessons were removed and no reusable Nit needs recording.

## Contract review

The generator uses the same indexed source values for display_title and provider_name/city/geo_scope. Slug and URL calculations are unchanged. Other kinds retain their original title chain. The standalone generator keeps its structural Home placeholder.

planSites retitles after the final persona draw and before capturing drawnSitemap and sitemap. Snapshot-covered drawn pages take recorded titles, an uncovered home takes personaDoc.business_name, and appended pages retain idea titles. Placement, links, schema and staged writes consume the retitled sitemap. checkDrift is unchanged. Preview and fit-hash producers retain their shared draw-time inputs, as required by D2/D7. The report names the accepted PLAN_FIT_STALE consequence and dilutor-fit rerun remedy.

prepare-briefs sitemapFields copies display_title to title, and assemble-page writes brief.title. The real live-plan assembly proof exercises both boundaries for fresh home and provider_review pages. Existing-page title handling is unchanged.

The renderer compares original strings before escaping, omitting the suffix only when they are equal. Both version declarations are 1.8.8. The criterion-5 test executes the frozen bundle and checks the escaped provider H1 and both title cases. No older frozen renderer directory changes. The expectation verifier confirms current source reproduces frozen 1.8.8 and every historical version reproduces against the changed live-planner seed.

Opened docs/reference-index.md, .claude/skills/AREA.md and affected anatomy, planning and rendering skill docs. Updated anatomy SKILL.md/quickref claims match the generator. No changed AREA.md requires a path listing. No other documented behavior claim contradicts the diff.

## Verification evidence

Log paths below are relative to `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-page-titles/sourced-page-titles/implementation/`. Logs were read back with akrogon log. Required checks are reused from implementation: the reviewed head and verified eeee5fe89 have identical Git trees. The two later commits only correct citation metadata. No planned test or runner configuration was skipped or disabled by this diff. Each listed final suite runs after its relevant file changes.

| Check | Exit and evidence | Log |
| --- | --- | --- |
| cheap | 0, configured akrogon verify checks.cheap | check-cheap-1792587169955-638011.log |
| final-network-plan | 0, 181 tests including titles, exact-match home anchor, snapshot carry and preview parity | check-final-network-plan-1792586925570-427201.log |
| final-anatomy | 0, 14 tests plus acceptance assertions | check-final-anatomy-1792586931724-431914.log |
| final-content-2 | 0, 308 tests with --isolate, including criterion 4a | check-final-content-2-1792587042075-547152.log |
| final-render | 0, 177 tests including frozen 1.8.8 titles | check-final-render-1792586957191-432671.log |
| final-expectations | 0, all 23 versions, current-source parity and pinning scenarios | check-final-expectations-1792587066508-571876.log |
| final-fixture-network | 0, real chain, 328 deterministic files, zero mismatches | check-final-fixture-network-1792587082215-596422.log |
| final-drip | 0, 16 tests | check-final-drip-1792587105113-608135.log |
| final-network | 0, 95 tests | check-final-network-1792587138102-621537.log |

The retained u1-red, u2-red and u3-red logs show provider-name loss, the Home placeholder and the repeated business-name suffix respectively. Corresponding final suites pass. c4a-final also directly proves both assembled frontmatter titles.

The snapshot test was green before either title change, so B supplied the missing deliberate-break evidence in a detached temporary worktree at the reviewed head. Removing only `snapTitles.get(page.slug) ??` made the planned command `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts --test-name-pattern "snapshot with old titles"` fail with `PLAN_DRIFT: site-1: 03-ia/sitemap.json: home: page entry changed or missing`. The same command on the untouched reviewed head passed (1 pass, 0 fail). Both dependency-using proofs first ran configured setup under the install lock.

- `check review-b-c3-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-page-titles/sourced-page-titles/implementation/check-review-b-c3-break-1792587395889-885223.log`
- `check review-b-c3-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-page-titles/sourced-page-titles/implementation/check-review-b-c3-current-1792587407032-928816.log`

The diagnostic red is an intentional break, not a failed required check. The temporary worktree was removed on exit and its absence checked against git worktree list. The reviewed worktree remains clean. No code/test edits were made there. No merge_checks were run.

## Test-Change assessment

Read the installed src/test-files.ts path rule. All trailers in base..HEAD are transcribed below, including redundant and corrected citations.

The plan-phase additions cite criteria 1–5. The provider slug helper extraction preserves its logic. The shared live-plan helper preserves real producers and prepare-briefs. Fixture distribution follows the config schema. The snapshot correction pairs every old-title sitemap with its old-title schema, avoiding an impossible fixture. The preview assertion accounts only for the design's plan-side retitle and still compares every other field. The favicon target change retains the exhaustion scenario on the new current renderer. The dilutor shortage test still checks page, subject, need and candidates using a non-home page whose preview/plan title matches. Restoring os and moving the spawn-guard target follows the helper extraction without deleting coverage.

Plumbing and historical renderer expectation changes are authorized by design and use existing writers. Their real changed source is the live planner seed, not historical renderer code. The new 1.8.8 expectation is allowed. The late citation-only commits correct paths/trailer grouping without changing test bytes. The byte-freeze citation describes a re-record attempt that produced no file diff. No changed existing expectation lacks a cited source, and no proof-command correction needs an equivalence exception.

## Trailer inventory

### 1797768eb

```text
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts adds validateSourcedTitles (criterion 2 at the generator boundary plus titleize-regression on slug-pool kinds); existing expectations unchanged.
Test-Change: .claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts adds an exact-match case proving the anchor binds page.display_title, not a titleized slug (criterion 1 anchor leg); passes today, locks the behavior.
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts adds three tests for criteria 1-3 and derives site_type_distribution in testConfig (schema allOf requires it for local_qa sites); no existing test altered.
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts adds a title-suffix describe for the equal-to-business-name omission and the punctuated-name keep cases (criterion 5b).
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts adds the criterion-4a live-pipeline assembly proof (home and provider_review frontmatter titles).
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts extracts the live-plan harness into test/live-plan-run.ts so assemble-page.test.ts shares it without importing a test file; assertions unchanged.
```

### d12f8a0fb

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts generalizes the old-title schema re-render to all three sites per worker-U2 mismatch evidence (schema binds page.display_title); assertions unchanged.
```

### 88eab816f

```text
Test-Change: test/fixtures/byte-freeze/partner_business.sitemap.json re-recorded through generateSitemap because service_city/provider titles are now the sourced name
```

### 3a3ba204c

```text
Test-Change: test/fixtures/renderer-expectations/1.8.8.json (new expectation file recorded by freeze-renderer for the new version)
```

### e25150a7a

```text
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts repins the exhausted-upgrade intent to_version 1.8.7 -> 1.8.8 per real output (VARIANT_SPREAD_EXHAUSTED on a now-legacy version); assertion shape unchanged.
```

### cfc19a912

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts applies the plan-side retitle (home -> business_name) to the preview sitemap before comparing, per design D2 preview-stays-unchanged; assertion still byte-exact on all other fields.
```

### 45ac0611e

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts prefers a non-home page for the shortage case per design D2 retitle (real output: subject 'Grounded Signature Crown Pine Desk' vs preview 'Home'); assertion semantics unchanged.
```

### 75c457037

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json re-recorded through runPlan because display_title now carries sourced names
```

### 034c64e2a

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
```

### 6e7d24c7e

```text
Test-Change: 1.7.0.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.7.1.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.7.2.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.7.3.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.0.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.1.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.2.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.3.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.4.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.7.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.8.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
```

### eeee5fe89

```text
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts restores the node:os import dropped during the live-plan-run.ts extraction (real output: ReferenceError at L62).
Test-Change: .claude/skills/write-satellite-content/test/no-test-respawn.test.ts repoints the prepare-briefs spawn case at test/live-plan-run.ts, the helper the spawn moved to (real output: 'no longer spawns prepare-briefs.ts').
```

### 6e9b8a586

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.2.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.3.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
```

### f1c30ffdb

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.8.json new expectation file recorded by freeze-renderer for the new frozen version; re-recorded by U6 for sourced-title seed bytes.
```


## Merge attempt 50f45298-d1d0-4897-abcc-2b20405cabcc — rebase, 2026-10-21

Prior reviewed base: 6e35a47d87923b895ca84898d4b6f997bd4bab1c.
Prior reviewed head: f1c30ffdbec7f8a80d5d16b74336eff46264fe10.
Fetched rebase target: origin/main = 70541b90a287e78ab4197943eab49f2ab910e5d6.
Resolved head: 4ce7466e67afd9a0d53690670511f3785c90d983.

The solo rebase had conflicts. Combined currentSnapshot and deployedSnapshotRoot imports. Kept both independent assembly test blocks. Main already ships renderer 1.9.0, so retained its current version declarations and favicon target while retaining this leaf's new frozen 1.8.8 and source title rule. The obsolete favicon repin commit became empty and was dropped by rebase. No assertion or frozen bundle from main was rewritten.

Executed and inspected git range-diff 6e35a47d87923b895ca84898d4b6f997bd4bab1c..f1c30ffdbec7f8a80d5d16b74336eff46264fe10 70541b90a287e78ab4197943eab49f2ab910e5d6..4ce7466e67afd9a0d53690670511f3785c90d983. It shows only those resolutions and context changes beside main's kept-persona logic. Evidence: check merge-b-range-diff: 0 implementation/check-merge-b-range-diff-1792588302417-1828979.log. Worktree clean.

The installed retired-lesson helper returned none, so no lesson retirement commit was needed.

### Merge verification: red; handed to A

Attempt: 50f45298-d1d0-4897-abcc-2b20405cabcc.
Rebase target: 70541b90a287e78ab4197943eab49f2ab910e5d6.
Tested/rejected head: 4ce7466e67afd9a0d53690670511f3785c90d983.
Invocation: `akrogon verify --attempt 50f45298-d1d0-4897-abcc-2b20405cabcc`.
Exit: 1, `verify merge 4ce7466e67afd9a0d53690670511f3785c90d983: red`.

Configured failing command, exactly:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Receipt/log: `check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-page-titles/sourced-page-titles/implementation/check-verify-1792588636720-1831772.log`. Read back with akrogon log. Setup passed. No advisory failures are configured.

F1 — Renderer integration after main's 1.9.0 release blocks merge. The live planner changes fixture seed titles, so the newly upstream 1.9.0 expectation needs re-recording. Current source also differs from frozen 1.9.0 because of this leaf's suffix rule. Defaulting back to 1.8.8 would discard main's variant-pool release. Preserve already shipped frozen bundles and integrate the suffix rule into a new current frozen release, then bring the dependent tests/recordings into agreement. The 1.8.8 criterion proof passes in this run, but it does not establish current-source/frozen parity.

Short failing output:

```text
[FAIL] expectations 1.9.0 reproduce on Bun 1.4.3: expectation mismatch 1.9.0 site-2
[FAIL] current source reproduces frozen 1.9.0: source output drifted from frozen 1.9.0 for site-2 (bump RENDERER_VERSION)
```

Both report dist_tree_hash b623abb43a330ba33273b19e2006ae3ea7860c1a490dbfbe27bba2a696bb2a40 and tokens_sha256 6bbfa31f4c937870b3b853615159eed894e0f12d122d4eed21c58acaa3dd4fce.

F2 — hooks:selftest also failed `a failing second prepareRun still removes the first scratch root`: expected error substring `forced second-setup failure`, received `Command failed: git status --porcelain --ignored`; timed out at 120000ms. 4487 pass, 1 fail. This hook test and its implementation are outside the leaf diff.

F3 — offer-tracking's batched positive fixture failed: `missing event "generate_lead" for offer-b on /offer-b/thank-you variant=a`. Its expected-negative fixture diagnostics are not additional failures. This code is outside the leaf diff.

F4 — remote-image failed `no network attempts during build: CONNECT cdn.shopify.com:443`. This code is outside the leaf diff.

The aggregate configured command has a definite cause in this leaf's renderer integration, so this run is not eligible to pass as known-red. F2–F4 remain observations to resolve or retry during A's repair verification, not established product defects in this leaf. No unrelated code was changed. No test expectation was corrected at merge. Per merge-issue, expectation corrections go to A through check.fix. No merged --check or push was attempted.

Failing units and their exact package commands:

- `hooks:selftest`: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests`
- `test:offer-tracking`: `bun .claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts --self-test`
- `test:remote-image`: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`
- `test:renderer-expectations`: `bun .claude/skills/dev-render-satellite/test/record-expectations.ts`

A's repair report must retain this rejected base/head, failing command/output and the repaired base/head and green rerun. Rerun the full gate with the new merge attempt when dispatched; this attempt is handed back via check.fix. The worktree is clean and the rebase resolutions are already committed in the replayed branch.

## Re-check B after check.fix — 2026-10-21

Review scope: repair diff `4ce7466e67afd9a0d53690670511f3785c90d983..5a947e5c1cd8bbbda9e1a8bdd7a5d8f5f482eacd`, two commits, 21 files.
Base: `70541b90a287e78ab4197943eab49f2ab910e5d6`.
Reviewed head: `5a947e5c1cd8bbbda9e1a8bdd7a5d8f5f482eacd`.
Verdict: **ready**. No new Fixes, Nits or operator actions.

The repair is directly on the rejected rebased head B recorded at merge. There is no branch-moving refresh in this repair, so no intervening main commits or additional rebase resolutions need review. The unchanged original title-planning implementation is outside this re-check.

### Findings disposition

F1 is resolved. Renderer declarations and the new freeze agree on 1.9.1, preserving main's 1.9.0 variant table. Direct bundle comparison of frozen 1.9.0/render.js and 1.9.1/render.js shows the title-suffix expression as the only code difference (plus executable file mode). Both 1.8.8 and 1.9.0 frozen directories are unchanged from the rejected head. The 1.9.0 expectation is re-recorded through its writer against the newly sourced planner seed. The new expectation writer/freeze logs and current-source parity check pass.

The favicon target repin retains its intended current-version exhaustion scenario. The frozen-title test retains all behavior assertions and now also proves the current 1.9.1 release. Criterion 5's specific 1.8.8 runtime evidence remains valid from the prior recorded pass: its bundle and inputs are unchanged, and the final expectation run still reproduces 1.8.8. The repair adds current-release coverage without changing any frozen historical bundle.

The occupancy-test change corrects an invalid test fixture, not product behavior: 1.9.1's seeded draw selected hero-band for a file claiming 1.7.0, whose table lacks that module. The red log names that parse failure. The fixture now chooses a deterministic seed producing a pair valid on both tables, then retains the assertions proving migrated occupancy and pair preservation. The full test file and renderer suite pass after the latest test change.

F2–F4 are not defects introduced by this repair. Read both head/base logs: the retry hook failures include an unpinned-Bun failure and hook timeouts, base shares the unpinned-Bun failure; offer-tracking's positive fixtures pass on retry; remote-image prints the same network-attempt assertion on both head and base even though its wrapper exits zero. These manual unit/base runs do **not** establish a green merge receipt or waive a future configured failure. The next merge attempt must run its actual configured verifier, with its pinned runtime and formal retry/known-red disposition if needed. No unrelated hook, tracking or image code was changed by the repair.

### Verification and rejected-run record

implementation/report.md records the rejected `akrogon verify --attempt 50f45298-d1d0-4897-abcc-2b20405cabcc`, base 70541b90a / head 4ce7466e6 and the two renderer-expectation failures. It records the narrowest reproducing command, `bun .claude/skills/dev-render-satellite/test/record-expectations.ts`, red on the rejected head and green on repaired head 5a947e5c1 with the same base. This is the permitted narrowed reproduction under implement-issue check.fix, not a proof-command correction or replacement for the configured merge gate.

Read back the following kept logs using akrogon log. Paths are under this leaf's implementation/ unless otherwise stated.

- `check fix-repro-red: 1 implementation/check-fix-repro-red-1792588839661-2369753.log`: the same 1.9.0 expectation and source/frozen drift failures as the rejected merge.
- `check fix-repro-rerun: 0 implementation/check-fix-repro-rerun-1792589570984-3170755.log`: all **25** versions reproduce, current source reproduces frozen 1.9.1, pinning scenarios pass. The report's count of 24 is a non-material counting error.
- `check fix-render-suite-3: 0 implementation/check-fix-render-suite-3-1792589494289-3058524.log`: 239 pass, 0 fail, including the changed occupancy test, favicon case and frozen 1.9.1 sourced-title behavior.
- `check fix-render-suite: 1 implementation/check-fix-render-suite-1792589086148-2588832.log`: pre-correction occupancy case fails because hero-band is absent on 1.7.0.
- `check fix-va-test: 0 implementation/check-fix-va-test-1792589280711-2903017.log`: corrected file, 33 pass. The later full renderer suite provides current proof.
- `check cheap: 0 implementation/check-cheap-1792589547356-3114079.log`: required checks.cheap receipt from akrogon verify on reviewed head 5a947e5c1; log records that exact head.
- `check recheck-b-bundle-diff: 0 implementation/check-recheck-b-bundle-diff-1792590097878-3776641.log`: direct 1.9.0/1.9.1 bundle comparison.
- Freeze/writer provenance: implementation/check-fix-freeze-191-1792588881729-2455959.log and implementation/check-fix-rec-190-1792588888194-2461365.log.

Additional non-causal readbacks: implementation/check-fix-f2-hooks-selftest-1792589801343-3305627.log, implementation/check-fix-f3-offer-1792589617682-3194722.log, implementation/check-fix-f4-remote-image-r2-1792589642271-3281129.log; base logs at leaf root check-fix-base-f2-selftest-1792589906631-3498583.log, check-fix-base-f3-offer-1792589952053-3550214.log and check-fix-base-f4-remote-image-1792589844559-3497383.log. Also read leaf-root check-fix-va-at-190-rerun-1792589224141-2815812.log, where the old occupancy fixture passes with current version 1.9.0.

No test/helper changes postdate the cited final green runs. No planned case or runner configuration was skipped, disabled or filtered from the final suite. No check rerun is necessary for this re-check because current evidence is sufficient. Full merge_checks remain for the next merge attempt.

Opened the renderer skill docs/quickref and freeze writer. No documented behavior changed in the repair. No AREA.md or lesson removal is in the repair diff. No reusable Nit remains to record.

### Repair Test-Change assessment

Read the installed src/test-files.ts rule. All five repair trailers have a cited source and match the actual diff: favicon/current-release repins follow the release integration, 1.9.0's recorded expectation follows the changed planner seed, 1.9.1 is newly generated, and the occupancy fixture change follows the actual invalid-old-table failure. The occupancy regression assertions remain intact.

For completeness, the following inventory transcribes every Test-Change trailer in the current target..HEAD range, including unchanged rebased citations already assessed in the original review. Only the two new repair commits were judged anew here.

#### 1968bdc36

```text
Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts adds validateSourcedTitles (criterion 2 at the generator boundary plus titleize-regression on slug-pool kinds); existing expectations unchanged.
Test-Change: .claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts adds an exact-match case proving the anchor binds page.display_title, not a titleized slug (criterion 1 anchor leg); passes today, locks the behavior.
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts adds three tests for criteria 1-3 and derives site_type_distribution in testConfig (schema allOf requires it for local_qa sites); no existing test altered.
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts adds a title-suffix describe for the equal-to-business-name omission and the punctuated-name keep cases (criterion 5b).
Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts adds the criterion-4a live-pipeline assembly proof (home and provider_review frontmatter titles).
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts extracts the live-plan harness into test/live-plan-run.ts so assemble-page.test.ts shares it without importing a test file; assertions unchanged.
```

#### 75d92f0f8

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts generalizes the old-title schema re-render to all three sites per worker-U2 mismatch evidence (schema binds page.display_title); assertions unchanged.
```

#### 5affc3664

```text
Test-Change: test/fixtures/byte-freeze/partner_business.sitemap.json re-recorded through generateSitemap because service_city/provider titles are now the sourced name
```

#### 8a8647354

```text
Test-Change: test/fixtures/renderer-expectations/1.8.8.json (new expectation file recorded by freeze-renderer for the new version)
```

#### 3db934030

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts applies the plan-side retitle (home -> business_name) to the preview sitemap before comparing, per design D2 preview-stays-unchanged; assertion still byte-exact on all other fields.
```

#### 14b404bd1

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts prefers a non-home page for the shortage case per design D2 retitle (real output: subject 'Grounded Signature Crown Pine Desk' vs preview 'Home'); assertion semantics unchanged.
```

#### 200c4ef42

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json re-recorded through runPlan because display_title now carries sourced names
```

#### f5795b394

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.3.json — sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
```

#### 2d9c88737

```text
Test-Change: 1.7.0.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.7.1.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.7.2.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.7.3.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.0.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.1.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.2.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.3.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.4.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.7.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
Test-Change: 1.8.8.json re-recorded: sourced display_title changed the fixture-site seed bytes; recorded through record-expectations --record
```

#### 597fbe913

```text
Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts restores the node:os import dropped during the live-plan-run.ts extraction (real output: ReferenceError at L62).
Test-Change: .claude/skills/write-satellite-content/test/no-test-respawn.test.ts repoints the prepare-briefs spawn case at test/live-plan-run.ts, the helper the spawn moved to (real output: 'no longer spawns prepare-briefs.ts').
```

#### 8fb741db9

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.0.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.1.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.2.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.3.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.4.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.5.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.6.2.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.2.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.7.3.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.0.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.1.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.2.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.3.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.7.json re-recorded through record-expectations --record; sourced display_title changed the fixture-site seed bytes.
```

#### 4ce7466e6

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.8.json new expectation file recorded by freeze-renderer for the new frozen version; re-recorded by U6 for sourced-title seed bytes.
```

#### 192e5a702

```text
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts repins the exhausted-upgrade to_version 1.9.0 -> 1.9.1 per real output (target must be a real upgrade); assertion shape unchanged.
Test-Change: .claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts repins the criterion-5 frozen bundle 1.8.8 -> 1.9.1 so the shipped current version is the one proven; same assertions.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.0.json re-recorded through record-expectations --record; upstream recording predates sourced display_title seed bytes.
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.9.1.json new expectation file recorded by freeze-renderer for the new frozen version.
```

#### 5a947e5c1

```text
Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts steers the occupancy test's network id so s-4's predicted pair is valid on OLD and CURRENT (same fragility class fixed by 022900d66); assertions unchanged.
```


## Merge attempt d3feb86d-f3eb-48d1-ba71-44c7d3940d74 — 2026-10-21

Applied top and reviewed head: 5a947e5c1cd8bbbda9e1a8bdd7a5d8f5f482eacd.
Base/built_on: 70541b90a287e78ab4197943eab49f2ab910e5d6.
Wake: red, automatic verify run abdb7926-01e1-46a6-811e-c6af4f6ccd90.
No fetch, rebase or code changes on this applied-top route.

Automatic verification was red: check verify: 1 implementation/check-verify-1792590416489-3866394.log. Read the log with akrogon log. Renderer expectations pass, and the prior renderer integration failure is absent.

F5 — test:audit-design-impeccable failed the named test `runParity is importable, injects one browser, and never launches its own`: expected child status 0, received status 11 and empty stderr. The test invokes unchanged verify-variant-parity.ts on its unchanged plain-css fixture with an injected browser; neither that code, browser-owner, the test, fixture, nor dependency configuration appears in the leaf diff. There is no plausible title-planning/rendering cause in that static parity invocation.

The remote-image lane again prints the prior network-attempt diagnostic while exiting zero. This is not the exit-causing failure of the aggregate run.

Disposition: one unchanged-head full verification retry, `akrogon verify --attempt d3feb86d-f3eb-48d1-ba71-44c7d3940d74`, run b248ec0f-6c4d-44fc-817f-6b7bd12e08ef. Final disposition follows its result, including formal known-red if the retry remains red.

### Full retry and formal known-red: failed; return to check.fix

Rejected base: 70541b90a287e78ab4197943eab49f2ab910e5d6.
Rejected head: 5a947e5c1cd8bbbda9e1a8bdd7a5d8f5f482eacd.
The same head remains checked out with a clean worktree. No code changes, commits, fetch or rebase occurred in this attempt.

Configured failing command, exactly:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Unchanged-head retry: `akrogon verify --attempt d3feb86d-f3eb-48d1-ba71-44c7d3940d74`, exit 1, run b248ec0f-6c4d-44fc-817f-6b7bd12e08ef. `verify verify: 1 implementation/check-verify-1792590783711-4143650.log`. The completed test worktree was verify-227a223a-0433-4d52-800a-b6dccf6f0cdb. Read back its failing output with akrogon log.

F5's shared-browser parity case passed on this retry, so that named unit is inconsistent between the automatic run and retry. The aggregate command still failed because hooks:selftest logged:

```text
(fail) phase-capture captureStage > (unnamed) [40007.15ms]
  ^ a beforeEach/afterEach hook timed out for this test.
Expected substring: "forced second-setup failure"
Received message: "Command failed: git status --porcelain --ignored"
(fail) a failing second prepareRun still removes the first scratch root [136404.07ms]
  ^ this test timed out after 120000ms.
4487 pass
2 fail
```

The exact failing hook command is:
`bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests`.

No hook/fixture/git-status capture implementation or configuration involved in these timeouts is changed in this leaf. Nonetheless the required gate is red, and the unnamed hook timeout alone does not establish a named-test baseline match.

Formal comparison: `akrogon verify --attempt d3feb86d-f3eb-48d1-ba71-44c7d3940d74 --known-red`, exit 1, run c50a5602-28f2-4018-b027-a63c9539cceb. Output: `verify known-red 5a947e5c1cd8bbbda9e1a8bdd7a5d8f5f482eacd: fail`.

This reused the completed red head run above and ran the base fresh. Base evidence is `implementation/check-verify-1792591118561-305160.log`, read back with akrogon log. Its schema baseline records head_ref/base_ref both 70541b90a287e78ab4197943eab49f2ab910e5d6. The base runs the hook suite to completion without those head failures. Instead its remote-image lane fails `no network attempts during build: GET /; GET /` and exits 1, alongside the already observed cdn.shopify.com CONNECT diagnostic.

Judgment: runner completeness is established, but causal fit fails. A red aggregate base command with a different failing unit cannot clear the head's hook timeouts. Accept the formal comparison's failing result, not a known-red waiver. Renderer expectations, including current source/frozen 1.9.1 parity, passed on both head runs. No product defect in the sourced-title change is established here.

Handed to A: resolve the remaining verification failure through implement-issue's red-merge path, selecting the narrowest reproducing command on this rejected head and preserving the configured gate. A proof-command correction, if needed, requires its old/new command, reason and equivalence evidence. Do not expand this leaf into unrelated hook or remote-image fixes without a proven in-scope cause. Preserve this attempt's original commands, failing output, rejected base/head and subsequent rerun base/head/results in implementation/report.md.

The parent issue has one leaf brief, already read for completion context. No merged --check, push, completed-owner move or broadcast was attempted.

## Re-check B after check.fix pass 2 — 2026-10-21

Verdict: **ready**. No new Fixes, Nits or operator actions.
Prior rejected/reviewed head and handed-off head are both 5a947e5c1cd8bbbda9e1a8bdd7a5d8f5f482eacd, over base 70541b90a287e78ab4197943eab49f2ab910e5d6. Worktree clean. Repair diff and added-commit range are empty.

Read the skill/references, brief/design, plan, updated implementation report and B's prior merge finding. The report records no branch-moving refresh, only a later fetch showing origin/main advancing to 4c9edc7a62ebd45b2b392cd6e04cee5fd659d864. There is consequently no new rebase/range-diff to review here. New main integration is for the next merge turn.

The red-merge report retains attempt d3feb86d, its command, failing output, rejected base/head and the rerun command/base/head/result. A made no product repair because the timeouts stopped reproducing. The full framework verifier then passed on the same head. This is valid evidence of inconsistent verification failures, not a claim that the failed formal known-red comparison passed.

### Verification readbacks

All following paths are under this leaf's implementation/. Read with akrogon log.

- Rejected merge head run: check-verify-1792590783711-4143650.log, previously reviewed; hooks timed out. Formal base comparison check-verify-1792591118561-305160.log failed causal fit and remains failed.
- First full rerun in check.fix: check-verify-1792591719303-861692.log. hooks:selftest completes with 4488 pass and zero failures. The aggregate run instead fails an unnamed meta-content-coverage hook timeout.
- Final full rerun: `check verify-rerun2: 0 implementation/check-verify-rerun2-1792592132319-1230254.log`. The log confirms the pinned Bun revision, 4488 hook passes, 239 renderer passes, 69 meta-content-coverage passes, all with zero failures. It also confirms current source reproduces frozen 1.9.1.
- The prior required checks receipt check-cheap-1792589547356-3114079.log is on this exact unchanged head and remains applicable. No code, input, helper, runner or dependency configuration changed since that green receipt.

The final command retained own-modules guarding and the same unfiltered `bun run framework:verify` invocation. The report explicitly records omitting only the redundant install step because dependencies were already installed. No test/proof command, case set or assertion was changed; the dependency setup had already completed in the earlier full run. This is not a weakened criterion or a replacement merge receipt. The next actual merge attempt still needs its own configured receipt on its rebased top.

F1 remains resolved by renderer 1.9.1. F2's hook timeouts, F5's browser-parity failure and the later meta-content timeout are inconsistent across unchanged-head runs, with all now passing in the final full run. F3 already had a passing retry. F4's known remote-image diagnostic is not promoted to a sourced-title defect or a formal known-red waiver. No unchanged unrelated code was modified.

No test or helper changed after the final green proof. No documented behavior changed, and there are no changed AREA.md paths or lesson removals to inspect. No reusable Nit remains to record.

### Test-Change inventory

No commits or test changes were added in this pass. The target range from base 70541b90a to reviewed head 5a947e5c1 is identical to the current-head trailer inventory transcribed and assessed in the preceding re-check entry; all five prior repair trailers remain unchanged. No new citation or test-expectation judgment is needed.

Review completed without code edits or redundant test reruns.


## Merge attempt e3f3251d-4fe3-44f3-8d66-714adcf284cf

Solo rebase target: c8b5a3808e50c7ee6ab3723c83e1e035a4fcae19 (origin/main). Prior base: 70541b90a287e78ab4197943eab49f2ab910e5d6. Prior reviewed head: 5a947e5c1cd8bbbda9e1a8bdd7a5d8f5f482eacd. Resolved head: 563cd2f5205fc7b4403d7abf740089e85ed4ff0b.

Conflict: plumbing-plan-baseline.json. Kept four persona hashes already recorded by upstream ec0cf19b4 and title-related hashes recorded by leaf 200c4ef42. No new expectation values or re-recording. Initial resolution received no stdin through run-check, leaving markers in the rebased commit. Detected before verification and corrected in scoped commit 563cd2f52 with Test-Change trailer. Final JSON parses. Retired lesson helper: none.

Evidence: check merge-rebase: 1 implementation/check-merge-rebase-1792592997167-2112545.log; check merge-fix-resolution: 0 implementation/check-merge-fix-resolution-1792593050886-2116148.log; check merge-range-final: 0 implementation/check-merge-range-final-1792593051233-2116323.log, read back with akrogon log.

Range-diff before checks:

 1:  1968bdc36 =  1:  09caae50d test(sourced-page-titles): done-criterion proofs for sourced display titles
 2:  75d92f0f8 =  2:  3dfaf9db9 test(sourced-page-titles): snapshot test re-derives old-title schema for every site
 3:  5affc3664 =  3:  dd8594286 feat(sourced-page-titles): source display_title from provider_name/city/geo_scope
 4:  d45bc67f0 =  4:  df769aaf2 feat(sourced-page-titles): snapshot-carry titles and persona business_name for home in planSites
 5:  8a8647354 =  5:  54412feda feat(sourced-page-titles): freeze renderer 1.8.8 with equal-name title suffix rule
 6:  3db934030 =  6:  86828156c test(sourced-page-titles): preview-vs-written sitemap compares modulo plan retitle
 7:  14b404bd1 =  7:  698309766 test(sourced-page-titles): dilutor-fit shortage page picks a non-home slug
 8:  200c4ef42 !  8:  99736965d test(sourced-page-titles): re-record plumbing plan baseline for sourced titles
    @@ .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.
          "00-network/pools/slug-pools/topn_list/pragmatic.json": "ddab5fff0502be9e12a1b9d96eeabb56b0d2da2b6459ca1c89b8b79e8319b609",
          "00-network/provider-observations.json": "3ad5ef205fe5fc45739dda6752b325da31ceec90f9f0d8f68f0ad092211d6496",
          "00-network/providers.json": "1b6a934c93ea4ec4256843daf1ee23f0366e5c06b2b824f0b0dd7ec1a8d65fd5",
    --    "00-network/dilutor-eligibility.json": "22f443cab5082589b3d44944813b10189e2dbd746eb228bbb01049e1852aed2e",
    --    "site-1/01-persona/persona.json": "79cdb6fa2fe87127b93d95ebeb43f99acc9af6532de31c633904484053869f8f",
    ++<<<<<<< HEAD
    +     "00-network/dilutor-eligibility.json": "22f443cab5082589b3d44944813b10189e2dbd746eb228bbb01049e1852aed2e",
    +     "site-1/01-persona/persona.json": "33fecb457435f956d4b7b0c0afa7dc1275a577bb13c8cc14c79e45d638749a96",
    ++=======
    ++>>>>>>> 200c4ef42 (test(sourced-page-titles): re-record plumbing plan baseline for sourced titles)
          "site-1/01-persona/persona-log.json": "3673ee07dffb9218db2b21b47b749856458208ed69ba10ee7c96bbc41f16dd14",
     -    "site-1/03-ia/sitemap.json": "73b87cb41352fb493999ddc923cca3db290bb096124ecea985338dfe69ce1382",
     -    "site-1/03-ia/chrome-plan.json": "12ec82bcc3a3f476ea05a8e350f713492bb3d1d7de1bc56f869ad3f3efc4f2e3",
    @@ .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.
          "site-1/04-content/dilutors.json": "ec7107006fb7c52f0b04ef7590fe1f41e5751a6154c7ab891569059302da3a69",
     +    "site-1/04-content/link-plan.json": "0c30a5d07ae5271a94d8a82363b1804e7a8623907f72195bb46a8fccf0faf5e0",
          "site-1/06-images/slot-plan.json": "ef3594d445210d0227d95e48d71d5b8bba99547e8d17aaba38b806c02d90e08d",
    --    "site-2/01-persona/persona.json": "1a523ef1ecc55919a931e11c8f83ffa9c916863f963d22f11608c71b3177c6f1",
    ++<<<<<<< HEAD
    +     "site-2/01-persona/persona.json": "506615b9486ad8611dc682da5ab62d58e64d0e526d3ef49256fa00de078d93f4",
    ++=======
    ++>>>>>>> 200c4ef42 (test(sourced-page-titles): re-record plumbing plan baseline for sourced titles)
          "site-2/01-persona/persona-log.json": "874f58d34076475af8241b4e98f59e79862d9bb8365ffa5952ee71f25b3b581b",
     -    "site-2/03-ia/sitemap.json": "a693ac606b7d620f7105c26f8825c9c09c712102f094e9abbbfe35d58ef68c4e",
     +    "site-2/01-persona/persona.json": "1a523ef1ecc55919a931e11c8f83ffa9c916863f963d22f11608c71b3177c6f1",
    @@ .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.
          "site-2/04-content/dilutors.json": "4d126be06533b8d58c82a4c0fff6cdb9912a9ede45f2136d24a604f3030136ba",
     +    "site-2/04-content/link-plan.json": "f6bc1da2bb3186ee005b7244b48a23267fdc4476689f91f18e357490596d0b0b",
          "site-2/06-images/slot-plan.json": "80bb45b42e214a4d0324a37182faf39575b19ba18660013a436d124231624c34",
    --    "site-3/01-persona/persona.json": "b1428c50f579230819bc52b86a43ab90014146453f0e2d01f9c1a89b8a44e886",
    ++<<<<<<< HEAD
    +     "site-3/01-persona/persona.json": "a8a03e1c132219d15ac18798696ed57c6d0c630bab0706b3d72205f3ea60ac03",
    ++=======
    ++>>>>>>> 200c4ef42 (test(sourced-page-titles): re-record plumbing plan baseline for sourced titles)
          "site-3/01-persona/persona-log.json": "892853217b0a6b392c765392a355d5434fe186579e38633e346f66ecf1712581",
     -    "site-3/03-ia/sitemap.json": "c611d48512193c62eee3071426e8282628e772932203a3332e40ee9203918584",
     +    "site-3/01-persona/persona.json": "b1428c50f579230819bc52b86a43ab90014146453f0e2d01f9c1a89b8a44e886",
    @@ .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.
          "site-3/04-content/dilutors.json": "042ea483f45f9d5a6eb385c89d6afef0da288958531dadd46709f17cc7a859f7",
     +    "site-3/04-content/link-plan.json": "1888fffa1c2e2321775f83bbb482b0dad9f94257d31481d288ba02b8ceecffac",
          "site-3/06-images/slot-plan.json": "d84236111c8dda6e50dfb9c8649684bd141758d333631f02b4d282c77398eba2",
    --    "site-4/01-persona/persona.json": "e41a4c42f04702e2b88ae491e517465b891b8ab02f46368c25e525bdf9b1f7fc",
    ++<<<<<<< HEAD
    +     "site-4/01-persona/persona.json": "22a76a19127c64a225147d268ea4b3c6058dcba4d8af7314b201eac688a6caaf",
    ++=======
    ++>>>>>>> 200c4ef42 (test(sourced-page-titles): re-record plumbing plan baseline for sourced titles)
          "site-4/01-persona/persona-log.json": "aee3c3cd5cb1730c36242282581b708c9f4e4a11c4da1a0cd9a41bec28f359c5",
     -    "site-4/03-ia/sitemap.json": "f6fcf23de240e117ef024fd0837704ebc40d602c47772690a9f66587216ad946",
     +    "site-4/01-persona/persona.json": "e41a4c42f04702e2b88ae491e517465b891b8ab02f46368c25e525bdf9b1f7fc",
 9:  f5795b394 =  9:  90e72867e test(sourced-page-titles): re-record renderer expectations 1.0.0-1.6.3 for sourced titles
10:  2d9c88737 = 10:  2cf16ecb0 test(sourced-page-titles): re-record renderer expectations 1.7.0-1.8.8 for sourced titles
11:  597fbe913 = 11:  9e29c9d6e test(sourced-page-titles): repair helper-extraction fallout in content tests
12:  8fb741db9 = 12:  43a743452 test(sourced-page-titles): cite expectation re-records with repo paths
13:  4ce7466e6 = 13:  7203eb24d test(sourced-page-titles): cite the 1.8.8 expectations file with its repo path
14:  192e5a702 = 14:  f4c0e6ac5 fix(sourced-page-titles): integrate the title rule as frozen renderer 1.9.1
15:  5a947e5c1 = 15:  8f244b8b3 test(sourced-page-titles): steer the occupancy test's planted pair onto modules both tables share
 -:  --------- > 16:  563cd2f52 test: preserve both baseline updates after rebase


Full configured verification: akrogon verify --attempt e3f3251d-4fe3-44f3-8d66-714adcf284cf, exit 0, run be847543-243a-4123-a2db-a35df3aeaa01. verify verify: 0 implementation/check-verify-1792593302209-2117456.log. verify merge 563cd2f5205fc7b4403d7abf740089e85ed4ff0b: green. Log read back with akrogon log. No configured advisory failures. Completion owner has one leaf brief, read before landing.

Nit: the successful remote-image lane still prints its previously documented no-network-attempt diagnostic for CONNECT cdn.shopify.com:443 while exiting zero. This is unchanged external diagnostic behavior, not a failed merge command. merged --check returned ok on the tested head.
