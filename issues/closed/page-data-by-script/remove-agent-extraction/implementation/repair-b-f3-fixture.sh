#!/usr/bin/env bash
# Build the existing navigation fixture with real status and service derivation.
# Invoke from the leaf worktree through akrogon run-check.
set -eu
repo=$PWD
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
site="$scratch/site"
cp -a .claude/skills/dev-build-astro/test/mpa-navigation "$site"
ln -s "$repo/node_modules" "$site/node_modules"
ln -s "$repo/.claude" "$scratch/.claude"
mkdir -p "$scratch/.spec"
buf=.claude/skills/dev-build-astro/test/buffalo-snapshot
writer="$buf/writing/pages/buffalo-exterminators"
printf '%s\n' '["thank-you","form-error"]' > "$scratch/members.json"
bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family pages --kind status \
  --members "$scratch/members.json" --writer-manifest "$writer/manifest.yaml" --writer "$writer" \
  --meta-lookup "$buf/meta-lookup.json" --out "$site"
loader=.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/ga4-pass/dist/gtag/js
mkdir -p "$site/public/googletagmanager.com/gtag"
cp "$loader" "$site/public/googletagmanager.com/gtag/js"
spine=.claude/hooks/tests/fixtures/composition-spine
typed="$spine/recordings/stage-10"
component_library="$spine/family/component-library"
spine_writer="$spine/family/content"
printf '%s\n' '["plumbing","drain-cleaning"]' > "$scratch/service-members.json"
printf '%s\n' '{"$schema":"site-media-map-v1","entries":{},"video_groups":{},"files":{}}' > "$scratch/site-media-map.json"
bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family services \
  --composition "$typed/inputs/composition.json" --members "$scratch/service-members.json" \
  --writer-manifest "$spine_writer/manifest.yaml" --writer "$spine_writer" \
  --site-media-map "$scratch/site-media-map.json" --component-map "$component_library/_component-map.json" \
  --out "$site"
mkdir -p "$site/composition-maps/templates"
cp "$typed/inputs/composition.json" "$site/composition-maps/templates/service.json"
cp "$typed/output/site/src/pages/[...service].astro" "$site/src/pages/[...service].astro"
cp -a "$spine/stage11-site/src/components/sections" "$site/src/components/"
cp -a "$spine/stage11-site/src/utils" "$site/src/"
cp -a "$component_library/." "$site/component-library"
cp .claude/skills/dev-build-astro/kit/pattern-markdown-guard.ts "$site/src/utils/markdown-guard.ts"
mkdir -p "$site/public/public"
cp "$spine/family/public/crew.png" "$spine/family/public/heater.png" "$site/public/public/"
python - "$site" "$scratch" "$spine/stage11-site/.page-bindings.json" <<'PY'
from pathlib import Path
import json
import sys

site, root, service_bindings = map(Path, sys.argv[1:])
service_page = site / 'src/pages' / '[...service].astro'
service_page.write_text(service_page.read_text().replace(
    "import BaseLayout from '../layouts/BaseLayout.astro';",
    "import BaseLayout from '../layouts/BaseLayout.astro';\nimport PageHero from '../components/PageHero.astro';"
).replace(
    '<BaseLayout>', '<BaseLayout title={data.slug} description="Local service fixture"><PageHero title={data.slug} eyebrow="Service" lead="Local service fixture" />'
))
markdown = site / 'src/utils/markdown.ts'
markdown.write_text("import { inlineMarkdown } from './markdown-guard';\n" + markdown.read_text().replace("mdit.renderInline(src ?? '')", "inlineMarkdown(src ?? '')"))
(site / 'public/site-media-map.json').write_text(json.dumps({
    '$schema': 'site-media-map-v1',
    'entries': {name: {'url': f'/public/{name}.png', 'kind': 'photo'} for name in ['crew', 'heater']},
    'video_groups': {}, 'files': {},
}))
layout = site / 'src/layouts/BaseLayout.astro'
layout.write_text(layout.read_text().replace(
    '<li><a href="/contact" class="text-role-link">Contact</a></li>',
    '<li><a href="/contact" class="text-role-link">Contact</a></li>'
    '<li><a href="/services/plumbing">Plumbing</a></li>'
    '<li><a href="/services/drain-cleaning">Drain cleaning</a></li>'
))
for name in ['plumbing', 'drain-cleaning']:
    data = site / 'src/data/services' / (name + '.json')
    original = data.read_text()
    data.write_text(original.replace('/contact/', '/contact'))
analytics = site / 'src/components/Analytics.astro'
analytics.write_text(analytics.read_text().replace('https://www.googletagmanager.com/gtag/js', '/googletagmanager.com/gtag/js'))
for file, attribute in [('PageHero.astro', 'fade-up'), ('ContentBlock.astro', 'fade-in')]:
    component = site / 'src/components' / file
    component.write_text(component.read_text().replace(f' data-animate="{attribute}"', ''))
(site / 'schema-recommendations.md').write_text('<!-- schema-plan:v1 -->\n```json\n' + json.dumps({
    'plan_format': 'schema-plan/v1', 'scope': 'local', 'producer_revision': 'mpa-verification-fixture',
    'tokens': [], 'templates': {}, 'routes': {},
}) + '\n```\n')
(site / 'forms.yaml').write_text('$schema: forms-config-v1\nforms:\n  - provider: formspark\n    action: https://submit-form.com/fixture-form\n    source: /contact\n')
(site / '.indexability-intent.json').write_text(json.dumps({"schemaVersion": 1, "routes": [{"route": route, "reason": "status page"} for route in ["/thank-you", "/form-error"]]} ))
bindings = site / '.page-bindings.json'
entries = json.loads(bindings.read_text()) + json.loads(service_bindings.read_text())
for entry in entries:
    if entry['route'] in ['/thank-you', '/form-error']:
        slug = entry['route'].lstrip('/')
        entry['unit_id'] = slug
        entry['data_file'] = f'src/data/pages/{slug}.json'
        entry['sources'].append(entry['data_file'])
bindings.write_text(json.dumps(entries))
assert (site / 'src/data/services/plumbing.json').exists()
(root / 'gate-handoff.json').write_text(json.dumps({
    'id': 'repair-b-fixture', 'skill': 'dev-build-astro', 'mode': 'direct', 'route': 'build-verify',
    'inputs': {
        'project_path': str(site), 'composition_maps_path': str(site / 'composition-maps'),
        'component_library_path': str(site / 'component-library'), 'forms_path': str(site / 'forms.yaml'),
        'analytics_config_path': str(site / 'analytics-config.yaml'),
        'schema_recommendations_path': str(site / 'schema-recommendations.md'),
    },
    'outputs': {'log_path': '.spec/repair-b-fixture.md'},
}))
assert not list((site / 'src').rglob('_approved'))
PY
(cd "$site" && SITE=http://localhost ASTRO_TELEMETRY_DISABLED=1 bun "$repo/node_modules/astro/bin/astro.mjs" build)
if [ "${BREAK_COMPOSITION_DATA:-0}" = 1 ]; then
  python - "$site/src/data/services/plumbing.json" <<'PY'
from pathlib import Path
import json
import sys
path = Path(sys.argv[1])
data = json.loads(path.read_text())
del data['sections']['trust-stats']
path.write_text(json.dumps(data))
PY
fi
cd "$scratch"
CLAUDE_PROJECT_DIR="$scratch" node --input-type=module - "$repo" "$scratch" <<'JS'
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const [repo, scratch] = process.argv.slice(2);
const {
  mintBrowserRuntime, removeBrowserRuntime, stopBrowsersByProfile, browserEnvTags,
} = await import(pathToFileURL(join(repo, '.claude/skills/_shared/libraries/browser-owner/index.mjs')));
const runtime = mintBrowserRuntime('remove-extraction-gates-');
const profile = join(runtime.dir, 'browser-profile');
try {
  const run = spawnSync('bun', [join(repo, '.claude/hooks/scripts/run-verification-gates.ts'),
    '--step', 'dev-build-astro', '--session', 'repair-b-fixture',
    '--window', join(scratch, 'gate-handoff.json'), '--opened_at', String(Date.now() - 120_000)
  ], { stdio: 'inherit', env: { ...process.env, ...browserEnvTags(runtime.dir),
    BLEPSIS_RUNTIME_DIR: runtime.link, CDP_PROFILE_DIR: profile } });
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
} finally {
  stopBrowsersByProfile(profile);
  removeBrowserRuntime(runtime);
}
JS
