# Brief: pagespeed-doctor-setup

## What

Setup step S1 in `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` runs `bun run integration pagespeed doctor` beside `bun run integration seo-spider doctor`, and S4 holds until both pass. The `SKILL.md` setup command block and the preflight intent in `.claude/workspaces/seo/blueprints/technical-seo-audit.md` name the pagespeed doctor beside the seo-spider one. Observable: an audit with no `PAGESPEED_API_KEY` stops at setup with the doctor's credential step, before the crawl.

## Why

Setup runs only the Spider doctor, so a missing PageSpeed key is found at crawl step C3, after a full crawl (#788).

## Done-criteria

1. Setup S1 in `whole-skill-setup.md`, the `SKILL.md` setup command block and the blueprint preflight intent each hold the command `bun run integration pagespeed doctor`; removing it from S1 turns the check red (B F2). Proof: the owned setup-scope case in `bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts`, which gains reads of S1 and the blueprint (D G8).
2. S4 names both doctors as the ready condition. Proof: the reviewing seat reads S4 (no literal to assert) (D G8).
