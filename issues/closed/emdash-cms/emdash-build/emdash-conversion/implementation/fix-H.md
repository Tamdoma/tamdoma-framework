# Brief fix-H: rerun content refresh (F9 remainder)

## 1. Goal

Repair review-B recheck finding F9-remainder: after a pre-import `src/data` edit and profile/seed/fill rerun,
the live page still serves old content, because dev-bypass reapply skips existing entries
(`onConflict: "skip"`) and fill-local PUTs live data back instead of regenerated seed data. Pre-import edits
must reach the served page. Plan check.fix notes round 2; design content-authority 1a (pre-import path).

## 2. Numbered acceptance criteria

1. B's scenario passes on the committed fixture: convert → edit home hero heading in `src/data` → rerun
   profile/seed/fill (all exit 0) → live fetch of `/` returns 200 showing the NEW heading and not the old one.
   A test automates exactly this (edit shimmed in scratch, never in the committed fixture).
2. fill-local replaces entry content from the regenerated seed on rerun while keeping the `_rev`/publish flow
   (GET for `_rev`, PUT seed data + media/SEO patches, publish, verify). Fresh-fill behavior unchanged: full
   real chain + compare + gates stay green with zero issues.
3. No other fill-local behavior changes (manifest check, media upload + alt + sha1, ID mapping, evidence-dir
   dual-write, deployed-config guard, token handling all intact; existing negatives green).
4. `bun test` on owned/touched paths + full skill dir green; section 7 green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `review-B.md` recheck F9-remainder (incl. dev-bypass `onConflict: "skip"` trace) + `plan.md` check.fix notes
- `scripts/fill-local.ts` entry loop (~405-434: GET/PUT/publish) and seed-vs-live data flow
- `review-B-evidence/repair-1/targeted-rerun.log`, `live-page.log`, `rerun-result.md` (B's exact repro)
- EmDash dev-bypass apply semantics (`node_modules/emdash/src/astro/routes/api/setup/dev-bypass.ts:67-71`)

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-ufix-h` (fresh, detached
at lane HEAD; already in it). Owned paths: `scripts/fill-local.ts` (entry refresh only),
`test/fill-local.test.ts` + new rerun-content test. Landed prerequisites: full lane HEAD incl. fix-A–D + A lint.

## 5. Do-not, reasons and exceptions

- Do not change fresh-fill outcomes; the seed-vs-live merge must be identical when nothing was edited.
  Exception: none.
- Do not touch `write-profile.ts` (peer owns it this wave), `build-seed.ts`, `export.ts`, `import.ts`,
  compare, gates, kit files, routes/docs, or e2e spec. Exception: none.
- Do not weaken any negative or the compare; the refreshed content must match static exactly. Exception: none.
- Do not edit the committed fixture in tests; scratch copies only. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief
  from A authorizing that change.
- Restated: entry refresh only, fresh fills identical, scratch-only tests; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; reproduce B's stale-content scenario on scratch (C1).
2. Seed-wins entry refresh with the live-fetch test first (C1, C2); confirm fresh chain identical (C2, C3).
3. Owned tests + skill dir + section 7 (C4).
Advisory size: about 4 files, under 25 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun test` on owned test paths for red/green evidence (per plan IN7).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted results (wall time), the live-fetch new-heading proof, and suites +
section 7. Commit only owned paths with message "emdash-conversion fix-H: rerun content refresh"; return the
commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
