# Slot B review

- Target `origin/main`, base `9f7c505bc67603261555d941ec2c229bff147e6d`
- Reviewed head `4a86ea007aab81b80430ed0ed59a98aaa0245348`
- Verdict `fix`

## Fixes

**F1. The component-build route still supplies an unguarded helper.** `.claude/skills/dev-build-astro/SKILL.md:195` loads `libraries/content-separation-patterns.md` alongside the new helper phase through `.claude/skills/_shared/scripts/context-build.ts:260`. The library's required `src/utils/markdown.ts` snippet at lines 592–621 still calls `marked.parseInline` directly. A new site whose builder follows that snippet fails Check 30 at the pre-page gate (`subroutines/phases/pre-page-gate.md:77`), even if the guard file was copied separately. This conflicts with the brief's guarded helper setup and design decision 2. Point the library's helper instructions at the canonical phase so the same route gives builders one implementation.

**F2. The architecture self-test leaves the import source unchecked.** Criterion 2 and design decision 3 require the value import to come from the kit guard. The `markdown-guard-no-import` case in `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js:1157` removes the import entirely. A check that accepts a same-named binding from any module would still pass all five cases. The missing and changed guard fixtures fail on the file check regardless. The plan's D3 condition notes claim the no-import case catches a wrong source or type-only import, but the fixture contains neither. Add a CLI fixture case with a byte-equal guard and an `inlineMarkdown` value import from another module. A type-only import from the real guard in the same case would also exercise D3's runtime-binding exclusion.

## Verification

The implementation report names `6b470dbaeb`. Its tree is identical to the reviewed head. `4a86ea007a` adds a trailer only. `git diff --check 9f7c505bc6...HEAD` passed.

- Criterion 1 passed all 9 tests in `implementation/check-c1-kit-test-1795389966114-3597904.log`. The pre-fix run failed to load the absent guard in `implementation/check-inline-markdown-kit-red-1795387276437-1903070.log`.
- The architecture suite ran the planned `test:sb-arch-source-checks` script as a subcommand, with all five guard fixtures green in `implementation/check-c2-arch-selftests-1795389984307-4101594.log`. F2 identifies the missing condition.
- The walker ran 32 tests with 0 failures in `implementation/check-c3-walker-1795389968794-4098945.log`, using the same runner flags and path as `test:markdown-leak-walker`. The pre-rule log `implementation/check-walker-blockquote-red-1795387279959-2026830.log` shows all four positives failing. The dist fixture self-test passed and reported both quote forms in `implementation/check-c3-sb-leak-1795389969002-4099313.log`.
- The report records a green `akrogon verify` receipt for the reviewed tree and cites `implementation/check-cheap-1795390598457-4136481.log`. This diff keeps the existing runner commands and cases enabled. No paid run was required.
- Slot B ran the exact planned `bun run test:sb-arch-source-checks` and `bun run test:markdown-leak-walker` commands on the reviewed head. Both passed in `implementation/check-slot-b-planned-runners-1795391480725-1755936.log`.
- F1 reproduction in `implementation/check-slot-b-required-helper-doc-1795391477828-2009344.log`. The architecture CLI exited 1 with the actual library snippet, still exited 1 after copying the exact kit guard, and exited 0 when given the canonical phase snippet.
- F2 reproduction in `implementation/check-slot-b-import-source-break-1795391480425-2137303.log`. The source self-test exited 0 with all five cases green after the checker’s source-path comparison was removed in memory for the diagnostic. The worktree stayed clean.

## Test-Change trailers

- `6dd16dccea`, `.claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts` — New criterion 1 test for the six named token types and inline output. The cases and kept logs support the citation.
- `6dd16dccea`, `.claude/skills/_shared/libraries/markdown-leak-walker/blockquote-markers.test.js` — New criterion 3 test for the two quote forms and the promised negatives. The cases and kept logs support the citation.
- `6dd16dccea`, `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html` — Adds the criterion 3 breadcrumb, arrow, comparison, and attribute negatives alongside existing fixtures. The source supports the additions.
- `6dd16dccea`, `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html` — Adds the two criterion 3 positives. The current dist log reports both with `blockquote-leak`.
- `6dd16dccea`, `package.json + bun.lock` — The design names the root `marked` pin. The literal cited path is `package.json`. Neither file matches the test path rule in `src/test-files.ts`, and the lockfile matches the planner's frozen blob.
- `4a86ea007a`, `package.json` — The trailer names the script and rest-c membership added in `6b470dbaeb`. It covers the frozen manifest change. Existing runner invocations remain intact.

## 2026-11-23 check.repair

**F1 (both reviews).** Commit `5cfe65804` replaces the duplicated helper in `libraries/content-separation-patterns.md` with a link to the canonical guarded setup. The earlier CLI reproduction above showed the old snippet calling `marked.parseInline` and failing Check 30. The new required link resolves to `subroutines/phases/content-rendering-helpers.md`, where the guard copy is byte-exact and `mdInline` calls `inlineMarkdown`. That same target snippet passed the earlier CLI reproduction. A search of the Astro skill docs found one remaining helper definition. `git diff --check 4a86ea007...HEAD` passed.

On commit `5cfe65804`, `bun run test:sb-arch-selftests`, `bun run test:markdown-leak-walker`, and `bun run test:sb-markdown-leak` passed. The architecture suite ran the planned source checks as a subcommand. Kept evidence is `check slot-b-repair-planned-suites: 0` in `implementation/check-slot-b-repair-planned-suites-1795392109652-4166177.log`.

## Handed to A

- **F2** — Criterion 2 needs coverage in the existing `bun run test:sb-arch-source-checks` CLI suite for a byte-equal guard paired with an `inlineMarkdown` value import from another file. Use the same fixture to check D3's type-only exclusion if it can exercise both conditions independently. This finding needs a proof case in the existing runner.

## 2026-11-23 check.review after repair

- Prior base and head `9f7c505bc67603261555d941ec2c229bff147e6d` and `4a86ea007aab81b80430ed0ed59a98aaa0245348`.
- Reviewed base and head `0ee676c3253991791236a6acdd6d1abb81a11b69` and `16f7b36837a1d98c298367e3a5dab85358f6236b`.
- Verdict `ready`.

`git range-diff` paired all five previously reviewed commits, with the doc repair `35fc782e0f` and the two-case test commit `16f7b36837` as the only additions. `git diff --check` passed.

**F1 resolved.** The rebased doc repair preserves the link to the canonical helper phase, and the target still instructs builders to copy the kit guard byte-for-byte and call `inlineMarkdown` from `mdInline`.

**F2 resolved.** The CLI fixtures independently demonstrate rejection of a same-named runtime import from another module and a type-only import from the real guard. All seven guard cases passed on the reviewed head in `implementation/check-c2-arch-selftests-fix-1795392829799-3294169.log`. I independently removed the source-path comparison and the clause-level type-only rejection in separate in-memory runs. Each break turned only its matching case red. The range comparison and both expected red results are in `check slot-b-recheck-import-cases: 0`, `implementation/check-slot-b-recheck-import-cases-1795393639466-3613063.log`.

The previous kit and leak-walker proofs still cover their unchanged code, fixtures, dependencies and runner configuration. The reviewed tree has green leaf receipt `9f1fe0bd-21e4-4874-a8c9-0bb7fa6dc479` with `cheap` exit 0.

The earlier `Test-Change:` trailers are unchanged in the paired commits. The added trailer on `16f7b36837` names `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` and cites criterion 2 and F2. The diff adds both cited cases and preserves the prior assertions.

## 2026-11-23 check.repair after red merge

- Merge exit `red`, run `fcf8d45b-2582-4524-b75b-c3cbb7ee792f`, top `16f7b36837a1d98c298367e3a5dab85358f6236b`. The verify row names patch base `0ee676c3253991791236a6acdd6d1abb81a11b69` and records `bun run framework:verify` exit 1. The merge-exit state supplied no refusal or base-verdict ID.
- The historical whole-green merge receipt `06cc39dd-9ed4-4d92-8b5a-fccb7077e7d8` covers that exact base. Its `check-verify-1795392081249-3826535.log` shows both private-browser tests and `bun-pin-drop.fixtures.ts` passing.
- In `implementation/check-verify-1795395006009-650341.log`, the browser cleanup case observed no live DevTools port during the held font refusal. The binary-selection case encountered `net::ERR_CONNECTION_REFUSED` at the fixture's local HTTP URL. The `test:factory-update` runner reported `spawnSync bun ETIMEDOUT` from the fixture's updater child, which has a 120-second limit. The Markdown kit, walker, dist and architecture suites passed in that merge run.
- On the rejected top, `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts -t 'after a font check ends its private browser|the private launch picks CDP_BROWSER_BINARY'` passed both named cases in `implementation/check-slot-b-land-private-browser-1795395785084-3313431.log`.
- On the same top, `bun ./.claude/skills/admin-factory-update/test/bun-pin-drop.fixtures.ts` in a scoped temporary directory exited 0 with `bun-pin-drop-ok` in `implementation/check-slot-b-land-bun-pin-drop-1795395780166-3743807.log`.

Disposition `inconsistent` for all three failures. The diff leaves the browser and updater code, the failing test bodies, and their runner commands untouched. The factory rerun built the release from the leaf head and exercised the updater with the leaf's manifest and lockfile. Both narrow reruns and the exact base were green, and the logs and source trace establish no reproducible base or leaf defect. The clean worktree remains at the recorded top for return to merge.
