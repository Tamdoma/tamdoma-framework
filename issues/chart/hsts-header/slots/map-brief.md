# Opening map brief: hsts-header

You are a charting consultant (slot letter in your prompt). Map this chart independently. Other seats map the same input blind; you see none of their work.

## Input

- Intake (operator words and GitHub report #329, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/hsts-header/INTAKE.md
- Destination: a framework-built static site serves `Strict-Transport-Security` from its generated `_headers`, so the framework's own technical SEO audit no longer rates every URL as an HSTS error.
- Live surfaces to inspect (registered root /home/ivan/Work/infra/tamdoma/framework, branch main):
  - .claude/skills/_shared/libraries/csp/scripts/write-policy.ts (`BASELINE_HEADERS`, `mergeSecurityHeaders`, `renderHeaders`)
  - .claude/skills/dev-build-emdash/scripts/write-profile.ts (emdash consumer of `mergeSecurityHeaders`) and .claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts
  - .claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts (HEADERS_STALE check)
  - .claude/skills/dev-build-astro/subroutines/phases/setup.md (pre-build CSP policy paragraph) and .claude/skills/dev-build-astro/libraries/csp-security-guide.md
  - .claude/skills/dev-cf-workers-deploy/kit/media-worker.mjs, media-range.mjs and deploy-core.ts (`run_worker_first` media routes)
  - .claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md and security-audit.md; integrations/seo-spider/shared.ts
  - tests that pin header output: .claude/hooks/tests/csp-compiler.test.ts, csp-spine.test.ts, csp-headers-freshness.test.ts, .claude/skills/dev-build-astro/test/emdash-kit/*, .claude/skills/dev-build-emdash/test/write-profile.test.ts, .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
- Locks: none yet. The session runs on autopilot; the door (A) answers rounds itself from evidence.

## Task

Write a proportional territory map: the material forks (each as a question with options), the questions an experienced practitioner would ask, and pitfalls over the work's lifetime, saying for each option what it could break or invite later, not only now. Ground each claim in an inspected file (path, function name) or an outside source with URL and date read; mark the tier (operator, practitioner, better-than-training, model-knowledge with the searches that found nothing stronger). Say which work you would rule off route and why, how you would split it into leaves, and any external operation a leaf would need proven. Keep it compact.

## Reading rule

Read process text by named section for this step: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once this session. A section not yet read, content changed since you read it, and content lost to compaction stay readable; full source files are allowed when the source is the subject of the work (the surfaces above are). Name sections, never line ranges.

## Return

Write your map to exactly this path and nothing else in the repo:

- slot B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hsts-header/slots/map-B.md
- slot C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hsts-header/slots/map-C.md

Do not edit any other file.
