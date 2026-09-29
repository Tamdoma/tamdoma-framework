# Review A — satellite-build

Base: `a96cd9eaf48495ec5b1bf7285256752d650adfed`
Reviewed head: `0f722250f77d1fe7b03784363b2598e2f1fc3cb7` (single commit, 76 files)
Debate: `no` — no positions/rebuttals exist, none expected.

## Verification evidence

Re-run on this worktree (2026-09-27):

- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing backlink-portfolio warnings only).
- `bun run test:audit-satellite-network`: all PASS, 0 FAIL (77 cases incl. renderer payload, IDENTITY_BINDING_MISMATCH, MISSING_INPUTS both contracts, #59, border pair, large-text boundaries).
- `bun run hooks:typecheck`: clean.
- Grep: no remaining `file://`/`pathToFileURL` in audit-core.ts; all `dev-anonymize-dom` changes are import repoint to `_shared/libraries/tree-hash` + the legacy fixture ledger corrected to `0.3.0`; `hashTree`/`walkFiles` deleted from audit-io.ts and audit payload uses shared `treeHash` (D1/D3).
- tree-hash.ts moved byte-identical (`diff` empty vs old path).
- `writeBuildRecord` hashes exactly the bytes `writeJsonAtomic` writes; `staleBuildInputs` names each input plus `site_url` (D2/D12); deploy renderer branch halts `MISSING_RECORDED_HASH`/`STALE_BUILD_DETECTED` naming inputs (e2e mutation table covers all 10 input keys + ledger/baseline/record-missing cases).
- No AREA.md files in the diff; no declared-path listing required.

## Findings

### F1 (Fix) — `RAW_HTML_IN_PAGE` never names the page, and halts on inline code spans

Criterion: brief 7 / D7 ("any other raw HTML halts **naming the page**").

`render-page.ts` `assertNoRawHtml(body)` and `extractAuthoredFooter` halt with `'raw <x> markup is not allowed in satellite pages'` / `'authored footer contains markup beyond a single <a>'` — neither carries `url_path`, `slug`, or file name, unlike sibling halts (`CONTENT_FRONTMATTER` names the file, `SCHEMA_PAYLOAD_MISSING` names the slug). On a multi-hundred-page content batch this gives the operator a tag name and no location.

Same function, second defect: `assertNoRawHtml` strips only fenced code before scanning (`bodyWithoutFences`), so an inline code span containing markup — `` `<div>` `` — halts as RAW_HTML_IN_PAGE even though markdown-it `html:false` renders it as escaped text. Reproduces on `assertNoRawHtml('use `<div>` tag')`.

### F2 (Fix) — `variant-assignment.ts` is not the design contract verbatim; the declared consumer cannot use it

Criterion: plan D8 ("Variant assignment module is design.md verbatim") and design "Variant assignment — satellite-review's repair script writes `review` assignments through this module".

Deviations from the design's verbatim interface:

- `source` accepts only `'fixture' | 'seeded'`; design requires `'seed' | 'fixture' | 'review'`. A `'review'` assignment written by satellite-review halts `VARIANT_ASSIGNMENT_INVALID` — the named consumer is broken by contract.
- File shape is `{assignment: {...}, variant_modules, seed}` vs design `{slots: {...}, site_id, renderer_version, source}`.
- `parseVariantAssignment` takes `(raw, expected)`; design signature is `parseVariantAssignment(siteRoot)`. `variantAssignmentPath` is not exported.
- `seededAssignment` is called with an explicit `moduleTable` param (design: `(siteId, seed, rendererVersion)` reading `VARIANT_MODULES`).

Also: `parseVariantAssignment` validates `slots` against the assignment file's own embedded `variant_modules` array. Design says old assignments validate against `renderers/<assignment.renderer_version>/modules.json` (the version's own frozen table). The embedded table happens to satisfy the removed-module test, but it is writable state, not the frozen table — drift in the file goes unchallenged.

### F3 (Fix) — `renderer_upgrade` cannot rebuild a previously rendered site

Criterion: D15 / brief "with an upgrade, the build writes a `renderer_upgrade` operator intent then rebuilds"; C13 recorded upgrade.

`resolveVariantAssignment` is called with the *target* bundle's `modules.json`. For a site that has rendered, `07-build/variant-assignment.json` carries `renderer_version` = old version; `parseVariantAssignment` then halts `VARIANT_ASSIGNMENT_INVALID` ('renderer_version old does not match new'). Every upgrade of an already-rendered site therefore halts mid-rebuild after the intent is recorded. The only tested upgrade path (`run-render-sites.test.ts`, `--upgrade`) runs on a first build where no assignment exists, so the defect is unexercised. Design does not define a delete-the-assignment step. Reproduces with: render a site pinned to version A → upgrade to B (where B's modules.json declares `renderer_version: B`) → halt.

### F4 (Fix) — #59 carrier repair is unwired: no production caller exists

Criterion: design "Owned: the #59 legacy carrier repair in the legacy build path" and brief 21's end-to-end intent.

`repairLegacyCarrierClasses` in contrast-core.ts is imported only by `test/run-fixtures.ts`. The C21 test manually calls it and injects the repaired class into the fixture HTML ("repair rewrites a tint carrier to base before dist lands"), simulating a step no code performs. A shipped legacy dist carrying `bg-surface-<other>` (e.g. `bg-surface-tint`, which passes `isSemanticCarrierToken` through the anonymizer unchanged per hash-css-classes.ts:310) still fails `validateStaticSemanticCarrier` admission (contrast-core.ts:393, "expected exactly one semantic surface class"). The parse half of #59 (`parseLegacyContrastTokens`) is wired and tested; the carrier half is dead code. Either the repair needs a production call site in the legacy path, or the criterion is unmet.

### Nits

- N1: `serveStatic` returns `port`/`requests` beyond the design signature (report L5) — needed by review-variants, harmless.
- N2: audit skill subroutines still list `07-build/anonymizer-summary.json` as a required input (`check-dom-uniqueness-deferred.md:27`, `check-generator-metadata.md:27-32`) though the renderer contract drops it — doc staleness (B-owned, recorded for visibility).
- N3: `renderSites` filters comparison payloads by `existsSync`, so a config site with no audit payload silently exits the comparison (D17 says every dist). Mild: comparison is read-only over peers.
- N4: closure check permits `bun:` builtins in the frozen bundle (report L4) — reasonable for `target: bun`; recorded.
- N5: `run-fixture-network.ts` writes a renderer-contract build record over an Astro-produced dist (0.4.0 fixture). Harness pragmatism; the audited bytes are not renderer output.

### Unresolved observations (accounted in verdict)

- brief 18 says "each page payload's `_identity_binding_hash`"; plan-script's `SiteSchema` emits the hash only at schema root. `assertIdentityBinding` checks the key wherever present in JSON-LD plus the root comparison — consistent with what exists, but if page-level embedding is intended later, absence would pass silently. Not raised as a defect since the emitter owns placement.

## Report cross-check

- Claims match evidence; L1/L2 pre-existing failures (lint baseline, `test:cf-workers-deploy`) are documented as base-verified.
- L3 comparison `skipped` semantics matches runNetworkComparison.
- Unverified C17 integration half is honestly flagged.

## Verdict

**fix** — F1 through F4 are concrete defects against named criteria (D7, D8, D15/C13, brief 21). Requesting `check.fix`.

---

# Re-check after check.fix r1

Prior reviewed head: `0f722250f77d1fe7b03784363b2598e2f1fc3cb7`
Repair head: `17cfef2aa` (22 files, +867/-399)
Scope: repair diff only.

## Verification evidence (re-run on repair head)

- `bun run test:render-satellite`: 11 pass, 0 fail incl. new `renderer_upgrade migrates the assignment` e2e (two-version temp copy: removed-module halt names site/slot/module, target-mismatch-without-upgrade halt names both versions, upgrade rewrites file preserving slots+source).
- `bun test` on render-page + variant-assignment + _shared libraries: 79 pass, 0 fail.
- `bun run test:renderer-expectations`: 4 PASS — expectations 1.0.0 reproduce unre-recorded, drift, old-pin, removed-module. Regenerated `render.js` produces byte-identical dist (proves seeded picks unchanged).
- `closure.json` verified manually: all 11 file hashes match contents; `bun` dropped from the import allowlist (B-F1).
- `bun run test:renderer-colour`: PASS + 6/6 negatives. `bun run hooks:parity`: 17/17. `test:audit-satellite-network` and `test:legacy-scoped-style`: green in the same background run (0 fail).
- Doc sweep: remaining `anonymizer-summary` claims in audit subroutines are now per-contract (A-N2 closed).

## Earlier findings — confirmed repaired

- F1 CONFIRMED: `assertNoRawHtml(body, urlPath)` and `extractAuthoredFooter(body, urlPath)` name the page in every RAW_HTML_IN_PAGE halt; inline code spans stripped (`CODE_SPAN_RE`) alongside fences. Tests assert the url_path appears and code-span markup passes.
- F2 CONFIRMED: verbatim interface restored — `variantAssignmentPath(siteRoot)`, `parseVariantAssignment(siteRoot)`, `seededAssignment(siteId, seed, rendererVersion)`, `VARIANT_SLOTS`, `VARIANT_MODULES`, `source: 'seed'|'fixture'|'review'`, `slots` shape. Slots validate against `renderers/<file.renderer_version>/modules.json` via `loadVariantModuleTable`, which halts `RENDERER_VERSION_UNAVAILABLE`/`RENDERER_MODULES_MALFORMED` on missing or mismatched tables. `review` source parses (unit test).
- F3 CONFIRMED: `migrateVariantAssignment` runs before the target bundle on upgrade — parses via the file's own frozen table, validates each slot against the target table, halts `VARIANT_ASSIGNMENT_INVALID` naming site/slot/module on a dropped module, and rewrites `renderer_version` preserving source. e2e green.
- F4 CONFIRMED: `repairLegacyCarrierClasses` moved to `semantic-carrier-contract.ts` (shared owner) and applied in `hash-css-classes.ts` at `rewriteClassValue` (HTML attrs, JS class strings) plus `repairCarrierToken` in CSS/selector rewrites — every carrier surface of the real pipeline. C21 now runs `runPipelineFromParts` on a dist carrying `bg-surface-tint` and asserts shipped classes are all closed-role. No manual injection remains.

## New-defect scan of the repair diff

- `CODE_SPAN_RE` over-strips on unpaired backticks (passes raw `<x>` after a lone tick) — markdown-it `html:false` escapes it anyway; not a defect.
- `repairLegacyCarrierClasses` collapsing `bg-surface-tint` onto an existing `bg-surface-base` leaves one class (Set-dedup) — correct.
- `deploy-core.ts` `renameTerminalDeployDir` gained an EEXIST/ENOTEMPTY retry loop — adjacent to the brief, harmless flake fix; noted, not blocking.
- `parseVariantAssignment` infers `site_id` from the siteRoot basename — consistent with the `<root>/<site_id>` layout everywhere it is called.

No blocking findings introduced by the repair.

## Re-check verdict

**ready** — all four F findings confirmed repaired with green evidence; no repair-introduced defects. Requesting `merge`.

---

# Merge

Rebase target `origin/main` = `a96cd9eaf` (base unchanged; rebase no-op, `git rebase origin/main` reported up to date). Head `17cfef2aa`.

Checks run post-rebase on the worktree (AKROGON_BASE `a96cd9eaf`):

- `hooks:parity` ×3 (parity, test, test_changed chains): 17 pass / 0 fail each.
- `contracts:verify` ×3: `contracts: ok` each (pre-existing backlink-portfolio warns).
- `hooks:selftest`: 1876 pass / 0 fail.

Push: `git push origin HEAD:main` → `a96cd9eaf..17cfef2aa` fast-forward; ancestry confirmed (`merge-base --is-ancestor`).

Phase: `merged`.
