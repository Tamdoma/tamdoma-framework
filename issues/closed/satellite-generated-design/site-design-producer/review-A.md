# Review A — site-design-producer

Base: `9a1a71726` — Head: `1143706d8` (verify ran on `4a0425998`; tip adds an empty trailer-citation commit).

## Criteria

1. Vendored `SKILL.md`/`LICENSE.txt` + `PROVENANCE.json` under `_shared/libraries/frontend-design/`, loaded by `site-design.md` and `site-design-repair.md`. Provenance records source path, marketplace `lastUpdated`, retrieval date, SKILL.md sha256, Apache-2.0 — the version pin the design names (no plugin version exists). `vendored-skill.test.ts` green (`check vendored-skill-test: 0`).
2. `check-homepage-directions.ts <directions> <config> <network_root>`: covers missing direction, missing/extra `kinds` idea vs each site's real `03-ia/sitemap.json` page kinds, duplicate direction and same-kind duplicate idea across sites, denylist on directions and ideas. `homepage-directions.test.ts` green (11/11); gate `args` gains `${network_root}` and `bindDeclaredKey` resolves it — the plan handoff carries `inputs.network_root` and `SKILL.md` declares the key typed `path`.
3. `SITE_PACKAGE_RULES` in `site-design.ts` is the one rule statement; `check-design-instructions.ts --check-subroutines` asserts the fenced block verbatim in both subroutines; the literal-coverage test pins every `SITE_PACKAGE_*` in the export. Green on lane (`check agreement: 0`, `check w1-tests: 0` — 77 tests).
4. `DESIGN_REPAIR_ALLOWANCE = 1`; prep blocks at `pkg.repairs_used >= 1` with a blocked row; verify `holdsAllowance` `< ALLOWANCE`; `repairs_used` resets only via operator redesign (cycle+1, repairs_used 0). Covered by design-prep, repair-regressions and the new verify allowancy tests — all green. Verified the surviving end-to-end path: verify emits a request, prep blocks it — verify's own homepage-design manifest read belongs to all-kind-design-review per the plan note.
5. Selection: package read at `site-design/manifest.json` (loose, `manifest_version !== 2 → null` so a v1 file planted there is no package); create only package-less AND unbuilt (`--root`: build-record absent; production: build-record absent AND open cycle entry baseline 'none' via `openCycleSite`/`cycleBaseline`); operator-named redesign regardless; repairs require a package; built package-less skipped; homepage-only dir never read. All cases green; `replay-no-design` F8b proves the probe enters build over a homepage-only site.
6. `chain-network-design-plan` mode `fixture` over committed `design-plan/` (`HAND-WRITTEN.md` label, widened directions covering both seed sitemaps' kinds, no client tokens — gated by the real 3-arg check inside `execChainDesignPlan`); `s2-network-design-plan` and `r4-site-2-repair` recordings deleted, `findDesignSource` + r4 copy leg removed, skips on `homepage-design/manifest.json` kept per plan. `homepage-chain-spine.test.ts` + `phases-run-fixture-network.test.ts` green (`check lane-spine: 0`).

## Verified live contracts

- `verification-gates.json` `${network_root}` binds via `bindDeclaredKey` → `handoff.inputs.network_root`; prep emits it on the plan handoff and the network-plan spec.
- `renderManifest`/`siteHandoff` unit `path` → `…/site-design/manifest.json`, `deliverable_dir` → `…/site-design/` — batch sync resolves the manifest the close reads.
- `photo-gate.ts` stamp moved to `site-design/binding-repair.json`; F4 green end-to-end (`check photo-gate-f4r: 0`). Legacy `homepage-design/` repairs can no longer be stamped — consistent with prep never reading that dir.
- `design-prep.ts`, `check-design-instructions.ts`, `record-homepage-chain.ts` no longer import `homepage-design-render.ts` (design surface rule): prep takes `RENDERER_VERSION` from `render-sites.ts`, the checker takes `SITE_PACKAGE_RULES`, the recorder takes `design-facts.ts`. `design-facts.ts` extraction preserves `instanceof DesignRenderHalt` (class moved once, re-exported) and the `OPENING` constant; `design-render.test.ts` green (9/9).
- `fetch-font.ts` emits the v2 font entry `{family, role, licence, licence_path, files:[{path, sha256, weight, style, first_screen}]}` with the validator's name decode; `site-design.md` instructs the `first_screen` flip.

## Checks

- `akrogon verify` on `4a0425998`: green, `verify cheap: 0` (`check-cheap-1793043669724-…`).
- Known-red, judged: `photo-gate` favicon-pins `RENDERER_RUNTIME_UNTESTED` (host Bun 1.4.4 vs runtimes.json 1.4.3) reproduces on base `9a1a71726` (`check photo-gate-base: 1`); `record-homepage-chain.test.ts` `palettePairFindings` ×2 read `recordings/s3-site-1-design/` deleted on the base by `ac808bebb`. `akrogon verify --known-red` exit 0.

## Docs

- `fixture-network/README.md` step table + homepage-chain section updated (fixture design-plan, deleted stage names); `satellite-network/README.md` names `site-design/` beside the legacy note. `.claude/skills/AREA.md` already describes `site-design.ts` accurately — no stale claims; nothing in it documents this leaf's changed behavior beyond what it says. No `AREA.md` in the reviewed diff.

## Nits

- N1 `homepage-design.ts` comment above `DESIGN_REPAIR_ALLOWANCE` still says "homepage-design repairs"; the constant now bounds site-design package repairs. Cosmetic wording; no behavior consequence today. Would promote only if a reader is shown to misapply the constant to the legacy dir.
- N2 `design-prep` emits `spec.kinds = direction?.kinds ?? {}` when a directions entry lacks the field — reachable only through an operator-authored file bypassing the gate (the dispatched path always passes `homepage-directions-valid` first). Deferred: no live path produces it; a defensive refuse would duplicate the gate's boundary guarantee.
- N3 `execChainVarietyReview` negative/accept legs are unreachable dead code while its `homepage-design/manifest.json` skip holds — intentional per plan D11 pending all-kind-design-review; the reads/`paths` list stays accurate for its remaining stages.

## Verdict

`nits`. All six criteria proven, checks green, base-reds judged, no Fixes.

## Next

`akrogon phase site-design-producer merge --slot A --verdict nits`
