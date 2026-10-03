# Brief R9: allowlisted media MIME for image check (B-F6)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-ur9` (all paths below are relative to it).

## 1. Goal

Make the check-3 image upload accepted by the real EmDash media API by using an
allowlisted MIME type, keeping the header assertions and cleanup.

## 2. Numbered acceptance criteria

1. Read the installed allowlist (`node_modules/emdash/dist/media-allowlist-*.mjs`)
   and the upload handler's `fieldId`-absent branch
   (`node_modules/emdash/dist/astro/routes/api/media.mjs` ~142-145); pick an
   allowlisted raster type (PNG unless the file says otherwise).
2. Check-3 image uploads a minimal valid file of that type (generate bytes
   in-code, no fixture asset), asserts the served file URL sends `public` +
   `max-age=3600` without `stale-while-revalidate`, and deletes the upload in
   `finally` (cleanup never masks findings).
3. `first-boot.test.ts` media stub mirrors the real contract: rejects SVG with
   400 (regression case proving the old upload would fail), accepts the new
   type; pass + bad-headers + delete-on-failure cases stay green.
4. Full `first-boot.test.ts` green; no other behavior touched.

## 3. Read-first list

- This brief; the two installed EmDash files above (exact contract — inspect,
  do not guess); `scripts/verify-first-boot.ts` check-3 image section;
  `test/first-boot.test.ts` media stub + cases; `ponytail.md` in implement-issue
  skill folder.

## 4. Change list and needed interfaces

Owned paths: `scripts/verify-first-boot.ts` (image check only),
`test/first-boot.test.ts` (media stub + cases only).
Lands first: none (parallel with R10; disjoint files).
Live-grounded fact (r10): SVG upload without `fieldId` → 400; global allowlist
excludes `image/svg+xml`. Do NOT touch EmDash's allowlist (not our code).

## 5. Do-not, reasons and exceptions

- Do not touch EmDash's installed code or allowlist. No exception.
- Do not leave uploads behind on any path. No exception.
- Do not touch other checks, the CLI, or other files. No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the
  conflicting requirement, the actual code, and the smallest brief correction.
  Exception: a revised brief from A authorizing the change.
- Reasons restated: vendor code is out of scope; leftovers pollute; collisions
  waste rounds. Exceptions restated: only an A-revised brief authorizes changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Read the allowlist + handler; write the SVG-400 regression case red (AC 3).
2. Switch the upload type; green (AC 1, 2, 4).
3. Run section 7 command; commit only owned paths (`emdash-launch R9:
   allowlisted image-check upload`); return the commit id.

Advisory size: about 2 files, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-4 hold with a pasted green `first-boot.test.ts` run plus the
section 7 output and the commit id. Name the chosen MIME type and the allowlist
lines that admit it.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
