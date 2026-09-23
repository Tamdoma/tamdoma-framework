# Client fonts

## Question
T1 · When the client supplies fonts, do the Google-only rule and the blocking overused-font rule still apply to them?
T2 · When the client supplies no fonts, who chooses typography: the design system once for all variants, or each variant?
T3 · How do non-Google client fonts reach the mockups (served through Lens) and the built site?
T4 · What happens when a font cannot be licensed or loaded, and what proves fonts work?

### Carries
- Lock (INTAKE, operator 2026-09-23): no hardcoded design; libraries and instructions stay loose.
- exploration-freedom Q2-A: client fonts are fixed facts before variants; variants decide type scale.
- exploration-freedom Q3-A: named-avoid list drawn from impeccable rules.
- motion-design M2 addition: every variant is served to the client through Lens (`integrations/lens/README.md:141` allowed extensions include .woff .woff2 .ttf; root-absolute references rejected, scheme-qualified allowed per F21).

## Findings
Full round: slots/client-fonts-A.md, slots/client-fonts-B.md, slots/client-fonts-merged.md (F17-F21 and rebuttal resolution), slots/client-fonts-rebuttal-B.md.
- T4 added by B.
- Research: Adobe Fonts licensing and domains (helpx.adobe.com, read 2026-09-23): embed only, no self-hosting, no domain allowlist. Mark Simonson web licensing (read 2026-09-23): one domain per license, so the Lens host may not be covered.

## Taken
Operator 2026-09-23: "1a | 2a | 3a | 4a"

- T1-A: client fonts are client facts from any source. Google-only removed everywhere (F17). overused-font stops blocking. Client families are never flagged. For fonts we choose it is a hint in the planner's named-avoid list. Foreclosed: blocking ban for our picks (B).
- T2-A: with no client fonts, each variant chooses its own as part of its direction. Supplied families and roles stay fixed, unspecified roles are free. The chosen variant's fonts and loading carry through refine, components and build (F19), no token rebuild, no pairing quota. Foreclosed: one design-system pair for all variants (B).
- T3-A: each font carries a delivery note: family, faces used (with variable ranges and language coverage), source (local files, provider embed, Google, system) and license evidence. Local files when the license allows, provider embed when required, same faces in Lens and build. Build font setup, font check and CSP accept these sources. Verification adds focused Google, licensed-local, hosted-kit and system fixtures. Foreclosed: self-hosted only (B).
- T4-A: a missing font license, account access or asset stops the run before variants are shown, naming the missing input and owner. No silent substitution. Open packages and system fonts need no prerequisite. Human-only prerequisite, conditional: the operator/client supplies commercial web rights, kit access or files when a job needs them. Foreclosed: approved stand-in (B).
