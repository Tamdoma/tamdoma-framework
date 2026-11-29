# Implementation report: review-html-no-store

Date: 2026-11-28. Seat: A, serial-solo implement (every wave in plan.md holds exactly one unit: implement-issue's rule has A implement with no workers).

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` — the fix, commit `3674ca9aca`:
  - The request sent to `env.ASSETS` is built as `new Request(request, { headers })` with `if-none-match` and `if-modified-since` deleted from a copied `Headers`, unconditionally for non-media paths, any method (plan D1). Method and body are kept by the Fetch standard; the media branch is untouched.
  - The rewritten HTML response carries `cache-control: no-store` set and `etag` deleted on `reviewResponse` before `HTMLRewriter.transform` (plan D2). Non-HTML responses pass through unchanged.
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` — the criterion tests, committed at plan time in `6c8127a7a3` (replayed from `d325ca50d5` by the rebase); unchanged during implement.

Diff is +10/-1 product lines. No doc edits: plan.md's docs checklist found no doc naming the wrapper's cache behavior, and the diff stales none.

## Refreshes

- Opening refresh: base `96b27eb4e465c744abfa0adac80efd22a7c3ff88` → `9c04920ffceb8a6552aa2d28d6b1cceacede7c05`; test commit replayed `d325ca50d5` → `279b4d0002`, no conflicts.
- Post-commit refresh: base `9c04920ffceb8a6552aa2d28d6b1cceacede7c05` → `70c01326cb`; both leaf commits replayed to `6c8127a7a3` and `3674ca9aca`, no conflicts. Verified leaf content byte-identical across the replay (`git diff b146ddf20d 3674ca9aca` over the owned paths empty) and no files the proofs exercise changed in the new base range, so the green proof on the pre-rebase head stands.

## Commands and proof results

### Criterion proofs — one command proves all three criteria

Command: `akrogon run-check --leaf <leaf> --name media-range-criteria -- bun test ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts`, run on the fix commit pre-rebase (`b146ddf20d`, byte-identical leaf content at `3674ca9aca` per above).

Result: exit 0, 32 pass 0 fail, 170 expect() calls, 1114ms. Kept log: `implementation/check-media-range-criteria-1795909417782-1336575.log` (`check media-range-criteria: 0`). Wall time: seconds.

- Criterion 1 (conditional HTML GET answers 200 with both Lens scripts): `review wrapper answers a conditional HTML GET with 200 and both Lens scripts` — pass. The red-first evidence on the base (`Expected: 200, Received: 304`) is recorded in plan.md with log `implementation/check-media-range-plan-red-1795907816261-266888.log`.
- Criterion 2 (HTML GET and HEAD carry no-store and no etag): both tests pass. Red-first evidence in the same planning log (`Expected: "no-store", Received: "public, max-age=0, must-revalidate"` for both).
- Criterion 3 (non-HTML passthrough unchanged): `review wrapper passes non-HTML assets through unchanged` — pass. Deliberate-break red evidence in plan.md with log `implementation/check-media-range-plan-red-c3-real-1795908705572-800522.log`; the base state was green by design (defect does not touch the passthrough).
- All 28 pre-existing media-range, rewrite and routing tests stay green beside the new cases.

### akrogon verify

`akrogon verify` in the leaf worktree on the committed head `3674ca9aca8abbfb7e13020839a0675c1b05f3a3`:

- setup: exit 0 (`implementation/check-setup-1795909451904-1776677.log`)
- cheap: exit 0 (`implementation/check-cheap-1795909476635-1776677.log`)
- Result line: `verify leaf 3674ca9aca8abbfb7e13020839a0675c1b05f3a3: green`

No `merge_checks` run by this seat; the land run owns them.

## Base and head

- Base: `70c01326cb` (origin/main at final refresh)
- Committed head: `3674ca9aca8abbfb7e13020839a0675c1b05f3a3`

## Known limitations and unverified criteria

- `if-modified-since` stripping is unobservable in this harness: workerd assets carry no `last-modified`, so a conditional IMS request never 304s whether stripped or not (traced in plan.md D6, measured at planning). No criterion covers it; the strip ships as part of decision 1a's one operation, whose execution criterion 1's red-first proof demonstrates.
- Browser storage behavior under `no-store` is a standard property (RFC 9111 §5.2.2.5) and was not run in a browser, per design.
- Browsers already holding a review-mode copy written by the old wrapper keep it until that page changes (cost accepted in decision 1a, signpost 4a).
- B's standing dissent (etag deletion redundant under no-store) is recorded in the design; decision 1a binds and both are implemented.
- No credential use, nothing paid, no operator blockers; `akrogon status` showed no Missing lines.

## Model-choice readings

None — every done-criterion is mechanical with one right answer; no model choice is involved anywhere in this leaf.
