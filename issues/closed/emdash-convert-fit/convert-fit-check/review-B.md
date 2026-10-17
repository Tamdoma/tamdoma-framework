# Review B: convert-fit-check

Date: 2026-10-16. Phase: check.review. Verdict: **fix**.

Base: `1f2201deabfb746929853efb5d92e1fd97a48330`.
Reviewed head: `81c93055ed9f50a6917c78107295c2f7f278cb29`.

Read brief, design, plan, implementation report, affected route docs, reference index and whole implementation diff. Debate is off, so no positions/rebuttal artifacts are expected. No peer review was read. No code or tests were changed or committed. There are no changed AREA.md files or lesson removals.

## Fixes

### F1: A layout-mounted comp-* component is silently deleted

Location: `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:757`.

Source: the brief's explicit BaseLayout cart-drawer scenario, using the framework's normal `comp-*` naming convention documented by `design-create-components/SKILL.md` and `dev-build-astro/subroutines/phases/component-library-analysis.md`. A layout imports and mounts `CartDrawer` from an existing `src/components/comp-cart-drawer.astro`. It is not a composition section and is not reconstructed by the seed.

Trace: the unconditional comp-* basename allowance returns no findings. The real write-profile CLI exits 0, replaces BaseLayout, and removes both the import and mount. Probe output: `comp-layout findings []`, `comp-layout write-profile exit 0`, `CartDrawer survives layout false`.

Consequence: successful conversion silently loses the cart drawer. Violates brief criterion 5 and the binding replaced-file behavior check. Plan D7's blanket carried set does not establish that this component is actually carried.

Required correction: only exempt components whose use is actually preserved by the replacement/seed. Refuse a layout-mounted component that is dropped, including normal comp-* names. Add a reproduction at the CLI boundary.

Evidence: `check review-b-cli-probes: 0 implementation/check-review-b-cli-probes-1792140604353-3000847.log`.

### F2: Chrome rewriting exempts every remaining data import in that file

Location: `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:427-430`.

Source: a site's Header retains the kit navigation import and adds page-derived content from `../data/pages/home.json`. This is a surviving source file covered by the brief's no-src/data-import contract. The probe uses the real fixture Header and existing home data.

Trace: `rewriteChrome` removes the known navigation import but retains the home import. `importFindings` skips the entire Header merely because some rewrite occurred. The real CLI exits 0 and leaves the data import in the converted Header. Output: `rewrite retains data import true`, `chrome-extra-data findings []`, `chrome-extra-data write-profile exit 0`, `retained chrome data import true`.

Consequence: the collector approves an import that survives conversion instead of reporting it up front. Removing the old final-content scan makes this a new bypass. Violates the binding data-import check and the brief's conversion-fit outcome.

Required correction: scan the rewritten chrome content, so only the imports actually removed by rewriteChrome are exempt. Keep the writer and checker on the same helper.

Evidence: `check review-b-cli-probes: 0 implementation/check-review-b-cli-probes-1792140604353-3000847.log`.

### F3: Valid JSONC tsconfig aliases silently bypass the guard

Location: `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:366-371`.

Source/outcome: brief criterion 3 requires a tsconfig paths alias resolving into src/data to be a finding. A valid tsconfig with a comment, `paths: { "@data/*": ["./src/data/*"] }`, and Badge importing `@data/pages/home.json` is exactly that scenario. The installed TypeScript parser reads the alias successfully.

Trace: JSON.parse rejects the comment, the collector converts the parse error to an empty alias list, and the source import is treated as a package. The real CLI exits 0 and retains the alias import. Output: `tsconfig-parser { "@data/*": [ "./src/data/*" ] }`, `jsonc-alias findings []`, `jsonc-alias write-profile exit 0`, `retained alias import true`.

Consequence: ordinary supported tsconfig syntax reopens the alias skip this leaf must close. This is syntax in the same compilerOptions.paths contract, not a request to support extends or another tsconfig feature.

Required correction: parse the supported tsconfig syntax and never treat an unreadable alias configuration as proof that no aliases exist. Add the criterion-3 reproduction with JSONC.

Evidence: `check review-b-cli-probes: 0 implementation/check-review-b-cli-probes-1792140604353-3000847.log`.

### F4: Unreadable integration entries are accepted as an empty surface

Location: `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:579-588,659-675`.

Source/outcome: brief criterion 4 requires extra integrations to be named and unreadable integrations to be a finding. A valid config can declare `const extraIntegration = { name: "custom-site-integration", hooks: {} }` and put `extraIntegration` in its inline integrations array. This is a custom integration object, not a factory call.

Trace: the array is found, but surfaceItems silently ignores the identifier because it matches neither a call nor an object literal. A probe adding that actual object and array entry to the fixture reports `actual extra config entry true` and `findings []`. The same unchecked elements include spreads and member calls.

Consequence: conversion accepts a config surface it has not understood and then overwrites it. The explicit unreadable-integration outcome is not met.

Required correction: report unreadable array elements unless their integration identity can be resolved. Do not silently omit them from the comparison. Add a test for the unreadable element outcome, rather than only a non-array property.

Evidence: `check review-b-config-proof: 0 implementation/check-review-b-config-proof-1792140631468-3016610.log`.

### F5: The current static kit layout is refused by the replacement check

Location: `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:752-758` and `scripts/lib/convert-shared.ts:46-55`.

Actual source: `dev-build-astro/kit/pattern-layout-template.astro`, the current static build's BaseLayout source. It imports `../scripts/page-url` for canonical handling and contains commented Fontsource import examples. This is repository-produced content, not an invented unsupported layout.

Trace: copying that exact kit source into the otherwise clean fixture produces three REPLACED_FILE_EXTRA findings: page-url plus both commented Fontsource examples. The clean fixture control returns []. The checker derives its allowed imports from the EmDash replacement, contrary to the design's instruction to use the static kit baseline, and importSpecifiers reads comments as executable imports.

Consequence: current-kit static projects can be refused even without custom behavior. Operators are told to remove a normal kit helper and imports that do not even execute. Violates the current-kit compatibility outcome and the design's static-pattern comparison contract. The fixture called current-kit does not exercise the actual current layout template.

Required correction: compare active source behavior against the static kit baseline and the behavior actually carried by conversion. Exclude comment examples. Exercise the real current template so that compatibility is verified.

Evidence: `check review-b-probes: 0 implementation/check-review-b-probes-1792140539224-2969198.log`, case `static-kit-layout`.

## Verification and documentation

All cited logs were read back with `akrogon log`. Probe commands ran the configured locked setup first and cleaned scratch trees in finally blocks. No live resources, credentials or grants were needed.

The implementation's planned AC1-AC8 commands are recorded green on the reviewed head. Read back the logs for ac1-multi-refusal, ac2-preflight, ac3-alias, ac4-config, ac4-uploads, ac5-replaced, ac5-chrome, ac6-roles, ac7-unit, ac7-drift and ac8-docs. These cover their existing cases, but do not catch F1-F5. The criterion-1 and criterion-3 base logs were also read back: they show the old first-failure refusal and an alias case unexpectedly exiting 0 respectively.

Required checks: retained `check cheap: 0 implementation/check-cheap-1792140411044-2849439.log`, produced by the reported green `akrogon verify` on this head. Read back the log. No runner/config changes skip or disable the planned proofs. Current proof timestamps follow the last test/helper change. No reason to rerun the full unchanged checks during this review, and no merge_checks were run.

Additional review evidence:

- `check review-b-inventory: 0 implementation/check-review-b-inventory-1792140472938-2872546.log` records the clean worktree, head, complete file list and commit trailers.
- `check review-b-code: 0 implementation/check-review-b-code-1792140479595-2881505.log` records the collector/shared code and entry-point diff.
- `check review-b-boundaries: 0 implementation/check-review-b-boundaries-1792140511463-2922688.log` records the writer, seed and actual static/EmDash layout sources.

The changed convert and launch-preflight route pages pass composition-maps and describe one findings list with fixes. The documented DATA_IMPORT_REMAINS, ASTRO_CONFIG_UNREADABLE and REPLACED_FILE_EXTRA promises are not yet satisfied for F1-F4. No separate doc/index rewrite is assigned to B.

## Test-Change trailers

Reviewed every trailer in base..HEAD against its diff and the brief's required new inputs/outcomes. The installed `src/test-files.ts` path rule includes test and fixture directories. New fixture files need no old-expectation citation. No existing assertion/fixture expectation was changed or deleted.

`4cf93298c`:

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts adds eleven fit-check cases and hashTree/seedSteps helpers; no existing expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/launch-preflight.test.ts adds the fit-check refusal case and compositionMapsDir on setupCompleteFixture; no existing expectation changed
```

Judgment: supported by criteria 1-7 and the required composition maps input.

`62199d177`:

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts adds --composition-maps to baseArgs for the new required flag; no existing expectation changed
```

Judgment: required by the brief's write-profile input change.

`2d5956728`:

```text
Test-Change: .claude/skills/dev-build-emdash/test/route-cli.test.ts adds --composition-maps to the three preflight invocations for the new required flag; no existing expectation changed
```

Judgment: required by the brief's preflight input change.

`81c93055e`:

```text
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts adds --composition-maps to the two inline F2 argv arrays for the new required flag; no existing expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/convert-fit.test.ts adds --composition-maps and env passthrough to its runWriteProfile helper; no existing expectation changed
```

Judgment: required input wiring and the same registry environment contract as the real CLI. Accepted. `8763a57b3` changes no old test file and has no Test-Change trailer.

## Nits and operator actions

None. All five findings concern required current outcomes. Verdict: **fix**, request check.repair.

## 2026-10-16 check.repair

Repair base: `81c93055ed9f50a6917c78107295c2f7f278cb29`.
Committed repair head: `ff4ae6b41ca106dd49bade1328e91a40c147162b`.
Disposition: all confirmed defects repaired, no handoff or operator actions.

Read both reviews and re-read brief, design, plan, report, skill and references. Added only the required implementation-note lines to plan.md, without changing design. Each behavior repair has one separately committed CLI reproduction, demonstrated red before its fix, and a separate fix commit. No existing test expectations were corrected. The final full suite reruns every reproduction after all fixes.

### Repairs

| Finding | Test commit | Fix commit | Result |
| --- | --- | --- | --- |
| B-F1 | `f2e30dd58` | `9a475d301` | Only components carried by the parsed home composition are exempt on the home route. A layout-mounted comp-prefixed cart drawer refuses. The existing composition pass supplies the carried set without loading the maps twice. |
| B-F2 | `5d92ec162` | `820a9b944` | Scan the exact content rewriteChrome retains, including extra Header data imports. |
| B-F3 | `6a1976973` | `dae5671d9` | Use installed TypeScript's tsconfig parser for comments/trailing commas. Unreadable config produces a finding rather than silently discarding aliases. |
| B-F4 | `7f82de939` | `e3a0dabe7` | Surface extraction represents unidentified entries explicitly and refuses them. Imported bare identifiers used by the kit remain supported. |
| B-F5 | `dbc893039` | `892976a3e` | Compare active imports against the static layout/page kit baseline and replacement. Ignore HTML/JS comment examples. The actual static layout converts. |
| A-F1 | `748372cbf` | `13cc39137` | Exempt about.astro only when the writer removes it, independent of whether other pages data exists. |
| A-F2 | `b94212d5d` | `02b230edd` | Derive offer paths from offerRouteWrites' actual writes. Scan the surviving index and sibling files. |
| A-F5 | — | `ff4ae6b41` | Quickref now documents CONVERT_UNFIT and links the route's per-finding fixes. |

Every changed existing test file has its source-specific Test-Change trailer in the final trailer block. Each test commit adds only its finding's reproduction. No new dependency, live operation, fixture artifact, or cleanup helper was added.

### A-F3 and A-F4: checked against the actual reviewed code

A-F3's claim that a named-import `VitePWA()` call passes is incorrect: surfaceItems recognizes the callee even when importedNames lacks its module source. It produces ASTRO_CONFIG_EXTRA naming VitePWA. The namespace-call variant was a real omission and is now refused by B-F4's unidentified-entry handling, naming `pwa.VitePWA()` rather than discarding it. No additional import-binding machinery is needed to meet the finding's required refusal outcome.

A-F4 is already handled on the reviewed head: brandFileFindings converts a missing logo/src into an empty logoSrc and reports BRAND_FILE_MISSING. It does not guard the entire logo check behind a string check as the review states. The audit removes the logo key and confirms the finding. No speculative code or test change was made for a behavior that already works.

Evidence: `check repair-a-f3-f4-audit: 0 implementation/check-repair-a-f3-f4-audit-1792141566666-3252152.log`. Its assertions confirm findings for all three inputs: named plugin, namespace plugin, missing logo.

### Red/green evidence

The commands below run the configured locked setup, then `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "repair <seat>-<finding>"`. Each red run is before that finding's product repair. Each green run follows it. Paths are relative to this leaf. All cited logs were read back using akrogon log.

```text
check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792141290786-3236412.log
check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792141312894-3237690.log
check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1792141336213-3238869.log
check repair-b-f2-green: 0 implementation/check-repair-b-f2-green-1792141336592-3239380.log
check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1792141368540-3241083.log
check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1792141369004-3241426.log
check repair-b-f4-red: 1 implementation/check-repair-b-f4-red-1792141417220-3243742.log
check repair-b-f4-green: 0 implementation/check-repair-b-f4-green-1792141417663-3244122.log
check repair-b-f5-red: 1 implementation/check-repair-b-f5-red-1792141473687-3246627.log
check repair-b-f5-green: 0 implementation/check-repair-b-f5-green-1792141476106-3246851.log
check repair-a-f1-red: 1 implementation/check-repair-a-f1-red-1792141516171-3248861.log
check repair-a-f1-green: 0 implementation/check-repair-a-f1-green-1792141516634-3249231.log
check repair-a-f2-red: 1 implementation/check-repair-a-f2-red-1792141520861-3249468.log
check repair-a-f2-green: 0 implementation/check-repair-a-f2-green-1792141521333-3249884.log
```

A-F5 before/after evidence:

```text
check repair-a-f5-before: 0 implementation/check-repair-a-f5-before-1792141566768-3252237.log
check repair-a-f5-after: 0 implementation/check-repair-a-f5-after-1792141566891-3252304.log
```

### Current-head verification

The collector/shared helpers changed, so all planned AC1-AC7 proof commands were replayed on the final committed head. AC8's printed grep commands were replayed too. These are A's planned proofs, not replacements written by B.

- V1: `check repair-planned-write-profile: 0 implementation/check-repair-planned-write-profile-1792141611484-3254685.log` runs the plan's exact filters for both multi-refusal cases, paths aliases, config extras/unreadable, uploads, replaced components, chrome, role/renderers and generated-file drift.
- V2: `check repair-planned-preflight-rerun: 0 implementation/check-repair-planned-preflight-rerun-1792141611348-3254686.log` runs the plan's fit-check preflight filter and convert-fit.test.ts. Both clean-fixture and converted-rerun checks pass.
- V3: `check repair-planned-docs: 0 implementation/check-repair-planned-docs-1792141647297-3259379.log` confirms the planned route flags and finding fixes.
- V4: `check repair-write-profile-suite: 0 implementation/check-repair-write-profile-suite-1792141671179-3256593.log` passes all 32 write-profile tests, including all seven reproductions and existing conversion/rerun behavior.
- V5: `check repair-launch-suite: 0 implementation/check-repair-launch-suite-1792141641217-3256594.log` passes all 31 preflight/route CLI tests.
- V6: `check repair-typecheck-allowjs: 0 implementation/check-repair-typecheck-allowjs-1792141647335-3259179.log` typechecks convert-fit.ts and write-profile.test.ts with strict compiler settings and --allowJs for the existing imported astro-baseline.mjs.

The first ad hoc typecheck command omitted --allowJs, so it could not type the existing astro-baseline.mjs import. The required same-command retry confirmed TS7016, not an inconsistent result. Both failures are retained: `check repair-typecheck: 2 implementation/check-repair-typecheck-1792141606644-3254687.log` and `check repair-typecheck-retry: 2 implementation/check-repair-typecheck-retry-1792141628702-3256595.log`. Correcting the command to include the imported JS module passes, without changing code or weakening strict checks. This was not a planned or configured check command.

`akrogon verify` on the committed head returned `verify leaf ff4ae6b41ca106dd49bade1328e91a40c147162b: green`, with `verify cheap: 0 implementation/check-cheap-1792141692011-3260553.log`. No merge_checks were run. `repair-recorded-head` confirms the exact head, a clean worktree and no diff whitespace errors.

No brief/design decision changed. No operator action or reusable Nit remains. No items are handed to A. Next requested phase: merge.

## 2026-10-16 merge

Attempt: `6c135ff4-0835-43fb-9cf6-bac62555cb33`, applied memberless top.
Built on: `6d527a2dc29be04a888613d5787c38427ebf2b2b`.
Prior repair head: `ff4ae6b41ca106dd49bade1328e91a40c147162b`.
Tested top: `251f9e4e9411278f1e5c9fdd49d32fa866ed7277`.

The command mechanically rebased the branch before prompting. HEAD matches the supplied top and the worktree is clean. B did not fetch, rebase, edit code, or commit at merge. The batch has no members.

`akrogon verify --attempt 6c135ff4-0835-43fb-9cf6-bac62555cb33` returned `verify merge 251f9e4e9411278f1e5c9fdd49d32fa866ed7277: green`. The configured merge check ran the full framework verification, covering cheap checks. Kept log: `implementation/check-verify-1792142096980-3276533.log`, read back using akrogon log. No failed check or advisory remains.

`akrogon phase convert-fit-check merged --slot B --check --attempt 6c135ff4-0835-43fb-9cf6-bac62555cb33` returned `ok`, accepting the green receipt and test trailers for this top.

Read the completion owner's ISSUE.md and all four leaf briefs before the landing call. The remaining route-family, project-block-row and header-parity outcomes are separate leaves. A broadcast is due only if the landing command prints an issue-complete or epic-complete line.

Landing returned `moved merged` and `deployed 6d527a2dc29b..251f9e4e9411`. The command pushed the verified top. No issue-complete or epic-complete line was printed, so no broadcast was sent. No further worktree/branch cleanup was performed.
