# Brand raster basename aliases

Date: 2026-10-23

## Case

Brand-raster-webp review A N1 observed that a legacy `/images/texture.png` data value no longer matches a published `texture.webp` basename. The publisher's direct source-identity rewrite still resolves the canonical bundle or spec path correctly.

## Evidence

Leaf: `issues/open/brand-raster-webp/brand-raster-webp/review-A.md`, N1, reviewed head `cf900d0226e44847427204f15e38070d83fb60b6`. `rewriteDataFiles` in `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` matches the legacy alias against published basenames. Review A traced no real brand-lane producer of these aliases. The repair changes only declared-logo path matching and leaves this concern deferred.

## Learning

An extension change can invalidate a consumer's basename join even when canonical identities remain correct. Review the join and trace the producer. A legacy alias with no demonstrated producer does not justify adding compatibility behavior. This is a review judgment lesson, not a defect report.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "A Fix is wrong behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: tracing a real producer before blocking is check-issue's realistic-source rule; the basename-join review stays
