# Brief 4b — U4b: design-prep G7 + doc

## 1. Goal

Design-prep drops a gate reason (`SITE_PACKAGE_TEXT_REPEAT:`/`SITE_PACKAGE_CSS_CONTENT:`) that no longer holds before emitting a repair (plan D11/G7). The gate module and the rewritten `--network` producer are on your HEAD.

## 2. Acceptance criteria

`bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` passes (57 tests): a request holding only dead gate reasons emits no repair, no blocked row and stays unconsumed; a live `SITE_PACKAGE_TEXT_REPEAT` still emits repair while a dead `SITE_PACKAGE_CSS_CONTENT` reason is dropped from `repair.items`; all 55 pre-existing cases stay green (their plain-string reasons are never gate-shaped so they pass through verbatim).

## 3. Read-first list

- `issues/open/network-distinct-values/network-text-gates/plan.md` — D11 (G7)
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the `reviewRequest` branch at `repair === 'not-repair' && pkg !== null && reviewRequest !== null && !isConsumed(...)` (~:649): `reasons = reviewRequest.reasons ?? []` is the filter point; `loadNetwork` (:~117) returns `{config, siteIds, configInputPath, ledger}` (`ledger: null` under `--root`); `artifactRoot`, `netRel`
- `.claude/skills/_shared/libraries/network-text/gate.ts` — `gateNetworkText`, `designReasonsForSite`, `builtSiteIds`
- `.claude/skills/_shared/libraries/design-review-request.ts` — request schema
- `.claude/skills/design-satellite-homepage/SKILL.md` — Phase lane step 5 line to update (names the collector-backed pass + CSS rule)
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — locked tests; `fixtureNetwork` now stages full collector surfaces (weave-manifest, frontmatter pages, full-shape package manifests, chrome.html)
- `.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns:

- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: inside the `reviewRequest` branch, before `reasons = ...`, compute the site's current gate reasons once per run via a lazy memo:
  ```ts
  let gateMemo: Promise<NetworkTextGateResult | null> | null = null;
  const currentGateReasons = async (siteId: string): Promise<string[] | null> => {
    if (gateMemo === null) {
      gateMemo = (async () => {
        try {
          const effectiveLedger = ledger ?? {
            sites: config.sites.map((site) => ({ site_id: site.site_id, current_state: 'building' })),
            phase_log: [], update_cycles: [],
          };
          return await gateNetworkText({
            artifactRoot, ledger: effectiveLedger as NetworkLedger, config: config as never,
            workedSiteIds: [],
          });
        } catch { return null; }
      })();
    }
    const gate = await gateMemo;
    if (gate === null || gate.inputFailures.length > 0) return null; // cannot prove absence: keep every reason
    return designReasonsForSite(gate, siteId);
  };
  ```
  Then `reasons` = `(reviewRequest.reasons ?? []).filter(r => !isGateReason(r) || current.includes(r))` where `isGateReason` matches `^SITE_PACKAGE_(TEXT_REPEAT|CSS_CONTENT):` and `current` is null → keep all. Empty result → leave `repair` as `'not-repair'` (do not set repair/requestPath). Types: the synthesized ledger needs the fields `siteModes`/`affectedSites`/`openCycleSite` read — check `NetworkLedger`'s real shape and cast the minimal fixture. Put `gateMemo`/`currentGateReasons` at module or loop-outer scope so one prep run collects at most once.
- `.claude/skills/design-satellite-homepage/SKILL.md`: step 5 wording — the network pass is the collector-backed comparison and adds `SITE_PACKAGE_CSS_CONTENT`; one line.

## 5. Do-not, reasons and exceptions

- Do NOT touch `isConsumed`, `DESIGN_REPAIR_ALLOWANCE`, the blocked-row path or `repairs_used` (B6 unchanged) — only the reasons list entering the repair decision is filtered.
- Do NOT filter non-gate reasons — byte equality on the two known prefixes only.
- Do NOT run the collection when no unconsumed request exists in the run (the memo stays cold — `--root` fixtures without requests pay zero collection; the top-level `await loadNetwork()` means the memo must live inside the site loop's branch).
- Do NOT consume or rewrite the request file (G7 stores nothing).
- Mismatch rule: a locked test that stays red after correct code returns as mismatch.

## 6. Ordered steps

1. Read the branch + gate module; add imports + memo + filter.
2. Run §7.
3. Update the SKILL.md line.

Advisory size: 2 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name u4b-prep -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`

## 8. Done-when, evidence and report

§7 green, commits on HEAD, report fields filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
