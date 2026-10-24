# Brief: citation-bot-check

## What

Add `checking your browser` to `BOT_CHECK_TOKENS` in `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, keeping case-insensitive fetched-title substring matching and the existing rejection order. Make the token lists in `build-pools.ts` the only copy of the title rule: step 7 of `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` stops listing tokens and classifying titles itself, and tells the worker to run the build and drop or replace every citation `POOLS_SOURCE_REJECTED` names, then rebuild.

## Why

Tamdoma/tamdoma-framework#310: four citation candidates behind an interstitial answered 2xx with the fetched title "Checking your browser - reCAPTCHA". No bot-check token matched, the build exited 0, and only the worker reading titles by eye kept them out of `citations.json`, where they would become outbound links to a captcha screen. The worker doc repeats the same incomplete token list, so the two copies drift together.

## Done-criteria

1. Through the real `build-pools.ts` CLI, an observations file holding a 2xx citation whose fetched title is `Checking Your Browser - reCAPTCHA` exits 1 with `POOLS_SOURCE_REJECTED` naming that URL with reason `bot-check:checking your browser`, and writes nothing; on the current build the same input exits 0 (red first).
2. Through the real `build-pools.ts` CLI, a 2xx citation whose fetched title is `Browser compatibility guide | reCAPTCHA` builds and is kept in the frozen `citations.json`.
3. The existing bot-check, error-page, status and empty-title rejections are unchanged.
4. Discovery step 7 in `search-pools-citations.md` no longer lists bot-check or error-page tokens or asks the worker to classify fetched titles; it keeps the probe and transport-failure instructions and names the `POOLS_SOURCE_REJECTED` halt with its drop-or-replace and rebuild recovery, matching finalize `build-pools-file.md` step 4.
