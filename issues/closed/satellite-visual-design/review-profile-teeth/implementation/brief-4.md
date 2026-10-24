# Implementation brief 4 — apply-review-repair: occupancy-aware profile redraw

## 1. Goal

Land review-profile-teeth plan decision D5: when a repair item carries the judged `profile` tuple, `applyReviewRepair` redraws the site's profile through the real spreader instead of reusing the current one.

Worktree: /home/ivan/.akrogon/worktrees/framework/review-profile-teeth-u4

## 2. Numbered acceptance criteria

1. `parseAssignmentItems` validates each item's optional `profile` field with the same rules as the records parser: present must be a record with non-empty `peer`, `page_kind`, `region`, `capture_path`, `peer_capture_path`, `region` in `chrome|main`, `page_kind` in `PAGE_KINDS`; a malformed one throws `RepairHalt("REVIEW_REPAIR_INVALID", ...)` naming `items[<i>].profile.<field>`. Reuse the records parser: `parseFindingProfile` is currently module-private in `satellite-review-records.ts` — export it (name `parseFindingProfile`, same signature `(value, field)`) and call it; do not duplicate the shape checks.
2. In `applyReviewRepair`: when any parsed item carries `profile`, `loadProfilePool(rendererVersion)` empty throws `RepairHalt("REVIEW_PROFILE_UNAVAILABLE", "site=<id>: renderer <v> ships no profile pool; upgrade the site's pinned renderer to a pooled version")` — the message must contain `REVIEW_PROFILE_UNAVAILABLE`.
3. Else the profile becomes `pickProfileForSite({ siteId, networkSeed: networkId + "|" + siteId + "|profile-repair", pool: profilePool, occupied: occupiedProfilesForSite(siteRoot, rendererVersion) ∪ { currentFile.profile }, mode: siteThemeMode(siteRoot) })` — the site's own recorded profile joins `occupied` so the draw cannot return it, and every peer-held profile is already excluded by `occupiedProfilesForSite`.
4. When no item carries `profile`, existing behavior is unchanged: `currentFile.profile ?? (pool nonempty ? pick… : null)`.
5. `mergeRepairSlots` unchanged — `profile` is not a slot; the written record keeps `source: "review"` and `_schema_version "1.1.0"` whenever a profile is present.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts` — `parseAssignmentItems` (~line 30-104), `applyReviewRepair` (~140), where `currentFile.profile ??` draws today
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `FindingProfile`, `parseFindingProfile` (~line 394, currently private)
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `pickProfileForSite`, `occupiedProfilesForSite`, `siteThemeMode`
- `.claude/skills/dev-render-satellite/scripts/profiles.ts` — `loadProfilePool`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — committed cases `repair-profile-draw-2026-q2` and `repair-profile-unavailable-2026-q2` are the contract (read; A runs them)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `apply-review-repair.ts`: criteria 1-5.
- `satellite-review-records.ts`: export `parseFindingProfile` (add `export` to the existing function only — no other change).

Prerequisites that landed: wave 1 (`FindingProfile`, `parseFindingProfile`). Owned paths: those two files. Shared test resource: `run-fixtures.ts` (read-only to you).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Red planned tests are a mismatch returned to me.
- Do not touch `verify-rendered-review.ts`, `rendered-review-case.ts`, or `variant-assignment.ts` — siblings and other waves own those.
- Do not change the draw seed string, `occupied` union, or `source: "review"` — the fixture asserts them.
- Do not redraw a profile when no item carries `profile` — a plain slot repair keeps the current record's profile.
- Do not catch or convert `pickProfileForSite`'s own errors.

Restating: the exception to every exclusion is a revised brief from A naming the change and its evidence.

## 6. Ordered steps

Advisory: 2 files, under 20 turns.

1. Export `parseFindingProfile` in `satellite-review-records.ts`.
2. `parseAssignmentItems`: validate `profile` via it (criterion 1).
3. Rework the profile draw in `applyReviewRepair` (criteria 2-4).
4. Run section 7's checks: typecheck the touched skill and run the one cheap unit file nearby if any exists.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile   # once, first
akrogon run-check --name u4-typecheck -- sh -c "bun x tsc --noEmit --strict .claude/skills/dev-render-satellite/scripts/apply-review-repair.ts 2>&1 | head -30; test \${PIPESTATUS[0]} -eq 0"
akrogon run-check --name u4-records -- bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts
```

If `tsc` on the single file errors on module resolution settings rather than code, run `akrogon run-check --name u4-verify-types -- sh -c "cd .claude && bun x tsc --noEmit 2>&1 | grep -E 'apply-review-repair|satellite-review-records' ; test -z \"\$(cd .claude && bun x tsc --noEmit 2>&1 | grep -E 'apply-review-repair|satellite-review-records')\""` instead — use whichever works and report which ran.

## 8. Done-when, evidence and report

Criteria met; `u4-records` exits 0; typecheck clean on the touched files; commit on the detached HEAD, message `feat(review-profile-teeth): occupancy-aware profile redraw in apply-review-repair`, with `Test-Change:` trailer NOT needed for `satellite-review-records.ts` (it is not a test file). Cite `check` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
