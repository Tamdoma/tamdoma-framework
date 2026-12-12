# Implementation report: lens-round-keeps-all-comments (slot A, implement)

Base: `eae14ea96b4218c30d67a46c9cc6e248cd9ef53c` (origin/main, AKROGON_BASE)
Head: `24a42c773d55fc37182ad2e80a932673d83e1e7b`
Commits: `875be0aaf6` feat code+docs, `8d1404658b` test correction, `24a42c773d` test-growth reason file.

## Refresh

Fetched origin before the first unit without error; `origin/main` stayed at `eae14ea96b`, so no rebase move. At implement end `git rebase origin/main` reported "Current branch lens-round-keeps-all-comments is up to date." Prior base = new base = `eae14ea96b`; head moved only by the three leaf commits above.

## Changed files and reasons

- `integrations/lens/commands/pull.ts`: default pull now reads project, `status=open`, `status=resolved`, project; `--status open|resolved` keeps one list call; any other `--status` fails before any request. The `url` filter applies to each list call (D1). Stamp comparison only in the default pull (D2), validation first (D3), cap checked on each list response before the next call (D5), first project read is the snapshot project and open rows precede resolved rows (D6).
- `integrations/lens/shared.ts`: `LensPullError` with code plus the offending value / status+cap / both stamps (D4), and `LENS_ANNOTATIONS_PAGE_CAP = 500` naming `workers/api/src/handlers/annotations.ts` `LIMIT 500` (Lens 8b8b402).
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`: Step 2 selects `status: open` before any disposition; "Never silently drop an annotation" and "Every annotation in the snapshot appears in the round block" now say every open annotation (criterion 5).
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md`: Step 1 selects open comments (batch mode: those of them in `repair.items`); Step 3 records one disposition per open annotation (criterion 5).
- `.claude/workspaces/website/blueprints/local-business-website.md`: `site-client-review` step 2 puts the round's open annotation ids in `items` (criterion 5).
- `integrations/tests/lens.test.ts`: corrected existing `lens pull` case only, in its own commit with a `Test-Change:` trailer (brief criterion 1, design.md). Stub filters its five fixtures by requested status; requests asserted as the four-request sequence; `filters.status: all`, count 5 and the resolved tail row asserted; ann_3 wrapper index and ann_4 target index shifted for open-then-resolved order.
- `.claude/test-growth/lens-round-keeps-all-comments.md`: census reason for the +5 net test lines, needed by `akrogon verify` (see Proofs).

No AREA.md names this behavior and no human doc was affected (plan.md Docs affected).

## Proofs

Red before (planning, recorded in plan.md): `akrogon run-check --name criteria-red -- bun .../lens-round-keeps-all-comments/criteria-red.ts` exited 1 on the base (C1, C2, C3, C4 rejection, D1 url). Log: `implementation/check-criteria-red-1797040735474-297069.log`.

- C1-C4 + D1 recorded run, first green (uncommitted tree, code identical to `875be0aaf6`): `akrogon run-check --name criteria-green -- bun .../criteria-red.ts` exit 0. Log: `implementation/check-criteria-green-1797040859858-316727.log`. Excerpt: `PASS C1-order` (project, open, resolved, project), `PASS C1-snapshot filters=all`, `PASS C2-error LensPullError: LENS_PULL_STAMP_MISMATCH ... 1000 != 2000`, sentinel files untouched, all three C3 cap cases `LENS_PULL_PAGE_CAP ... (500)` with no snapshot, C4 explicit one-call cases pass, `all`/`bogus` rejected with 0 requests, `PASS GAP-url-each-call`, `RESULT: PASS all`.
- C1-C4 + D1 recorded run on committed head `8d1404658b`: `akrogon run-check --name criteria-green-head -- bun .../criteria-red.ts` exit 0, `RESULT: PASS all`. Log: `implementation/check-criteria-green-head-1797040916626-327593.log`.
- Kept `lens pull` cases on committed head `8d1404658b`: `akrogon run-check --name lens-pull-test-head -- bun test ./integrations/tests/lens.test.ts --test-name-pattern "lens pull"` exit 0, 2 pass. Log: `implementation/check-lens-pull-test-head-1797040919588-327832.log`.
- Deliberate break for the kept C1 test (gap-decisions rule): replaced the resolved call with an empty list in `pull.ts` on top of `875be0aaf6`, ran `akrogon run-check --name lens-pull-break -- bun test ./integrations/tests/lens.test.ts --test-name-pattern "lens pull"`. Red as required: `expect(result.count).toBe(5)` received 4, 1 fail. Log: `implementation/check-lens-pull-break-1797040902236-323963.log`. Break reverted with `git restore` before the test commit; no break code is in any commit.
- Full touched test file on head `24a42c773d`: `akrogon run-check --name lens-test-file -- bun test ./integrations/tests/lens.test.ts` exit 0, 72 pass / 0 fail. Log: `implementation/check-lens-test-file-1797040966881-331662.log`.
- `akrogon verify` on `8d1404658b`: red, wall time 11s. Cause in this diff: `check:test-census: integrations: test census rose +5 line(s) since eae14ea96b with no reason file under .claude/test-growth/`. Log: `implementation/check-cheap-1797040931800-328181.log`. Repaired by the reason-file commit `24a42c773d`, not a known-red.
- `akrogon verify` on `24a42c773d`: green, wall time 11s, `verify leaf 24a42c773d...: green`. Log: `implementation/check-cheap-1797040961358-330391.log`.

Run-check notes: each `bun test` run-check printed "run-check scope still held processes when the command exited: ... sleep; run-check stopped the scope" and kept exit 0 in its `check <label>:` line. The `check` lines above are the recorded results.

## Criterion map

- C1: recorded run above (order, both rows, `filters.status: all`, `- Status filter: all` in md) plus kept `lens pull` case (count 5, four requests, resolved tail row, `- Target: #hero` in markdown).
- C2: recorded run (both stamp values named, sentinel `.json`/`.md` byte-identical).
- C3: recorded run, three parts (default open 500, `--status open` 500, default resolved 500), each `LensPullError` naming status and cap, no snapshot.
- C4: recorded run (explicit one call each with matching `filters.status`; `all` and `bogus` fail naming the value, 0 requests, no snapshot).
- C5: skill text only. Proof is B reading the three edited sections named above. A ran no mechanical proof for C5 and claims none.

## Known limitations

- A project reaching 500 rows in either status cannot pull until Lens adds paging (design.md cost statement). The pull fails closed with `LENS_PULL_PAGE_CAP`.
- A comment deleted during the default pull may leave the stamp unchanged, so the snapshot can hold a comment that no longer exists (design.md). Nothing resolves or drops from that alone.
- Criterion 5 is unverified by A by design; it waits on B's reading at check.review.
- No live Lens call was made in this pass. Criteria 1-4 run against the stubbed fetch through the real `pull(ctx)`, per design.md standing design.
