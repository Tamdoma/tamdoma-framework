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
      .replace(/^const require = createRequire\(import.meta.url\);\n/m, '');
    fs.writeFileSync(configPath, esmConfig);

    const result = spawnSync('node', [engine, fixture.fixtureDir, '--apply', '--report-dir', path.join(fixture.root, 'report')], {
      cwd: fixture.fixtureDir,
      encoding: 'utf8',
    });
    if (result.error) throw result.error;
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(checkHelperLoading(fixture.fixtureDir)).toMatchObject({ ok: true });
    expect(analyzeHelperLoading(fs.readFileSync(configPath, 'utf8')).requireBound).toEqual(bindings);
  } finally {
    fixture.dispose();
  }
}, 120_000);
