# 2026-09-13 astro-assembly-and-seo: removed input survives in kit contract docs

## Case

The leaf removed `spa_mode` as an input to `arch-create-analytics-config/prep/analyze-requirements` (derivation moved to `analytics/apply-config`). The subroutine doc was updated, but `kit/contracts.md:162` still listed `spa_mode` under the `analytics_requirements` input shape and `kit/quickref.md:60` still described `spa_mode: true` as triggering the `astro:page-load` listener. Review A recorded it as N3 (nit); the implementation report had already flagged contracts.md as a known limitation.

## Evidence

`analyze-requirements.md` Step 3 no longer reads `analytics_requirements.spa_mode`; `kit/contracts.md` and `kit/quickref.md` kept the input documented through head `71fe71aa9`.

## Learning

When a change removes or repurposes an input key, grep the whole skill — `kit/contracts.md`, `kit/quickref.md`, and sibling subroutines that consume the key — not only the subroutine being edited. Contract docs are the surface consumers read; a key removed in one doc but documented in another is a live false contract.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Start from the changed behavior" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: check-issue opens one doc page for the changed behavior; the kit docs it does not open stay
