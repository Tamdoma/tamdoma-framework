# Slot B review

Date 2026-11-21. Base `15cadc6011d0701328641e2eaed69ef6b68426ec`. Reviewed head `e07cf3faa822bdadf04443eba2be09ef69fa28f8`. Verdict `fix`.

## F1 — The fixture does not prove route lookup

Brief criterion 1 requires root-relative route values to remain route-checked. Run 3 in `.claude/skills/dev-build-astro/test/check-extracted-entries/media-candidates/fixture.json` supplies `/cart/add`, which is absent from both the fixture's IA and its public files. The route and asset branches both return the same `unresolved-ref` for that input.

In a temporary snapshot of the reviewed tree, I forced root-relative `url` leaves through the media branch in `checkLeafTargets`. All 36 committed cases still passed. Using the fixture IA's `/contact/` in that same field and expecting a pass exposed the break. The unchanged checker accepted it, and the deliberately broken checker rejected it as unresolved. Add that valid-route case using the existing fixture runner and keep the unknown-route rejection.

## Verification

- `bun run test:check-extracted-entries` ran with the planned command and the existing runner. [Red before the product fix](implementation/check-media-fixture-red-1795243615481-3926462.log) rejected the available media file, and [green with the corrected fixtures](implementation/check-media-fixture-green2-1795243709288-4001228.log) exercised the final product tree. The missing file is rejected with one finding. No planned cases or runner configuration were skipped.
- `check cheap: 0` [log](implementation/check-cheap-1795243761895-4018136.log). The verified commit `736cb8f2c` and reviewed head share tree `8bb1b17f24406dddb68179c39fc332929cd2254f` because the final commit changes only trailers.
- `check review-route-proof: 0` [log](implementation/check-review-route-proof-1795244013077-40818.log). The diagnostic ran the full fixture suite on the unchanged and deliberately broken checker, then ran the known-route case against both. Earlier diagnostic attempts failed during snapshot preparation or loading dependencies and carry no proof.
- The diff matches the Buffalo media port and preserves declared role precedence and the path-like regex. The finalize coverage and extraction docs still describe the checker accurately. No `AREA.md` changed.
- No grants, paid stages or covered live calls. Kept logs and timing rows agree on the runs.

## Test-Change trailers

```text
2f6067f0d
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/media-candidates/data/page-route.json and fixture.json expectation corrected citing real output (check-media-fixture-green log: data/page-route.json expected exit 1, got 0); no existing expectation changed

e07cf3faa
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/media-candidates/data/page-route.json real output (check-media-fixture-green: expected exit 1, got 0 on '/contact/'); '/contact/' is a valid route so '/cart/add' proves the route branch
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/media-candidates/fixture.json same correction: expectation target '/contact/' -> '/cart/add', no existing expectation changed
```

The two per-file trailers supply the paths required by `src/test-files.ts`. The [cited run](implementation/check-media-fixture-green-1795243684989-3967648.log) confirms that expecting failure for `/contact/` was wrong. The replacement preserves the fixture count and runner command. F1 records the proof lost when the valid route was removed.

## check.repair — 2026-11-21

Both initial reviews cover head `e07cf3faa822bdadf04443eba2be09ef69fa28f8`. F1 is the only Fix. The [review diagnostic](implementation/check-review-route-proof-1795244013077-40818.log) shows that the current suite misses the deliberate route-check break and that a valid-route case exposes it. There are no operator actions and no B repair commits.

### Handed to A

- **F1** — Brief criterion 1 lacks a case that proves root-relative route lookup. Extend the existing `media-candidates` fixture in `bun run test:check-extracted-entries` with a passing `image.candidates[0].url=/contact/` run. The IA lists this route, and the public root has no matching file. Keep the `/cart/add` rejection and record the new case failing with the deliberate media-branch break and passing on the repaired head. This is a missing case the existing runner can execute.

## check.review re-check — 2026-11-21

Base `15cadc6011d0701328641e2eaed69ef6b68426ec`. Repair range `e07cf3faa822bdadf04443eba2be09ef69fa28f8..c07d830e7bc588a2ec7a85ca6e88672d292a3eef`. Verdict `ready`.

**F1 resolved.** The repair adds a passing `image.candidates[0].url=/contact/` run for a route in the fixture IA with no corresponding public file. It retains the `/cart/add` rejection and both media runs. The shipped checker and fixture runner have no changes in the repair range. The documented finalize contract still applies.

- `check route-valid-deliberate-break: 1` [log](implementation/check-route-valid-deliberate-break-1795244116779-98022.log). Forcing root-relative values through the media branch made the added run fail with the expected `unresolved-ref` on `/contact/`.
- `check route-valid-green: 0` [log](implementation/check-route-valid-green-1795244127512-102971.log). The planned suite passed after the fixture changes and after the break was reverted. The log has 36 fixture directories and one summary line. The fourth run in `media-candidates` is the added case.
- `check cheap: 0` [log](implementation/check-cheap-1795244167777-107597.log). Receipt `d353314c-6141-469a-b1f7-547a1deb4666` matches the repaired head and tree. No paid or live operations ran.

The repair adds a run and updates its description. The earlier assertions are intact. Both new trailers match the diff and cite F1's missing proof.

```text
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/media-candidates/data/page-route-valid.json new case for criterion 'a root-relative route value is still route-checked' (check.fix exception, review-B F1)
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/media-candidates/fixture.json adds run for page-route-valid.json; no existing expectation changed
```
