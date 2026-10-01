# Brief 1: content-update library, fixture helper, C1 test

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-u1
Plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/plan.md (decisions D1-D9, D13; notes IN1, IN5)
Design: /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-content-fixes/design.md

## 1. Goal

Implement `scripts/content-update.ts` (plan D1-D7, D9), the shared `test/helpers/content-fixture.ts` setup helper (IN1), and `test/content-update.test.ts` proving done-criterion 1. This unit lands first; units 2-4 consume its exports.

## 2. Numbered acceptance criteria

1. `content-update.ts` exports exactly these with the design's signatures: `planContentFixes({siteUrl, entryMapPath, fixes})`, `applyContentFix(item, siteUrl)`, `publishRevision(collection, id, rev, siteUrl)`, `proveServedPage(url, expect{present, absent}, timeoutMs)`, `writeMenuItem(menu, itemId, oldValue, newValue, siteUrl)`, `writeSiteSetting(key, oldValue, newValue, siteUrl)`, `writeMediaAlt(mediaId, oldAlt, newAlt, siteUrl)`, `listSeoOverrides(siteUrl, entryMapPath)`, plus `requestLog` and `clearRequestLog()`. Results are `{status:"applied",...} | {status:"returned_for_review", reason:"conflict"|"locked"|"pending_draft"|"value_changed"}`.
2. Token comes only from `process.env.EMDASH_TOKEN` via `resolveSecret` at call time; errors pass through `redact`; the token never appears in logs, errors, or stdout.
3. Every REST call appends `{method, path, body}` to `requestLog` with the token redacted. PUT bodies are built by one helper returning `{data,_rev}` or `{seo,_rev}`; the string `overrideLock` appears nowhere in `scripts/`.
4. `bun test ./.claude/skills/dev-build-emdash/test/content-update.test.ts` passes against the local fixture (`startLocalEmDash` + `GET /_emdash/api/setup/dev-bypass?token=1`, real requests, no mocked HTTP or auth) and proves: plan records collection/entry/`_key` field path/`_rev`/old/new; `compare hasChanges:true` at plan time yields `pending_draft`; apply PUTs the recorded `_rev` with `X-EmDash-Request: 1`, publishes with the returned `_rev`, then `compare` shows `hasChanges:false`; SEO item writes with one PUT, shows on the served page with no `POST publish` in the log; stale `_rev` yields `conflict` with no further `GET`/`PUT` for that entry in the log; no logged body carries `overrideLock`; unmapped path stays `owner: code` and is never written; menu/setting writes return `returned_for_review` on old-value mismatch and succeed on match; `writeMediaAlt` round-trips; `listSeoOverrides` finds canonical-differing or noindexed entries.
5. Non-2xx REST failures throw a coded error carrying method, path, status, truncated body, token redacted.
6. `proveServedPage` polls the canonical URL only every 2 s until `timeoutMs`, records `cf-cache-status`/`age` per poll, passes only when every `present` string is found and every `absent` string is gone in one poll.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-content-fixes-u1/.claude/skills/dev-build-emdash/scripts/fill-local.ts` (PUT/`_rev`/publish envelope `{data:{item,_rev}}`, media round-trip; copy its fetch/auth/publish pattern)
- `.../test/fill-local.test.ts`, `.../test/import.test.ts` (fixture setup, dev-bypass, poll loop, `run()` helper)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/libraries/secret-env/index.ts` (`resolveSecret`, `redact`)

## 4. Change list and needed interfaces

- Must land first: none. This unit is the prerequisite for units 2-4.
- Owns: `.claude/skills/dev-build-emdash/scripts/content-update.ts`, `.claude/skills/dev-build-emdash/test/helpers/content-fixture.ts`, `.claude/skills/dev-build-emdash/test/content-update.test.ts`. Touch nothing else.
- Shared resource: none (own ports via `freePort`, own `TEST_EMDASH_U1_*` labels, `EMDASH_TOKEN` set/deleted around calls per IN5).
- Consumed output for later units: the section-2 exports; `setupContentFixture()` returning `{origin, token, entryMapPath, stop}` after copyFixture, write-profile, build-seed, fill-local, `startLocalEmDash`, dev-bypass fill; `PlannedContentFix`/`ContentFixResult` types matching IN2 (`owner`, `collection`, `entryId`, `rev`, `fieldPath`, `oldValue`, `newValue`, `dataPath`, `field`; receipt fields `revAfterPublish`, `updatedAtOrRevisionId`, `servedPageCheck`).
- EmDash REST (re-verify envelope on the fixture, fail coded on drift): `GET /_emdash/api/content/{c}/{id}`, `PUT` + `X-EmDash-Request: 1`, `GET .../compare`, `POST .../publish`, `PUT /_emdash/api/menus/{name}/items/{id}`, `GET` then `POST /_emdash/api/settings`, `PUT /_emdash/api/media/{id}`.
- Entry map records: `{route, data_file, collection, entry_id, blocks:[{key, section_id}]}`. Match `fixes[].dataPath` to `data_file`, `sectionId` to `section_id` for the block `_key`. Field `seo.title`/`seo.description` is an SEO item (one PUT, no publish); otherwise a `data` item (PUT then publish).

## 5. Do-not, reasons and exceptions

- Do not add a token parameter to any export; the L8-called signatures are frozen, and env injection keeps them exact. Exception: none.
- Do not write the CLIs, receipt verifier, flow/lock/proof tests, spine, docs, or package.json; other units own them, and overlap breaks cherry-picks. Exception: none.
- Do not mock HTTP or auth; the criterion requires real requests. Exception: none (no stub server in this unit).
- Do not construct `overrideLock` anywhere, including tests; the negative assertion inspects the log for a key the code can never emit. Exception: the test may build the key string without the literal if the absence grep needs it (lesson 2026-09-27).
- Do not hand-edit the entry map; it comes from the real in-test fill run. Exception: none.
- On any conflict between this brief and the live fixture or plan, return a mismatch with evidence instead of changing scope or an interface; only a revised brief from A authorizes that change.
- Restated: frozen signatures, no other unit's files, no mocks, no `overrideLock` literal in scripts, no hand-edited map, mismatch back to A on conflict.

## 6. Ordered steps

0. `bun install` in the worktree, then read the section-3 files. Advisory size: 3 files, under 14 turns.
1. Write `test/helpers/content-fixture.ts` (AC 4 setup): copy the `run()`/`pollOrigin` pattern from `fill-local.test.ts`; `write-profile` runs `bun install` in the scratch project itself.
2. Write `test/content-update.test.ts` first, red: one test per AC-4 bullet plus AC-5/AC-6 coverage through the library (AC 1-6).
3. Implement `scripts/content-update.ts` to green (AC 1-3, 5-6): shared authed-fetch helper, `buildPutBody`, plan/apply/publish/prove/menu/setting/media/seo-overrides, `requestLog` recorder.
4. Run the section-7 commands; paste results. Commit only the three owned paths.

## 7. Commands

```bash
bun test ./.claude/skills/dev-build-emdash/test/content-update.test.ts
export AKROGON_BASE=27827b928e2781cbdd8afd4a8c354464123a72a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only these; A runs the full suite. The C1 test takes minutes (boots `astro dev`, runs full fill).

## 8. Done-when, evidence and report

Done when AC 1-6 hold, the section-7 commands pass, and only the three owned paths are committed. Report the commit ID, paste command results with wall time, link each AC to its test, and fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
