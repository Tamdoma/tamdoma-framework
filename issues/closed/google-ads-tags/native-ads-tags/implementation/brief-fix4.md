# Worker brief fix-4 — U1 runtime repair (F2 CLI scoping, F9 legacy source)

Worktree: /home/ivan/.akrogon/worktrees/framework/native-ads-tags-fix4 (filled at wave creation)
Creation commit: 5ac4d89dc02738b42798766eac50c9dda8e51ef0

## 1. Goal

Repair the apply runtime for review-B round-2 findings F2 and F9: the CLI must consume the same effective Google Ads record the import builder computes (blueprint scoping), and the legacy `ga4_import`/`none` methods must keep their pre-existing admission rule for `source`.

## 2. Acceptance criteria

1. `apply-gtm-api.ts` exports `scopeGoogleAdsByBlueprint(googleAds, blueprint)`: a `native_tags` record is returned unchanged when `path.basename(blueprint) === "advertising-landing-page"` and nulled otherwise (including null/undefined blueprint); `ga4_import`/`none` records and null pass through unchanged on every blueprint. The return is the identical object reference, never a copy — the operator record stays the Q4 reference.
2. The CLI `main()` gains an optional `--blueprint` string input (parseArgs strict), applies `scopeGoogleAdsByBlueprint` to the parsed record before `runApply`, and documents the input in the file header usage and the usage error.
3. F9: `ga4_import` and `none` restore `source: z.string().min(1)` exactly as before the native repair; `native_tags` keeps the nonblank regex. One test asserts the native rejection — it must stay green.
4. All 76 tests in `test/apply-gtm-api.test.ts` pass in one run, including the three round-2 reproductions. The locked native-switch retirement tests (which pass `--blueprint`-less `runApply` directly) stay green: `runApply` itself takes the already-scoped record; scoping lives only at the CLI boundary.
5. `bun run lint` exits 0.

## 3. Read-first list

- `scripts/apply-gtm-api.ts` — `googleAdsSchema`, `readGoogleAds`, `main()` (bottom), file header comment.
- `subroutines/apply/declined-import.md` Step 2b — the prose scoping rule the CLI must match exactly (read-only; another worker owns it).
- `test/apply-gtm-api.test.ts` — the locked reproductions at the end (legacy source, CLI spawn scoping, scopeGoogleAdsByBlueprint unit). Note the CLI spawn test strips `GOOGLE_OAUTH*` from the env so runs die at credentials after scoping: the website/empty-blueprint arms must NOT print ADS_IMPORT_MISMATCH, the landing arm must.
- review-B round-2 F2/F9 text in `/home/ivan/Work/infra/tamdoma/framework/issues/open/google-ads-tags/native-ads-tags/review-B.md` (read-only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly: `.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts`. No other file; tests are locked.

Guidance:

- `basename` from `node:path` on the blueprint string; null blueprint never matches. The prose rule says "match by basename so both `advertising-landing-page` and `landing-pages/advertising-landing-page` forms work" — note `basename("landing-pages/advertising-landing-page")` and `basename("landing-pages/blueprints/advertising-landing-page.md")` give `advertising-landing-page` and `advertising-landing-page.md` respectively; the locked unit test passes both `"advertising-landing-page"` and `"landing-pages/blueprints/advertising-landing-page.md"` as positive. Read the locked test first and implement to it: strip a trailing `.md` before the basename comparison or compare `basename(blueprint, ".md")` — the test is the contract.
- deps: `bun install --frozen-lockfile --backend=copyfile` before tests.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — reproductions are locked; a red or wrong test returns as a mismatch, never a test edit. Exception: none.
- Do not edit any file outside the owned path — another worker owns the prose; exception: a revised brief from A.
- Do not copy or re-serialize the operator record — scoping nulls the in-scope decision only, never substitutes a copy (review-B's Q4-reference constraint). Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Run commands unattended: no waiting on a human, no poll or sleep loops, slow commands once in the foreground with the timeout above the expected run time. Re-express harness denials inside the same grant, never around `.env` or secrets; unanswerable denials return as a mismatch with the denial text verbatim. Name no env file path on a command line.
- Restated: locked tests as the contract, parallel-worker path collisions, shared-stash corruption; the only exceptions are a revised brief from A and the WIP-commit replacement.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. F9 schema restoration (smallest), then `scopeGoogleAdsByBlueprint` + CLI input.
3. Run the test command in §7; iterate until green.
4. Run `bun run lint`.
5. Commit one commit with all work.

Advisory size: 1 file, under 20 turns.

## 7. Commands

```
bun test --isolate ./.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts
```

All 76 must pass in one run. Keep output through `akrogon run-check --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/google-ads-tags/native-ads-tags --name fix4-apply-tests -- <cmd>` and cite the printed `check fix4-apply-tests: <exit> <path>` line. Run no other suite.

## 8. Done-when, evidence and report

76/76 pass, lint clean, one commit holds all changes. End the report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing the run-check log path>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
