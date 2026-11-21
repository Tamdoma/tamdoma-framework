# Report — Unit 1: --business flag and phone-set check in check-candidate-bindings.js

Commit: 578cfc2599e20bf5004987348e678192e29352e8 (detached HEAD on office-phone-set-u1)

## Changed files and reasons

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — added `--business` to the value-flag loop and both usage strings; documented it in the header. After the flag loop, a lazy-required `resolveDeclaredArtifact` resolves the flag; when `factsFileExists(resolvedDir, GBP_FILE)`, `readGbpProfiles` collects nonblank `offices[].phone` strings in file order. `BusinessFactsError` propagates through `halt('INVALID_INPUT', error.message)` (file name preserved in stderr); other errors rethrow. `businessContact` is now `{ phones, phone, email }` whenever record phones, `--phone`, or `--email` is present, else undefined. Reader is only called when the file exists.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — contact-mismatch phone check is now set membership: `expectedPhones` = normPhone'd record phones (file order) + `--phone`, deduped first-occurrence; `expected=` prints `expectedPhones.join(',')` so one-member sets keep today's exact text. Email path folded into the same list shape, semantics unchanged; empty set skips all phone checks like the old null. `normPhone` unchanged; no other callers touched.

## Tests run

- `akrogon run-check --name unit1-fixtures -- bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` — exit 0, all cases `[PASS]` including the 5 new ones with exact expected finding text (`check unit1-fixtures: 0`).
- `akrogon run-check --name unit1-tests -- bun test --isolate ./.claude/skills/design-create-compositions/test/` — 19 pass, 1 fail (`check unit1-tests: 1`). The failure is the planned `office-phone-set.test.ts` first test; see Mismatch.

## Mismatch (planned test, not repaired per brief section 5)

`office-phone-set.test.ts` test 1 (the repo-rooted business spelling resolves through the spec root) fails for two fixture-side reasons; the implementation itself resolves correctly (verified by direct CLI run).

M1: Env layout. `TAMDOMA_TEST_SPEC_ROOT` names the .spec directory itself in every existing consumer (`specBaseDir()` returns it verbatim; e.g. `analytics-record-update.test.ts:57` sets it to `<tmp>/.spec`). The test sets it to the temp root `<tmp>` and copies the fixture to `<tmp>/.spec/shared/business`, but `resolveDeclaredArtifact('/.spec/shared/business/')` yields `<env>/shared/business` = `<tmp>/shared/business`, never where the file was copied. Smallest correction: set `TAMDOMA_TEST_SPEC_ROOT` to `path.join(tmp, '.spec')` and cpSync to `path.join(specRoot, 'shared', 'business')`.

M2: `action-check-fixtures/spec-root/component-map.json` uses `"astroComponent": "../../components/CompSectionContact.astro"`. Under `--component-root spec-root` that joins to `test/components/`, which does not exist, so every run prints `props-unavailable` and the empty-stdout assertion fails regardless of the record. The `cases/*` maps use the same spelling but sit one directory deeper, where it resolves to `action-check-fixtures/components/` (exists). Smallest correction: change spec-root's two astroComponent values to `../components/<Name>.astro`.

## Known limitations

None in the implementation. The second planned test (outsider number arms the rule) passes.

## Unverified criteria

Criterion 2 partially: `office-phone-set.test.ts` test 1 fails for M1 and M2 above (test and fixture ownership is A's; per section 5 a red planned test is a mismatch, not a worker repair). Criteria 1 and 3 are green on the committed head; the rest of criterion 2 (19 tests incl. the outsider discriminator) passes.
