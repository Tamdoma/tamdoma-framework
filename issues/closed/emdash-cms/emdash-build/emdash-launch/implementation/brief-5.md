# Brief U5: first-boot verifier, acceptance runner, label check

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u5` (all paths below are relative to it).

## 1. Goal

Implement the six first-boot checks plus the admin acceptance runner and branding label check. Plan D8; criterion C5 (the acceptance runner itself is proven live in C8; this unit proves the verifier by test and the runner by typecheck plus a local smoke).

## 2. Numbered acceptance criteria

1. `verify-first-boot.ts` exports `verifyFirstBoot(input)` returning `{ok, findings: Array<{check, code}>}` with one named code per failing check: `FIRST_BOOT_CACHE_HEADERS`, `FIRST_BOOT_LENS_WIDGET`, `FIRST_BOOT_SITE_URL_SET`, `FIRST_BOOT_IMAGE_HEADERS`, `FIRST_BOOT_COLLECTION_DRIFT`, `FIRST_BOOT_SIGNED_IN_LEAK`, `FIRST_BOOT_DRAFT_VISIBLE`, `FIRST_BOOT_PUBLISH_SLOW`, `SITEMAP_STALE`, `FIRST_BOOT_FIELD_ROUNDTRIP`, `FIRST_BOOT_CRON_MISSING`. A complete recording passes.
2. Check semantics: (1) every id in `src/emdash/entry-ids.json` resolves on the site and the import receipt is verified; (2) cold crawl via the `crawl-compare.ts` CLI (`--project <p> --base-url <url>`; exit 0 passes); (3) public pages send `cache-control: no-cache`, repeat fetch goes MISS then HIT, no visible `Cache-Tag`; (4) warm entry page + listings, draft invisible anonymously, publish refreshes via L9 `applyContentFix`/`publishRevision`/`proveServedPage`, warm `/sitemap.xml` refreshes after publish, noindex write, and delete; (5) field fixtures round-trip; (6) admin sign-in via `openAdminSession` plus `tailText` containing a `scheduled` event.
3. `run-acceptance.ts` exports `runAcceptance({siteUrl, evidenceDir})`: block edit, add-or-reorder, image change, hidden draft, publish with warm-page refresh, revert of every change, menu-item and site-setting edits through L9 `writeMenuItem`/`writeSiteSetting` each followed by `proveServedPage` on a HIT page; creates no Editor; writes `acceptance.json`.
4. `acceptance-labels.playwright.ts` exports `checkAdminLabels({siteUrl, evidenceDir})`: signs in via `openAdminSession`, asserts working-language labels in the dropdown, selected value, and list views, screenshots, trace on, signs out at the end.
5. `first-boot.test.ts` is green using injected `fetch`/`spawn` stubs plus a `Bun.serve` local server for the header/cache cases; `run-acceptance.ts` passes typecheck and a one-off smoke against a scratch local EmDash (pasted output); both scripts read `EMDASH_TOKEN` only via `secret-env`.

## 3. Read-first list

- This brief (contract; D8 copied into sections 2 and 4).
- `.claude/skills/dev-build-emdash/scripts/content-update.ts` (L9 function signatures; note `EMDASH_TOKEN` is read via `resolveSecret`), `test/served-page-proof.test.ts:16` (`Bun.serve` pattern to copy), `scripts/crawl-compare.ts` usage header (CLI-only: `--project`, `--base-url`, `--resolve`; exit 0 passes).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`probeReviewWidget(url, "absent")`), `test/e2e.spec.ts` (working-language label constants as expected-value source), U3's `scripts/admin-session.ts` (`openAdminSession`, landed before this wave).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-first-boot.ts` (new), `scripts/run-acceptance.ts` (new), `scripts/acceptance-labels.playwright.ts` (new), `test/first-boot.test.ts` (new).
Lands first: U3 (`openAdminSession`). Consumed outputs: U3's `admin-session.ts` module. Shared test resources: none (per-test servers on `freePort()` from `test/helpers`).

Binding interface:
- `verifyFirstBoot(input: {siteUrl: string; projectRoot: string; tailText: string; fetchImpl?: typeof fetch; spawnImpl?: (argv: string[]) => {exitCode: number; out: string}}): Promise<{ok: boolean; findings: Array<{check: string; code: string; detail: string}>}>`. Check 2 spawns `[process.execPath, <crawl-compare path>, "--project", projectRoot, "--base-url", siteUrl]`. Check 4 sets `process.env.EMDASH_TOKEN` only if the caller did not (never overwrite; restore afterwards when set here). Signed-in fetch uses `openAdminSession(siteUrl, {clientEnvPath})` with `clientEnvPath` from a new optional input field.
- `runAcceptance(input: {siteUrl: string; evidenceDir: string}): Promise<{evidencePath: string}>`; image change = `POST /_emdash/api/media` then entry `PUT`; every mutation is reverted before return, including menu/setting edits.
- `checkAdminLabels(input: {siteUrl: string; evidenceDir: string; clientEnvPath: string}): Promise<{evidencePath: string}>`.
- Local `CodedError` per script (pattern from `scripts/import.ts`); finding codes are the AC 1 names verbatim.

## 5. Do-not, reasons and exceptions

- Do not restate verifier rules in other files; the three scripts own their rules and other units call them. No exception.
- Do not create an Editor user anywhere in these scripts (the throwaway Editor was moved to client-acceptance by lock). No exception.
- Do not mock auth in tests: stub HTTP responses, but the signed-in path goes through the real `openAdminSession` import (inject its client env path, not its behavior). Exception: none; if the import blocks the suite, return a mismatch.
- Do not change scope or an interface on a conflict; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing the change.
- Reasons restated: restated rules drift; an Editor would void the locked acceptance shape; mocked auth voids the proof. Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Implement `verify-first-boot.ts` check by check with `first-boot.test.ts` cases derived first, red then green (AC 1, 2, 5).
2. Implement `run-acceptance.ts` (AC 3); typecheck; one-off smoke on a scratch local target, paste output, delete scratch.
3. Implement `acceptance-labels.playwright.ts` (AC 4); typecheck (browser proof is the live run).
4. Run section 7 command; commit only owned paths with message `emdash-launch U5: first-boot verifier and acceptance`; return the commit id.

Advisory size: about 4 files, under 28 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-5 hold with a pasted green `first-boot.test.ts` run, pasted typecheck + acceptance smoke output, the section 7 output, and the commit id. The report links C5 to the test file and states the live-run remainder for the runner and label check.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
