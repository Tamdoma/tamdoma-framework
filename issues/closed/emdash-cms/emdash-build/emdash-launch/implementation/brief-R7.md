# Brief R7: first-boot live-grounded fixes (purge settle, temp poll, media upload, schema fixtures)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur7` (all paths below are relative to it).

## 1. Goal

Fix the four first-boot defects proven live on the r10 fixture (run-2 findings),
each with a stubbed regression case. No other behavior changes.

## 2. Numbered acceptance criteria

1. Check-3 cache: after the purge publish, poll `/` until `cf-cache-status`
   is MISS (bounded ~30s, 2s interval) before asserting the next read is HIT.
   Rationale (live-proven): purge needs ~3s to propagate; immediate reads see
   stale HIT. New stubbed case: HIT,HIT,top-MISS sequence passes; permanent HIT fails.
2. Check-3 image: stop listing media (live list is empty post-import). Instead
   upload a minimal SVG via `POST /_emdash/api/media`, assert its served file
   URL sends `public` + `max-age=3600` without `stale-while-revalidate`, then
   delete it (best effort, never masking findings). New stubbed cases for
   pass + bad-headers + upload-failure finding.
3. Check-4 temp visibility: replace the single post-publish fetch with
   `proveServedPage(tempUrl, {present:[marker]}, 30000)` (live-proven: temp slugs
   route fine; single immediate fetch races propagation). Keep the pre-publish
   absence check and the post-delete sitemap absence check.
4. Check-5 fixtures: derive the temp entry from the live `pages` schema —
   clone an existing entry's `data` shape (read home first), set fixture values
   only in VALID fields (unicode/table/list/link inside `body_prose.body`
   strings), cycle `seo.noIndex` true→false for the boolean round-trip, and
   assert the omitted date field stays absent on read-back (do not send unknown
   top-level fields; live `pages` rejects `featured`/`archived` and requires
   title/eyebrow/heading/subheadline). Publish, verify served, delete in
   finally. Rewrite the fixture stub cases to the schema-derived shape.
5. `first-boot.test.ts` fully green; no other case weakened.

## 3. Read-first list

- This brief; `scripts/verify-first-boot.ts` (checkThreeCache/Image/Four/Five);
  `scripts/content-update.ts` (`publishRevision`, `proveServedPage`);
  `acceptance` media upload precedent in `scripts/run-acceptance.ts`
  (`POST /_emdash/api/media` shape); `ponytail.md` in implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-first-boot.ts` (checks 3/4/5 only),
`test/first-boot.test.ts` (cases only).
Lands first: none this round (parallel with R8; disjoint files).
Live-grounded binding facts (r10, 2026-10-01, do not re-derive):
`publishRevision` on unchanged content purges (~3s); temp `/slug` serves 200
after publish; media list empty post-import; `pages` data keys are
blocks/cta_href/subheadline/heading/body/eyebrow/kind/cta_text/title;
`seo.noIndex` boolean exists; unknown top-level fields 400.
`proveServedPage(url, {present, absent}, timeoutMs)` polls to timeout.

## 5. Do-not, reasons and exceptions

- Do not leave markers, fixtures, temp entries, uploads, or noindex behind on
  any path; cleanup never masks the original finding. No exception.
- Do not hardcode site content or invent schema fields (the defects). No exception.
- Do not touch checks 1/2/6, the CLI, or other files. No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: leftovers break reruns and pollute client sites; invented
  shapes 400 live; out-of-scope edits risk collisions. Exceptions restated: only
  an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Write the new/updated stubbed cases red (AC 5).
2. Implement AC 1-4; green.
3. Run section 7 command; commit only owned paths (`emdash-launch R7:
   first-boot live-grounded fixes`); return the commit id.

Advisory size: about 2 files, under 24 turns.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-5 hold with a pasted green `first-boot.test.ts` run plus the
section 7 output and the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
