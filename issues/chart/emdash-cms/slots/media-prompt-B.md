Charting round, fork media, slot B. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md (operator text verbatim) and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/media.md (Question, carries, findings)
- Taken sections of /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/runtime-shape.md (including the attach-point revision), deploy-runtime.md, content-model.md, content-authority.md, verification.md, editor-access.md, seo-surfaces.md
- Operator field reports: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-extension-pitfalls.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-big-picture-pitfalls.md
- Framework: how the static build handles images today (.claude/skills/dev-build-astro subroutines/phases/media-asset-integration.md, image-prop-wiring.md, kit image components, astro config image service, any srcset/responsive or format rules, and verification gates touching images)
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo (media, image component, Cloudflare Images binding, R2 storage, transforms, cache headers for media, site transfer media limits)

Locks, recorded 2026-09-29:
- Live pages with EmDash's Cloudflare cache, one Worker, D1 and R2. Operator: "we need the optimum for users right away" and "this needs to be fast and performant".
- Conversion: one seed with $media images, loaded locally by dev-bypass, compared page by page against the static site (image file and alt must match), then site export / site import (50 MiB cap) behind a temporary Access gate.
- Hero and footer are fixed layout; hero fields and block image fields are client-editable. Block image fields have no alt input (GH #2943).
- Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. Which images move into EmDash media (R2) and which stay as build assets in the Worker's static assets? Consider logo, favicon, icons, decorative design images, hero images, block images.
2. How are CMS images served fast: Cloudflare Images transforms (free-tier limits and billing), EmDash's image component, pre-generated sizes at conversion, or originals; and media cache headers (#3159 max-age=0)? Compare to what the static build ships today (formats, srcset, dimensions).
3. How does a site whose images exceed the 50 MiB import cap move its media?

Deliver at most 3 options per question with a recommendation, pitfalls with file:line or doc evidence, and external operations named. Plain language, under 700 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/media-B.md, then print "media-B finished".
