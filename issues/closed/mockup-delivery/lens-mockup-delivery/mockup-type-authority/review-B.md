# Slot B review

Date: 2026-10-08
Phase: check.review (initial, blind)
Base: `9a2eaadc195c06c31229ab4c9e572044fb8bf18e`
Reviewed head: `4fd1a6b521566655d9272792676bc0a195aa3dc6`
Verdict: **fix**

## Findings

### F1 — Fix: release parser counts comment prose as map entries

Location: `integrations/lens/scripts/check-mockup-types.ts:27-35`.

Criterion 4 explicitly requires changes to prose to preserve a passing comparison. The parser scans raw source with a pair regex, including comments, rather than reading the actual object entries. A comment-only change inside the recorded map therefore changes the compared set even though the exported Lens map is identical.

Reproduction: read the recorded real Lens fetch, insert `// Documentation example only: '.avif': 'image/avif'` immediately after the last `.ttf` entry, and run `bun integrations/lens/scripts/check-mockup-types.ts --recorded <temporary-file>`. The unmodified body passes. The comment-only body prints `extra in Lens: .avif (image/avif)` and exits 1. The temporary directory was removed after the run.

Consequence today: the release check rejects a semantically identical map when source documentation contains an example pair. This is the prose-change outcome named by criterion 4, not a claim of an observed production source change. The existing replay self-test tests reordering but never changes prose, so it misses this failure.

Repair: extract actual entries from the declared map while excluding comments. Add a regression through the release CLI proving comment-only changes pass, while a real MIME change still exits 1 naming its extension.

### F2 — Fix: malformed MIME values are reported as insufficient support

Location: `integrations/lens/mockup-support.ts:43-54`, consumed by `doctor.ts` and `upload.ts`.

Criterion 6 and D7 require malformed discovery to report URL, status and response, leave support unknown, and request access repair. `fetchLensSchema` validates only that `mockupContentTypes` is an object, then casts its unchecked values to strings. A valid JSON body with a non-string MIME is accepted as a schema, and the support comparator reports a deployment gap instead of malformed discovery.

Reproduction: replay the recorded live schema with `.vtt` set to the number `42` in the mocked HTTP 200 response. `fetchLensSchema` resolves successfully. `checkMockupSupport` returns `Lens lacks mockup type ".vtt" (copy needs text/vtt); deploy Lens first`. Running doctor against that same response produces `schema.ok: true` and the same `support` detail, without the discovery URL, HTTP status, response or unknown-support diagnosis.

Consequence today: the named malformed-body criterion is not met for malformed JSON field values, and the operator gets the wrong recovery instruction. Upload still stops before writes, but its shared gate produces the same wrong diagnostic. This is a criterion 6 malformed-body probe, not a claim that current production emits this body. Existing tests cover invalid JSON, absent fields and denied requests, but not invalid map values.

Repair: validate the consumed discovery shape once at the response boundary, including string MIME values, and throw `LensSchemaDiscoveryError` for malformed fields. Prove doctor and upload both give URL/status/response plus support unknown and repair access, with no upload/prune calls.

## Verification

- E1: Read brief, plan, design, implementation report, grounding index, skills area entry, integration docs entry and the changed Lens README/producer contracts. Debate is off, so positions-B/rebuttal-B are absent as expected. No peer review was read. No AREA.md changed, so no changed-area path listing is required.
- E2: Traced runner pre-session preparation to upload validation, then support discovery, remote listing, upload and prune. The shared copy supplies all four consumers. Font gate and photo copier remain outside this diff. Stale-list search found no `LENS_MOCKUP_EXTENSIONS`, `DISALLOWED_ASSET_EXT`, `const MIME` or old `10 MiB` prose in the owned consumers. Producer pointers resolve to the new copy. The documented behavior changed to copy-based admission, 25 MiB files and the live support gate.
- E3: Ran the configured locked dependency setup successfully. Specific parser/discovery concerns justified the focused tests: `bun test ./integrations/tests/lens.test.ts ./integrations/tests/lens-mockup-support.test.ts ./.claude/skills/_shared/libraries/static-http.test.ts` completed with 104 pass, 0 fail, 371 assertions.
- E4: Live `bun run integration lens doctor` completed with exit 0, `ok: true`, all five steps passing, and support for 18 types and 26214400 bytes. Credential presence came from `akrogon status` with no Missing lines. No .env file was opened or printed.
- E5: Live `bun run test:mockup-types-release` completed with exit 0 and 18 matching pairs at `9b5f6a46fb5d`. Release `--self-test` passed all three current cases. `verify-variant-parity.ts --check-mime .vtt .mp4 .ttf .exe` returned text/vtt, video/mp4, font/ttf and application/octet-stream.
- E6: F1 and F2 were reproduced separately after those passing tests. F1 is an expected failing acceptance probe, not a red configured check. No code was edited, so no base comparison is required. Report evidence already records passing parity/contracts checks and 18/18 review-variants self-tests for unchanged files. No additional rerun trigger was found for those commands.

The implementation otherwise meets the copy, local validation boundary, all-or-nothing refusal, compatible-extra support and live-support requirements. Current release and live doctor pass. Their positive results do not cover F1/F2.

## Test-Change trailers

Target/base to HEAD trailers, judged against the referenced source:

- T1 (`2de78a2`): `Test-Change: integrations/tests/lens.test.ts brief criterion 2 names the shared rule in refusals; matrix expectations updated to the new messages, added copy-keys/boundary/mixed-set cases, no other expectation changed`. Accepted: criterion 2 requires the shared-rule refusal, and the diff preserves other rejection assertions.
- T2 (`cb76004`): `Test-Change: .claude/skills/_shared/libraries/static-http.test.ts added vtt/mp4/ttf/exe MIME cases, no existing expectation changed`. Accepted: new assertions only, matching D3/D8.
- T3 (`cb76004`): `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs added ttf-allowed and exe-refused self-test cases, no existing expectation changed`. Accepted: added cases only, matching D4/D8. This script itself is not an old test file under src/test-files.ts, so the extra trailer is harmless.
- T4 (`f94d40e`): `Test-Change: integrations/tests/lens.test.ts design D7 adds the pre-upload schema gate and live /v1/schema now carries type fields; doctor fixtures extended to supporting schemas, mirror request order gains the leading schema GET, custom upload mocks serve the schema route, no expectation weakened`. Accepted: D7 and the recorded live schema justify richer schema fixtures and the additional leading discovery GET. Existing upload/prune/failure assertions remain.

The other commit has no Test-Change trailer and changes no existing test file. Newly added test/fixture files do not require an old-test-change citation.

## Nits and operator actions

None. Both fixes are implementable in the worktree. No live mutation or operator-only access is needed.


## check.repair — 2026-10-08

Repair base: `4fd1a6b521566655d9272792676bc0a195aa3dc6`
Repair head: `1c3aa5f811c0d4fda7f97c4aae6704343f8111af`

Both initial reviews were read. A recorded no Fix. B repaired F1 and F2, each with its own test-first commit pair. No plan/design changes, handoff to A, or operator actions are required.

### Repairs and regression evidence

- F1: test commit `c4ca749da`, fix commit `6c534d5c9`. Added CLI tests replaying the recorded source unchanged, with line/block comment examples, and with a real `.vtt` MIME change. Before the fix: 2 pass, 1 fail, exit 1. The comment-prose case expected exit 0 and received 1. After the fix: 3 pass, 0 fail, exit 0. Real MIME drift still exits 1 naming `.vtt`. The parser now uses the existing TypeScript dependency to read properties of the declared object literal, excluding prose and comments without executing fetched code.
- F2: test commit `88b3aab57`, fix commit `1c3aa5f81`. Added non-string MIME regressions at discovery, doctor and upload. Before the fix: 12 pass, 3 fail, exit 1. Discovery resolved instead of rejecting, doctor marked schema ok, and upload returned `Upload refused ... deploy Lens first` instead of a structured discovery error. After the fix: 15 pass, 0 fail, exit 0. The boundary validates string MIME values and the other consumed fields. Doctor reports URL/status/response in its failed schema step and unknown support with repair access in the support step. Upload throws LensSchemaDiscoveryError and records only the schema GET, with no upload/prune calls.

No existing assertion, fixture or recorded output was changed or deleted. The F2 test commit includes its required Test-Change trailer citing criterion 6 and F2. F1's test file is new. No dependencies were added.

### Final-head criterion proofs

| Criterion | Evidence | Result |
| --- | --- | --- |
| C1: pinned copy matches Lens and readiness revision | Live release fetch reports 18 pairs at 9b5f6a46fb5d; a Bun process compares readiness revision to the stamped full revision and prints only success; copy-key assertions include video and captions | PASS |
| C2: shared admission and MIME consumers | Focused Lens/static HTTP tests pass; parity MIME probe prints text/vtt, video/mp4, font/ttf, application/octet-stream; stale-list/prose grep is clean | PASS |
| C3: inclusive size boundary before network | Existing 26214400/26214401 boundary and zero-network oversize tests pass in the focused run | PASS |
| C4: semantic release comparison | Live exact-revision fetch passes; release self-test recorded/MIME-change/reorder cases pass; new CLI comment-prose regression passes; parser/fetch diff preserves exact-revision fetch and no neighboring-checkout read | PASS |
| C5: production support with real identity | Live doctor exits 0 with ok true and all five steps passing, including support for 18 types and 26214400 bytes | PASS |
| C6: unsupported, denied, malformed and compatible-extra behavior | Support tests pass for missing .vtt, short limit, denied response, malformed JSON/fields, recorded schema and compatible extras; new doctor/upload malformed-value regressions pass | PASS |
| C7: refused local set makes no writes | Mixed-set and runner pre-session rejection tests pass with zero network calls | PASS |

Final focused command: `bun test ./integrations/tests/lens.test.ts ./integrations/tests/lens-mockup-support.test.ts ./integrations/tests/lens-mockup-types-release.test.ts ./.claude/skills/_shared/libraries/static-http.test.ts` — **110 pass, 0 fail, 385 assertions**.

All five configured checks ran with their configured locked setup and command arguments, with AKROGON_BASE set to the recorded base: parity, contracts, test, test_changed and selftest all exited 0. Parity: 23 pass. Hook selftest: 2496 pass, 2 existing TODOs, 0 fail, 17231 assertions across 175 files. Contracts emitted the existing backlink warnings and ended `contracts: ok`. No merge_checks ran.

Focused strict TypeScript check over the repaired modules and new CLI test exited 0. Biome lint over all four repaired files exited 0 with warnings only. Worktree is clean. Temporary CLI fixtures are removed on success and failure.

Rendered self-test: `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` completed with exit 0 and **18/18 PASS**, including otf-asset, ttf-allowed and exe-refused. Evidence artifacts remain at the existing `.temp/homepage-variant-process/rendered-variant-review/` output. Temporary check logs were removed after their outcomes were recorded here.

Repair result: all seven criteria and all configured checks pass on the repair head. Ready for merge.

### Remaining findings

No Fix remains. B holds no reusable Nit, so no learning entry is required. No Handed to A item or Operator action remains. A's N1 prototype-chain example is not reachable through the actual dot-prefixed extension extraction, and its N2 wording concern does not break the required missing-item/deploy-first diagnostic.


## merge — 2026-10-08

Attempt: `073772d3-2879-4c21-a283-791424d36eae` (solo).
Prior reviewed head: `1c3aa5f811c0d4fda7f97c4aae6704343f8111af`.
Rebase target and refreshed AKROGON_BASE: `41e7a1ce7cc01d944fa2140e161702a3141c4be1`.
Resolved head: `ea4671142400c5f1d30e3d72f19343e4426684ef`.

The conflict came from main moving admission into `lib/disallowed-assets.mjs` (61ca890cc) and making the browser runner concurrent (4fc68709e). Preserved both main changes. Applied the Lens-copy rule in the extracted helper, retaining its use from review-variants. Moved the new ttf/exe coverage to the filesystem boundary alongside the preserved otf/eot checks.

The rebased old assertion still required ttf refusal, contradicting design extension-authority and D4. Its test run showed 2 pass, 1 fail, with only the expected ttf path absent. Scoped commit `ea4671142` updates that expectation, adds exe refusal and vtt/mp4 admission, and carries the cited Test-Change trailer. Afterward: 3 pass, 0 fail. No unrelated expectation was weakened.

Range diff:

```text
 1:  2de78a27f =  1:  33cbc5d58 feat(lens): single pinned mockup type copy with 25 MiB limit and release check
 2:  cb7600419 !  2:  5c37d0a38 feat(mockup): serve and admit mockup types from the pinned Lens copy
    @@ .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts: function usage(
        let self = false;
        for (let i = 0; i < argv.length; i += 1) {
     
    - ## .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs ##
    -@@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: import { dump as dumpYaml, load as loadYaml } from 'js-yaml';
    - import { readActiveSet, selectedArtifactDeps } from '../../../_shared/scripts/active-set.ts';
    - import { specPath } from '../../../../hooks/infrastructure/paths.ts';
    - import { serveStatic } from '../../../_shared/libraries/static-http.mjs';
    -+import { LENS_MOCKUP_CONTENT_TYPES } from '../../../../../integrations/lens/mockup-types.ts';
    - import {
    -   capturePage, closeBrowser, closePage, evalOnPage, launchIsolatedBrowser,
    -   openPage, probeTransform, setViewport, VIEWPORTS,
    -@@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: const REPO_ROOT = resolve(SCRIPT_DIR, '..', '..', '..', '..', '..');
    - const FIXTURES_DIR = join(REPO_ROOT, '.claude', 'skills', 'test-audit-design-impeccable', 'test', 'variant-review-fixtures');
    - const LANDING_PLAN = join(FIXTURES_DIR, '_variant-assignments-landing.yaml');
    - const SELF_TEST_OUT = join(REPO_ROOT, '.temp', 'homepage-variant-process', 'rendered-variant-review');
    --const DISALLOWED_ASSET_EXT = new Set(['.otf', '.ttf', '.eot']);
    -+function isMockupAdmitted(fileName) {
    -+  return extname(fileName).toLowerCase() in LENS_MOCKUP_CONTENT_TYPES;
    -+}
    + ## .claude/skills/test-audit-design-impeccable/kit/scripts/lib/disallowed-assets.mjs ##
    +@@
    + /**
    +- * disallowed-assets.mjs — disallowed font extensions under a variants dir.
    ++ * disallowed-assets.mjs — unsupported mockup extensions under a variants dir.
    +  *
    +  * review-variants.mjs reports these in disallowed_files; the check lives here
    +  * so filesystem tests can import it without running the script's CLI.
    +@@
    + import { existsSync, readdirSync } from 'node:fs';
    + import { extname, join, resolve } from 'node:path';
      
    - // ---------------------------------------------------------------------------
    - // Helpers
    -@@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: function disallowedFiles(variantsDir) {
    +-export const DISALLOWED_ASSET_EXT = new Set(['.otf', '.ttf', '.eot']);
    ++import { LENS_MOCKUP_CONTENT_TYPES } from '../../../../../../integrations/lens/mockup-types.ts';
    + 
    + export function disallowedFiles(variantsDir) {
    +   const assetsDir = join(variantsDir, 'assets');
    +@@ .claude/skills/test-audit-design-impeccable/kit/scripts/lib/disallowed-assets.mjs: export function disallowedFiles(variantsDir) {
          for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const p = join(dir, entry.name);
            if (entry.isDirectory()) walk(p);
     -      else if (DISALLOWED_ASSET_EXT.has(extname(entry.name).toLowerCase())) {
    -+      else if (!isMockupAdmitted(entry.name)) {
    ++      else if (!(extname(entry.name).toLowerCase() in LENS_MOCKUP_CONTENT_TYPES)) {
              out.push(p.slice(resolve(variantsDir).length + 1));
            }
          }
    -@@ .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs: const SELF_TEST_CASES = [
    -   { name: 'console-error', check: (j) => (j.console_errors.some((e) => e.includes('console-error-fixture')) ? [] : ['console_errors empty']) },
    -   { name: 'root-absolute', check: (j) => (j.root_absolute_refs.some((r) => r.value === '/missing-root.png') ? [] : ['root_absolute_refs missing /missing-root.png']) },
    -   { name: 'otf-asset', check: (j) => (j.disallowed_files.some((f) => f.endsWith('font.otf')) ? [] : ['disallowed_files missing font.otf']) },
    -+  { name: 'ttf-allowed', check: (j) => (j.disallowed_files.some((f) => f.endsWith('font.ttf')) ? ['disallowed_files wrongly holds font.ttf'] : []) },
    -+  { name: 'exe-refused', check: (j) => (j.disallowed_files.some((f) => f.endsWith('tool.exe')) ? [] : ['disallowed_files missing tool.exe']) },
    -   { name: 'low-contrast', check: (j) => (j.contrast_pairs.some((p) => typeof p.ratio === 'number' && p.ratio < 3) ? [] : ['no low-ratio contrast pair']) },
    -   { name: 'no-motion', check: (j) => (Array.isArray(j.motion_observed) && j.motion_observed.length === 0 ? [] : ['motion_observed not empty']) },
    -   {
     
      ## .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/exe-refused/assets/tool.exe (new) ##
     @@
 3:  f94d40e35 =  3:  70171c279 feat(lens): gate doctor and upload on live Lens mockup support
 4:  4fd1a6b52 =  4:  f05de1c62 fix(parity): extensionless import of the mockup type copy
 5:  c4ca749da =  5:  3e6ab8ea1 test(lens): reproduce prose-sensitive release comparison
 6:  6c534d5c9 =  6:  ab9839e5f fix(lens): compare declared mockup types without comment prose
 7:  88b3aab57 =  7:  5cb5703ef test(lens): reproduce malformed MIME discovery diagnostics
 8:  1c3aa5f81 =  8:  e0ac97136 fix(lens): reject malformed discovery fields at the response boundary
 -:  --------- >  9:  ea4671142 test(mockup): align extracted admission test with the Lens authority
```


### Merge verification

Tested head: `ea4671142400c5f1d30e3d72f19343e4426684ef`. All five configured checks (parity, contracts, test, test_changed, selftest) and the configured merge check (framework:verify) completed with exit 0, using the locked dependency setup and refreshed base `41e7a1ce7cc01d944fa2140e161702a3141c4be1`. Hook selftest: 2699 pass, 13 TODOs, 0 fail, 18368 assertions across 185 files. Contracts ended `contracts: ok` with existing backlink warnings. framework:verify completed both its fast and core stages successfully; the final deployment suite reported 348 pass, 0 fail, and core completed in 445.20 seconds.

Post-rebase focused proof: 114 pass, 0 fail, 396 assertions across Lens, support, release CLI, static HTTP and extracted admission tests. Live doctor reports all five steps ok, including 18 copy types and the 26214400-byte limit. Live release fetch matches 18 pairs at the pinned revision. No advisory command is configured and no new Nit is held.

Temporary check logs were removed after recording outcomes. No live fixture was created and no Lens upload/prune/deploy occurred.

The first merged --check call refused the generated, untracked backlink-script Python bytecode cache left by framework:verify. Removed only that generated cache (the pre-check worktree was clean). No code changed and successful check evidence remains valid.
