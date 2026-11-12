# Brief 2 — U2: build gate in renderSites + docs

## 1. Goal

Seat the network-text gate in `renderSites` (plan decisions D1, D5, D6, D7) so `run-sites.ts` refuses with `NETWORK_TEXT_REPEAT`/`NETWORK_TEXT_INPUT` before any build write, and update the two docs that describe the path. The gate module (`network-text/gate.ts`) lands on the lane head before you start — it is already committed.

## 2. Acceptance criteria

`bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts` passes (7 tests): a 10-site repeat halts `NETWORK_TEXT_REPEAT` with both sites/text/`network-homepage-design`/`owner=writer` in the message and only the carrier's `design-review-request.json` written; the same refusal holds for `--sites` subsets and `--dev-source`; a required site missing `home-display.json` halts `NETWORK_TEXT_INPUT`; an unbuilt non-worked site missing it does not refuse; a `content:"Read more now"` stylesheet refuses `SITE_PACKAGE_CSS_CONTENT` while `content:"→"`/`counter()` pass; the design-lane test exercises design-prep consumption.

## 3. Read-first list

- `issues/open/network-distinct-values/network-text-gates/plan.md` — D1, D5, D6, D7
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:589-640` — `renderSites`: the gate seat is immediately after the `assertBodyBindings` try/catch (:611-616) and before `resolveTargetVersions` (:619). `RenderNetworkHalt(code, siteId, message)`.
- `.claude/skills/_shared/libraries/network-text/gate.ts` — `gateNetworkText`, `gateReport`, `writeDesignRequests`, `builtSiteIds` (committed on your HEAD)
- `.claude/skills/dev-render-satellite/scripts/run-sites.ts` — prints `HALT <code>`/exit 1 unchanged; no edit needed
- `.claude/skills/dev-render-satellite/SKILL.md` — halt-wording line to update
- `.claude/workspaces/seo/satellite-network/runbook.md` — Rework table
- `.claude/skills/dev-render-satellite/test/text-gate.test.ts` + `text-gate-fixture.ts` — the locked tests (do not edit)
- `.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns:

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: after the `assertBodyBindings` block:
  ```ts
  // network-text-gates D1: the complete cross-site comparison runs before
  // the first build write, covering every compared site — a subset build,
  // direct entry and --dev-source meet it identically (C1/G6).
  const gate = await gateNetworkText({
    artifactRoot: networkArtifactRoot(networkId),
    ledger,
    config,
    workedSiteIds: targets,
    rendererUpgrade: options.renderer_upgrade,
  });
  if (gate.inputFailures.length > 0 || gate.repeatGroups.length > 0 || gate.chromePairs.length > 0 || gate.packageViolations.length > 0) {
    if (gate.inputFailures.length === 0) await writeDesignRequests(networkArtifactRoot(networkId), gate);
    throw new RenderNetworkHalt(
      gate.inputFailures.length > 0 ? 'NETWORK_TEXT_INPUT' : 'NETWORK_TEXT_REPEAT',
      null,
      gateReport(gate),
    );
  }
  ```
  (Order note: when only input failures exist, no request is written — D6 "a refused-input run reports failures only". When repeats/violations also exist, write requests then throw `NETWORK_TEXT_INPUT`.) Add the imports.
- `.claude/skills/dev-render-satellite/SKILL.md`: one line adding `NETWORK_TEXT_REPEAT`/`NETWORK_TEXT_INPUT` where halt codes/render failures are described.
- `.claude/workspaces/seo/satellite-network/runbook.md`: one Rework-table row mapping `NETWORK_TEXT_REPEAT` to "enter the phase the carrier line names" (read the table's format first).

## 5. Do-not, reasons and exceptions

- Do NOT touch the gate module, collector, fixtures or tests — a red test after correct seating is a mismatch return.
- Do NOT move the seat earlier (before `assertBodyBindings` is the stale-body gate's seat; the text gate reads post-binding state) or later (must precede `resolveTargetVersions`/any write — D1).
- Do NOT write the request before checking input failures are absent — a refused-input run writes nothing (D6).
- `no-console`/style: match the file's existing imports and error classes; no new error type — `RenderNetworkHalt` is the path.
- Mismatch rule: evidence-backed conflicts return as mismatch, not scope changes.

## 6. Ordered steps

1. Read the gate module and the seat region; add imports + the block above.
2. Run §7.
3. Update the two doc lines.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u2-build -- bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts`

## 8. Done-when, evidence and report

§7 green, commits on HEAD, report fields filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
