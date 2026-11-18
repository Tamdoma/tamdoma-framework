# Leaf review: site-output-signal, slot C

## 1. `hero-photo-width-draft`

1. **Line (`hero-photo-width-draft/brief.md:14`):**
   > `2. Eager and lazy photo <img> tags carry a sizes value whose largest slot equals the photo's width, and lazy ones keep auto first.`
   - **Why an implementer would fail/build the wrong thing:** `.claude/skills/dev-render-satellite/scripts/render-page.ts:229-235` emits `sizes` only when `candidates.length > 0` (`srcset` present, i.e., `photo.width >= 640`), and `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts:420-436` asserts `expect(smallImg?.[0]).not.toContain("sizes")` on a `500px` source-only photo (matching WHATWG HTML `https://html.spec.whatwg.org/multipage/images.html#img-req-desc`, checked 2026-11-18, which forbids `sizes` without a width-descriptor `srcset`). Reading Criterion 2 as requiring `sizes` on *all* photo `<img>` tags fails `:435` and emits invalid HTML on `<640px` photos.
   - **Smallest correction:** Qualify Criterion 2 as `"Eager and lazy photo <img> tags with srcset carry a sizes value..."` (inline `max-width`/`max-height` applies to every `photoImg` `<img>`; `sizes` applies when `srcset` is emitted).

2. **Line (`hero-photo-width-draft/design.md:46`):**
   > `Owned: photoImg and the sizes choice in scripts/render-page.ts; the new renderer version under renderers/ produced by scripts/freeze-renderer.ts; test/site-dist-photos.test.ts pins.`
   - **Why an implementer would fail:** `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts:31,80-91` reads `RENDERER_VERSION` from `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (halting `RENDERER_VERSION_FROZEN` until bumped) and writes `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/<version>.json` (checked in `package-nav-groups.test.ts:453`), while `.claude/skills/dev-render-satellite/SKILL.md:141` states `New sites use 1.18.0.`. Omitting those files from `Owned` blocks `freeze-renderer.ts` if plan/file scope is derived from `Owned`.
   - **Smallest correction:** Add `scripts/render-sites.ts` (`RENDERER_VERSION`), `test/fixtures/renderer-expectations/<version>.json`, and `SKILL.md:141` to `Owned`.

---

## 2. `consent-ad-signals-draft`

1. **Line (`consent-ad-signals-draft/design.md:48,59`):**
   > `Owned: ... the privacy-context record schema.`
   > `- where the privacy-context record schema lives and which writer adds advertising;`
   - **Why an implementer would guess/miss required files:** At head, `.claude/workflow/skill-dependencies.yaml:296-302` sets `producer_skill: null` on `privacy_context_path` (no skill writes `privacy-context.yaml`; blueprints collect it at info-gathering, `.claude/workspaces/website/blueprints/local-business-website.md:726`), and there is no standalone schema file — the record contract lives in `.claude/skills/_shared/business-data-discovery.md:36,63` and `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md:133-160`. In addition, `.claude/hooks/tests/analytics-config-contracts.test.ts:409-430` checks `arch-create-analytics-config/kit/templates/analytics-config.yaml.j2` alongside `config-schema.yaml`, and `kit/contracts.md` + `kit/quickref.md` document the record-owned derivation.
   - **Smallest correction:** Replace `"the privacy-context record schema"` / `"which writer adds advertising"` in `design.md:48,59` with `.claude/skills/_shared/business-data-discovery.md` and `.claude/skills/arch-create-analytics-config/{subroutines/prep/load-handoff.md,kit/contracts.md,kit/quickref.md,kit/templates/analytics-config.yaml.j2}` (validating optional `advertising: 'on' | 'off'` in `load-handoff.md` and `test/run-fixtures.ts:141-159`, with no writer skill touched).

2. **Line (`consent-ad-signals-draft/brief.md:14`, `design.md:28,32,60`):**
   > `2. On built fixture pages in a real browser with ad_signals: true: accept queues an update granting all four signals; reject denies them; a reload without seeding repeats the saved choice; reject then scope expands stays denied and shows the banner; accept then scope changes keeps only purposes still offered; legacy 'granted' restores analytics only and shows the banner.`
   - **Why an implementer would guess/mismatch banner vs verifier:**
     1. On a deny-first page (`default` already sets all four signals `'denied'`), a reload after Reject or `reject then scope expands` (`design.md:29`: `"a prior reject stays all-denied"`) validly leaves `default` in effect without pushing a redundant `gtag('consent', 'update', ...)` call; requiring an explicit `update` command on those branches would fail a compliant `design.md:29` banner.
     2. `design.md:28` standardizes `data-consent-accept` and `data-consent-reject`, not a banner wrapper ID (`consent-lifecycle.md:169` owns no `#consent-banner` selector), so `"shows the banner"` needs a named DOM observable.
   - **Smallest correction:** Note in `design.md:32,60` that while the **accept click** must push an explicit `consent` `update` command, reject and reload cases evaluate the effective Consent Mode state folded across `window.dataLayer` (`default` + ordered `update`s), and banner visibility is checked via `[data-consent-accept]` DOM visibility (visible when re-asking, hidden/removed after a same-scope choice).

---

## 3. `headers-cache-region-draft`

1. **Line (`headers-cache-region-draft/design.md:30,45`):**
   > `... whole-file wording in dev-cf-workers-setup/setup.md:88 and dev-build-astro/post-build-gate.md:131-136.`
   - **Why an implementer would fail/miss a doc copy:** Neither path exists at head (`find .claude/skills -name setup.md -o -name post-build-gate.md`). Line 88 is `.claude/skills/dev-build-astro/subroutines/phases/setup.md:88`, lines 131–136 (plus `:179,335`) are `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:131-136,179,335`, and `.claude/skills/dev-build-astro/libraries/csp-security-guide.md:76,80` contains the third copy of the whole-file `_headers` and reserved-header-key prose (covered by `.claude/hooks/tests/csp-build-materialization.test.ts:225-257`).
   - **Smallest correction:** Update `design.md:30,45` to `.claude/skills/dev-build-astro/subroutines/phases/setup.md:88`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md:131-136,179,335`, and `.claude/skills/dev-build-astro/libraries/csp-security-guide.md:76,80`.

2. **Line (`headers-cache-region-draft/brief.md:15`):**
   > `3. The writer exits before writing either output, naming the line or file and the fix, for: a foreign rule setting or detaching Cache-Control on a path not provably disjoint from /_assets/; a foreign /* rule setting or detaching a region header; a file under public/_assets/; a partial legacy signature. verify-csp-freshness.ts fails the same cases on a built file.`
   - **Why an implementer would guess:** `write-policy.ts` adopts *complete* unmarked legacy files and refuses *partial* unmarked files (`design.md:28`), whereas `verify-csp-freshness.ts` on `dist/_headers` must fail *every* unmarked built file (including complete pre-region files like `.claude/hooks/tests/csp-headers-freshness.test.ts:98-116`) and malformed marker pairs with `HEADERS_STALE`, never adopting unmarked `dist/_headers`. Also, `design.md:29`'s binding decision reserving `Cache-Control` in `security.headers` is omitted from `brief.md:15`.
   - **Smallest correction:** Add `Cache-Control` in `security.headers` to `brief.md:15`, and state that `verify-csp-freshness.ts` fails the shared collision/`public/_assets/`/`security.headers` checks plus any missing or malformed `# tamdoma:headers:begin` / `# tamdoma:headers:end` region in `dist/_headers`.

---

## 4. `pagespeed-lcp-diagnosis-draft`

1. **Line (`pagespeed-lcp-diagnosis-draft/brief.md:14-15`, `design.md:27,43`):**
   > `2. A derived copy without the node item keeps subparts and writes element: null; a copy without the audit writes lcp_diagnosis: null with lighthouse_version.`
   > `3. rank-pagespeed.ts passes lcp_diagnosis through to pagespeed-ranked.json, and existing files without the key still validate. Proof: own test plus bun test --isolate ./integrations/tests/pagespeed.test.ts.`
   > `Owned: parsePsiMeasured in integrations/pagespeed/commands/collect.ts; LabSlotMeasured in integrations/pagespeed/shared.ts; tests in integrations/tests/pagespeed.test.ts.`
   - **Why an implementer would guess:**
     1. Existing `rank-pagespeed.ts` passthrough tests live in `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts:245-261`, which is not listed in `design.md:43` `Owned`.
     2. In Lighthouse 13.5.0 (`integrations/tests/fixtures/pagespeed/recorded-psi-200.json`, see `lcp-discovery-insight`), a `notApplicable` insight audit stays in `lighthouseResult.audits` with `scoreDisplayMode: "notApplicable"` and `details: null` rather than omitting the audit key; an implementer could write either `lcp_diagnosis: null` or `{ element: null, subparts: null }` when `details` is missing/`notApplicable`.
   - **Smallest correction:** Either add `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` to `Owned` (`design.md:43`) or state that Criterion 3's `rankPagespeed` call lives in `integrations/tests/pagespeed.test.ts`, and specify in `design.md:27` whether `details: null` / `scoreDisplayMode: "notApplicable"` maps to `lcp_diagnosis: null` (matching `"audit is absent or notApplicable"`).
