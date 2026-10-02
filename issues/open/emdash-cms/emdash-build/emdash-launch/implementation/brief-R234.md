# Brief R234: first-boot verifier rework — checks 3, 4, 5, sitemap, required credentials (A-F2/F3/F4/F5, B-F4/F5/F6/F8-code/F9)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur234` (all paths below are relative to it).

## 1. Goal

Make first boot honest and rerunnable: fix check-4 revision handling, seed real
field fixtures, cold-start the cache check, probe real media, prove warm-sitemap
refresh, and require the client credentials path.

## 2. Numbered acceptance criteria

1. Check 4 preserves every returned revision (use the publish call's returned rev
   for the next write, never a pre-publish rev), requires a successful revert
   result (`applyContentFix` must return applied, not `returned_for_review`),
   restores original SEO + content, and proves the restored served state (marker
   absent, original text present) before passing.
2. Check 5 seeds its own fixtures: create one temp entry carrying true/false,
   omitted date, Unicode (`č`), multi-line, table, nested list, and link values;
   verify each round-trips through write + served read; delete the entry after.
   The hardcoded homepage-string assertions are gone.
3. Check-3 cache cold-starts: publish the current home revision (no content
   change) to purge, then assert MISS followed by HIT on two reads. No HOME
   mutation when the site has no home entry (fail `FIRST_BOOT_PUBLISH_SLOW`
   with a clear detail instead of crashing).
4. Check-3 image lists `/_emdash/api/media` (authed) and asserts the FIRST file's
   headers (`public` + `max-age=3600`, no `stale-while-revalidate`); fail
   `FIRST_BOOT_MEDIA_EMPTY` when the list is empty. The `/images/brand/logo.svg`
   probe is gone.
5. Warm sitemap: after temp publish, establish the temp slug IS in a warm
   sitemap fetch; after delete, fail `SITEMAP_STALE` when it remains. Homepage
   noindex membership is asserted (remove the `home.route !== "/"` skip). An
   unchanged-200 sitemap after publish/noindex/delete fails (new stubbed case).
6. The first-boot CLI requires `--client-env` (USAGE exit 2 when missing); the
   module keeps the optional input for tests. `first-boot.test.ts` covers AC 1-5
   with stubbed fetch/spawn (including: stale-rev revert rejected; fixtures
   round-trip + cleanup delete called; MISS/HIT after purge; media headers;
   sitemap presence-then-absence; unchanged-200 fails). Existing cases stay green
   (update only where the new behavior intentionally differs).

## 3. Read-first list

- This brief; `scripts/verify-first-boot.ts` (checkFour ~445-630, checkFive
  ~632-670, checkThreeCache ~300, checkThreeImage ~355, CLI/tail); review-B F4
  (stale `_rev` root cause: publish increments version, revert must use the
  returned rev), F5, F9; `scripts/content-update.ts` (`applyContentFix` return
  union incl. `returned_for_review`, `publishRevision`, `proveServedPage`);
  installed EmDash revision behavior for `_rev` conflicts (inspect
  `node_modules/emdash`, do not guess); `ponytail.md` in implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-first-boot.ts` (checks 3/4/5, sitemap, CLI flag),
`test/first-boot.test.ts` (new/updated cases).
Lands first: none (R1's doc line for `--client-env` is docs-only; no code conflict).
No shared resources. Do not touch other scripts, tests, or check 1/2/6 semantics.

Binding facts: `applyContentFix` returns `{status: "applied" | "returned_for_review",
...}` — require `"applied"`. `publishRevision(collection, id, rev, siteUrl)`
returns `{rev}` — thread it. Media list: `GET /_emdash/api/admin/...`? No —
media list is `GET /_emdash/api/media` (limit 5), file at the returned
`/_emdash/api/media/file/...` URL (U6 verified these shapes; re-verify in
`node_modules/emdash` if unsure). Temp marker format stays `FIRSTBOOT-<millis>`;
draft markers `FIRSTBOOT-DRAFT-<millis>`; always delete temp entries (best effort,
never masking the original finding). `EMDASH_TOKEN` handling unchanged
(process env first, client file fallback, restore after).

## 5. Do-not, reasons and exceptions

- Do not leave markers, fixtures, temp entries, or noindex state behind on any
  path (success or failure); best-effort cleanup never masks the original
  finding. No exception.
- Do not assert on hardcoded site content (the defect being fixed). No exception.
- Do not change checks 1/2/6 semantics or finding codes outside AC 1-6. No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: leftover mutations break reruns and pollute client sites;
  hardcoded content fails valid sites; out-of-scope edits collide with siblings.
  Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Write the new stubbed cases red (AC 6), one check at a time.
2. Rework checks 4, 5, 3-cache, 3-image, sitemap, CLI flag (AC 1-5); green.
3. Run section 7 command; commit only owned paths (`emdash-launch R234:
   first-boot checks 3-5 rework`); return the commit id.

Advisory size: about 2 files, under 30 turns (dense logic, one file). Work clearly
beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-6 hold with a pasted green `first-boot.test.ts` run plus the
section 7 output and the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
