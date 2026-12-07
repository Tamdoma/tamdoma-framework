import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFixtureRoot } from '../../../_shared/libraries/fixture-install/index.mjs';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const engine = path.resolve(here, '../../scripts/migrate-to-baseline.js');
const { analyzeHelperLoading, checkHelperLoading } = require('../../scripts/lib/architecture/helper-loading-check.js');

test('migration rewrites ESM helper imports with comments, whitespace and omitted semicolons', () => {
  // cut-heavy-astro-deploy: the deleted form ran the engine's full --apply
  // (two astro builds, ~10s per run). The defect it caught lives in
  // stepHelperLoading's rewrite, so the step runs in-process here on the
  // same fixture bytes.
  const fixture = createFixtureRoot(path.join(here, 'origin-migrated'));
  try {
    const configPath = path.join(fixture.fixtureDir, 'astro.config.mjs');
    const config = fs.readFileSync(configPath, 'utf8');
    const bindings = analyzeHelperLoading(config).requireBound;
    const esmConfig = bindings.reduce((source, binding, index) => source.replace(
      `const ${binding.name} = require('${binding.source}');`,
      index === 0
        ? `import ${binding.name} from '${binding.source}'; // keep sibling helper`
        : `  import ${binding.name}\n    from '${binding.source}' // keep sibling helper`,
    ), config)
      .replace(/^import \{ createRequire \} from 'node:module';\n/m, '')
      .replace(/^const require = createRequire\(import\.meta\.url\);\n/m, '');
    fs.writeFileSync(configPath, esmConfig);

    const engineModule = require(engine);
    const step = engineModule.stepHelperLoading(configPath);
    expect(step.applied).toBe(true);
    expect(checkHelperLoading(fixture.fixtureDir)).toMatchObject({ ok: true });
    expect(analyzeHelperLoading(fs.readFileSync(configPath, 'utf8')).requireBound).toEqual(bindings);
  } finally {
    fixture.dispose();
  }
}, 10000);
