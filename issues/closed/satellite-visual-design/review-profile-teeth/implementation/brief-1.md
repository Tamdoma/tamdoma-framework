# Implementation brief 1 — contract, measured emission, judged profile tuple

## 1. Goal

Land review-profile-teeth plan decisions D1 and D3: measured `design_profile` emitted by page-measure on every `default` capture and by the capture stub, plus the `profile` tuple on `assignment` findings with the cross-field rule. This is the contract the rest of the leaf builds on.

Worktree: /home/ivan/.akrogon/worktrees/framework/review-profile-teeth-u1

## 2. Numbered acceptance criteria

1. `page-measure.mjs` `measureOnce` emits `design_profile` on every `default`-state capture: `{ heading_family, body_family, spacing, radius }` where families are the computed `fontFamily` of the first `h1,h2,h3` else `body`, and of `body`, and spacing/radius are `getPropertyValue("--profile-spacing")` / `getPropertyValue("--profile-radius")`. All four empty emits `null`; any non-empty emits the object with empty members kept (a profiled page missing vars reads as a defect downstream). Non-`default` states emit no `design_profile` key.
2. `page-measure.d.mts` types `design_profile` on the measured object (`MeasuredPage` or the equivalent type it already declares for `measureOnce` output).
3. `satellite-site-capture.ts` `stubMeasuredJson` emits `design_profile` on `default`-state jobs: the block computed from the site's own `07-build/variant-assignment.json` — absent file, absent `renderer_version`, or `profile` null/non-string emits `null`; otherwise `profileById` from the record's version pool gives `{ heading_family: fontStack(profile.fonts.heading.family), body_family: fontStack(profile.fonts.body.family), spacing: profile.spacingRem.md + "rem", radius: profile.radiusRem + "rem" }`. A site whose version's pool is empty or missing emits `null` (no expectation exists for it). `fontStack` is imported from `dev-render-satellite/templates/styles.ts` — add `export` to it there (that export is also a W2 dependency). The stub signature gains whatever site context it needs; keep it synchronous, reading the two JSON files with `readFileSync`.
4. `prepare-rendered-review.ts` `CAPTURE_CONTRACT_VERSION` goes `"2"` → `"3"` so stored requests recapture.
5. `satellite-review-records.ts`: `ReviewFinding` `assignment` variant gains optional `profile: { peer: string; page_kind: PageKind; region: "chrome" | "main"; capture_path: string; peer_capture_path: string }`. `parseFinding` (the assignment branch) validates: `profile` present is a record; all five keys are non-empty strings; `page_kind` is in `PAGE_KINDS`; `region` is `chrome` or `main`; anything else throws `ReviewRecordHalt` naming `findings[i].profile.<field>`. After findings parse, `parseSiteReviewValue` requires every `profile` finding to name a `p2` entry with `result === "fail"` at that `page_kind`/`region` whose `compared_with` contains `peer` — a miss throws `ReviewRecordHalt` naming `findings[i].profile`. `site-review.schema.json` needs no change (`findings` items are unvalidated).

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs` (`measureOnce`, EXPR_ evaluations), `page-measure.d.mts`
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`stubMeasuredJson` ~line 219, its call site in `captureSite`)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (`ReviewFinding`, `parseFinding`, `parseSiteReviewValue`, `PAGE_KINDS`), `satellite-review-records.test.ts` (the 10 red profile tests — read them, they define the exact refusal messages to satisfy: `SITE_REVIEW_INVALID` naming `findings[0].profile` and the field)
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`CAPTURE_CONTRACT_VERSION`)
- `.claude/skills/dev-render-satellite/templates/styles.ts` (`fontStack` line 48 — export it), `.claude/skills/dev-render-satellite/scripts/profiles.ts` (`loadProfilePool`, `profileById`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

One existing pattern to copy: `parseFinding` already validates finding fields and throws `ReviewRecordHalt` with `findings[i].<field>` names — extend that branch, don't fork it.

## 4. Change list and needed interfaces

- `page-measure.mjs`: add the design_profile measurement inside `measureOnce`, `default` state only.
- `page-measure.d.mts`: type the field.
- `satellite-site-capture.ts`: `stubMeasuredJson` gains a site root param (or the resolved block); emit per criterion 3. If the variant-assignment record's `profile` isn't in the pool for its version (`profileById` throws), emit `null` — a stale record is a null block, not a stub crash.
- `dev-render-satellite/templates/styles.ts`: `export function fontStack`.
- `prepare-rendered-review.ts`: contract version bump.
- `satellite-review-records.ts`: finding type + validation per criterion 5.

Prerequisites that must land first: none (wave 1). Owned paths: the six files above. Shared test resource: `satellite-review-records.test.ts` (leaf-committed, read-only to you — run it, never edit it).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The leaf's tests are committed red; a red planned test after your change is a mismatch returned to me, not a test fix.
- Do not touch `verify-rendered-review.ts`, `apply-review-repair.ts`, `rendered-review-case.ts` or any rubric markdown — wave 2 owns those.
- Do not hand-edit `.claude/skills/dev-render-satellite/renderers/1.10.2/render.js` — it is the frozen bundle; the emit changes live in `templates/` and the stub only.
- Do not widen `design_profile` beyond the four fields, and do not add a `profile` field to any non-assignment finding kind.
- Do not normalize font strings anywhere in this unit — the verify comparator owns quote normalization (planned), the contract emits exactly what Chrome's computed style returns and `fontStack` produces.
- Do not create the `design_profile` key on non-`default` states — the check only reads `default` captures.

Restating: the exceptions to every exclusion above are a revised brief from A naming the change and its evidence.

## 6. Ordered steps

Advisory: 6 files, under 30 turns.

1. `dev-render-satellite/templates/styles.ts`: export `fontStack` (criterion 3).
2. `page-measure.mjs` + `page-measure.d.mts`: measured emission (criteria 1-2).
3. `satellite-site-capture.ts`: stub emission (criterion 3). Check how `captureSite` reaches `stubMeasuredJson` and pass the site root through.
4. `prepare-rendered-review.ts`: version bump (criterion 4).
5. `satellite-review-records.ts`: type + validation (criterion 5).
6. Run the targeted tests (section 7). `satellite-review-records.test.ts` should go green on the profile tests; the stub/measure changes are exercised by the run-fixtures cases but those are A's runs — you run only section 7's commands.

## 7. Commands

Targeted tests for this unit:

```bash
akrogon run-check --name u1-records -- bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts
akrogon run-check --name u1-measure -- bun test ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts
```

Also run `bun install --frozen-lockfile --backend=copyfile` once first (this worktree has no node_modules).

## 8. Done-when, evidence and report

All five criteria met; `u1-records` exits 0 (all 42 tests pass); `u1-measure` exits 0 or shows only pre-existing failures unrelated to your diff (check `git stash` diff if unsure — report any red that isn't yours as unverified, do not fix it); commit on the detached HEAD, message `feat(review-profile-teeth): measured design_profile contract and judged profile tuple`, with `Test-Change:` trailers NOT needed (you changed no test files). Keep command output only through `akrogon run-check` and cite the printed `check <name>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
