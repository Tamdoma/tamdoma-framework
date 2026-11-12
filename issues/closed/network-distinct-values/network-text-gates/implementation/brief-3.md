# Brief 3 — U3: review-prep gate in prepareRenderedReview + doc

## 1. Goal

Seat the network-text gate in `prepareRenderedReview` (plan decisions D2, D5, D6, D7) so review-prep refuses repeats, input failures and package `content` violations before any capture/browser launch, and update the subroutine halt list. The gate module (`network-text/gate.ts`) is committed on your HEAD.

## 2. Acceptance criteria

`bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` passes (252 cases): the four `text-gate prep` cases turn green — shared authored `chrome.json` `footer_line` halts `NETWORK_TEXT_REPEAT` before `08-review/` exists; a designed site missing `home-display.json` halts `NETWORK_TEXT_INPUT` naming site+file; an unbuilt `building` site (no build record) outside the open cycle missing it does not refuse; a `content:"Read more now"` stylesheet halts `NETWORK_TEXT_REPEAT` naming site + `SITE_PACKAGE_CSS_CONTENT`. All 249 pre-existing cases stay green.

## 3. Read-first list

- `issues/open/network-distinct-values/network-text-gates/plan.md` — D2, D5, D6, D7
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:351-380` — `prepareRenderedReview`: gate seat is after `const siteIds = affectedSites(ledger, config)` (:362) and before `planned`/`allSites`/`kindsBySite`. `PrepHalt(code, detail)` prints `HALT: <code>: <detail>`; `main` exits 1. `initializePrepLog` runs before it and may rm the old log — that is existing behavior the design keeps ("A refused prep leaves no prep log, as any failed prep today" — the log the claim names is the *new* run's, which writes only via `finish`).
- `.claude/skills/_shared/libraries/network-text/gate.ts` — `gateNetworkText`, `gateReport`, `writeDesignRequests`
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — halt list to extend
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkArtifactRoot(networkId)`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — locked tests
- `.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns:

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`: after `const siteIds = affectedSites(ledger, config);`:
  ```ts
  // network-text-gates D2: the same complete comparison the build runs
  // refuses a dirty or unreadable network before capture — a network built
  // before this rule meets it here (C11).
  const gate = await gateNetworkText({
    artifactRoot: networkRoot,
    ledger,
    config,
    workedSiteIds: siteIds,
    rendererUpgrade: readRendererUpgrade(networkRoot),
  });
  if (gate.inputFailures.length > 0 || gate.repeatGroups.length > 0 || gate.chromePairs.length > 0 || gate.packageViolations.length > 0) {
    if (gate.inputFailures.length === 0) await writeDesignRequests(networkRoot, gate);
    throw new PrepHalt(
      gate.inputFailures.length > 0 ? 'NETWORK_TEXT_INPUT' : 'NETWORK_TEXT_REPEAT',
      gateReport(gate),
    );
  }
  ```
  `readRendererUpgrade`: read `<networkRoot>/00-network/renderer-upgrade.json` when it exists into `{to_version, site_ids}` (one small read — check whether such a helper already exists in the codebase before writing it; `check-site-design.ts` reads this file for its pin path, reuse that shape). If no upgrade file, omit the arg.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`: add both halt codes to its halt list with a one-line meaning each.

## 5. Do-not, reasons and exceptions

- Do NOT touch the gate module, collector, tests or fixtures — locked; red-after-correct-code is a mismatch.
- Do NOT place the gate after `planned`/`allSites`/`kindsBySite` are built — `readSitemap` inside `kindsBySite` is a prep read the refusal must precede, and capture/browser launch comes later still.
- Do NOT pass `handoffPath`/`prepLog` to the gate — no writes besides design requests; a refused prep leaves no new log because `finish` is never reached.
- Do NOT swallow `resolveRendererVersion`'s `RenderNetworkHalt` from inside the gate (unsupported upgrade) — let it propagate; `main`'s catch prints it like every halt.
- Mismatch rule: evidence-backed conflicts return as mismatch.

## 6. Ordered steps

1. Read the seat + gate module; add imports + block.
2. Run §7 (full fixture file — it is the suite runner).
3. Update the subroutine doc.

Advisory size: 2 files, under 20 turns (the fixture run takes a few minutes).

## 7. Commands

- `akrogon run-check --name u3-prep -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`

## 8. Done-when, evidence and report

§7 green, commits on HEAD, report fields filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
