# jsonld-slot-fill — implement report (slot A)

Base at implement start: `110489c79d` → refreshed to `7ecb37d31d` before final proof. Head: `f62756366e`.

Refresh record: fetch+rebase before units — base `110489c79d` (no conflict; the planning test commit replayed `cc7319cbaf`→`3a2cab3640`). After U3 — base `7ecb37d31d` (two unrelated commits landed on main: `chore(part-label-headings)` trailers + `test(part-label-headings)`; no conflicts).

## Changed files and reasons

| Commit | Files | Why |
|---|---|---|
| `78f593701f` | `test-audit-satellite-network/scripts/jsonld-markers.ts` (new), `audit-core.ts` (+import, call first in `checkSchemaValidity`) | D5: refuse `content-weaver:` in package-site dist HTML, `JSON_LD_MARKER_UNRESOLVED` naming site, page, recorded pin + semver-max renderer; `hasSitePackage` gate |
| `f50a1d5abd` | `site-dist.ts` (`SitemapPage.providers`/`provider_name`, `fillSchemaPayload`, `collectSources` wiring), `render-page.ts` (`bodyPlainText`), `render-sites.ts` (`RENDERER_VERSION 1.13.2`), `arch-discover-page-schema/{schema.schema.json,slots.md,process.md,SKILL.md}`, `dev-render-satellite/SKILL.md`, `renderers/1.13.2/`, `test/fixtures/renderer-expectations/1.13.2.json` | D1–D4, D6: fill/remove/halt marker resolution + freeze outputs |
| `5204293fc6` | `dev-render-satellite/test/jsonld-slot-fill.test.ts` | A's cited expectation corrections: `webpage.name` binds `persona.business_name` (real emitted value `Local Column Column Alder Works`); `acceptedAnswer.text` read through `QAPage.mainEntity` (template nesting) |
| `f782ae66ec` | `renderers/1.13.2/runtimes.json` | Bun 1.4.3 reproduce run appended the runtime (the record-expectations runner's own write) |
| `f62756366e` | `homepage-chain/audit-evidence/manifest.json` | Re-captured at renderer 1.13.2 (`captured_at`, `evidence_key`, `versions.renderer_version`) |

Worker commits landed by cherry-pick (`78f593701f` from u2 worktree, `f50a1d5abd` from u1 worktree); both worker worktrees removed. U3 (evidence re-capture) ran by A: command-only unit, no code surface.

## Worker returns

- u1 (`3c0f17cc67`→`f50a1d5abd`): tests 6 pass / 2 fail at return with two mismatches — M1 `webpage.name` expected `"Home"` but template binds `persona.business_name`; M2 answer text nested under `QAPage.mainEntity` (fill itself verified correct in emitted dist). Both were A-side expectation errors in the committed criteria file; corrected in `5204293fc6` under the cited-expectation rule. Known limitation noted: `renderers/1.13.2/` ships no `modules.json`, matching 1.13.1 (package-era shape).
- u2 (`7ea2147387`→`78f593701f`): all 3 schema-validity cases pass, typecheck green, no mismatches.

## Proofs (command — head — result)

- `akrogon run-check --name jsonld-fill -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts` — `5204293fc6` — 8 pass 0 fail. `check jsonld-fill: 0 .../check-jsonld-fill-1793276124927-1384730.log`. Covers criteria 1–4 (fill correctness per site type, node removal + @id strip, SCHEMA_SLOT_UNRESOLVED naming site/slug/path, pin/upgrade resolution, 1.13.1 marker-emitting contrast, frozen 1.13.2 bundle leg).
- `akrogon run-check --name jsonld-markers -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only schema-validity` — `f62756366e` — 3 pass (refusal `JSON_LD_MARKER_UNRESOLVED` naming `site-1`/`index.html`/`1.x.y`; marker-free passes; pooled unscanned). `check jsonld-markers: 0 .../check-jsonld-markers-1793276130773-1385045.log`. Criterion 5.
- `akrogon run-check --name satellite-fixture-network -- bun run test:satellite-fixture-network` — `d3bf40ab5` (pre-rebase sha; inputs unchanged by rebase) — pass incl. `CHAIN_EVIDENCE_STALE`. `check satellite-fixture-network: 0 .../check-satellite-fixture-network-1793277011042-1849800.log`. Criterion 6. Wall time ~13s in verify, ~80s capped suite.
- `akrogon run-check --name review-contracts -- bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` — `f62756366e` — 11 pass. `check review-contracts: 0 .../check-review-contracts-1793277016293-1892237.log`. Criterion 7 (enum diffed: 4 slots removed; slots.md carries `` `content-weaver:` `` only for live slots).
- `akrogon run-check --name renderer-expectations-bun143 -- ~/.bun/bin/bun .claude/skills/dev-render-satellite/test/record-expectations.ts` — `f62756366e` — all frozen versions reproduce on Bun 1.4.3; `1.13.2` pass appended the runtime; `current source reproduces frozen 1.13.2`. `check renderer-expectations-bun143: 0 .../check-renderer-expectations-bun143-1793276238793-1397938.log`. ~5 min wall.
- `akrogon verify` — `f62756366e` — `verify leaf f62756366e11899f897b0f004696b29cc28badc8: green`. Every `checks.cheap` command on a fresh checkout; receipt written.

## Slow run record — chain-evidence capture (U3, live lighthouse/Playwright/blepsis)

- Run 1 (`check chain-evidence-capture: 1 .../check-chain-evidence-capture-1793276136898-1385184.log`): `RENDERER_RUNTIME_UNTESTED` — freeze recorded Bun 1.4.4 only; the capture child runs `~/.bun/bin/bun` 1.4.3 (repo PATH resolves `/usr/bin` first; the script's spawn env resolves `~/.bun`). Fix in-branch: `~/.bun/bin/bun record-expectations.ts` reproduce run green → `runtimes.json` gained `1.4.3` (`f782ae66ec`). Prior freezes did the same for both Buns.
- Run 2 (`check chain-evidence-capture: 1 .../check-chain-evidence-capture-1793276507700-1405017.log`): site-2 captured; site-1 `CHAIN_FONT_REFUSED` — `cdp_timeout` `Target.getTargets`, `retryable:true`. No cause in the leaf diff → one retry.
- Run 3 (`check chain-evidence-capture-2: 0 .../check-chain-evidence-capture-2-1793276982814-1545560.log`): all three sites captured (site-1, site-2 → v1; site-2-repair → v2). `run1`/`run2` inconsistency recorded per retry rule.
- Reused stages: the capture planner reported `live=[site-1,site-2,site-2-repair] replay=[]`; blocked checks: none. Wall ~11 min total.

## Plan deviations

- `renderer-pair-release.test.ts` `NEW_VERSION`/`PREVIOUS_VERSION` not bumped (per-release pair proof for 1.11.1's SEMANTIC_CONTRAST; its byte-identity case already covers 1.13.2 as an "earlier" dir). Recorded in plan.md Implementation notes.
- `bodyPlainText` joins blocks with a single space (committed test's `expectedPlain` contract), not `\n` as D2 guessed — no criterion impact.
- Removal is keyed to the nearest enclosing `@type` object (nested markers drop the inner node, e.g. a hypothetical nested FAQPage), satisfying the top-level template case and the defensive hand-written case.
- U3 ran by A rather than a worker: script output only, no owned code surface.

## check.fix round 1 (2026-10-29)

B's check.repair repaired F1 (`76a8c68b1` reproduction, `ff83da76b` helper fix: `linkOrSandboxClaude` links repo-root `shared/`). Handed to A: F2, F3. Repaired head at pass start: `ff83da76b`; final head `ed3aad511` (no main movement during the pass; refresh confirmed `AKROGON_BASE ce138ba634`).

- **F2** (`132e96f8a`): `menu-photo-release.test.ts` recordless assertion corrected `RELEASE_VERSION`→`RENDERER_VERSION`, citing brief criterion 4 and B's `check B-render-suite` output. Reproducing command rerun green: `check render-suite: 0 .../check-render-suite-1793277884315-2464346.log` — 216 pass / 0 fail on `ed3aad511` (B's runner `test:render-satellite`, which previously showed 6 fail).
- **F3** (`ed3aad511`): criteria file extended — frozen-bundle legs for site-1/site-3/site-4 with the 1.13.1 marker contrast each; every emitted `description` asserted equal to the page's `meta_description` (pages without description nodes assert nothing — `thank_you`); QA `acceptedAnswer.text` asserted to `expectedPlain` exactly; `topic_cluster` question list asserted membership/order/positions/URLs. Deliberate break red first (`description` fill `+"!"`, bundle `position: index + 100`): `check jsonld-fill-f3-red2: 1 .../check-jsonld-fill-f3-red2-1793277838223-2439499.log`; green after restore: `check jsonld-fill: 0 .../check-jsonld-fill-1793277848431-2451840.log` — 10 pass.
- `akrogon verify` on `ed3aad511`: `verify leaf ed3aad511a9d1e265b939b7ba0bc5019e6cfc599: green`.

## Known limitations

- `renderers/1.13.2/` ships no `modules.json` — package-era bundles ship none; `loadVariantModuleTable` isn't in the package path.
- `@id`-reference stripping handles `{"@id": <removed>}` object values; a bare-string `@id` ref would pass through — no template emits string refs.
- Criterion 4 byte-identity rests on the existing `renderer-pair-release` test (green in `verify`); 1.13.2 is covered as an earlier-dir.
- Unverified criteria: none.
