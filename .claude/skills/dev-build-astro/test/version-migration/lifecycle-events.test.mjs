// Lifecycle event migration probe: a router-free MPA layout holding the kit's
// old `document.addEventListener('pageshow'|'pagehide', ...)` lines must be
// classified legacy, rewritten to `window`, idempotent on a second transform,
// and leave every other document listener untouched.
// Run: node lifecycle-events.test.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const engine = require(path.resolve(here, '../../scripts/migrate-to-baseline.js'));
const { classifyLayoutShape, transformLayout, stepRouter } = engine;

const failures = [];
const check = (name, ok, detail) => {
  if (!ok) failures.push(name + (detail ? ': ' + detail : ''));
};

const OLD_LAYOUT = [
  '---',
  '---',
  '<html><body>',
  '<script>',
  "  import { initMotion, teardownMotion } from '../scripts/motion-observer.js';",
  '  function init() { initMotion(); }',
  "  document.addEventListener('DOMContentLoaded', init);",
  "  document.addEventListener('pageshow', (event) => {",
  '    if (event.persisted) { init(); }',
  '  });',
  '  document.addEventListener("pagehide", teardownMotion);',
  "  document.addEventListener('click', trackClicks);",
  '</script>',
  '</body></html>',
  '',
].join('\n');

check('classifyLayoutShape exported', typeof classifyLayoutShape === 'function');
check('transformLayout exported', typeof transformLayout === 'function');
check('stepRouter exported', typeof stepRouter === 'function');
if (failures.length === 0) {
  const cls = classifyLayoutShape(OLD_LAYOUT);
  check('router-free layout with document pageshow/pagehide is legacy',
    cls.state === 'legacy', 'state=' + cls.state);
  check('documentEvents marker set', cls.markers && cls.markers.documentEvents === true,
    JSON.stringify(cls.markers));
  check('no router markers', cls.markers
    && !cls.markers.routerImport && !cls.markers.routerEmit
    && !cls.markers.directives && !cls.markers.pageLoad,
    JSON.stringify(cls.markers));

  const once = transformLayout(OLD_LAYOUT).text;
  check('pageshow rewritten to window',
    once.includes("window.addEventListener('pageshow'"), once);
  check('pagehide rewritten to window',
    once.includes('window.addEventListener("pagehide"'), once);
  check('no document-bound pageshow/pagehide remains',
    !/document\.addEventListener\(\s*['"](?:pageshow|pagehide)['"]/.test(once), once);
  check('DOMContentLoaded stays on document',
    once.includes("document.addEventListener('DOMContentLoaded', init);"), once);
  check('other document listeners untouched',
    once.includes("document.addEventListener('click', trackClicks);"), once);

  const twice = transformLayout(once).text;
  check('second transform is byte-identical', twice === once);

  const migrated = classifyLayoutShape(once);
  check('rewritten layout classifies migrated', migrated.state === 'migrated',
    'state=' + migrated.state);

  // stepRouter on a real written file: the engine's selection boundary.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lifecycle-events-'));
  try {
    const rel = 'src/layouts/BaseLayout.astro';
    fs.mkdirSync(path.join(dir, 'src', 'layouts'), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), OLD_LAYOUT);
    const res = stepRouter(dir, [rel]);
    check('stepRouter applied', res.applied === true, JSON.stringify(res));
    const written = fs.readFileSync(path.join(dir, rel), 'utf8');
    check('written file carries window bindings',
      written.includes("window.addEventListener('pageshow'")
        && written.includes('window.addEventListener("pagehide"'),
      written);
    check('written file keeps other document listeners',
      written.includes("document.addEventListener('click', trackClicks);"), written);
    const second = stepRouter(dir, [rel]);
    check('stepRouter second run is byte-identical',
      fs.readFileSync(path.join(dir, rel), 'utf8') === written);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

if (failures.length > 0) {
  console.error('[FAIL] lifecycle-events: ' + failures.length + ' check(s)');
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log('[PASS] lifecycle-events: document->window rewrite selected, applied, idempotent');
