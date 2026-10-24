# Leaf review: pinned-favicon-record (slot C, 2026-10-21)

Disagreements only.

## D1. Criterion 1's fixture route does not exist in the harness as the design describes

Evidence:
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` `runChild`: every child run gets a fresh root cloned from the seed (`--seed SEED`), and `render-fixture-run.ts` `--prepare-seed` returns right after `buildFixtureSites`, before any render. `favicon-assignment.json` is written only by `commitFavicon` during `renderSites`, so the seed carries no favicon record. The design's "a second child run with `--pin-version 1.8.4:site-1`" therefore starts from a recordless site, and `--pin-version` (`render-fixture-run.ts`, `opts.pinVersion`) only writes a prior `build-record.json` before the first render. It cannot produce "first built on current, then rebuilt pinned".
- `render-fixture-run.ts` binds `upgrade` once (`opts.upgrade` read at `const upgrade = ...`) and `callRender` passes `renderer_upgrade: upgrade` on the first and the `--rerender` second render alike. So the design's other route, "the existing `renderer_upgrade` path", cannot render first on current and upgrade only on the second render either.
- Rewriting only `build-record.json` to 1.8.4 between renders halts `VARIANT_ASSIGNMENT_INVALID` in `scripts/variant-assignment.ts` (`ensureNetworkAssignments`: non-upgrade target whose assignment `renderer_version` differs from the resolved version). Hand-restamping the assignment is not safe either: `renderers/1.9.1/modules.json` adds modules absent in `renderers/1.8.4/modules.json` (`two-col-left`, `cards`, `centered`, `cta`, `brand-right`, `hero-band`), and slot migration to the target table happens only on the upgrade path.

Correction: delete both routes from the design's open item and name the real one. One child run: first render on current, then `renderer_upgrade` `{to_version: "1.8.4", site_ids: ["site-1"]}` applied to the second render only. That requires a small `render-fixture-run.ts` extension (apply `--upgrade` to the second render), so add that file to Owned surfaces and drop the design's "existing harness and its `--pin-version` option; no new machinery" claim. The second render is then an upgrade, not a build-record pin, so also reword criterion 1 from "rebuilt through `render-sites.ts` pinned to frozen bundle 1.8.4" to "rebuilt through `render-sites.ts` on frozen bundle 1.8.4 while `RENDERER_VERSION` is newer" (`renderSiteRecorded` sees only the resolved `rendererVersion`, so the proof value is identical), or add a third plain render and prove the true pin there. Pick one in the leaf; do not leave it open for the plan.

## D2. Criterion 5 has no home for the Taken percent-decoding rule

Evidence: `issues/chart/satellite-favicon-pin/forks/pin-favicon.md` Taken Q2 2a requires hrefs "`?`/`#` stripped, percent-decoded, escapes from dist fail". Brief criterion 5 covers stripping, relative resolution, skipping and escapes, but never percent-decoding, so an implementation that skips decoding (and wrongly fails or passes an encoded local href) satisfies every written criterion. A malformed percent sequence also makes `decodeURIComponent` throw `URIError`, which is not an `AuditHalt`.

Correction: append to criterion 5: "percent-decodes hrefs before resolving (proven on an encoded local href), and halts with the new code on a malformed percent sequence instead of throwing".

## D3. The new halt code's declaration homes are documents, and they are not in Owned surfaces

Evidence: `AuditHalt` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`) takes a plain `code: string`; there is no code registry to register in. The favicon halt codes are declared to readers in `.claude/skills/test-audit-satellite-network/kit/quickref.md` (the `FAVICON_RECORD_MISMATCH` table row) and `.claude/skills/test-audit-satellite-network/subroutines/phases/per-site.md` (the per-site halt list), neither of which is in the design's Owned surfaces.

Correction: replace the design's "registered wherever `AuditHalt` codes are declared" with naming those two files, add both to Owned surfaces, and give each a row for the new code in the same leaf.
