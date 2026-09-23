# Client fonts, merged (A + B)

## Findings
- F17 Google-only is required in four places: `design-create-design-system/SKILL.md:283,288,402-404`, `subroutines/tokens/typography-scale.md:13-39,67-69`, mockup template and contracts (`design-create-mockup/kit/pattern-mockup-template.html:8-11`, `kit/contracts.md:44,54,84,115`). No input carries client fonts except `existing_brand_guidelines` (`SKILL.md:86,191`). (both)
- F18 overused-font is Pass-1 hard-fail (`impeccable-design-contract/rules/overused-font.md`), "absolute unless ... per-occurrence written exception" (`_principles/principles-design.md:21`), enforced by the audit agent (`test-audit-design-impeccable/SKILL.md:103-110`). A client on Inter blocks the phase until someone writes an `ignore-value` exception (`reference/hooks.md:65,74`). (both)
- F19 Font authority splits downstream: components read chosen-variant fonts and shared tokens (`design-create-components/subroutines/phases/whole-skill-default.md:137,141`), Astro reads only design-system fields, guesses Fontsource packages, installs fixed 400/500/700, falls back to a Google URL, and allows only `fontsource`/`link-tags` (`dev-build-astro/subroutines/phases/font-setup.md:21,49-90,119-131`). Per-variant fonts need explicit precedence through build. (B)
- F20 Build blocks external font `@import url()` and ships `font-src 'self'` (`dev-build-astro/libraries/tailwind-integration-reference.md:150-166`, `csp-security-guide.md:23,72,125`). The font check passes on any `@font-face` or a Google URL, so it does not prove the intended face rendered (`scripts/lib/architecture/css-checks.js:163-214`). (A, B)
- F21 Lens accepts .woff/.woff2/.ttf, not .otf, 10 MiB per file, whole-folder mirror (`integrations/lens/README.md:133,141`). Root-absolute references are rejected, scheme-qualified URLs are allowed (`:143`, `integrations/lens/shared.ts:773-788`). Corrects the motion-design carry "relative references only". (B)

## Research
- Primary, Adobe Fonts licensing and domains (helpx.adobe.com, read 2026-09-23): embed code only, no self-hosting of Adobe files, no domain allowlist. (both)
- Practitioner/primary, Mark Simonson Studio web licensing (marksimonson.com/licensing, read 2026-09-23): a web license covers one domain plus subdomains and forbids desktop-to-web conversion, so a production license may not cover the Lens host. (B)
- Practitioner, Hempenius and Pollard, web.dev font best practices (read 2026-09-23): check actual requests and rendering, not declarations. (B)
- Practitioner, Brad Frost, themeable design systems (read 2026-09-23): fixed brand attributes, flexible application. (B)

## T1 · Do the Google-only and overused-font rules apply to client fonts?
- A (recommended, both): no. Client fonts are client facts from any source. Google-only is removed everywhere (F17). overused-font stops blocking; client families are never flagged; for fonts we choose it is a hint in the planner's named-avoid list.
- B: exempt client fonts, keep the blocking ban for our picks. Hardcodes a family blacklist, conflicts with the lock.

## T2 · Who picks fonts when the client supplies none?
- A (recommended, both): each variant picks its own as part of its direction. Supplied families and roles stay fixed, unspecified roles are free. The chosen variant's fonts and loading carry through refine, components and build (F19), no token rebuild. No quota of different pairings.
- B: the design system picks one pair for all 3 variants (today).

## T3 · How do non-Google fonts reach Lens and the build?
- A (recommended, both): each font carries a short delivery note: family, faces used, source (local files, provider embed, Google, system) and license evidence. Local files when the license allows, provider embed when required. The same faces are used in Lens and the build. Build font setup and CSP accept these sources. Load only the weights and styles used.
- B: self-hosted files only. Hosted-only clients (Adobe) must buy separate files first.
- Pitfalls: never download hosted-kit files to self-host them. .otf must be converted only with license rights, since Lens rejects .otf. Lens host CSP is unverified.

## T4 · Font cannot be licensed or loaded (new, B)
- A (recommended, B): stop and name the missing input and its owner before variants are shown. No silent substitution. The E2E verifies the intended faces actually render in Lens and the build.
- B: allow a recorded temporary substitute for review. Layout, wrapping and motion may shift when the real font arrives, forcing re-review.
- Human-only prerequisite: web font files and license come from the client. Owner: operator, per job.

## Carried to e2e-proof
Rendered-font verification in Lens and the build (network/CSP evidence plus rendered-font inspection at desktop/mobile). Whether the synthetic clinic supplies a client font, and which delivery path it exercises, is decided there.

## Rebuttal resolution (slots/client-fonts-rebuttal-B.md)
- D1 accepted: the audit blocks an unwaived, unsanctioned overused-font finding. Its remedy is a workspace `impeccable-exceptions.md` waiver or a sanctions-register match (`test-audit-design-impeccable/SKILL.md:109-110`), not `hook-admin.mjs ignore-value`.
- D2 accepted: the prerequisite is conditional. The operator/client resolves missing commercial rights, account access or required assets only. Agents fetch permitted open packages and record source/license. System fonts need nothing. T4-B requires explicit approval of a substitute.
- D3 accepted: implementation verification adds focused Google, licensed-local, hosted-kit and system delivery fixtures beside the E2E. Delivery notes keep variable ranges and language coverage. The three designs are not forced onto particular families or delivery paths.
