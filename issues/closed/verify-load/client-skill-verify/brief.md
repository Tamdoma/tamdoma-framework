# Brief: client-skill-verify

## What

Skill text that a run follows names no framework self-test command. Removed lines, at 08e322db25:
- `.claude/skills/write-satellite-content/SKILL.md` `## Verification`: the lines running `content-weaver-contract.test.ts`, `skills:scan --json`, `hooks:typecheck`, `framework:verify` (about lines 151-159). The gates step stays.
- `.claude/skills/design-bootstrap-image-slots/kit/quickref.md:48-51` (`test:sb-bootstrap-image-slots`, `skills:scan`, `hooks:typecheck`, `framework:verify`). (A,E)
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md:83-87` (bare `bun test .claude/...`, `skills:scan --json`, `hooks:typecheck`, `hooks:verify`, `framework:verify`).
- The checklist items `bun run test:cast-satellite-status-report` (`cast-satellite-status-report/SKILL.md:107`), `bun run test:cast-draft-changelog` (`cast-draft-changelog/SKILL.md:117`), `bun run test:audit-satellite-network` (`test-audit-satellite-network/SKILL.md:136` and `kit/quickref.md:54`), and `bun test ./.claude/skills/arch-define-entity/test` (`arch-define-entity/kit/quickref.md:32`). (A,E)

Text already scoped to "the framework repository" (`meta-create-skill/SKILL.md:154`, `test-audit-technical-seo/SKILL.md:455`) stays.

## Why

#633: `write-satellite-content` makes a client content run execute the whole framework suite (17 parallel lanes). On a 22 GB machine it fails every run, the failure becomes log residue, and the residue hook blocks content-finalize. A skill's own `test:*` script and its test files judge framework source, not the run's output, and a capture consumer will not hold the test files (`blind-capture-consumer`). Framework defects are still caught by merge verify on every framework commit.

## Done-criteria

1. No `SKILL.md`, `kit/` or `references/` file under `.claude/skills/` tells a run to execute `framework:verify`, `hooks:typecheck`, `hooks:verify`, `skills:scan`, a `test:*` script or a test file, except text scoped to the framework repository; `write-satellite-content` verification still ends with its `run-verification-gates.ts` step. Proof: the leaf report's grep at its head (`bun run test:|bun test |hooks:typecheck|hooks:verify|framework:verify|skills:scan` over those files) lists only the two framework-scoped lines; the reviewing seat reads the changed sections; `bun run skills:scan --json` passes. (A,E)
