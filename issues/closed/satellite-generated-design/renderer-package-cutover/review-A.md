# Review A: renderer-package-cutover

Base: `831ce1a57` (origin/main). Reviewed head: `e7ee2be67`. 19 commits, 192 files.

## Verification evidence

- `akrogon verify` receipt green on `ed0f7a104`; `check verify-head: 0` reused that receipt on the current tree (later commits are empty trailer carriers). Log: `implementation/check-verify-head-1793053169888-3345694.log`.
- Save-check reproduction of F1: `check carrier-gap: 0` — a site-1 package copy with `bg-surface-base text-role-body` removed from chrome exits 0 at `check-site-design.ts`. Log: `implementation/check-carrier-gap-1793053167720-3345470.log`.
- AREA.md / docs pointers: `site-package-render.ts`, `check-site-design.ts`, `site-design.ts`, `render-sites.ts` all exist; AREA.md line, SKILL.md scoping line and quickref notes describe the shipped behavior accurately. `arch-plan-satellite-network/SKILL.md` chrome-allocation text deleted with the retired `chrome-plan.ts`. Fixture README carries the new stage row.
- Reviewed the new module end to end (`site-package-render.ts`), the version gates in `runPipeline`/`renderSites`, `sitePackageHash` normalization, `checkPackageRender` rules, package favicon record + audit branches, freeze/expectations mode, chain executor wiring, `site-2-repair` fixture, and the post-rebase repairs (`SITE_PACKAGE_RULES` publication, `modules.json` filters, baseline re-record, `design-prep` pin).

## Findings

### Fix

**F1 — Save check passes a package the audited build refuses (criterion 8).**
The shared validator (`check-site-design.ts`: `validateSitePackage` + `checkPackageRender`) enforces no semantic-carrier rule. The audited build's `assertStaticContrastCarrier` requires every text element under exactly one `bg-surface-*` and one `text-role-*` — a requirement now owned by model-authored markup since the renderer emits no chrome surface classes post-cutover.

- **Realistic source**: the design model's package output. The producer doc (`units/site-design.md:34`) states the carrier rule in prose but nothing mechanically enforces it; a compliant-looking package without carriers passes validation. Proven live: `check carrier-gap` log — the committed site-1 package minus body carriers exits 0.
- **Consequence today**: a package passing the save check halts the audited build `CONTRAST_BACKGROUND_UNRESOLVED`. This exact failure already occurred inside the leaf: U5's first `chain-per-site-site-render` run halted NETWORK_BUILD_FAILED on site-2 contrast findings before the fixtures were patched.
- **Criterion hit**: criterion 8 verbatim — "a package that passes the save check cannot fail the build for a design reason." The build fails for exactly a design reason the save check accepted.
- **Fix direction**: express the carrier rule in the shared validator (`checkPackageRender` or `validateSitePackage`) — e.g. require each template/chrome to place its text-bearing binding expansion under a `bg-surface-*`/`text-role-*` carrier, or (weaker but simpler) require at least one `bg-surface-*` class on a chrome ancestor covering the bindings. A test asserting the carrier-less package exits 1 belongs beside `check-site-design.test.ts`'s corrupted-template cases.

## Everything else

- Frozen-bundle hygiene: `renderers/1.12.0/` ships `render.js`, `closure.json`, `runtimes.json`, `assets/` with no pooled files; `importCheck` builtins-only holds; expectations `1.12.0.json` recorded through the real freeze path.
- Refusal boundary proven both modes: pre-pass in `renderSites` + `runPipeline` internal gate both throw `SITE_PACKAGE_MISSING`/`SITE_PACKAGE_VERSION_UNSUPPORTED` before any write.
- `sitePackageHash` excludes `acceptance` — prevents the permanent-stale bug; `input_hashes.design` is the same key for both formats (D8).
- Test changes carry `Test-Change:` trailers; deleted pooled tests cite B-package/B-contact; re-recorded plumbing baseline cites its capture procedure.
- `og:image` = `/favicon.png`, `{{{items}}}` title+link-only, `apply-review-repair.ts` pooled-only, `hero-*` figures inline — all match the plan's recorded open limitations.
- `_shared/` broad run shows two Playwright `test()` errors in upstream fixture `.spec.ts` files (runner mismatch, files untouched by the leaf); not leaf-caused.
- `chain-per-site-display-copy`/`check-home-display` remain in the chain lane though the package renderer never reads `home-display.json` — plan records this as the producer leaf's call (open limitation), not a defect here.

## Verdict

**fix** — F1 blocks criterion 8.
