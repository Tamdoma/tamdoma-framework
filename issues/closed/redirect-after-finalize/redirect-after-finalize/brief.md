# Brief: redirect-after-finalize

## What

Port #760 item 1 from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) commit 61909e327 and replace item 2 per contracts pick 3:

- `after_phase: development-page-assembly-finalize` for redirect-continuity in `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md` and `ecommerce-website.md`; `technical-seo-fix` keeps its anchor.
- One hook test that composes every blueprint offering redirect-continuity through `.claude/hooks/infrastructure/phase-actor.ts` `parseAllSelectablePhases` and requires each baseline phase with route `page-assembly-finalize` to precede every redirect-continuity phase, with a fixture blueprint anchored early that the assertion rejects.

Observable outcome: the redirect phases classify the complete route set, finalize's status pages included.

## Why

#760: redirect proposal, review and emission read `pages_root` before finalize adds `404.astro` and the status pages, so the map was classified against an incomplete route set; on a fresh walk the rebuild crashed, and on a rerun after a rewind it passes silently on stale bindings (slots/contracts-rebuttal-D.md G5).

## Done-criteria

1. #760 Done when, as narrowed by contracts pick 3 (A's, replacing `must_follow`): in local-business, national-brand and ecommerce every redirect-continuity phase composes after `development-page-assembly-finalize`; technical-seo-fix keeps its `apply-approved-fixes` anchor and has no finalize phase; the order assertion passes all four and fails the early-anchored fixture. Proof: one case in `bun test --isolate ./.claude/hooks/tests/extension-verify-gates.test.ts`.
