# Intake: citation-bot-check

## Scope

arch-discover-providers build-pools bot-check tokens and the matching worker instructions.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#310
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#310

# Citation probe accepts reCAPTCHA "Checking your browser" pages as valid citations (bot-check token list misses that title)

Source: Tamdoma/tamdoma-framework#310
URL: https://github.com/Tamdoma/tamdoma-framework/issues/310

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

During network-research (blueprint seo/satellite-network-v2, skill arch-discover-providers) for network `sun-aesthetic-2026-q4`, four citation candidates were probed with `bun scripts/probe-source.ts --url <url>` and returned HTTP 2xx with a fetched title of "Checking your browser - reCAPTCHA". `build-pools.ts` accepted them and exited 0, so they would have been frozen into `citations.json` as real sources. The worker noticed and dropped them from `pool-observations.json` by hand, then rebuilt.

## Location

`.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`BOT_CHECK_TOKENS`, `citationRejection`, ~line 147-164) and the matching token list in `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` step 7. Linux, Claude Code 2.1.303, framework release 2b0ad8e45.

## Reproduction

1. Probe a citation URL served behind a reCAPTCHA interstitial whose page title is "Checking your browser - reCAPTCHA" and returns 2xx.
2. Record it in `pool-observations.json` citations with that probe output.
3. Run `bun scripts/build-pools.ts --network-config <path> --output-dir <00-network> --observations <path>`.
4. Build exits 0 and writes the citation. Seen 4 times in one run.

## Expected behavior

The build rejects the candidate with `POOLS_SOURCE_REJECTED` (`bot-check:<token>`), the same as for "just a moment" or "attention required" pages.

## Urgency

Bot-check pages can be frozen into `citations.json` and later used as outbound sources on published satellite pages, linking readers to a captcha screen. Catching it depends on the worker reading probe titles by eye. Workaround: the worker drops such candidates manually before the final build.

## Suspected cause

`BOT_CHECK_TOKENS` is `['attention required', 'just a moment', 'verify you are human']`. "checking your browser" (reCAPTCHA and some other interstitials) is not in the list, and `citationRejection` only matches title substrings, so a 2xx bot page with this title passes every check. The skill doc in `search-pools-citations.md` step 7 lists the same tokens, so the worker instructions do not cover it either.
Whose view: agent, from the worker's log and the code.
Files read: `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, `.claude/skills/arch-discover-providers/scripts/probe-source.ts`, `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`, `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`, run log `.spec/workspaces/seo/logs/architecture/arch-discover-providers/2026-10-19-sun-aesthetic-2026-q4-network-research-rerun.md` (line 51). These are installed copies in the consumer repo, not the destination source.
Not inspected: the four exact URLs (the worker dropped them and did not record them), whether other interstitial titles are also missed.
Related reports: Tamdoma/tamdoma-framework#184 (dilutor liveness never probes URLs, different check, closed). Searched Tamdoma/tamdoma-framework, all states, limit 10, queries "bot-check probe", "BOT_CHECK_TOKENS", "Checking your browser", "probe-source citation", plus my reports since 2026-10-17.

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

Shared opening map (A,B) confirmed the cause at `build-pools.ts` `BOT_CHECK_TOKENS`/`citationRejection` and the duplicate list in discovery `search-pools-citations.md` step 7. Settled detail in [forks/bot-check-rule.md](forks/bot-check-rule.md).
