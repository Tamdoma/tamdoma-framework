# U1 report — bare-name exemption in the network-text collector

## Summary

Added the `bareNameNorms` set to `collectSite` (whole-normalized dossier client name plus every provider name of every geography) and made it exempt any text unit — cell, sentence, or bullet lead-in — whose whole normalized text equals one of those names, on every unit kind and without substring matching. The `unit.kind !== 'cell'` guard on `exemptNorms`/`isDossierRow` is unchanged. The criterion-1 test was red on the base (bare names flagged as cross-site repeats) and is now green; the substring-guard test and the library suite stay green.

Commit: `7942790c06f47ab269664efe09b7c652f61a3f1e` — `fix(network-text): exempt bare dossier business names across every unit kind` (1 file, +8/-2, no test files touched).

Changed files and reasons: `.claude/skills/_shared/libraries/network-text/index.ts` — the only file edited; computed `bareNameNorms` before the manifest page loop and added `bareNameNorms.has(norm)` to the per-unit `exempt` expression, exactly as briefed in section 4. No test file or other file edited.

Tests run:
1. `akrogon run-check --name u1-bare-names -- bun test --test-name-pattern "bare client and provider names" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — 1 pass, 0 fail. `check u1-bare-names: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/bare-name-repeat/exempt-bare-names/implementation/check-u1-bare-names-1795628700272-604605.log`
2. `akrogon run-check --name u1-substring-guard -- bun test --test-name-pattern "client name among other words" ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — 1 pass, 0 fail. `check u1-substring-guard: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/bare-name-repeat/exempt-bare-names/implementation/check-u1-substring-guard-1795628703248-606941.log`
3. `akrogon run-check --name u1-library-tests -- bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` — 16 pass, 0 fail. `check u1-library-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/bare-name-repeat/exempt-bare-names/implementation/check-u1-library-tests-1795628704788-607566.log`

Red-before observation (sanity, not re-recorded): criterion 1 failed on the base with four `cross_site_sentence_repeat` findings for "Henderson Family Dental Clinic" and "Rosewood Garden Surgery Center" on site-1/site-2; green after the edit.

Known limitations: none known.

Unverified criteria: none — all three acceptance commands green on the committed diff, which touches only `index.ts`.
