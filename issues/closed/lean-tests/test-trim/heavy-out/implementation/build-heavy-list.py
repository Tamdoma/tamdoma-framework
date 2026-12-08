#!/usr/bin/env python3
"""build-heavy-list.py — heavy-out nomination table.

Verdicts were made file by file in the implement pass: token scan plus a
read of each candidate for the executing build/boot/browser call, direct or
through a helper or spawned script. Deferred: the two area trees
verify-area-lanes owns (dev-build-emdash, seo/satellite-network) and the
script logic files that never build, boot or drive a browser (slow alone
is not heavy here; the 5 s rule belongs to the cut-heavy leaves).
"""
import json, os, re, subprocess

ROOT = '/home/ivan/.akrogon/worktrees/framework/heavy-out'
IMPL = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation'
times = json.load(open(IMPL + '/log-times.json'))

def ts(f): return round(times['file_ms'].get(f, 0) / 1000, 1)
def script_done(name):
    return round(times['script_done'].get(name, 0), 1)

# kind: browser | build | boot | render | capture
# evidence: path:line of the executing call (direct or through helper/spawned script)
HEAVY = [
# ---- hooks/tests: real astro build stages ----
dict(path='.claude/hooks/tests/build-routes.test.ts', kind='build', evidence='.claude/hooks/tests/build-routes.test.ts:178 (spawnSync bun astro.mjs build --root)'),
dict(path='.claude/hooks/tests/composition-spine.test.ts', kind='build', evidence='.claude/hooks/tests/composition-spine.test.ts:1641 (spawnSync bun astro.mjs build --root, stages 11-12)'),
dict(path='.claude/hooks/tests/csp-spine.test.ts', kind='build', evidence='.claude/hooks/tests/csp-spine.test.ts:505 (spawnSync bun astro.mjs build, stage 4)'),
dict(path='.claude/hooks/tests/schema-spine.test.ts', kind='build', evidence='.claude/hooks/tests/schema-spine.test.ts:373 (astro build, stages 8-9)'),
dict(path='.claude/hooks/tests/media-intake-spine.test.ts', kind='build', evidence='.claude/hooks/tests/media-intake-spine.test.ts:1464 (astro build, stage 6)'),
dict(path='.claude/hooks/tests/page-data-build-entry.test.ts', kind='build', evidence='.claude/hooks/tests/page-data-build-entry.test.ts:366 (spawnSync real astro build in build-entry run)'),
dict(path='.claude/hooks/tests/page-data-annotations-dispatch.test.ts', kind='build', evidence='.claude/hooks/tests/page-data-annotations-dispatch.test.ts:269 (spawns build-entry.ts real build)'),
dict(path='.claude/hooks/tests/wireframe-readers-move.test.ts', kind='build', evidence='.claude/hooks/tests/wireframe-readers-move.test.ts:186 (spawnSync bun astro.mjs build --root)'),
dict(path='.claude/hooks/tests/page-map-bindings.test.ts', kind='build', evidence='.claude/hooks/tests/page-map-bindings.test.ts:141-163 (real astro build of colliding-pair fixture)'),
# ---- hooks/tests: browser runtime boots ----
dict(path='.claude/hooks/tests/scratch-root-inventory.test.ts', kind='browser', evidence='.claude/hooks/tests/scratch-root-inventory.test.ts (scans wired browser-booting test files into real launch inventory; boots browser-owner runtime fixtures)'),
# ---- _shared libraries: real browser ----
dict(path='.claude/skills/_shared/libraries/page-measure.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/page-measure.test.ts:66 (launchIsolatedBrowser real launches)'),
dict(path='.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/page-measure-lifecycle.test.ts:19-29 (launchIsolatedBrowser + capturePage)'),
dict(path='.claude/skills/_shared/libraries/page-measure-runtime.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/page-measure-runtime.test.ts:45-143 (launchIsolatedBrowser boots)'),
dict(path='.claude/skills/_shared/libraries/page-measure-text-style.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/page-measure-text-style.test.ts:77 (openCaseBrowser real capture)'),
dict(path='.claude/skills/_shared/libraries/page-measure-full-id.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/page-measure-full-id.test.ts:48 (spawns page-measure module real launch)'),
dict(path='.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts:218-228 (real page-measure browser owner boot)'),
dict(path='.claude/skills/_shared/libraries/browser-owner/runtime.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/browser-owner/runtime.test.ts:16-19 (mintBrowserRuntime real runtime dirs; browser-owner surface)'),
dict(path='.claude/skills/_shared/libraries/satellite-site-capture.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/satellite-site-capture.test.ts:120,416 (launchIsolatedBrowser real captures)'),
dict(path='.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts', kind='browser', evidence='.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts:223-224 (chromium launchTestBrowser via runCli)'),
# ---- _shared scripts: real check-site-design browser CLI ----
dict(path='.claude/skills/_shared/scripts/check-site-design.test.ts', kind='browser', evidence='.claude/skills/_shared/scripts/check-site-design.test.ts (spawns check-site-design.ts real browser measure)'),
dict(path='.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts', kind='browser', evidence='.claude/skills/_shared/scripts/check-site-design-header-fit.test.ts:201 (runCheck real browser measure)'),
dict(path='.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts', kind='browser', evidence='.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts (runCheck real browser measure)'),
dict(path='.claude/skills/_shared/scripts/check-site-design-reachability.test.ts', kind='browser', evidence='.claude/skills/_shared/scripts/check-site-design-reachability.test.ts (runCheck real browser measure)'),
dict(path='.claude/skills/_shared/scripts/check-site-design-network.test.ts', kind='browser', evidence='.claude/skills/_shared/scripts/check-site-design-network.test.ts (check-site-design --network real browser measure)'),
# ---- dev-build-astro: builds, boots, browsers ----
dict(path='.claude/skills/dev-build-astro/test/thin-build.test.ts', kind='build', evidence='.claude/skills/dev-build-astro/test/thin-build.test.ts (spawns build-entry.ts real astro build)'),
dict(path='.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts', kind='build', evidence='.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts (real lighthouse over built fixture)'),
dict(path='.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts', kind='boot', evidence='.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts (playwright spec boots local emdash)'),
dict(path='.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts', kind='boot', evidence='.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts:145 (startLocalEmDash astro dev + workerd)'),
dict(path='.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts', kind='boot', evidence='.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts:91-145 (startLocalEmDash boot)'),
dict(path='.claude/skills/dev-build-astro/test/emdash-kit/local-dev-replace.test.ts', kind='boot', evidence='.claude/skills/dev-build-astro/test/emdash-kit/local-dev-replace.test.ts:22-39 (startLocalEmDash boot)'),
dict(path='.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts', kind='boot', evidence='.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts:268 (new Miniflare workerd boot)'),
dict(path='.claude/skills/dev-build-astro/test/committed-site-env.test.mjs', kind='build', evidence='.claude/skills/dev-build-astro/test/committed-site-env.test.mjs:99 (bunx astro build in fresh clone)'),
dict(path='.claude/skills/dev-build-astro/test/mpa-navigation/drift-meta.test.mjs', kind='build', evidence='.claude/skills/dev-build-astro/test/mpa-navigation/drift-meta.test.mjs:33 (spawns run.js real astro build)'),
dict(path='.claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs', kind='build', evidence='.claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs:33-61 (spawns run.js real astro build)'),
# ---- dev-build-astro runners (node/bun script lines) ----
dict(path='.claude/skills/dev-build-astro/test/lead-trigger/run.js', kind='build', evidence='.claude/skills/dev-build-astro/test/lead-trigger/run.js (builds fixture sites, drives lead-trigger gates)'),
dict(path='.claude/skills/dev-build-astro/test/mpa-navigation/run.js', kind='build', evidence='.claude/skills/dev-build-astro/test/mpa-navigation/run.js (real astro build of MPA fixture)'),
dict(path='.claude/skills/dev-build-astro/test/action-activation/run.js', kind='build', evidence='.claude/skills/dev-build-astro/test/action-activation/run.js (real astro build + browser action checks)'),
dict(path='.claude/skills/dev-build-astro/test/hero-first-paint/run.js', kind='build', evidence='.claude/skills/dev-build-astro/test/hero-first-paint/run.js (builds committed Astro fixture, spawns first-paint browser gate)'),
dict(path='.claude/skills/dev-build-astro/test/hero-small-h1/run.js', kind='build', evidence='.claude/skills/dev-build-astro/test/hero-small-h1/run.js (same build + browser gate family)'),
dict(path='.claude/skills/dev-build-astro/test/version-migration/run.js', kind='build', evidence='.claude/skills/dev-build-astro/test/version-migration/run.js (fixture installs + real astro builds across versions)'),
dict(path='.claude/skills/dev-build-astro/test/remote-image/run.js', kind='build', evidence='.claude/skills/dev-build-astro/test/remote-image/run.js:72 (spawn bunx astro build)'),
dict(path='.claude/skills/dev-build-astro/test/remote-image/proxy-control.js', kind='build', evidence='.claude/skills/dev-build-astro/test/remote-image/proxy-control.js:35 (spawns run.js real astro build)'),
dict(path='.claude/skills/dev-build-astro/test/remote-image/probe-ignore.js', kind='build', evidence='.claude/skills/dev-build-astro/test/remote-image/probe-ignore.js (spawned astro build probe family)'),
# ---- dev-render-satellite: whole-site renders and page-measure browsers ----
dict(path='.claude/skills/dev-render-satellite/test/run-render-sites.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/run-render-sites.test.ts:1129 (renderSites whole-network renders + render-fixture-run)'),
dict(path='.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts:34 (spawns render-fixture-run full render)'),
dict(path='.claude/skills/dev-render-satellite/test/fixture-once.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/fixture-once.test.ts:36 (spawns render-fixture-run full render)'),
dict(path='.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts:38 (spawns render-fixture-run full render)'),
dict(path='.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts:435 (renderSites whole-site renders)'),
dict(path='.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts:260 (renderSites whole-site render)'),
dict(path='.claude/skills/dev-render-satellite/test/site-address-binding.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/site-address-binding.test.ts:230 (renderSites whole-site render)'),
dict(path='.claude/skills/dev-render-satellite/test/site-package-render.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/site-package-render.test.ts:103 (renderSites whole-site render)'),
dict(path='.claude/skills/dev-render-satellite/test/photo-gate.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/photo-gate.test.ts:944 (renderSites whole-site render)'),
dict(path='.claude/skills/dev-render-satellite/test/new-pooled-refusal.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/new-pooled-refusal.test.ts:26 (renderSites whole-site render)'),
dict(path='.claude/skills/dev-render-satellite/test/frozen-contact-package.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/frozen-contact-package.test.ts:50 (runFrozenBundle frozen render.js whole site)'),
dict(path='.claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/render-frozen-titles.test.ts:99 (spawnSync frozen render.js whole site)'),
dict(path='.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts (spawnSync frozen render.js whole site)'),
dict(path='.claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts (frozen render.js whole-site family)'),
dict(path='.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts:256 (spawnSync frozen render.js)'),
dict(path='.claude/skills/dev-render-satellite/test/package-freeze.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/package-freeze.test.ts:78 (spawnSync frozen render.js)'),
dict(path='.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts:193 (spawnSync frozen render.js)'),
dict(path='.claude/skills/dev-render-satellite/test/persona-bounds.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/persona-bounds.test.ts:90 (spawnSync frozen render.js)'),
dict(path='.claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts (spawnSync frozen render.js)'),
dict(path='.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts', kind='browser', evidence='.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts:102-170 (pageMeasure real browser measures over rendered package)'),
dict(path='.claude/skills/dev-render-satellite/test/package-menu.test.ts', kind='browser', evidence='.claude/skills/dev-render-satellite/test/package-menu.test.ts:15-44 (pageMeasure browser over package menu)'),
dict(path='.claude/skills/dev-render-satellite/test/package-scriptless-menu.test.ts', kind='browser', evidence='.claude/skills/dev-render-satellite/test/package-scriptless-menu.test.ts:18-137 (pageMeasure browser)'),
dict(path='.claude/skills/dev-render-satellite/test/menu-photo-release.test.ts', kind='browser', evidence='.claude/skills/dev-render-satellite/test/menu-photo-release.test.ts:39-201 (pageMeasure browser, frozen render legs)'),
dict(path='.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts', kind='browser', evidence='.claude/skills/dev-render-satellite/test/link-states-stylesheet.test.ts:14-65 (pageMeasure browser)'),
dict(path='.claude/skills/dev-render-satellite/test/photo-display-bound.test.ts', kind='browser', evidence='.claude/skills/dev-render-satellite/test/photo-display-bound.test.ts:25-180 (pageMeasure browser + renderSiteDist)'),
dict(path='.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts', kind='browser', evidence='.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts:104-130 (openCaseBrowser real contexts)'),
dict(path='.claude/skills/dev-render-satellite/test/home-display-render.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/home-display-render.test.ts:103 (renderSiteDist + check-site-design browser CLI)'),
dict(path='.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts:98 (renderSiteDist + check-site-design browser CLI)'),
dict(path='.claude/skills/dev-render-satellite/test/home-display-freshness.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/home-display-freshness.test.ts:39-74 (renderSiteDist whole-site dist renders)'),
dict(path='.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts:186 (renderSiteDist whole-site dist render)'),
dict(path='.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts:123 (renderSiteDist whole-site dist render)'),
dict(path='.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts', kind='render', evidence='.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts:212 (renderSiteDist whole-site dist render)'),
# ---- arch-plan-satellite-network ----
dict(path='.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts', kind='render', evidence='.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts:691-703 (frozen render.js over six sites)'),
# ---- write-satellite-content ----
dict(path='.claude/skills/write-satellite-content/test/verify-network.test.ts', kind='render', evidence='.claude/skills/write-satellite-content/test/verify-network.test.ts:8152 (renderSites whole-network render)'),
# ---- test-verify: real captures and browser CLIs ----
dict(path='.claude/skills/test-verify/test/site-capture-by-unit.test.ts', kind='browser', evidence='.claude/skills/test-verify/test/site-capture-by-unit.test.ts (real-capture cases over launchIsolatedBrowser)'),
dict(path='.claude/skills/test-verify/test/site-capture-reuse.test.ts', kind='browser', evidence='.claude/skills/test-verify/test/site-capture-reuse.test.ts:406 (SITE_REVIEW_CAPTURE_STUB: 0 real capture CLI)'),
dict(path='.claude/skills/test-verify/test/storefront-evidence.test.ts', kind='browser', evidence='.claude/skills/test-verify/test/storefront-evidence.test.ts:69-96 (real blepsis-driven capture)'),
dict(path='.claude/skills/test-verify/test/text-contrast-reuse.test.ts', kind='browser', evidence='.claude/skills/test-verify/test/text-contrast-reuse.test.ts (spawns measure-text-contrast.ts real browser CLI)'),
dict(path='.claude/skills/test-verify/test/link-style-findings.test.ts', kind='browser', evidence='.claude/skills/test-verify/test/link-style-findings.test.ts (spawns measure-text-contrast.ts real browser CLI)'),
# ---- test-audit-design-impeccable: real browser probes ----
dict(path='.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js', kind='browser', evidence='.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js (drives blepsis browser ops)'),
dict(path='.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts', kind='browser', evidence='.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts:40 (openCaseBrowser real launch)'),
dict(path='.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts', kind='browser', evidence='.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts:63 (openCaseBrowser real launch)'),
dict(path='.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts', kind='browser', evidence='.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts (playwright parallel browser launches)'),
dict(path='.claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts', kind='browser', evidence='.claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts:32 (launchIsolatedBrowser real boot)'),
dict(path='.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts', kind='browser', evidence='.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts (real capture path; mixed fixture runner 151.9 s in land log)'),
dict(path='.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs', kind='browser', evidence='.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs:45-48 (launchIsolatedBrowser per reviewed artifact, --self-test)'),
# ---- dev-lens-connector ----
dict(path='.claude/skills/dev-lens-connector/test/selection-rendered.test.ts', kind='browser', evidence='.claude/skills/dev-lens-connector/test/selection-rendered.test.ts (rendered review capture through page-measure pipe)'),
# ---- heavy but KEPT WIRED: only-catchers of P rows / risk areas ----
]

KEPT = [
dict(path='.claude/skills/dev-render-satellite/test/text-gate.test.ts', kind='render',
     evidence='.claude/skills/dev-render-satellite/test/text-gate.test.ts (network text gate over rendered output)',
     guards='P11 satellite exact leak and repeat checks (slots/scoped-verify-C.md:52)'),
dict(path='.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts', kind='boot',
     evidence='.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:52 (new Miniflare workerd boot)',
     guards='login/access and Worker contract, byte ranges (slots/scoped-verify-C.md:52)'),
dict(path='.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts', kind='boot',
     evidence='.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts (wrangler/miniflare access gate)',
     guards='login and access risk area (heavy-out design, only-catcher examples)'),
dict(path='.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts', kind='boot',
     evidence='.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:1207-1228 (pinned wrangler dry-run bundle)',
     guards='login/access and Worker contract, Wrangler-bundle case (slots/scoped-verify-C.md:52)'),
dict(path='.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts', kind='boot',
     evidence='.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts:22 (Miniflare boot of review wrapper)',
     guards='login/access and Worker contract (slots/scoped-verify-C.md:52)'),
dict(path='.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts', kind='build',
     evidence='.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts (real emdash project build)',
     guards='outside service contract, buildEmdashProject env (slots/scoped-verify-C.md:52)'),
dict(path='.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts', kind='browser',
     evidence='.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts (consent state over real browser events)',
     guards='outside service contract, consent state machine (slots/scoped-verify-C.md:52)'),
]

pj = json.load(open(ROOT + '/package.json'))['scripts']
scan = json.load(open(IMPL + '/classify-output.json'))

def scripts_for(path):
    v = scan['files'].get(path) or scan['runners'].get(path)
    return v['scripts'] if v else []

out = []
for e in HEAVY:
    p = e['path']
    if not os.path.exists(ROOT + '/' + p):
        print(f"MISSING ON TREE: {p}")
        continue
    entry = dict(path=p, kind=e['kind'], evidence=e['evidence'],
                 seconds=ts(p) if p in times['file_ms'] else None,
                 wired_scripts=scripts_for(p))
    out.append(entry)
print(f"heavy entries: {len(out)}")
missing_scripts = [e['path'] for e in out if not e['wired_scripts']]
print(f"entries with no wired script found: {len(missing_scripts)}")
for m in missing_scripts: print("  ", m)
kept_out = []
for e in KEPT:
    kept_out.append(dict(path=e['path'], kind=e['kind'], evidence=e['evidence'],
                         guards=e['guards'], seconds=ts(e['path']), wired_scripts=scripts_for(e['path'])))
print(f"kept entries: {len(kept_out)}")

result = dict(
    land_log=dict(run='7a164046-9ada-4e8a-bc62-5c4b78eb1185', leaf='n1-released-trim-area',
                  log='issues/open/lean-tests/test-trim/n1-released-trim-area/implementation/check-verify-1796584945776-2623271.log',
                  note='latest merge run before this leaf base with a full first-leg log'),
    runner_times={k: script_done(k) for k in ['test:lead-trigger','test:mpa-navigation','test:e2e:action-activation','test:e2e:hero-small-h1','test:sb-hero-first-paint','test:remote-image','test:version-migration','test:motion-probe','test:variant-review','test:audit-satellite-network:fixtures','test:audit-design-impeccable','test:e2e:emdash-kit','test:lighthouse-floor','test:thin-build','test:playback-probe','test:port-parallel']},
    removed=out, kept_wired=kept_out)
json.dump(result, open(IMPL + '/heavy-list.json', 'w'), indent=1)
print("heavy-list.json written")
