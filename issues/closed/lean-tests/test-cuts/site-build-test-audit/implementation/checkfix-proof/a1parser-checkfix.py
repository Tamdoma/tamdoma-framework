import re, glob, sys, os
leaf = '/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit'
verdict_dir = sys.argv[1] if len(sys.argv) > 1 else leaf + '/implementation/verdicts'
design = open(leaf + '/design.md').read()
listed = []
for line in design.splitlines():
    m = re.match(r'^- `(\.claude/[^`]+)` \((\d+) lines?, (\d+) cases?\)', line)
    if m: listed.append(m.group(1))
# RUNNER_TOKENS: the reconciled live owned command surface (check.fix F2 redo,
# plan implementation note 2026-12-05). Derived from package.json script lines of the
# leaf-owned skills: runner script files (excluding bun test files, spec/config files,
# the design-excluded verify-script-execution.js, emdash-owned files) plus the 3
# line-shape entries. Token text is the exact ## runner section token.
RUNNER_TOKENS = [
'arch-create-analytics-config/test/run-fixtures.ts',
'scripts/verify-analytics-apply.js',
'scripts/verify-gtm-import.js',
'design-create-components/scripts/verify-ecommerce-coverage.ts',
'design-create-components/scripts/verify-local-business-coverage.ts',
'design-create-components/scripts/verify-markdown-field-coverage.ts',
'design-create-components/scripts/verify-stem-sampling.ts',
'design-create-compositions/scripts/verify-composition-rules-fixtures.js',
'design-create-compositions/test/verify-action-check-fixtures.js',
'design-create-compositions/test/verify-hero-check-fixtures.js',
'design-create-design-system/scripts/verify-token-contrast.ts',
'design-create-design-system/scripts/generate-satellite-tokens.ts',
'design-create-mockup/scripts/check-refine-freshness.ts',
'design-create-mockup/scripts/verify-refine-fixtures.ts',
'dev-build-astro/scripts/prune-sitemap-noindex.js',
'dev-build-astro/scripts/verify-404.js',
'dev-build-astro/scripts/verify-analytics-id.js',
'dev-build-astro/scripts/verify-archetype-intent.js',
'dev-build-astro/scripts/verify-astro-architecture.js',
'dev-build-astro/scripts/verify-consent-lifecycle.js',
'dev-build-astro/scripts/verify-h1-meta-content.js',
'dev-build-astro/scripts/verify-href-gate.js',
'dev-build-astro/scripts/verify-markdown-leak.js',
'dev-build-astro/scripts/verify-mockup-prefix.js',
'dev-build-astro/scripts/verify-motion-coverage.js',
'dev-build-astro/scripts/verify-nav-closure.js',
'dev-build-astro/scripts/verify-nonindexable-archetypes.js',
'dev-build-astro/scripts/verify-sitemap.js',
'verify-canonical-data-source-fixtures.js',
'verify-check-extracted-entries-fixtures.ts',
'verify-extract-template-family-fixtures.ts',
'verify-image-prop-wiring-fixtures.js',
'verify-n1-content-source-fixtures.js',
'verify-page-map.js',
'verify-schema-conformance.js',
'verify-section-content-purity-fixtures.js',
'verify-section-required-fields-fixtures.js',
'verify-variant-parity.ts',
'dev-build-astro/test/action-activation/run.js',
'dev-build-astro/test/ga4-click-binding/run.js',
'dev-build-astro/test/hero-first-paint/run.js',
'dev-build-astro/test/hero-small-h1/run.js',
'dev-build-astro/test/lead-trigger/run.js',
'dev-build-astro/test/mpa-navigation/run.js',
'dev-build-astro/test/offer-forms/run-fixtures.ts',
'dev-build-astro/test/offer-privacy/run-fixtures.ts',
'dev-build-astro/test/offer-reservation/run-fixtures.ts',
'dev-build-astro/test/offer-scoping/run-fixtures.ts',
'dev-build-astro/test/remote-image/probe-ignore.js',
'dev-build-astro/test/remote-image/proxy-control.js',
'dev-build-astro/test/remote-image/run.js',
'dev-build-astro/test/version-migration/run.js',
'test-audit-design-impeccable/kit/scripts/check-review-summary.ts',
'test-audit-design-impeccable/kit/scripts/review-variants.mjs',
'test-audit-design-impeccable/test/motion-probe/run.js',
'test-audit-design-impeccable/test/run-fixtures.ts',
'test-verify/scripts/test-meta-content-coverage-cases.ts',
'test-verify/scripts/verify-invariant-adherence-fixtures.ts',
'test-verify/scripts/verify-proper-noun-consistency-fixtures.ts',
'test-verify/scripts/verify-redirect-continuity-fixtures.ts',
'test-verify/scripts/verify-report-coverage-fixtures.ts',
'test-verify/scripts/verify-schema-required-fixtures.ts',
'test-verify/scripts/verify-spec-contracts.ts',
'test:e2e:declared-surfaces',
'test:remote-image:live',
'test:sb-mpa-meta',
]
valid_codes = {'DUP','CAUGHT','TEXT','GONE','NOFAIL','KEEP'}
covered = {}
errors = []
runner_sections = set()
for path in sorted(glob.glob(os.path.join(verdict_dir, '*.md'))):
    cur = None
    rows_needed_objection = []
    for ln in open(path):
        m = re.match(r'^## runner: (\S+)', ln)
        if m:
            runner_sections.add(m.group(1))
            cur = None
            continue
        m = re.match(r'^## file: (\S+) inventory: (\d+)', ln)
        if m:
            cur = m.group(1)
            covered.setdefault(cur, {'inv': 0, 'cases': [], 'rows': [], 'tables': 0})
            covered[cur]['inv'] += int(m.group(2))
            covered[cur]['tables'] += 1
            continue
        m = re.match(r'^- case: (.+)$', ln)
        if m and cur: covered[cur]['cases'].append(m.group(1).strip()); continue
        m = re.match(r'^- verdict: (.+?) \| code: (\w+) \| reason: (.*?)\s*(\||$)', ln)
        if m and cur:
            row = {'case': m.group(1).strip(), 'code': m.group(2), 'reason': m.group(3).strip(), 'raw': ln}
            covered[cur]['rows'].append(row)
            if row['code'] not in valid_codes: errors.append(cur + ': invalid code ' + row['code'])
            if row['reason'] == '': errors.append(cur + ': blank reason on ' + row['case'])
            if row['code'] in ('DUP','CAUGHT') and '| catcher:' not in ln: errors.append(cur + ': ' + row['code'] + ' row without catcher: ' + row['case'])
            is_delete = row['code'] in ('DUP','CAUGHT','TEXT','GONE','NOFAIL')
            if (row['code'] in ('DUP','CAUGHT') or (is_delete and '| risk: yes' in ln)) and '| plant:' not in ln:
                errors.append(cur + ': delete row without plant: ' + row['case'])
            if is_delete and ('| objection:' not in ln or '| answer:' not in ln):
                errors.append(cur + ': delete row missing objection/answer: ' + row['case'])
for f in listed:
    if f not in covered:
        errors.append('no verdict table section: ' + f)
        continue
    c = covered[f]
    rowcases = {r['case'] for r in c['rows']}
    caseset = set(c['cases'])
    missing = [x for x in c['cases'] if x not in rowcases]
    if missing: errors.append(f + ': inventory cases without verdict: ' + '; '.join(missing[:3]))
    extra = [r['case'] for r in c['rows'] if r['case'] not in caseset]
    if extra: errors.append(f + ': verdict rows naming no inventory case: ' + '; '.join(extra[:3]))
    if len(rowcases) != len(c['rows']): errors.append(f + ': duplicate verdict rows')
    if len(c['rows']) == 0: errors.append(f + ': zero verdict rows')
for tok in RUNNER_TOKENS:
    if tok not in runner_sections: errors.append('runner without verdict section: ' + tok)
if errors:
    print('A1 INCOMPLETE')
    for e in errors[:25]: print(' ', e)
    sys.exit(1)
print('A1 COMPLETE: all', len(listed), 'files verdicted,', len(runner_sections), 'runner sections')
