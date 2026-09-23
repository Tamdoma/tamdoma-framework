# Client fonts — independent B round

Read 2026-09-23. Slot A was not read. This round settles font authority, creative choice and delivery. Exploration-freedom and motion-design remain locked. Paths below are repository-relative. Recommendations are proposals, not operator answers.

## T1 · Do Google-only and overused-font bans apply to client fonts?

**Findings.** Client fonts are fixed facts (`forks/exploration-freedom.md:23`, relative to this chart), and the operator forbids hardcoded design (`INTAKE.md:22`). Current instructions contradict that: `.claude/skills/design-create-design-system/SKILL.md:283` requires Google Fonts, and `subroutines/tokens/typography-scale.md:19` permits only a narrowly named tooling exception. The impeccable rule explicitly blocks phase progression for listed families (`.claude/skills/_shared/libraries/impeccable-design-contract/rules/overused-font.md:4,11,16`). Its live enforcer is the agent audit procedure, which loads pass-1 rules and halts on unwaived blocking findings (`.claude/skills/test-audit-design-impeccable/SKILL.md:103–110`). The regex at that skill's `test/run-fixtures.ts:125` is a fixture implementation, not evidence of a production font detector.

**Research: operator**, intake and locked Q2 above. **Practitioner**, [Brad Frost, Creating Themeable Design Systems](https://bradfrost.com/blog/post/creating-themeable-design-systems/), read 2026-09-23: his multi-brand implementation separates brand attributes from their application and preserves aesthetic flexibility. This supports preserving supplied identity without imposing a universal family blacklist.

- **O1 (recommended):** Client typography overrides provider restrictions and taste warnings. Remove Google-only selection requirements. Make overused-font guidance advisory, excluding supplied brand choices from criticism solely for their family name. Keep the locked planner's short avoid guidance contextual, not a permanent forbidden-font catalogue. This follows both operator locks without requiring a waiver for ordinary client input.
- **O2:** Automatically exempt client fonts, retain a blocking blacklist for agent-selected fonts. Smaller policy change, but still constrains creativity through hardcoded family names and needs an explicit reconciliation with the operator correction.

**Pitfalls.** Updating just the design-system skill leaves the subroutine, template and audit contradicting it. A font file supplied by the client is evidence of intended identity, not automatically evidence of web redistribution rights. Family availability and legibility remain functional checks.

## T2 · Who chooses fonts when the client supplies none?

**Findings.** The lock fixes *client* fonts, not invented substitutes (`forks/exploration-freedom.md:23–24`). Today's mockup consumes one shared font set (`.claude/skills/design-create-mockup/kit/pattern-mockup-template.html:66–69`). Downstream there are competing authorities: components read chosen-variant fonts and shared-token fonts (`.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md:137,141`), while Astro reads only design-system font fields (`.claude/skills/dev-build-astro/subroutines/phases/font-setup.md:58–63`). Per-variant choice therefore needs explicit precedence through build.

**Research: operator**, no-hardcoding lock and Q2/Q3 above. **Practitioner**, Frost's article above supports flexible visual application, but does not prescribe independent font selection for three proposals. That recommendation is a synthesis of the operator's exploration goal, not a claim about his process.

- **O1 (recommended):** Each variant chooses unspecified typography as part of its direction. Preserve supplied families and any supplied role assignments. The selected variant's actual font choices and loading instructions carry through refinement, components and build, with no post-selection token rebuild. This keeps the available design freedom where the operator put it.
- **O2:** Design system chooses unspecified fonts once, variants vary hierarchy and scale. Less delivery variation, but unnecessarily narrows exploration before a direction exists.

**Pitfalls.** Do not require three different font pairings or a serif/sans/display trio. Distinct typography can use the same family. A supplied heading font does not imply a supplied body font. Keep unspecified roles free, and avoid an unused mandatory mono font. Downstream must not overwrite a selected font with an earlier shared default.

## T3 · How do non-Google fonts reach Lens and the built site?

**Findings.** Mockup loading is Google-specific (`.claude/skills/design-create-mockup/kit/pattern-mockup-template.html:8–11`, `kit/contracts.md:44,54`). Astro guesses package names from families, installs fixed weights, then falls back to a Google URL (`.claude/skills/dev-build-astro/subroutines/phases/font-setup.md:49–90,119–131`). This cannot represent arbitrary licensed assets or hosted kits. Its delivery enum allows only `fontsource`/`link-tags` (`:21`). CSP examples allow self-hosted fonts or Google origins (`.claude/skills/dev-build-astro/libraries/csp-security-guide.md:125,159–161`).

Lens accepts `.woff`, `.woff2`, `.ttf`, but not `.otf`, with 10 MiB/file and complete-directory mirroring (`integrations/lens/README.md:133,141`). **The carry's “relative references only” is too broad:** scheme-qualified external URLs are allowed by `:143`. The HTML validator rejects single-slash root-absolute references (`integrations/lens/shared.ts:773–788`). Local CSS font URLs must still resolve beneath the served prefix. Upload acceptance does not prove browser loading or hosting permission.

**Research: practitioner**, [Katie Hempenius and Barry Pollard, web.dev font best practices](https://web.dev/articles/font-best-practices), read 2026-09-23: font delivery affects rendering and layout shifts, third-party connections add work, and declarations alone do not cause downloads. **Primary docs / better-than-training**, [Fontsource](https://fontsource.org/docs/getting-started/introduction), read 2026-09-23: its packages contain open-source fonts, including some outside Google, and support version locking. It is not a resolver for every commercial family.

**Primary docs / better-than-training**, Adobe pages read 2026-09-23:

- [Web licensing](https://helpx.adobe.com/fonts/web/font-licensing/webfont-licensing.html): Adobe hosting requires its embed code and the client's subscription. Local hosting requires a separate foundry/reseller license.
- [Domains](https://helpx.adobe.com/fonts/web/web-design-and-development/domains.html): Adobe web projects do **not** require a domain allowlist and can serve multiple sites. Do not invent a Lens-domain registration prerequisite for Adobe.
- [Adding fonts](https://helpx.adobe.com/fonts/web/introduction/add-fonts-website.html) and [CSP](https://helpx.adobe.com/fonts/web/web-design-and-development/content-security-policy.html): embed instructions and service requests determine delivery requirements. The CSP guide includes requirements beyond `font-src`. Verify the actual embed and response policy rather than copying a Google-only example or weakening every site's CSP.

- **O1 (recommended):** Carry a small explicit delivery description with each supplied or selected font: family, used faces/weights/styles or variable ranges, source files or provider embed, and applicable license/source evidence. Use local assets when permitted, the provider embed when required, and no fetch for system fonts. Reuse the same actual faces in Lens and production. This covers real client inputs without inventing a font platform.
- **O2:** Support self-hosted web assets only. Simpler delivery, but hosted-only clients must obtain separate rights/files before their fonts can appear. This excludes ordinary Adobe inputs unless the operator accepts that limit.

**Pitfalls.** Never download hosted-kit binaries and upload them to Lens merely to simplify CSP. Do not convert a supplied OTF automatically. Include shared font assets in the complete Lens upload set so later mirroring does not prune them. Load used weights, styles and language coverage instead of the current fixed 400/500/700 and Latin assumptions. Lens host response CSP remains unverified here. An HTML meta policy cannot relax a restrictive response header.

## T4 · What happens when the requested font cannot be licensed or loaded for review, and what proves it works?

**Findings.** The current build check accepts any `@font-face` in `_astro` CSS, or an HTML Google URL, without proving the intended font rendered (`.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js:163–214`). A legitimate non-Google hosted stylesheet can fail this check. A Google preconnect can satisfy its URL regex. The round needs a missing-input policy and functional proof, not merely a broader URL whitelist.

**Research: practitioner / primary licensing source**, [Mark Simonson Studio, Web Licensing](https://www.marksimonson.com/licensing/), read 2026-09-23: its web license covers one domain plus subdomains, supplies WOFF/WOFF2, prohibits desktop-to-web conversion and subsetting, and offers trial arrangements for pitches. A production-domain license therefore cannot simply be assumed to cover a separate Lens host. This differs from Adobe's domain policy above. **Practitioner**, Hempenius/Pollard above: inspect actual requests and rendering, not declarations alone.

- **O1 (recommended):** Before presenting a font-dependent variant, resolve missing web files, rights or hosted access with the operator/client. Report the specific missing input and owner. Do not silently substitute. In the existing E2E run, verify intended faces render on all three published Lens variants and survive into the selected build, using network/CSP evidence and browser rendered-font inspection on representative text at desktop/mobile. Check missing-font readability separately from intended-font fidelity.
- **O2:** Allow an explicitly approved temporary substitute for review, visibly recorded as provisional. Adds re-review because font metrics can change wrapping, layout and motion when the real font arrives.

**Pitfalls.** A declared CSS family, successful upload, screenshot alone or `document.fonts.ready` alone cannot establish that the desired glyphs used the desired face. Include used italic/bold faces and real content characters. Do not make the E2E select prescribed aesthetic families merely to exercise delivery branches. Use focused functional fixtures for Google, licensed-local, hosted-kit and system delivery, while the actual three designs remain creatively free.

**Challenge check.** One shared font choice is cheaper to implement, and self-hosting often removes network dependencies. Those advantages do not override fixed client identity or a hosted-only license. No recommendation relies solely on model knowledge. The Google FAQ URL redirected to an unreadable page during research, so it supplies no licensing claim here. No hosted Lens page was exercised and no license for a specific client was supplied.
