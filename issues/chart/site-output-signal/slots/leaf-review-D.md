# Leaf review: site-output-signal, slot D

Reviewed 2026-11-18 at head `f00123a1a3`, as the implementer. Paths are relative to the framework root. No rejected option is reopened.

Verdicts: hero-photo-width one correction. consent-ad-signals three corrections. headers-cache-region three corrections. pagespeed-lcp-diagnosis one correction.

## hero-photo-width

**H1. Criterion 2 reads as "every photo `<img>` has `sizes`".**
- Line (brief, criterion 2): "Eager and lazy photo `<img>` tags carry a `sizes` value whose largest slot equals the photo's width."
- Why an implementer builds the wrong thing: a photo narrower than 640 px gets no `srcset` and no `sizes` today (`.claude/skills/dev-render-satellite/scripts/site-dist.ts`, `srcset.length > 1 ? srcset : undefined`; test "never upscaled" at `test/site-dist-photos.test.ts:418-436`, agent read). `sizes` without `srcset` width descriptors has no effect. Read literally, the criterion adds `sizes` to those tags and breaks that test.
- Smallest correction: "Photo `<img>` tags that carry `srcset` …". The inline `max-width` and `max-height` still apply to every photo `<img>`.

Builds as written otherwise. `templates/styles.ts` exists, the Playwright setup exists in this skill's tests, and the baseline proof names real suites. Add to "Open for the plan": `RENDERER_VERSION` in `scripts/render-sites.ts:91` moves with the new frozen version.

## consent-ad-signals

**C1. The brief's Why states a failure that does not happen at head.**
- Line (brief, Why): "the schema has no field, the builder forbids it, and the verifier fails the build."
- Why it misleads: no verifier fails an accept handler that grants ad signals. `verify-consent-lifecycle.js` checks ad signals only in default blocks when the default is `granted` (`:230-238`), and the accept check requires `analytics_storage` only (`:206-216`). An implementer would look for a failing gate to turn green and find none. The "red before" state of criteria 2 and 3 is "no such check exists", not "the gate rejects it".
- Smallest correction: "…the builder's instructions forbid it, and no verifier checks what accept grants."

**C2. Criterion 5 has no named proof and its scope is ambiguous.**
- Line (brief, criterion 5): "The consent block text lives only in `consent-lifecycle.md` … Proof: grep in the review."
- Why an implementer guesses: literal consent blocks also live in fixtures and tests that must stay (`dev-build-astro/scripts/fixtures/consent-lifecycle/*/dist/index.html`, `dev-build-astro/test/mpa-navigation`, `dev-build-emdash/test/fixture*`, agent read). "Lives only in" read over the repo fails. Also, lines about the default state remain correct and are not copies to remove: `arch-create-analytics-config/kit/config-schema.yaml:116` and `kit/contracts.md:274` say `default: granted` grants `analytics_storage` only.
- Smallest correction: name the commands and the scope. For example: `grep -rn "CONSENT_AD_SIGNAL_UNSUPPORTED\|us_defaults" .claude` returns nothing, and `grep -rln "ad_personalization" .claude/skills/*/subroutines .claude/skills/*/libraries .claude/docs` returns `consent-lifecycle.md` only. Fixtures and tests are outside the criterion.

**C3. Consumers list misses the tests that pin this subroutine's handoff contract.**
- Line (design, Consumers of the changed state).
- Why it fails late: `.claude/hooks/tests/inject-context.test.ts:898` pins the inputs of `analytics/consent-lifecycle` (`analytics_config_path`, `privacy.consent`), and `.claude/hooks/tests/validate-handoff-schema.test.ts:1056,1074,1329` pin the handoff entries for `analyze-requirements:analytics_requirements` and `consent-lifecycle`. `.claude/hooks/tests/gate-route-binding-replay.test.ts:144` names `verify-consent-lifecycle.js`. A new record key or a changed `--self-test` case list can turn these red outside the leaf's own proofs.
- Smallest correction: list the three files as consumers, each with "expected unchanged, run in the leaf's verification".

Low confidence, not counted: the privacy-context record shape is prose in `.claude/skills/_shared/business-data-discovery.md:58-69` (agent read), and `consent_scope` is read by code only in `test/run-fixtures.ts` and two proof scripts under `.claude/workflow/scripts/`. I found no closed-key validator for the record, so "the privacy-context record schema" in Owned most likely means that prose file. Naming it would save the plan a search.

No hidden paid call or live write found. The real-`blepsis` proof path ran on this host per the readiness row.

## headers-cache-region

**R1. Two collateral paths do not exist.**
- Line (design, Collateral and Owned): "whole-file wording in `dev-cf-workers-setup/setup.md:88` and `dev-build-astro/post-build-gate.md:131-136`."
- Evidence: `ls` on both fails. The files are `.claude/skills/dev-build-astro/subroutines/phases/setup.md` (the "Pre-build CSP policy" paragraph at `:88`, "`--out-headers` writes the whole `public/_headers`") and `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`. `dev-cf-workers-setup` has no `setup.md` (`find`, zero results).
- Smallest correction: use those two paths. The same wrong path sits in CHART.md Off route.

**R2. Consumers list misses a code importer of the writer and one more whole-file instruction.**
- Line (design, Consumers of the changed state).
- Evidence:
  - `.claude/skills/dev-build-emdash/scripts/write-profile.ts:44` imports `mergeSecurityHeaders` from `write-policy.ts`. The design makes `Cache-Control` a reserved `security.headers` key. Today the reserved check runs in `renderHeaders` (`write-policy.ts:432-438`), not in `mergeSecurityHeaders`. Where the implementer puts the new reservation decides whether EmDash's Worker headers also refuse `Cache-Control`. The design scopes EmDash out, so it must say which.
  - `.claude/skills/dev-build-emdash/test/write-profile.test.ts:850-853` runs the writer CLI with `--out-headers` and expects exit 0.
  - `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md:140` tells the builder to "restore the previous `csp-policy.json`, `public/_headers`" on a CSP regression. A whole-file restore now also reverts foreign lines. That is the same class of wording as the two files in R1.
- Smallest correction: add the three as consumers. State that the `Cache-Control` reservation applies to the static `_headers` path only and EmDash behaviour is unchanged. Add `build-verify.md:140` to the wording collateral.

**R3. Criterion 3 asks the verifier to fail "the same cases", and one case has no built-file meaning.**
- Line (brief, criterion 3): "…a partial legacy signature. `verify-csp-freshness.ts` fails the same cases on a built file."
- Why an implementer guesses: adoption is a writer step. On a built `dist/_headers` with no markers, the verifier has no region to compare. The design does not say whether that is `HEADERS_STALE`, a refusal, or adoption logic repeated in the verifier.
- Smallest correction: one sentence. "A built file with no region fails freshness as stale. The verifier shares the three refusals and does not run adoption."

Builds as written otherwise. Criterion 5 carries the finalizer fixture refresh with a recorded baseline, so the two failing stage-5 tests have a named repair.

## pagespeed-lcp-diagnosis

**P1. Criterion 3's proof names a suite that does not test rank, and Owned omits the rank test file.**
- Lines (brief, criterion 3): "Proof: own test plus `bun test --isolate ./integrations/tests/pagespeed.test.ts`." (design, Owned): "tests in `integrations/tests/pagespeed.test.ts`."
- Evidence: rank tests live in `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts`, which also loads the committed `recorded-run` fixture (`:12`, `:285`). `seo-findings-ingest.test.ts:25` loads the same fixture. The passthrough test belongs in the rank test file, which the leaf does not list as owned.
- Smallest correction: add `rank-pagespeed.test.ts` to Owned and to the criterion 3 proof command. State that the committed `recorded-run/pagespeed.json` stays as it is. It then also serves as the "existing file without the key still validates" case.

Builds as written otherwise. Both readiness proofs match what I see in the recording.
