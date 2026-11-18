# Final-shape check: site-output-signal, round 1, slot D

Checked 2026-11-18 against head. Paths are relative to the framework root. No rejected option is reopened.

Verdicts: Q1 two defects. Q2 two defects. Q3 two defects. Q4 holds. Q5 holds.

## Q1 hero-photo-width: two defects

**D1.1. The bound covers `<img>` photos only.**
- Line: "The renderer never displays a photo wider than its intrinsic pixel width in CSS px."
- Why it breaks: section photos are not `<img>`. The renderer emits them as `<section data-section="…" style="background-image: url('…')">` (`.claude/skills/dev-render-satellite/scripts/render-page.ts:319-323`), and the design default sizes them `cover` (`.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:89`). A full-width section background from a 1536 px source upscales at 1920 px, and an inline `max-width` on an `<img>` cannot reach it.
- Smallest repair: scope the Taken line and Destination item 1 to `<img>` photos (`figure.photo-hero` and inline photos), and list section background photos under what stays.

**D1.2. `max-width` does not bound scale when the design crops by height.**
- Line: "removes 1x upscaling for every design", and the Playwright check "the rendered box … is no wider than the source".
- Why it breaks: with `object-fit: cover` and a design height above the scaled source height, the image scales by height. A box 800 px wide and 1200 px tall from a 1536x1024 source scales 1.17x while its width is under 1536. The seed's site-4 hero is already height-cropped (1920x608). A box-width check passes that case. Low confidence that any current design produces the tall case.
- Smallest repair: the inline style also carries `max-height` equal to the `height` attribute, and the check asserts both box sides against the intrinsic size.

Note, not a defect: a 1536 px image in a 1920 px full-bleed figure sits left-aligned unless the design centres it. Inline `margin-inline: auto` would decide layout for the design. The Playwright fixture should record where the image sits, so the leaf states the visible result.

Buildable otherwise: Playwright with Chromium already runs in this skill's tests (`.claude/skills/dev-render-satellite/test/package-menu.test.ts:14,44`). Inline `style` is already emitted by the renderer (`render-page.ts:321`), so no CSP question arises. No paid call.

## Q2 consent-ad-signals: two defects

**D2.1. The stored choice has no owner at head, so "legacy bare 'granted'" and "restore block" are not defined things.**
- Lines: "The stored choice records the granted signals; on load the stored set is restored only when it equals the set the site now offers … a legacy bare `'granted'` restores `analytics_storage` only", and "`verify-consent-lifecycle.js` checks the accept and restore blocks".
- Why it breaks: the banner script is model-written per site. No kit file holds it: `data-consent-accept` and `analytics_consent` appear only in the verifier scripts, `verification-gates.json`, `consent-lifecycle.md` and `post-build-gate.md` (grep 2026-11-18). `consent-lifecycle.md` has no line on `localStorage`, restore or reload (grep, zero hits). The verifier accepts any of three persistence forms by substring: `localStorage`, `document.cookie` or `analytics_consent` (`.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js:133-139`). So the key, the value format and the restore code differ per built site. The verifier finds the accept block as a click listener (`:16`, `:207-216`). A restore block is not a click listener, and nothing at head locates one.
- Smallest repair: `consent-lifecycle.md`, as the one owner, first fixes the storage key and value format and the restore step. The proof for accept and restore is then behaviour, not a pattern over free-form code: load the built page, click accept, read the consent update, reload with a stored value, read it again. `verify-script-execution.js` already executes built scripts and dispatches a `consent_update` event (`:454`, agent read), so it is the place. One good and one broken fixture each still applies. Medium confidence that the regex route cannot be made reliable. High confidence that the format is unowned today.

**D2.2. The config path is written two ways.**
- Lines: Taken says `privacy.consent.ad_signals`. CHART Destination item 2 says `consent.ad_signals`.
- Why it breaks: the schema nests consent under `privacy` (`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml:101-103`). A leaf built from the Destination line would add a top-level key.
- Smallest repair: Destination reads `privacy.consent.ad_signals`.

Note, not a defect: the reason given for the record over E's config-only field is that one record serves the banner and the legal text. Taken changes no reader on the legal side. `write-content/subroutines/units/legal-page.md` has no advertising term (grep, zero hits). Until that page reads `advertising`, the seed's mismatch between policy text and banner can still occur. State it as a limit or add it to Off route.

No hidden paid call found. The tests that name these instruction files assert content, not capture hashes (`.claude/hooks/tests/analytics-config-contracts.test.ts:369-391`). The csp-spine recordings are tied by `contributions_sha256`, which this field does not change (`.claude/hooks/tests/csp-spine.test.ts:551-583`). I did not open the recordings README. Low confidence on that one point.

## Q3 headers-cache-region: two defects

**D3.1. Adoption by line equality fails on the line that matters.**
- Line: "lines equal to the previous generated output are replaced by the region, other lines kept."
- Why it breaks: the old `/*` block holds the compiled CSP of the build that wrote it. The writer cannot reproduce that text once any contribution has changed, and the handover step edits CSP tokens in `public/_headers` in place (`.claude/skills/admin-client-handover/scripts/libraries/csp-edit.ts:6-12`). An old block that fails equality is kept as foreign. The file then has two `/*` rules, and Cloudflare joins a header set by two matching rules with a comma (https://developers.cloudflare.com/workers/static-assets/headers/, updated 2026-11-12, read 2026-11-18). Two joined CSP values are two enforced policies. Two joined HSTS values are malformed.
- Smallest repair: adopt by shape, not value. In an unmarked file, the `/*` rule that contains a `Content-Security-Policy` line and the rule whose path is the workers.dev pattern (`write-policy.ts:71`) are the old generated blocks and are replaced whole. Add a second guard: a foreign `/*` rule that sets any header the region sets makes the writer exit, the same way the Cache-Control refusal does.

**D3.2. "Matches `/_assets/*`" has no defined test.**
- Line: "A foreign rule whose path is `/*` or matches `/_assets/*` and sets Cache-Control makes the writer exit."
- Why it breaks: `_headers` paths can hold splats, placeholders and absolute URLs. `/*.js`, `/:dir/*` and `https://example.test/*` all match asset URLs. The repo's own matcher knows only `/*`, a trailing `/*` prefix and exact paths (`.claude/skills/_shared/libraries/csp/effective-policy.ts:457-461`). A refusal built on it lets `/*.js` with Cache-Control through, and the join in D3.1 follows.
- Smallest repair: refuse a foreign Cache-Control on any rule that is not provably disjoint from `/_assets/`. Provably disjoint means a plain path whose first segment is a literal other than `_assets`, with no placeholder before it and no absolute URL form. Everything else is refused with the line named.

Holds otherwise. Comment lines are skipped by the header readers (`effective-policy.ts:244`, `:470`). The Soris file will hit the refusal on its hand-written `/_assets/*` rule at the next build, which is the designed recovery, and the message must say to delete that line. Low confidence: I did not confirm in Cloudflare's text that `#` comment lines are allowed in a Workers `_headers` file. The leaf should cite it.

## Q4 pagespeed-lcp-diagnosis: holds

- Built and proven by script from the committed recording. `jq` on `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` shows `lcp-breakdown-insight.details.items` with one `table` item (rows carry `subpart` and `duration`) and one `node` item (`selector`, `snippet`, `nodeLabel`).
- Extra keys pass the validator and rank (`integrations/pagespeed/shared.ts:176-193`, `rank-pagespeed.ts:89-93`, agent read).
- No paid call, no live write.
- The Off route reason is stronger than needed in one respect: triage may already use "the JSON files in ingest's Run Artifacts table" as evidence (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:55`). So a triage agent can read `lcp_diagnosis` from the ranked file today with no instruction edit. Worth one line in the leaf as the expected, unproven benefit.

## Q5 schema-host-placeholder: holds

- Built and proven by script with hand-written four-column exports, as the existing tests do.
- The rule names live in four places only: the extractor, the rules YAML, the test and the triage row (grep, fixtures excluded). No script validates rule names downstream, so a new name breaks nothing.
- The stated limit is correct: `spider-findings-triage.md:164` names four rules, so the severity of the two new flags is unproven until that row is generalised.
- One wording point for the leaf: `manifest.site` is used today only as a full page URL (`extract-schema-values.ts:427`, agent read). The host must be parsed from it once, at the point the manifest is read.
