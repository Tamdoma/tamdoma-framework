# Review B: site-design-contract

Date: 2026-10-26
Phase: check.review, initial blind review
Base: 8d9d17959ff175d738886fcc161265f53d9d2cd7
Reviewed head: 74c34fda39b3cb7b635384a81f2c21ff2374bce8
Verdict: fix

## Fixes

### F1: Package token conversion fails the shared token schema and loader

Location: `.claude/skills/_shared/libraries/site-design.ts:520`.

Actual source: the committed hand-written dark-only package at `test/fixture-network/homepage-chain/site-packages/site-2/manifest.json`, parsed by `parseSitePackage`, then converted with the new `sitePackageToTokensYaml` and passed directly to the existing `loadSatelliteTokens`. The converter emits only `meta` and `semantic`, while the shared token schema and loader require `primitive.colors.brand.primary/secondary/accent`.

Consequence today: a valid saved package produces a token document that the shared loader refuses with `SATELLITE_TOKEN_SCHEMA_DRIFT: ... required property 'primitive'`. This breaks brief criterion 2 and the design's single palette-to-tokens.yaml conversion contract. The schema/loader tests pass because they construct a separate token document containing `primitive`; they never consume this converter's output.

Evidence: `check review-boundary-proof: 0 implementation/check-review-boundary-proof-1793034711635-3438587.log`, read back with `akrogon log`. The probe's exit 0 means the observations completed, not that the product met the contract. Exact observation:

```text
dark package -> tokens -> loader: HALT: SATELLITE_TOKEN_SCHEMA_DRIFT: committed site-2 package: [/ must have required property 'primitive']
```

Repair: make the package conversion produce a token document accepted by the existing schema and loader, using the package's declared colors. Add a reproduction at the conversion-to-loader boundary. No renderer implementation is required.

### F2: The save-check safety scanner accepts forbidden references and executable markup

Location: `.claude/skills/_shared/libraries/site-design.ts:344-365`.

Scenario: brief criterion 4 explicitly requires refusal of templates containing scripts or external references. The real save-check CLI exits 0 with no violations for each of these additions to the otherwise passing committed light package:

```html
<img srcset="https://external.invalid/photo.png 1x">
<a href="java&#x09;script:alert(1)">Open</a>
<iframe srcdoc="&lt;script&gt;alert(1)&lt;/script&gt;"></iframe>
```

It also accepts the committed contact form after adding `action="https://external.invalid/submit"`. `srcset` and `srcdoc` are absent from the scanner's supported attributes, the URL comparison does not account for tabs inside a scheme, and form actions are expressly exempted from external-reference validation. B-contact permits an actionless form and later per-build connection. It does not exempt arbitrary external references from criterion 4.

Consequence today: the new save gate certifies packages containing the exact content it promises to refuse. These are failures of a named criterion, not findings inferred only from synthetic inputs. The model-written template is the input boundary. No claim of a rendered exploit or paid production run is needed or made.

Evidence: the same `review-boundary-proof` log records the unchanged committed package baseline at exit 0 and all four violating cases at exit 0, with empty output. The existing T1 safety cases exercise only literal `<script>`, `onhover`, `img src`, and SVG `image href`, so they cannot catch these failures.

Repair: enforce the existing no-script/external-reference contract at the shared validator, with regression cases through the save CLI. Keep the actionless contact form passing.

### F3: A missing fixture package is recorded as a passing save-check stage

Location: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:821`.

Scenario: brief criterion 6 requires a broken fixture package to halt the chain at its save-check stage. Run the two planned stages through the existing `executeSteps`, then remove site-1's copied `05-design-system/site-design/` in the existing `afterStep` hook after the fixture stage. `execChainDesignCheck` returns a skip string before invoking the real validator, and `executeSteps` records both stages as passed. Site-2 is not checked either.

Consequence today: absent output from the design stage succeeds at the save-check boundary. This bypasses the required broken-package halt. The CLI already rejects an absent package manifest, so the skip removes a refusal that already exists.

Evidence: `check review-chain-proof: 0 implementation/check-review-chain-proof-1793034711882-3438706.log`, read back with `akrogon log`. The probe completes with this second stage:

```text
status: pass
detail: skipped: site-1 has no site-design package (chain-site-design step did not run)
```

Repair: let the real save-check refuse the missing package and preserve the existing stage failure propagation. Add the missing-package reproduction alongside the planned chain proof.

## Verification

- Read brief.md, design.md and plan.md, the installed skill and references, repository reference index, relevant Skills/Workflow areas, phase lifecycle, token producer and renderer docs, and the fixture README. Reviewed the entire diff and callers without opening the peer's review or contacting the peer. No worktree edits or commits.
- `implementation/report.md` is absent at this head. This is recorded as a limitation, not a separate Fix: the existing planned commands, current green test logs and configured check receipt can be independently verified. There is no recorded proof-command correction to judge. The hash test's undefined variable correction changes no expectation or command.
- Read the six saved planned proof logs with `akrogon log`: site-design (14 pass), token-modes (4 pass), outcomes-declared (3 pass), spine (7 pass across the two planned files), site-design-chain (2 pass), and v2-close-order (2 pass). Exact original logs are listed below. All test and product input changes precede these runs. Later commits aaeba7c and 74c34fd contain trailers only. Existing unit-outcomes tests also cover log-declared outputs, and the close-order test covers checked design phase advancement. No known-red disposition was needed.
- Required checks: `akrogon verify` returned `reuse receipt 8d5e8d29-b636-45ae-8555-88d5b178a42a tree=5dece9449fb2b1852c772c0ab677d05b6d9c68fc`. No merge_checks were run. Read the saved cheap log as well.
- Before dependency-using probes, ran the configured setup under its install lock: `check review-proof-setup: 0 implementation/check-review-proof-setup-1793034474392-3124918.log`.
- Reproducers are retained as pass evidence in `implementation/review-B-boundary-probe.mjs` and `implementation/review-B-missing-package.mjs`. Run either from this worktree with `akrogon run-check --name <label> -- bun <absolute script path>`. Their temporary fixture roots are removed in finally blocks. No live service operations, credentials or paid launches were used. No grants were required.
- `check review-final-locations: 0 implementation/check-review-final-locations-1793034718289-3439368.log` confirms the reviewed head and clean worktree.

Original planned proof logs, read back under `check review-saved-logs: 0 implementation/check-review-saved-logs-1793034501653-3127556.log`:

```text
implementation/check-site-design-1793034180251-3069372.log
implementation/check-token-modes-1793034180574-3069517.log
implementation/check-outcomes-declared-1793034180788-3069653.log
implementation/check-spine-1793034181105-3069765.log
implementation/check-site-design-chain-1793034181573-3069844.log
implementation/check-v2-close-order-1793034237510-3080900.log
implementation/check-cheap-1793034281494-3088513.log
```

## Documentation and scope

Changed documented behavior is covered by the new shared-contract AREA entry and updated fixture README. The existing renderer documentation still describes v1, matching this leaf's explicit renderer exclusion. The reference index's older paid-capture description is not used as a new run authorization. No lessons were removed. No reusable Nits or operator actions are held.

For the changed `.claude/skills/AREA.md`, one root-level listing command recorded all literal paths and existence: `check review-area-paths: 0 implementation/check-review-area-paths-1793034474199-3124846.log`. Every full repository path exists. `scripts/check-site-design.ts <site_root>` and `03-ia/sitemap.json` are contextual command/site-path spellings, not root-level files; the actual shared script exists and runs in the CLI proof. Older contextual abbreviations were likewise distinguished from repository paths. No concrete dead-pointer consequence is established.

## Test-Change trailer judgments

Path classification follows `src/test-files.ts`: test/fixture directory segments and test/spec/e2e basenames, including fixture README and runner files. The exact trailers below were enumerated from the reviewed commit range by `check review-trailer-audit: 0 implementation/check-review-trailer-audit-1793034630081-3172306.log`.

- 046aa4d: accepted. Added tests cite brief criteria 1-7. The two existing stage-table expectations change exactly as criterion 6 and locked B-spine require. No unrelated assertions were removed.
- dcb3f35: accepted. The two hash calls correct an undefined local variable to the actual temp root. The expected hash behavior is unchanged.
- aaeba7c: accepted. Its per-file deletion trailers cite locked B-spine and plan D7, which explicitly retire the planted homepage package and s3 recordings. README and runner changes implement the same replacement. The runner trailer says "deleted" imprecisely; the file remains and the retired executors are deleted. The cited source still supports the actual diff.
- 74c34fd: accepted. Added hand-written fixture paths cite criterion 6 and plan D8. They are labelled hand-written. Font stubs are used for contract validation only, within the renderer exclusion.

Exact trailer list follows, grouped by commit. New-file trailers are listed too, although the changed-existing-file rule does not require them.

### 046aa4d7d937b2502989621fb6fc4ac39a336fea

```text
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts adds the validator/conversion/CLI/hash cases for criteria 1-4 and 7, red on the missing site-design module
Test-Change: .claude/workspaces/seo/satellite-network/test/satellite-tokens-modes.test.ts adds dark-only schema/loader/generator cases for criterion 2, red on the unconditional-light surfaces
Test-Change: .claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts adds missing-by-name, EISDIR-raise and closeDesignPhase-absence cases for criterion 5, red on all three
Test-Change: .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts adds the two-stage pass and halt-at-design-check cases for criterion 6, red on unregistered steps
Test-Change: .claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts retables the spine expectation to the post-leaf stage set for criterion 6, red on the homepage-only pair
Test-Change: .claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts retables the design lane names for criterion 6, red on the old stage list
```

### dcb3f35d4bd2e75f222b9be3e359ff9dd092b6e2

```text
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts corrects two sitePackageHash calls to the temp root variable (worker U1 mismatch: ReferenceError siteRoot is not defined); no expectation changed
```

### aaeba7cec7b5c25ae59e42f10e235ae52754b506

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/planted/bindings.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/planted/palette.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/planted/PLANTED.md deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/dispatch-1/posttool-toolu_0194YTdEYfSCunk2xPodWzj6.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/dispatch-1/pretool-toolu_0194YTdEYfSCunk2xPodWzj6.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/dispatch-1/session.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/dispatch-1/subagentstop-a248e1c59c8ffa24d.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/dispatch-1/transcript.jsonl deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-300-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-300-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-400-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-400-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-500-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-500-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-600-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-600-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-700-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-700-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-800-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-800-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-900-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/figtree-latin-900-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/.fontsource.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/figtree/LICENSE deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/young-serif/.fontsource.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/young-serif/LICENSE deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/fonts/young-serif/young-serif-latin-400-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/home.css deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/home.html deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/homepage-design/manifest.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-1-design/meta.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-300-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-300-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-400-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-400-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-500-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-500-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-600-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-600-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-700-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-700-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-800-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-800-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-900-italic.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/figtree-latin-900-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/.fontsource.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/figtree/LICENSE deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/young-serif/.fontsource.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/young-serif/LICENSE deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/fonts/young-serif/young-serif-latin-400-normal.woff2 deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/home.css deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/home.html deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/homepage-design/manifest.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/meta.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/palette.json deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/PLANTED.md deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s3-site-2-planted/spec-note.md deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/README.md stage tables now name site-packages and the new design-check stage (plan D7, U4)
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts deleted per criterion 6 (plan D7): planted homepage bundle and s3 recordings replaced by committed site-design packages + real design-check stage (U4)
```

### 74c34fda39b3cb7b635384a81f2c21ff2374bce8

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/chrome.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/fonts/inter-latin-400-normal.woff2 added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/fonts/OFL.txt added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/HAND-WRITTEN.md added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/logo.svg added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/manifest.json added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/mark.svg added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/site.css added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/about.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/blog_post.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/contact.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/home.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/service_city.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/service.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/thank_you.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/chrome.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/fonts/OFL.txt added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/fonts/roboto-latin-400-normal.woff2 added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/HAND-WRITTEN.md added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/logo.svg added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/manifest.json added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/mark.svg added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/site.css added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/about.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/comparison.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/contact.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/home.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/provider_review.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/thank_you.html added as a committed site-design package file per criterion 6 (plan D8, U1)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/topn_list.html added as a committed site-design package file per criterion 6 (plan D8, U1)
```


## 2026-10-26 check.repair

Reviewed both initial reviews against head `74c34fda39b3cb7b635384a81f2c21ff2374bce8`. Repaired all five Fixes. Final head: `cbf1ed039be67de8f43393e4fd24be164876566c`. Disposition: ready for merge. No Handed to A items, operator actions or reusable Nits are held by B.

### Repairs and commits

| Finding | Reproduction commit | Fix commit | Result |
| --- | --- | --- | --- |
| A-F1 stale blueprint paragraph | Not needed for prose | `23c7aa6971182618f716e7bc6ff7cbd2de677c92` | Replaced deleted stage names and planted path with the live site-design/design-check stages and hand-written package directory. |
| B-F1 token-loader rejection | `9c28f1ba0b0840f3ae5cace891eb1fbe080a236f` | `885b5d6a5d5b25931c5a2f16544c3c8f2844a3c6` | Converter emits the primitive brand fields required by the unchanged shared schema/loader. Primary/accent use the selected scheme's declared accent; secondary uses its declared accentHover. No colors are generated. Dark selects dark, and light/both select light, matching the existing projection contract. |
| A-F2 internal SVG URL refusal | `23b97ad1d8f5df413e86f4488daaa69bb56263d7` | `9ff7d6f061c15ca20b59617e02a9e347b11ef724` | Same-document fragment references pass. External URL and import refusals remain. |
| B-F2 markup safety bypasses | `2a1c289a35bc5456c164bbdc90e52ca5a2f6b9e8` | `70d572d6d30cd46668904f3be3f8e6d70eedca6f` | Checks every srcset candidate, scans decoded srcdoc with the same validator, normalizes URL tabs/newlines as the browser does, and removes the external form-action exemption. Existing relative-action and actionless forms still pass. |
| B-F3 missing-package skip | `841022e26a5853f99d294aebc4b8337b7c24324e` | `cbf1ed039be67de8f43393e4fd24be164876566c` | Deleted the skip. The existing CLI now rejects the absent manifest and the existing chain runner records stage failure. |

Each behavior Fix has one committed reproduction test, red before its separate fix commit and green afterward. No prior assertions or fixtures were changed. The planned proof commands were preserved. Plan.md has one dated implementation note covering the complete token document and additional safety surfaces already required by brief criteria 2 and 4. Design.md was not changed.

### Before and after evidence

All cited logs were read back with `akrogon log`.

- A-F1: `check repair-A-F1-doc: 0 implementation/check-repair-A-F1-doc-1793034937237-3752436.log` records both paragraph versions and the live stage names. Before: homepage-design/homepage-render and planted/. After: site-design/design-check and site-packages/.
- B-F1: `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1793034946954-3753316.log` reports missing primitive on the committed dark-only package. `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1793034960757-3754583.log` passes all 15 cases then present.
- A-F2: `check repair-A-F2-red: 1 implementation/check-repair-A-F2-red-1793034978782-3756430.log` reports SITE_PACKAGE_EXTERNAL for logo.svg #grad. `check repair-A-F2-green: 0 implementation/check-repair-A-F2-green-1793034979251-3756691.log` passes all 16 cases then present.
- B-F2: `check repair-B-F2-red: 1 implementation/check-repair-B-F2-red-1793035030052-3761594.log` shows all four forbidden CLI inputs exiting 0. `check repair-B-F2-green: 0 implementation/check-repair-B-F2-green-1793035030700-3761874.log` proves all four exit 1 with their rule IDs, with all 17 cases passing.
- B-F3: `check repair-B-F3-red: 1 implementation/check-repair-B-F3-red-1793035052150-3763663.log` records a resolved promise where the absent package should reject. `check repair-B-F3-green: 0 implementation/check-repair-B-F3-green-1793035052729-3763934.log` passes all 3 chain cases.

These expected reproduction failures have direct causes in this leaf, so the unrelated-red retry/known-red rule does not apply.

### Final planned verification

All six exact plan commands ran on the final committed head after the last code/test changes. Existing planned tests authored by A passed alongside B's reproductions. This covers the shared validator and CLI, token schema/loader/generator, phase-close accounting, stage registration, chain execution and package hashing. The runner/shared-contract changes justify the reruns, including conservative reruns where dependencies were uncertain.

| Check | Result | Kept log |
| --- | --- | --- |
| site-design | 0, 17 pass | `implementation/check-site-design-1793035074987-3767461.log` |
| token-modes | 0, 4 pass | `implementation/check-token-modes-1793035074756-3767460.log` |
| outcomes-declared | 0, 3 pass | `implementation/check-outcomes-declared-1793035074737-3767456.log` |
| spine | 0, 7 pass | `implementation/check-spine-1793035074812-3767458.log` |
| site-design-chain | 0, 3 pass | `implementation/check-site-design-chain-1793035075010-3767457.log` |
| close-order | 0, 2 pass | `implementation/check-close-order-1793035075704-3767459.log` |

The table records each `check <name>: 0 <path>` result printed by run-check. `akrogon verify` also completed on `cbf1ed039be67de8f43393e4fd24be164876566c`: `verify cheap: 0 implementation/check-cheap-1793035099337-3769140.log`, followed by `verify leaf cbf1ed039be67de8f43393e4fd24be164876566c: green`. This included the configured typechecks and contract checks. No merge_checks, paid launches or live service operations ran. Test fixture roots are cleaned by their existing finally blocks. No worktree temporary helpers were introduced.

### Repair Test-Change trailers

Every modified existing test path carries its source/reason trailer. The fixture runner is a test path under src/test-files.ts, so its product fix also carries one. Each is accepted against the corresponding initial finding and brief criterion. Exact trailers:

9c28f1ba0b0840f3ae5cace891eb1fbe080a236f

```text
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts reproduces review-B F1 with the committed dark-only package flowing through conversion into the shared token loader (brief criterion 2).
```

23b97ad1d8f5df413e86f4488daaa69bb56263d7

```text
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts reproduces review-A F2 with a conforming logo using a same-document gradient reference under brief criterion 4.
```

2a1c289a35bc5456c164bbdc90e52ca5a2f6b9e8

```text
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts reproduces review-B F2 at the real save CLI with external srcset and form-action URLs, a normalized javascript URL and a srcdoc script (brief criterion 4).
```

841022e26a5853f99d294aebc4b8337b7c24324e

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts reproduces review-B F3 by removing copied package output between the fixture and real save-check stages (brief criterion 6).
```

cbf1ed039be67de8f43393e4fd24be164876566c

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts removes the success-shaped missing-package skip from review-B F3 so the existing save-check CLI enforces brief criterion 6.
```


## 2026-10-26 merge: red verification handoff

Attempt: `de7511a5-6268-46b2-976f-1fa6f9fd81ba`.
Command-applied rebase target: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
Previously reviewed base/head: `8d9d17959ff175d738886fcc161265f53d9d2cd7` / `cbf1ed039be67de8f43393e4fd24be164876566c`.
Applied top and rejected tested head: `d6b8b7d4f17474f81ead9c42d02b5d20f789e0a3`.
The worktree remains clean at that top. B did not fetch, rebase, edit code or push.

The land-run merge verification was red: run `bef56db0-7e6b-4bff-b294-55a77f3e50c2`, started by `akrogon verify --attempt de7511a5-6268-46b2-976f-1fa6f9fd81ba`. Its receipt records the exact failing command `bun run framework:verify`, exit 1, log `implementation/check-verify-1793035573208-3784402.log`. B read that log with `akrogon log`, including the actual failing test name and chain phase, and read back the receipt under `check merge-red-receipt: 0 implementation/check-merge-red-receipt-1793035677491-4026188.log`. Cheap checks passed within the run. The two actual failures are below; deliberate negative-fixture failures elsewhere in the log were not counted.

### M1: The chain-negative phase still expects rendered pages after the render stage was retired

Failing nested command: `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`test:satellite-fixture-network`). Its `chain-negative.ts` phase runs the design stage table and then calls `replayChainReviewLeg` unconditionally. This leaf deliberately removed `chain-per-site-homepage-render` under locked B-spine, while the variety-review executor already skips until rendering exists. The phase does not share that readiness behavior, so it now reaches the review gate with no rendered pages.

Exact failing output from the rejected merge:

```text
PHASE_FAIL chain-negative.ts: HALT: SITEMAP_PAGE_MISSING: site=site-2 url_path=/ file=.../phases/chain-negative/seo/satellite-network/homepage-chain-2026-q4/site-2/07-build/dist/index.html
```

Narrow reproduction, run unchanged on the rejected top:

```text
akrogon run-check --name merge-chain-negative-red -- bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts
check merge-chain-negative-red: 1 implementation/check-merge-chain-negative-red-1793035678261-4026239.log
```

The log, read back with `akrogon log`, reports the same SITEMAP_PAGE_MISSING for site-2. The existing phase machinery and renderer exclusion are present; this is an outdated test consumer of an intentionally retired stage, not missing proof machinery to build. A must correct the existing test contract within the locked scope. Do not reintroduce rendering or a paid run in this leaf.

### M2: A frozen-renderer comparison supplies an invalid persona fixture

Failing nested command: `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` (`test:render-satellite`). The only failed test in that command is:

```text
criterion 4: typed, blank, non-mapping and malformed front matter halts > a decode-free page's rendered body matches the 1.11.1 bundle
```

At `site-dist-frontmatter.test.ts:370`, the assertion expects the frozen 1.11.1 renderer subprocess to exit 0, but it exits 1. Its schema error reports missing `_schema_version`, `brand_archetype`, `temperament`, `tone_of_voice`, `writing_instructions`, `voice_seed` and `editorial_identity`, plus a persona_id that does not match `^[a-f0-9]{16}$`. The leaf diff touches neither that test nor the frozen renderer/persona schema. No baseline exemption is claimed without a base run.

Narrow reproduction, run unchanged on the rejected top:

```text
akrogon run-check --name merge-frontmatter-red -- bun test ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts -t 'a decode-free page'
check merge-frontmatter-red: 1 implementation/check-merge-frontmatter-red-1793035678792-4026447.log
```

The log, read back with `akrogon log`, names the same test and persona validation error. A must resolve the existing fixture/expectation mismatch or establish the applicable unrelated-red disposition. B corrected no test expectation.

### Handed to A

- M1: correct the existing chain-negative test's rendering precondition for locked B-spine and the renderer exclusion. This is an existing test-contract correction, which merge-issue assigns to A.
- M2: resolve the frozen-renderer persona fixture mismatch, or prove the base-red disposition before treating it as unrelated. Existing fixture/expectation corrections belong to A.

The configured merge command has a direct cause in the leaf (M1), so this red run cannot be classified as wholly unrelated or bypassed with known-red. Repeating the six-minute full suite unchanged cannot clear M1. B instead kept the rejected merge evidence and both narrow reproductions for the required check.fix pass. No operator-only access is needed. No paid or external live operations ran, and the existing fixture runner and test finally blocks clean their temporary roots.

Next phase requested: check.fix for slot A. No merge or push was attempted.


## 2026-10-26 check.review: re-check after merge repair

Verdict: ready.
Review base/rejected merge top: `d6b8b7d4f17474f81ead9c42d02b5d20f789e0a3`.
Reviewed head: `8590f120b8352175b3a4e831f011c4e7c7e6803e`.
Integration base: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.

### Scope and findings

B independently ran:

```text
git range-diff 8d9d17959ff175d738886fcc161265f53d9d2cd7..cbf1ed039be67de8f43393e4fd24be164876566c 142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8..8590f120b8352175b3a4e831f011c4e7c7e6803e
```

`check recheck-repair-diff: 0 implementation/check-recheck-repair-diff-1793036220220-4097259.log`, read back with `akrogon log`, shows all 17 prior commits equal across the rebase and only repair commit `8590f120b` added. Review scope is that commit's two test files. No main-branch commits were reviewed as repair, and none of the five earlier fixed behaviors changed.

- M1 is resolved within the locked renderer exclusion. The existing chain-negative phase still executes the real design/save-check stages, then skips its rendered-review leg while their dists are absent. It keeps the prior negative assertions when rendered output exists. This does not skip the package validation or the broken-package chain proof. Rendering remains owned by renderer-package-cutover.
- M2 is resolved without weakening any assertion. The test fixture uses a deterministic persona ID whose mode is both, so the live and frozen generators emit matching token bytes and retain the pre-stamped bootstrap state. The existing frozen/body comparison now reaches its byte-equality assertion. All 15 frontmatter cases still pass.

No new blocking finding, Nit, operator action or handoff remains. No documented product behavior changed in this repair. Read the fixture README and the changed source contract comments. No AREA.md or lesson file changed.

### Rejected-run and current evidence

Read implementation/report.md and the red-merge evidence it references in the preceding merge entry. The report identifies prior reviewed and handed-off base/head, the rejected failures and reproduction log references, the current repair head and green results. The exact original rejected commands and failing output are preserved in the preceding merge entry and its linked logs. This is a fixture correction, not a proof-command replacement.

B read back both rejected-head logs and both A post-fix logs with `akrogon log`:

```text
implementation/check-merge-chain-negative-red-1793035678261-4026239.log
implementation/check-merge-frontmatter-red-1793035678792-4026447.log
implementation/check-merge-chain-negative-fix-1793036120605-4082150.log
implementation/check-merge-frontmatter-fix-1793036123916-4082479.log
```

The rejected logs show M1's SITEMAP_PAGE_MISSING and M2's named frozen-renderer comparison failure. A's current logs show the intentional M1 skip and all 15 frontmatter cases green. B also reran the exact original narrow commands and arguments on reviewed head `8590f120b`, with the same integration base `142f61e9e`:

```text
akrogon run-check --name recheck-chain-negative -- bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts
check recheck-chain-negative: 0 implementation/check-recheck-chain-negative-1793036276405-4103176.log

akrogon run-check --name recheck-frontmatter -- bun test ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts -t 'a decode-free page'
check recheck-frontmatter: 0 implementation/check-recheck-frontmatter-1793036276516-4103177.log
```

Both logs were read back. M1 reports no rendered dists and the planned skip. M2 reports the exact previously failing test passing, with 2 assertions. This filtered run repeats the original failing command only; A's separately read full-file run still proves all 15 cases. Temporary roots are removed by the existing runner/test cleanup. The configured setup ran under its install lock before B's dependency-using proofs.

Read back all six current planned proof logs from A's report, after the final fixture changes: site-design 17 pass, token-modes 4, outcomes-declared 3, spine 7, site-design-chain 3, v2-close-order 2. The close-order command's check label differs from plan, but it runs the same v2-close-order.test.ts cases. No planned case, assertion or runner configuration was disabled. No broader rerun was needed.

Required checks: `akrogon verify` reused green receipt `f19fd6b1-a604-4269-a35e-c84328ec2362`, tree `2ff62bf97b8b6782b495a84ff2267ce20c73ecf1`. Read back its cheap log `implementation/check-cheap-1793036172345-4086158.log`. This phase ran no merge_checks. The full merge verification remains the merge turn's check.

### Repair Test-Change trailers

Commit `8590f120b8352175b3a4e831f011c4e7c7e6803e` contains:

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts adds the rendered-dists precondition skip for merge M1; no assertion changed
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts corrects the stub persona_id to a 'both'-deriving value for merge M2; no expectation changed
```

Both paths are classified as tests by src/test-files.ts. Accepted: the first cites M1 and implements locked B-spine/renderer exclusion, and the second cites the real M2 failure of the frozen renderer against the changed generator. Existing assertions remain intact. No reusable Nits are held by B. No code, tests, design or implementation report was edited during this re-check, and no commits were made.


## 2026-10-26 merge attempt 076971b1: mechanical integration repairs

Attempt: `076971b1-1230-44c7-83b6-da53223459fd`.
Rebase target: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
Rejected tested head/top: `8590f120b8352175b3a4e831f011c4e7c7e6803e`.
Land run: `6554d813-b525-4485-8c3c-e22d839daed8`.
Receipt command: `bun run framework:verify`, exit 1, `implementation/check-verify-1793036835077-4113795.log`.

B read that complete log through `akrogon log`, selecting actual failures rather than expected negative-fixture messages under `check merge2-red-summary: 0 implementation/check-merge2-red-summary-1793036895042-194972.log`. The prior M1/M2 repairs passed in this full run: the renderer test command reported 1167 pass, zero fail, and the chain-negative failure did not recur. Two other integration checks were red, both caused by this leaf's intentional token changes:

### M3: The current source no longer reproduces frozen renderer 1.11.2

Failing nested command: `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` (`test:renderer-expectations`). Exact failure:

```text
[FAIL] current source reproduces frozen 1.11.2: source output drifted from frozen 1.11.2 for site-2 (bump RENDERER_VERSION): {"dist_tree_hash":"85636d3018b5756fc4e498667c5b0a0df94e7a348a26d6e3d4aadcc204e19683","tokens_sha256":"51dc7442e4dc98251dbf7f00931cad23c1c0848e5d94019ae37b8bb3249e9e56","manifest_sha256":""}
```

Cause: plan D4/brief criterion 2 intentionally stop emitting the extra scheme, changing renderer token/output bytes. The repository's existing freeze contract requires a new immutable version for that change. B repaired this as the merge skill's allowed mechanical version bump and re-recording, not a change to a test assertion or a new rendering feature.

Fix commit `b3502d6bbd47c5072f739c47660e14830d81180f`: bumped the current modules/version pin from 1.11.2 to 1.11.3, then used the existing freeze-renderer.ts writer with the pinned Bun to generate its bundle, runtime assets, closure and new expectations. Every previous frozen bundle and expectations file remains unchanged. No paid model, asset-generation service or live deployment ran. The generated files total approximately 1.9 MiB. The test fixture records actual new-version output; existing assertions were unchanged.

```text
akrogon run-check --name merge2-freeze -- sh -c 'PATH="$PWD/node_modules/.bin:$PATH" bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts'
check merge2-freeze: 0 implementation/check-merge2-freeze-1793037010927-214856.log
```

Read back the log: it recorded expectations for 1.11.3 and froze 57 closure files on Bun 1.4.3. Its site-2 tokens hash matches the intentional changed output from the rejected run. The full merge rerun below must still establish source/frozen equality across all fixture sites and preservation of older versions.

### M4: The closed enum scanner lacks the new conditional theme mappings

Failing nested command: `bun .claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts` (`test:satellite-vocabulary-enums`). Exact failure:

```text
ENUM_CHECK FAIL
  ENUM_UNMAPPED .claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json/allOf/0/if/properties/meta/properties/theme_mode values=["dark","both"]
  ENUM_UNMAPPED .claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json/allOf/1/if/properties/meta/anyOf/1/properties/theme_mode values=["light","both"]
```

Fix commit `a88006fb5`: registered these two schema-owned conditional enum sets using the scanner's existing pinned-owner pattern. The schema, allowed schemes and scanner logic are unchanged. This is an allowed mechanical schema mapping repair.

```text
akrogon run-check --name merge2-enum-red -- bun .claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts
check merge2-enum-red: 1 implementation/check-merge2-enum-red-1793036994970-212410.log
akrogon run-check --name merge2-enum-green -- bun .claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts
check merge2-enum-green: 0 implementation/check-merge2-enum-green-1793036995392-212480.log
```

Both logs were read back with akrogon log. The repaired scanner reports `ENUM_CHECK PASS files=20 enums=81`.

### Committed-head criterion proofs

On repaired head `b3502d6bbd47c5072f739c47660e14830d81180f`, B reran the six planned test commands conservatively for changed version/artifact inputs. All logs were read back:

| Label | Exit and cases | Log |
| --- | --- | --- |
| merge2-site-design | 0, 17 pass | implementation/check-merge2-site-design-1793037073647-226425.log |
| merge2-token-modes | 0, 4 pass | implementation/check-merge2-token-modes-1793037073025-226427.log |
| merge2-outcomes | 0, 3 pass | implementation/check-merge2-outcomes-1793037072848-226426.log |
| merge2-spine | 0, 7 pass | implementation/check-merge2-spine-1793037073140-226441.log |
| merge2-chain | 0, 3 pass | implementation/check-merge2-chain-1793037073648-226429.log |
| merge2-close | 0, 2 pass | implementation/check-merge2-close-1793037078264-226430.log |

The commands preserve the original planned test paths/arguments, only the log labels differ. No proof command, test assertion, locked brief or design decision changed.

The release commit carries the required new fixture trailer:

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.11.3.json records the new immutable renderer output for brief criterion 2 and plan D4, which intentionally emit only the selected token schemes; the prior 1.11.2 recording remains unchanged.
```

B launched `akrogon verify --attempt 076971b1-1230-44c7-83b6-da53223459fd` on the committed head. Its result is recorded below once complete. No fetch, rebase or push was performed by B. No paid or external live action was needed, and the existing freeze/fixture commands clean their temporary roots. The generated renderer is retained as an intentional repository artifact.


### Merge rerun result: red, handed to A

`akrogon verify --attempt 076971b1-1230-44c7-83b6-da53223459fd` completed red on repaired head `b3502d6bbd47c5072f739c47660e14830d81180f`, integration base `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
Run `bcb61930-6513-42a3-895b-d48b68327b65`, tree `e64ab1eddda23ee77bff547e1d28064dcc174ba6`.
Exact failing configured command: `bun run framework:verify`, exit 1, log `implementation/check-verify-1793037586538-219911.log`.
B read the complete kept log through `akrogon log`; its receipt and actual failing excerpts are kept under `check merge2-rerun-failures: 0 implementation/check-merge2-rerun-failures-1793037600648-463595.log`. Both mechanical repairs passed in that run:

```text
[PASS] current source reproduces frozen 1.11.3
ENUM_CHECK PASS files=20 enums=81
```

#### M5: Existing release assertions still demand current version 1.11.2

Failing nested command: `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`.
Four deterministic failures concern the new legitimate version:

- `renderer-release-1-11-2.test.ts:35`: `RENDERER_VERSION and modules.json agree on 1.11.2`, expected 1.11.2, received 1.11.3.
- `renderer-release-1-11-2.test.ts:111`: `every renderers/<v>/ path outside the new version is unchanged from the merge base` counts the added 1.11.3 directory as a modification of an older version because its exclusion names only 1.11.2.
- `design-render.test.ts:93`: `renderer is frozen at 1.11.2`, expected 1.11.2, received 1.11.3.
- `phone-chrome.test.ts:781`: `the change ships as frozen renderer 1.11.2 over 1.11.1`, expected 1.11.2, received 1.11.3.

Narrow reproduction on this rejected head:

```text
akrogon run-check --name merge2-release-assertion-red -- bun test ./.claude/skills/dev-render-satellite/test/renderer-release-1-11-2.test.ts -t 'RENDERER_VERSION and modules.json'
check merge2-release-assertion-red: 1 implementation/check-merge2-release-assertion-red-1793037646433-476592.log
```

Read back the log: the exact named test fails with Expected 1.11.2 / Received 1.11.3. These are existing test-expectation corrections. The legitimate source is brief criterion 2 / plan D4's changed token bytes plus the unchanged renderer-expectations guard, which explicitly required a version bump. Old frozen versions and their snapshots remain unchanged. A should retain those historical immutability checks while correcting assumptions that their release is permanently the current one. B changed no assertion.

#### M6: The rerun also hit test timeouts

The same renderer test command failed `freeze-renderer.test.ts:23`, test `an ignored freeze output can be corrected and retried without a partial freeze`: `tar -xf .../source.tar -C ...` exceeded the test's 120000 ms limit (reported duration 153142.62 ms).

The exact failing hooks command is:

```text
bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests
```

Its recorded failures:

```text
hook-state.test.ts: effective-phases > (unnamed): beforeEach/afterEach hook timed out, 36533.81 ms
validate-handoff-schema.test.ts: handoff-schema-write-destination > (unnamed): beforeEach/afterEach hook timed out, 31458.31 ms
satellite-live-replay-cases.test.ts:126: print-plan builds the recorded research inputs before planning: Expected 0, Received null; timed out after 300000 ms
```

These files were not edited by B. Their causes were not established, and no baseline-red or flaky exemption is claimed. Preserve their errors for narrow reproduction and disposition after the deterministic version assertions are corrected. Do not silently increase timeouts or remove tests.

#### M7: Hero first-paint negative fixture missed its required phone finding

Exact failing nested command: `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js` (`test:sb-hero-first-paint`). Recorded output:

```text
[FAIL] gate case hidden-scroll-io: missing finding /hidden-scroll-io 412x823 reveal :: FIRST_PAINT_HIDDEN:/hidden-scroll-io:1440x900:BODY > P.reveal:opacity:0 rule on BODY > P.reveal
```

B read back its complete command-prefixed output under `check merge2-timeout-context: 0 implementation/check-merge2-timeout-context-1793037646072-476491.log`. Other gate cases passed. Its causes were not established, and no unrelated-red exemption is claimed.

### Handed to A after the second red

- M5: existing release-version and immutability test expectations need correction for the mechanical 1.11.3 release. The merge skill forbids B from correcting them.
- M6: reproduce/dispose of the recorded timeout failures with the narrowest existing commands, without weakening tests on an unproven cause.
- M7: reproduce/dispose of the hero first-paint fixture failure with its existing command, preserving its phone-finding requirement.

This is the second red of the configured merge command in the attempt, with a direct leaf cause in M5. Per merge-issue, B ends the pass through check.fix rather than making further in-place repairs or retrying the full suite. The original M3/M4 integration defects are repaired and green; the new version remains the correct immutable release for this leaf's token change. No merged gate or push was attempted. The worktree remains at committed head `b3502d6bbd47c5072f739c47660e14830d81180f` for A's repair.


## 2026-10-26 check.review: re-check of M5–M7

Verdict: ready.
Review base/rejected head: `b3502d6bbd47c5072f739c47660e14830d81180f`.
Reviewed head: `9a1a71726e53a89bb27b356143702338fcde0011`.
Integration base remains `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.

### Scope

Reviewed the one repair commit from the recorded merge handoff, affecting three test files and 1.11.3/runtimes.json. B also independently ran:

```text
git range-diff 142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8..8590f120b8352175b3a4e831f011c4e7c7e6803e 142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8..9a1a71726e53a89bb27b356143702338fcde0011
```

`check recheck2-scope: 0 implementation/check-recheck2-scope-1793038293338-551212.log`, read back with akrogon log, confirms the prior 18 commits unchanged, followed only by B's two recorded mechanical repairs and A's single test correction commit. No branch refresh or conflict resolution occurred in this check.fix pass. Main's commits were not reviewed as repair. The scope check also confirms HEAD, clean worktree, whitespace checks and absence of the temporary runtime-proof worktree.

### Findings and evidence

- M5 resolved. Current-release tests now assert 1.11.3 and its actual frozen directory. The older-version immutability check excludes only the newly added 1.11.3 directory, extending its protected range through 1.11.2. No frozen 1.11.2 bytes or old expectations changed. The release, closure, runtime-list, module-table and fixture-site assertions remain active. Read the current renderer quick reference and the test's freeze-contract documentation; no documented product behavior changed.
- M6 has green narrow retries without altered timeouts or test code. Read `check-freeze-renderer-retry-1793037953762-509519.log` (1 pass), `check-hook-state-solo-1793037978085-513045.log` (34 pass, including effective-phases), `check-handoff-schema-solo-1793037985250-515038.log` (289 pass), and `check-live-replay-cases-retry2-1793038019805-521596.log` (8 pass, including print-plan). The earlier two-file hook retry failed from a different module/root setup, and the first live-replay retry refused an uncommitted worktree. Those attempts do not prove success. The later clean standalone logs do. These are inconsistent observed outcomes; A's claim that load caused every timeout is not independently established. No baseline-red exemption or permission to bypass the next merge suite is inferred.
- M7 has a green retry of its existing node command. Read `implementation/check-hero-first-paint-1793037934609-499706.log`; every gate case, including hidden-scroll-io, passes. No browser check, expected phone finding or fixture was weakened. The original full-suite failure and this green retry are retained as inconsistent outcomes. The full merge receipt remains required.

Read implementation/report.md's second pass and the preceding merge entry it supplements. The rejected base/head, exact configured/nested commands, failing output and red-run logs are preserved above. A's report supplies its current head and green narrow reruns. B read back both `implementation/check-merge2-release-assertion-red-1793037646433-476592.log` (Expected 1.11.2 / Received 1.11.3 on the rejected head) and `implementation/check-merge2-release-assertion-fix2-1793037860826-498907.log` (14 pass across release/design-render files), plus `implementation/check-phone-chrome-version-1793037862110-499034.log` (the corrected current-version test passes). All test changes precede these green runs. This is an existing expectation correction against an actual legitimate renderer release, not a replacement of planned proof commands.

### Independent Bun 1.4.4 verification

The repair also lists Bun 1.4.4 in 1.11.3/runtimes.json. The prior full merge used pinned Bun 1.4.3, so its green source comparison alone does not prove 1.4.4 support. B closed that evidence gap directly: in a temporary detached worktree at reviewed HEAD, using the existing record-expectations.ts writer on Bun 1.4.4, replayed frozen 1.11.3 against all four fixture sites and compared the resulting dist_tree_hash, tokens_sha256 and manifest_sha256 to the committed expectations. All hashes match. Renderer version and URL pattern match as well.

```text
check recheck2-runtime-144: 0 implementation/check-recheck2-runtime-144-1793038203749-542098.log
Bun 1.4.4 reproduces all four frozen 1.11.3 dist/token/manifest hashes
```

The kept log was read back. The proof used the canonical `record-expectations.ts --record 1.11.3` command inside disposable state, not a new runner, paid model or live service. The reviewed worktree and its expectation file were untouched. The temporary worktree and its generated recording were removed. The setup command ran first under its install lock. This supplies actual recorded-output evidence for the newly listed runtime.

### Current required checks and planned proofs

Read back all six current plan-command logs from A's final committed head:

```text
check site-design: 0 implementation/check-site-design-1793038035334-523684.log (17 pass)
check token-modes: 0 implementation/check-token-modes-1793038035532-523822.log (4 pass)
check outcomes-declared: 0 implementation/check-outcomes-declared-1793038035682-523896.log (3 pass)
check spine: 0 implementation/check-spine-1793038035900-523963.log (7 pass)
check site-design-chain: 0 implementation/check-site-design-chain-1793038036315-524037.log (3 pass)
check v2-close-order: 0 implementation/check-v2-close-order-1793038037425-524180.log (2 pass)
```

The test paths and arguments match plan.md; only the close-order label differs. No planned tests or runner configuration were disabled. `akrogon verify` reused green receipt `5b2bacf4-48dc-4349-87d1-5a98ab254edc`, tree `e7b397f233181673da51d907f884698ec5cec039`. Read back its cheap log `implementation/check-cheap-1793038057312-525390.log`. No merge_checks were run in this review. The next merge turn must obtain its own current full merge receipt.

### Test-Change judgments

Commit `9a1a71726e53a89bb27b356143702338fcde0011` contains:

```text
Test-Change: .claude/skills/dev-render-satellite/test/renderer-release-1-11-2.test.ts rebinds NEW_VERSION to 1.11.3 and the exclusion to the new version (merge M5: legitimate 1.11.3 freeze from criterion 2 token bytes)
Test-Change: .claude/skills/dev-render-satellite/test/design-render.test.ts asserts RENDERER_VERSION's current freeze dir instead of a fixed 1.11.2 (merge M5)
Test-Change: .claude/skills/dev-render-satellite/test/phone-chrome.test.ts updates the current-version assertion to 1.11.3 (merge M5)
Test-Change: .claude/skills/dev-render-satellite/renderers/1.11.3/runtimes.json records verified bun 1.4.4 (merge M5: record-expectations' verified-runtime append rule)
```

The three test paths meet src/test-files.ts's rule and have actual cited sources in M5's rejected run and the legitimate 1.11.3 freeze. Accepted. The runtime path is not classified as a test, but its extra trailer is supported by B's independent four-site replay. No existing regression assertions were removed. No new Fix, retained Nit or operator action arose from this repair. No AREA.md or lesson file changed. B made no commits or code edits during review.
# 2026-10-26 merge attempt e6bcf28a: check.fix handoff

Applied top and tested head: `9a1a71726e53a89bb27b356143702338fcde0011`.
Rebase target: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.
No fetch, rebase or code change by B in this attempt.

The command's land run `b4f087a0-b2ca-4162-9d8e-d6957c56cad4` completed setup and the full configured command `bun run framework:verify`, exit 1. Log: `implementation/check-verify-1793038794930-558429.log`, read through `akrogon log`. Receipt read back in `check merge3-red-receipt: 0 implementation/check-merge3-red-receipt-1793038996417-849647.log`.

M8: The only failing nested command is `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`. It completed its fixture runner and reported:

```text
[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
```

The native reveal also failed in this run. The runner, its fixture, browser-owner library, mockup content types and package script have no diff from the integration base. Its inputs are standalone variant HTML and fixture recordings, independent of satellite design packages and token generation. No cause in this leaf's diff was found. Timing is a possibility, not a proven cause. The prior M1–M7 failures did not recur in this completed full run.

Evidence: `check merge3-cause: 0 implementation/check-merge3-cause-1793038965697-840121.log` and `check merge3-variant-inputs: 0 implementation/check-merge3-variant-inputs-1793038971099-841034.log`, both read back. B started the required unchanged-head retry with `akrogon verify --attempt e6bcf28a-954b-48f5-8262-2d3eeb758bc1`; no test or expectation was changed.

## Retry and base judgment

Unchanged-head retry `6c71fb95-f32b-4d51-9ad8-9ab80c2fdc56` completed `bun run framework:verify`, exit 1. Head remains `9a1a71726e53a89bb27b356143702338fcde0011`, tree `e7b397f233181673da51d907f884698ec5cec039`. Log: `implementation/check-verify-1793039228402-841396.log`, read with `akrogon log`. M8 passed on this full retry, including the previously failing fixture. The full retry is still red, so no green merge receipt or blanket inconsistent exemption is claimed.

M9: Only `test:cf-workers-deploy` failed on retry, with 565 pass and 2 fail. Exact nested command:

```text
bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts
```

```text
(fail) join prep reads the branch head as live commit when none is recorded [34682.06ms]
TimeoutError: waitForLoadState: Timeout 30000ms exceeded.
unchanged-output.ts:677 -> deploy-core.test.ts:8087
(fail) join prep records an unbuilt liveness route as notBuilt [8910.49ms]
DeployHalt: UNCHANGED_OUTPUT_FAILED: candidate build changed running-offer output beyond the declared additions
phase: validation/unchanged-output, diffs: 2
deploy-core.test.ts:8107
```

The deployment code and tests have no diff from the integration base. Neither a leaf cause nor a timing cause is established. Read-back evidence: `check merge3-retry-red: 0 implementation/check-merge3-retry-red-1793039234985-1062335.log` and `check merge3-retry-cause: 0 implementation/check-merge3-retry-cause-1793039242009-1063024.log`.

B then ran the required `akrogon verify --attempt e6bcf28a-954b-48f5-8262-2d3eeb758bc1 --known-red`. It reused base run `39866f09-8cd3-40ff-9043-f5bbb6dd08f5` for the identical command `bun run framework:verify` on merge-base `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`, tree `17d1823b9ede97c8071f549cff328d1d956954ab`. That completed run is green. Its log, read with `akrogon log`, is `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-generated-design/contact-form-copy/implementation/check-verify-1793034229622-2855307.log`. The exact two M9 tests passed there (11995.89ms and 10678.62ms), with 567 pass / 0 fail across all 11 deployment test files. This is a complete base runner, not a missing-test or aborted-run result. `check merge3-base-comparison: 0 implementation/check-merge3-base-comparison-1793039258107-1065405.log` records both receipts and base results.

Known-red exited 1: `verify known-red 9a1a71726e53a89bb27b356143702338fcde0011: fail`. B agrees that the available base evidence does not justify a known-red pass. The skill's failing-exit ending therefore requires check.fix, even though no leaf cause was found. No code, fixture or test expectation was edited, and no merge gate or push was attempted.

A should reproduce M9 through run-check with the narrowest existing command, starting with `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'join prep reads the branch head as live commit when none is recorded|join prep records an unbuilt liveness route as notBuilt'`. Establish the cause and preserve both assertions. Do not rerun the whole configured merge suite through run-check, weaken the unchanged-output gate, or increase timeouts on an unproven cause. Preserve M8's full-run pass evidence.

Completion owner's five briefs were gathered and read back in `check merge3-completion-briefs: 0 implementation/check-merge3-completion-briefs-1793039001428-857128.log`. The epic remains incomplete. No broadcast applies.

Actual ending: `akrogon phase site-design-contract check.fix --slot B --attempt e6bcf28a-954b-48f5-8262-2d3eeb758bc1` returned `moved check.fix`. Evidence: `check merge3-check-fix: 0 implementation/check-merge3-check-fix-1793039317736-1075001.log`, read back. A owns M9 reproduction and disposition. No push occurred.

## 2026-10-26 check.review: re-check of M9

Verdict: ready.
Rejected and reviewed head: `9a1a71726e53a89bb27b356143702338fcde0011`.
Rejected integration base and current AKROGON_BASE: `142f61e9e6a3bc75c9e0b5a97a49987c3348ecd8`.

The repair pass changed no code, test, fixture, helper, configuration or lockfile. `check recheck3-final-scope: 0 implementation/check-recheck3-final-scope-1793039528527-1213872.log`, read back, confirms the unchanged head, empty repair diff and clean worktree. No branch refresh occurred, so no new range-diff is needed. Previous Test-Change listings and judgments remain applicable, with no new commits or trailers. No documented behavior or AREA.md changed. No new Fix, retained Nit, lesson or operator action arose.

Read A's pass-3 report and `implementation/check-m9-deploy-core-1793039403431-1086235.log` with `akrogon log`: 13 join-prep cases pass, including both M9 failures. This is a narrow retry of the existing deployment tests, not a changed planned proof or a product repair. The report identifies the rejected head, base, failed cases and errors and references the kept retry; the preceding merge handoff retains the exact failed command and output. The explicit pinned-runtime retry below supplies the runtime and argument evidence independently. No fail-before requirement for a new fix applies because nothing was changed.

The rejected full command remains `bun run framework:verify`, run `6c71fb95-f32b-4d51-9ad8-9ab80c2fdc56`, exit 1, `implementation/check-verify-1793039228402-841396.log`. Its recorded nested deployment command and full arguments appear in the preceding merge entry. B read its log again and confirmed the two named failures: the branch-head join-prep case timed out in `waitForLoadState` after 30000ms, and the unbuilt-route join-prep case raised `UNCHANGED_OUTPUT_FAILED` with two diffs. Evidence: `check recheck3-red-and-receipt: 0 implementation/check-recheck3-red-and-receipt-1793039564648-1237616.log`.

A's retry used Bun 1.4.4; the rejected merge used pinned Bun 1.4.3-canary.1 (revision 620b50f6a). B closed that runtime gap after the configured setup under the install lock (`check recheck3-setup: 0 implementation/check-recheck3-setup-1793039477393-1184087.log`) with this command in the leaf worktree on the same reviewed head and base:

```text
akrogon run-check --name recheck3-m9-pinned -- sh -c 'PATH="$PWD/node_modules/.bin:$PATH" bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep"'
```

`check recheck3-m9-pinned: 0 implementation/check-recheck3-m9-pinned-1793039550153-1185630.log`, read back: pinned Bun 1.4.3-canary.1, 13 pass / 0 fail, 397 filtered out, 96 assertions. Both previously failing cases passed (6333.45ms and 6617.59ms). The same run preserved the negative checks for dropped live routes, missing protected-route comparisons, missing form receipts and upload-scope refusals. No test or gate was weakened.

M9's observed red/green outcomes are inconsistent. Neither load causation nor a cascade between the two failures is established by these logs, so B does not adopt those causal claims in A's report. The narrowed green results prove these cases on the unchanged head, not a green full merge suite or a known-red exemption. M8's prior full retry pass remains valid.

The six planned criterion proofs and their inputs are unchanged since the prior accepted review, so their saved green evidence remains current. `akrogon verify` reused current green leaf receipt `5b2bacf4-48dc-4349-87d1-5a98ab254edc`, tree `e7b397f233181673da51d907f884698ec5cec039`. B read its saved cheap log `implementation/check-cheap-1793038057312-525390.log`; the receipt records `bun run framework:verify:cheap`, exit 0. No merge_checks ran during this review. The next merge turn must obtain its own full receipt.

The early scope command's exit 1 was its trailing rg finding no per-leaf JSONL file, and the separate receipt-location probe named a nonexistent runs.jsonl. Neither ran a test or check. The successful final-scope proof and actual verify-runs.jsonl receipts above supersede those inventory probes.

Actual ending: `akrogon phase site-design-contract merge --slot B --verdict ready` returned `moved merge`. Evidence: `check recheck3-ready: 0 implementation/check-recheck3-ready-1793039598056-1262278.log`, read back.

