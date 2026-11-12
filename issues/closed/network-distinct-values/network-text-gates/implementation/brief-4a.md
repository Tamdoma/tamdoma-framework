# Brief 4a — U4a: collector-backed `check-site-design.ts --network`

## 1. Goal

Re-base the `--network` branch of `check-site-design.ts` on the shared collector and gate (plan D8, D10): ledger-driven site modes replace bare-folder scanning, only `design`-lane findings are handled, requests keep today's file/merge, input failures refuse with no request, and `checkNetworkPackageSentences`/`packageSentences` are deleted. The gate module and `design-review-request.ts` are committed on your HEAD.

## 2. Acceptance criteria

`bun test --isolate ./.claude/skills/_shared/scripts/check-site-design-network.test.ts` passes (6 tests): a package-text repeat across two writable sites exits 1 printing `SITE_PACKAGE_TEXT_REPEAT` naming both sites + text and writes a request per carrier; clean exits 0 silently; a package `h1` equal to another site's plan `display_title` refuses on the carrier only (the measured bug criterion 7 names); a `live` (read-only) peer is compared but receives no request; a site missing `weave-manifest.json` exits 1 naming site+file with no request; a `content:"Read more now"` stylesheet exits 1 printing `SITE_PACKAGE_CSS_CONTENT` + site.

## 3. Read-first list

- `issues/open/network-distinct-values/network-text-gates/plan.md` — D8, D10
- `.claude/skills/_shared/scripts/check-site-design.ts:46-152` — the current `--network` branch: `ReviewRequest`/`REVIEW_REQUEST_SCHEMA`/`mergeReviewRequest` (now live in `.claude/skills/_shared/libraries/design-review-request.ts` — delete the local copies and import), the `perSite`/write loop to replace
- `.claude/skills/_shared/libraries/network-text/gate.ts` — `gateNetworkText`, `gateReport` (do NOT print it whole; print the design subset below), `designReasonsForSite`, `writeDesignRequests`, `builtSiteIds`
- `.claude/skills/_shared/libraries/site-design-constraint.ts` — `resolveNetworkId(artifactRoot, siteId)` (:194): reads `<root>/network.json` else `basename`; returns `{networkId}` or `{violation}` — the network check resolves the id with `resolveNetworkId(networkRoot, basename(networkRoot))` and prints the violation + exit 1 when it returns `{violation}`
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `readNetworkLedger(networkId)`, `readSatelliteConfig(networkId)` (control-root resolution via `TAMDOMA_TEST_SPEC_ROOT`/`CLAUDE_PROJECT_DIR` already works for the spawned test)
- `.claude/skills/_shared/libraries/site-design.ts` — `checkNetworkPackageSentences` + `packageSentences` to delete (~:1030+; verify no other caller: `grep -rn "checkNetworkPackageSentences\|packageSentences" .claude/ | grep -v network.test`)
- `.claude/skills/_shared/scripts/check-site-design-network.test.ts` — the locked tests; note `runNetwork` stages control+ledger under a throwaway root and sets `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`
- `.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns:

- `.claude/skills/_shared/scripts/check-site-design.ts` `--network` branch: replace the `entries`/`checkNetworkPackageSentences` block with:
  ```ts
  const networkIdResult = resolveNetworkId(networkRoot, basename(networkRoot));
  if ('violation' in networkIdResult) { console.log(networkIdResult.violation.rule + ': ' + networkIdResult.violation.detail); process.exit(1); }
  const networkId = networkIdResult.networkId;
  const [ledger, config] = await Promise.all([readNetworkLedger(networkId), readSatelliteConfig(networkId)]);
  const gate = await gateNetworkText({
    artifactRoot: networkRoot, ledger, config,
    workedSiteIds: [],   // --network has no worked set: required = writable ∪ builtSiteIds inside the gate
    rendererUpgrade: <00-network/renderer-upgrade.json when present, same read the pin path uses>,
  });
  ```
  Pass `workedSiteIds: []` — the gate on your HEAD computes `required = worked ∪ writableModes ∪ builtSiteIds` internally (D10's required set).
  Then: input failures → `console.log('network-text-input ' + f.siteId + ' ' + f.file + ': ' + f.reason)` each + exit 1, no writes. Otherwise: for every site with `designReasonsForSite(gate, siteId)` non-empty, print each reason line; write requests via `writeDesignRequests(networkRoot, gate)`; exit 1. Exit 0 silent otherwise. Keep the `--network` usage error (exit 2) and the header comment updated to describe the collector-backed pass.
- `.claude/skills/_shared/libraries/site-design.ts`: delete `checkNetworkPackageSentences` and `packageSentences` (signpost 4a) and their now-unused imports/helpers (check `checkNetworkPackageSentences`'s deps — anything only it used goes with it).
- `.claude/skills/_shared/libraries/design-review-request.ts` is already on HEAD; this unit only imports from it.

Consumed: `gateNetworkText`, `designReasonsForSite`, `writeDesignRequests`, `mergeReviewRequest`, `REVIEW_REQUEST_SCHEMA`, `resolveNetworkId`.

## 5. Do-not, reasons and exceptions

- Do NOT touch `render-sites.ts`, `prepare-rendered-review.ts`, `design-prep.ts`, the gate module, tests — locked paths; mismatches return.
- Do NOT report the network clean on exit 0 (C3: exit 0 means the design lane has nothing to repair — print nothing).
- Do NOT write requests for input-failure runs (D10) and never for read-only/cycle-pages sites (handled inside `writeDesignRequests`; do not re-filter).
- Do NOT keep a fallback bare-folder scan when the control files are missing — `readNetworkLedger`/`readSatelliteConfig` errors propagate (a network root without a ledger is not a network).
- Mismatch rule: if the gate's required-set doesn't cover writable sites per D10, return a mismatch rather than changing the interface.

## 6. Ordered steps

1. Read `gate.ts` on HEAD; confirm required-set semantics for D10 (writable ∪ built; worked empty).
2. Rewrite the `--network` branch; move imports to `design-review-request.ts`.
3. Delete `checkNetworkPackageSentences`/`packageSentences` + dead helpers.
4. Run §7; check `bun run skills:typecheck` still passes for the file.

Advisory size: 2 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name u4a-network -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design-network.test.ts`
- `akrogon run-check --name u4a-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

§7 green, commits on HEAD, report fields filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
