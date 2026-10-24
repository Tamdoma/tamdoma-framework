# Implementation brief 3 — verify: measured profile check + one-repair-round bound

## 1. Goal

Land review-profile-teeth plan decisions D2 and D4 in `verify-rendered-review.ts`: the measured design-profile cross-check, and the judged-repair bound that halts a second profile repair in one update cycle.

Worktree: /home/ivan/.akrogon/worktrees/framework/review-profile-teeth-u3

## 2. Numbered acceptance criteria

1. New export `measuredProfileFailures(measured: Record<string, unknown>, expected: { heading_family: string; body_family: string; spacing: string; radius: string }): string[]` — a pure comparator: `measured.design_profile` absent or null returns `["design_profile missing"]` (a message containing `missing`); present, each of the four fields is compared by exact string after stripping `"` and `'` quotes from both sides, each differing field returns one message containing the field name. The committed test table in `verify-rendered-review.test.ts` defines the contract — read it first.
2. New per-site step inside `verifyRenderedReview`'s site loop (after the parse/freshness block, before or folded into the freshness section, for affected and peer sites alike): read `07-build/variant-assignment.json` tolerantly — absent file, absent `renderer_version`, or `profile` null/non-string skips; `loadProfilePool(rendererVersion)` empty or missing skips; `profileById` resolves the record (its throw propagates). Expected block = `{ heading_family: fontStack(profile.fonts.heading.family), body_family: fontStack(profile.fonts.body.family), spacing: profile.spacingRem.md + "rem", radius: profile.radiusRem + "rem" }`, `fontStack` imported from `dev-render-satellite/templates/styles.ts` (already exported, wave 1). For every `default`-state capture in `08-review/capture/manifest.json`, read its `measured_json` file in the capture dir and run `measuredProfileFailures`; a result containing `missing` throws `GateHalt("REVIEW_CAPTURE_RECAPTURE", "site=<id>: <file>: design_profile missing")`; a differing field throws `GateHalt("RENDERED_PROFILE_DEFECT", "site=<id> url_path=<page.url_path> field=<name>")` — both before any envelope write.
3. Bound record at `<siteRoot>/08-review/judged-repairs.json`, written by atomic write (`writeJsonAtomic` from `_shared/libraries/atomic-write`): `{ schema: "1.0.0", rounds: [{ cycle_key, gate_handoff_id, peer, page_kind, region, recorded_at }] }`. `cycle_key` = the last ledger `update_cycles[].cycle_id`, else `null`.
4. In `verifyRenderedReview`, after the per-site review parse and before `mergeReviewFindings`/envelope write: for each site whose parsed review is `result === "fail"` and carries an `assignment` finding with `profile`, if the site's `judged-repairs.json` already holds a round with this `cycle_key`, throw `GateHalt("REVIEW_PROFILE_BOUND", "site=<id>: second judged profile repair in cycle <key> (peer=<p> kind=<k> region=<r>)")` — message must contain `REVIEW_PROFILE_BOUND`, the site id, and the failing finding's peer, page_kind and region values (fixture asserts all five). Absent/corrupt file treated as zero rounds.
5. After the envelope is written successfully, for each such site append its round (one per site, taking the first profile finding) to `judged-repairs.json` — write only after the envelope lands; a pre-envelope halt records nothing.
6. `mergeReviewFindings` unchanged — profile findings flow through `items` verbatim (the committed merge test asserts it).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the site loop ~lines 465-530, `mergeReviewFindings`, envelope write, `requireMeasuredJudged` (the measured-fail pattern to mirror)
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — the `measuredProfileFailures` table defines signatures
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `FindingProfile` (exported), `ReviewFinding`
- `.claude/skills/dev-render-satellite/scripts/profiles.ts` (`loadProfilePool`, `profileById`), `templates/styles.ts` (`fontStack`)
- `.claude/skills/_shared/libraries/atomic-write/index.ts` (`writeJsonAtomic`)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `cycles(ledger)` shape: `update_cycles` is `UpdateCycle[]`, last entry's `cycle_id`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the seven committed profile cases are the end-to-end contract (read them; A runs them, not you)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `verify-rendered-review.ts` only. Helpers may live at module scope in this file.

Prerequisites that landed: wave 1 (records `FindingProfile`, `fontStack` export, stub `design_profile`). Owned path: `verify-rendered-review.ts`. Shared test resource: `run-fixtures.ts` (leaf-committed, read-only — A runs the full file).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Red planned tests after your change are a mismatch returned to me.
- Do not touch `apply-review-repair.ts`, `rendered-review-case.ts`, or `_shared` files — wave 2 siblings own those.
- Do not write `judged-repairs.json` before the envelope write — the record exists to prove a repair was emitted.
- Do not check `design_profile` on non-`default` captures, and do not fail sites whose assignment has no usable `profile` — a no-profile renderer has no expectation.
- Do not wrap `GateHalt` messages differently than criteria 2 and 4 state — fixtures match on the named codes and fields verbatim.
- Do not schema-validate `judged-repairs.json` through ajv or a new schema file — plain JSON record written atomically.

Restating: the exception to every exclusion is a revised brief from A naming the change and its evidence.

## 6. Ordered steps

Advisory: 1 file, under 25 turns.

1. Read the site loop, `requireMeasuredJudged`, `measuredStateFailures` — mirror their structure.
2. Write `measuredProfileFailures` (criterion 1) and the expected-block builder.
3. Wire the per-site check (criterion 2).
4. Write the bound read/append helpers and the pre-envelope check + post-envelope append (criteria 3-5).
5. Run section 7's test.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile   # once, first
akrogon run-check --name u3-verify-unit -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
```

## 8. Done-when, evidence and report

Criteria met; `u3-verify-unit` exits 0 (all tests in that file green); commit on the detached HEAD, message `feat(review-profile-teeth): measured profile check and judged-repair bound in verify`. Cite `check` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
