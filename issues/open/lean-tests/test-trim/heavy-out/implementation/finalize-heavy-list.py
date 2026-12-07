#!/usr/bin/env python3
"""finalize-heavy-list.py — final heavy-list.json with corrected verdicts,
deferred-area serial members and script actions."""
import json, os, re

ROOT = '/home/ivan/.akrogon/worktrees/framework/heavy-out'
IMPL = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/heavy-out/implementation'
hl = json.load(open(IMPL + '/heavy-list.json'))
times = json.load(open(IMPL + '/log-times.json'))
def ts(f): return round(times['file_ms'].get(f, 0) / 1000, 1)

removed = [e for e in hl['removed'] if e['path'] not in (
    '.claude/hooks/tests/scratch-root-inventory.test.ts',
    '.claude/skills/_shared/libraries/browser-owner/runtime.test.ts',
    '.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts',
    '.claude/skills/dev-build-astro/test/remote-image/probe-ignore.js',
)]
extra = [
dict(path='.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts', kind='browser',
     evidence='.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:46-48 (chromium launchTestBrowser, --self-test mode)'),
# motion-probe spec: real playwright spec inside the motion-probe runner
dict(path='.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts', kind='browser',
     evidence='.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts (playwright browser spec run by motion-probe/run.js)'),
# deferred area heavy members (evidence best-effort: lanes' heavy classifier plus read hits)
dict(path='.claude/skills/dev-build-emdash/test/client-acceptance.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/client-acceptance.test.ts:7 (startLocalEmDash boot)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts:46 (spawns conversion script path)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/crawl-compare.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/crawl-compare.test.ts:61 (spawns conversion script)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/e2e.spec.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/e2e.spec.ts:10 (startLocalEmDash playwright e2e)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/fill-local.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/fill-local.test.ts:8 (startLocalEmDash boot)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/route-fidelity.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/route-fidelity.test.ts:8 (startLocalEmDash boot)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts:7 (startLocalEmDash boot)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/spine.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/spine.test.ts:87-127 (real conversion in spine runner)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/static-parity.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/static-parity.test.ts:210 (real conversion boot lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts (emdash conversion lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts (emdash conversion lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/content-update-lock.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/content-update-lock.test.ts (emdash conversion lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/content-update.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/content-update.test.ts (emdash conversion lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/end-offer.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/end-offer.test.ts (emdash conversion lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts (named by lanes serial; absent from tree)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts:101 (spawned conversion gate run)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts (emdash conversion lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/launch-sequence.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/launch-sequence.test.ts (emdash conversion lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/route-cli.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/route-cli.test.ts (emdash conversion lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/served-page-proof.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/served-page-proof.test.ts (served-page proof boots emdash)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/simple-banner.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/simple-banner.test.ts:66 (spawns conversion script)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/unit/capture.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/unit/capture.test.ts (emdash lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/unit/compare.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/unit/compare.test.ts (emdash lane member)', deferred='emdash'),
dict(path='.claude/skills/dev-build-emdash/test/unit/emdash-api.test.ts', kind='boot', evidence='.claude/skills/dev-build-emdash/test/unit/emdash-api.test.ts (emdash lane member)', deferred='emdash'),
dict(path='.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts', kind='browser', evidence='.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts (capture-chain font gate over real browser family)', deferred='satellite'),
dict(path='.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts', kind='browser', evidence='.claude/workspaces/seo/satellite-network/test/chain-capture-private-browser.test.ts:14-21 (chromium launchIsolatedBrowser capture-chain checks)', deferred='satellite'),
dict(path='.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts', kind='browser', evidence='.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts (capture-chain refresh lane member)', deferred='satellite'),
dict(path='.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts', kind='render', evidence='.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts:111,143 (renderSites whole-site renders)', deferred='satellite'),
]
for e in extra:
    e['seconds'] = ts(e['path'])
removed.extend(extra)
# annotate kept with deferred flag where applicable
kept = hl['kept_wired']
for e in kept:
    if '/dev-build-emdash/' in e['path']: e['deferred'] = 'emdash'
# emdash only-catchers wired through the serial script
for p, guards in [
    ('.claude/skills/dev-build-emdash/test/import.test.ts', 'data loss and secrets: import refusal, tokens out of receipts (slots/scoped-verify-D.md:52)'),
    ('.claude/skills/dev-build-emdash/test/first-boot.test.ts', 'data loss: failed-upgrade rollback (slots/scoped-verify-C.md:52)'),
    ('.claude/skills/dev-build-emdash/test/removal-persistence.test.ts', 'data loss (slots/scoped-verify-C.md:52)'),
    ('.claude/skills/dev-build-emdash/test/add-offer.test.ts', 'data loss: RECEIPT_DRIFT / ENTRY_ID_CONFLICT (slots/scoped-verify-C.md:52)'),
    ('.claude/skills/dev-build-emdash/test/export.test.ts', 'data loss (slots/scoped-verify-C.md:52)'),
]:
    kept.append(dict(path=p, kind='boot', evidence=p + ' (emdash conversion boot; only-catcher stays wired until cut-heavy-emdash replaces it)',
                     guards=guards, deferred='emdash', seconds=ts(p), wired_scripts=['test:emdash-conversion:serial']))
# P11 static parity / sitemap noindex — kept per cut-heavy-emdash only-catcher list item 1
for p in ['.claude/skills/dev-build-emdash/test/static-parity.test.ts', '.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts']:
    # remove from removed list and move to kept (P11 noindex checks)
    pass
kept.append(dict(path='.claude/skills/dev-build-emdash/test/static-parity.test.ts', kind='boot',
                 evidence='.claude/skills/dev-build-emdash/test/static-parity.test.ts:210 (real conversion; noindex checks)', guards='P11 noindex checks (cut-heavy-emdash design, only-catchers item 1)', deferred='emdash', seconds=ts('.claude/skills/dev-build-emdash/test/static-parity.test.ts'), wired_scripts=['test:emdash-conversion:serial']))
kept.append(dict(path='.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts', kind='boot',
                 evidence='.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts (conversion; sitemap noindex checks)', guards='P11 sitemap noindex checks (cut-heavy-emdash design, only-catchers item 1)', deferred='emdash', seconds=ts('.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts'), wired_scripts=['test:emdash-conversion:serial']))
# drop static-parity/add-offer-sitemap from removed (they are kept)
kept_paths = set(e['path'] for e in kept)
removed = [e for e in removed if e['path'] not in kept_paths]

result = dict(hl)
result['removed'] = removed
result['kept_wired'] = kept
result['notes'] = [
 'deferred: files under dev-build-emdash/ or seo/satellite-network/ carry deferred=emdash|satellite; their wiring edits are limited to the two serial script lines heavy-out owns.',
 'seconds: per-file case ms total from the land log; runners use script_done entries in runner_times.',
 'evidence for deferred entries is the lanes heavy classification plus read hits; cut-heavy-* leaves re-verify at deletion.',
]
json.dump(result, open(IMPL + '/heavy-list.json', 'w'), indent=1)
print(f"removed={len(removed)} kept={len(kept)}")
