# Review A: pagespeed-doctor-setup

Base `3c82a850ed8dd1f815fe4adeaa5166dc72356355` (main tip at implement), reviewed head `ffe51a90197d7eeead00a5c77ec314e2d65bf941` (test commit `bb11d5699` + product commit `ffe51a901`).

## Verdict: ready

## Done-criteria check

1. **S1, SKILL.md block, blueprint intent hold `bun run integration pagespeed doctor`** — verified in the diff: S1 carries both doctor commands, SKILL.md command block gained the line, `### seo-spider-preflight` gained the line. The owned test asserts the literal in all three surfaces, slicing S1 and the blueprint intent before asserting, so removing the command from S1 alone turns the check red. Green run: `check criterion-tests: 0` (`implementation/check-criterion-tests-1795273970735-2888901.log`); intended red shown at planning (`check criterion-tests-red: 1`, ...-1795273921277-2876988.log).
2. **S4 names both doctors** — read: "Do not proceed until both `bun run integration seo-spider doctor` and `bun run integration pagespeed doctor` pass and the target URL is known." Both named; ready condition matches the criterion.

## Diff vs plan and design

- Plan D1–D5 implemented as decided; S2 wording covers either failing doctor and the retry loop reaches both (D2). Frontmatter description and SKILL.md subroutines row updated, per the doc-claims lesson the plan cited.
- Design exclusions held: no `collect.ts`, no per-skill list, no doctor behaviour change (`integrations/pagespeed/` untouched).
- Scope clean: 4 files, +26/−6, matching the owned-path list exactly.
- No AREA.md in the diff; nothing to path-check.
- Doc claims describing the changed behavior verified live: kit `orchestration.md`/`quickref.md` say "doctor-first" generically — still true for two doctors, no stale claim left. `### Handoffs -> Preflight -> Crawl` says "Doctor passes all required checks" — accurate (all required checks now include pagespeed); changing it would be cosmetic.

## Checks

- `akrogon verify` receipt: `verify leaf ffe51a901...: green` (fresh-checkout run of the configured `cheap` check).
- No `Missing:` credentials, no grants, no paid/live operations — nothing to audit on count lines.
- No model-choice gates in the diff; the new assertions match literal commands that run as written (function check).

## Findings

None. No Fixes, no Nits, no operator actions.
