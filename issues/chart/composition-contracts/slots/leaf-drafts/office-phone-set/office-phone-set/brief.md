# Brief: office-phone-set

## What

#742. The composition checker takes the business record's office phones as the allowed phone set instead of one agent-typed number.

- `design-create-compositions/scripts/check-candidate-bindings.js` gains one flag naming the business data folder. At its boundary the CLI resolves the repo-rooted spelling (`/.spec/shared/business/`) through `_shared/libraries/repo-paths` `resolveDeclaredArtifact` (A,D; leaf-review-D P2). When `factsFileExists` finds `facts/gbp-profiles.yaml` there, `admin-add-business-records/scripts/business-facts.ts` `readGbpProfiles` supplies the nonblank `offices[].phone` values; the expected set is those plus the single `--phone` value when given.
- `design-create-compositions/scripts/lib/candidate-binding.js` contact rule: phone props and `tel:` hrefs pass when their normalized number is in the set. A one-member set prints today's finding text. An empty set with no `--phone` skips the rule, as an absent record does. A malformed record stops with the reader's error.
- `design-create-compositions/subroutines/finalize/composition-validator.md` Gate 13: both commands (website and landing) pass the business data flag; the `--phone` sentence says it carries the main number (website: `business/info.md` main phone; landing: the landing copy's phone when it has one) and that office phones come from the record; the subroutine declares the `business_data_path` input.
- The handoff drafter (`.claude/hooks/infrastructure/handoff-resolver.ts` `draft`) supplies `business_data_path` from the registry's canonical `/.spec/shared/business/` once the finalize route's subroutine declares it (`resolveReceivingManifest`). Only if a drafted finalize handoff still lacks it, the `composition-maps-finalize` rows of the three website blueprints and the landing blueprint bind it (A,D; leaf-review-D P3).
- `design-create-compositions/test/verify-action-check-fixtures.js` forwards the new flag and resolves it as a fixture path (A,B; leaf-review-B LR2).

Observable outcome: a page showing two real office numbers passes, and a number in no record fails, with no agent-typed list.

## Why

#742: Gate 13 compares every phone with one `--phone`, so every multi-office page fails on the second office's real number; the only escapes were dropping the flag (skips the rule) or operator acceptance. The writer already copies the record's office phones (`write-content/subroutines/prep/extract-unit-specs.md` "Office phones"); the checker should read the same source.

## Done-criteria

1. #742 Expected behavior: with a record holding office numbers A and B and `--phone` C (in no office row), a composition showing A, B and C passes and one showing D fails `contact-mismatch`; with the same record and no `--phone`, a composition showing C fails (A,B; leaf-review-B LR1). Proof: new cases in `bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`, the two-office case failing on main.
2. With no record, today's verdicts hold (the existing `phone-mismatch`, `phone-format-match`, `contact-match`, `writer-phone-match`, `writer-phone-mismatch` cases keep their expected text); a record whose offices all have null phones and no `--phone` gives no phone finding (email is checked independently); a malformed record stops the CLI with the reader's error naming the file. Proof: the same fixture runner.
3. Given the repo-rooted spelling `/.spec/shared/business/`, the CLI finds the record under the checkout root. Proof: a CLI case in `bun test --isolate ./.claude/skills/design-create-compositions/test/` with `TAMDOMA_TEST_SPEC_ROOT` set, failing on main.
4. A drafted `composition-maps-finalize` handoff for a website blueprint and for the landing blueprint carries `business_data_path` with source `shared_business`. Proof: a case in `bun test --isolate ./.claude/hooks/tests/receiving-contract-draft.test.ts`, failing on main.
5. The composition-spine replay that runs the live checker with `--phone +1-555-0100` over the recorded composition still reports no finding. Proof: `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`.
