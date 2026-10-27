import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createFixtureRoot } from '../../_shared/libraries/fixture-install/index.mjs';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const enginePath = path.join(here, '..', 'scripts', 'migrate-to-baseline.js');
const engine = require(enginePath);
const ORIGIN = path.join(here, 'version-migration', 'origin-migrated');
const CANONICAL = 'https://canonical-fixture.example';

const listAllFiles = (root) => {
  const out = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name === '.git') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile()) out.push(path.relative(root, full));
    }
  };
  walk(root);
  return out.sort();
};

describe('criterion 5: --site-url writes a committed .env.production, or nothing without it', () => {
  test('stepEnvProduction writes SITE=<url>, is a no-op on rerun, and refuses other shapes at preflight', () => {
    const stepEnvProduction = engine.stepEnvProduction;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'env-prod-step-'));
    try {
      const wrote = stepEnvProduction(dir, CANONICAL);
      expect(wrote.applied).toBe(true);
      expect(fs.readFileSync(path.join(dir, '.env.production'), 'utf8')).toBe(`SITE=${CANONICAL}\n`);
      const again = stepEnvProduction(dir, CANONICAL);
      expect(again.applied).toBe(false);
      expect(fs.readFileSync(path.join(dir, '.env.production'), 'utf8')).toBe(`SITE=${CANONICAL}\n`);
      const noUrl = stepEnvProduction(fs.mkdtempSync(path.join(os.tmpdir(), 'env-prod-step-')), null);
      expect(noUrl.applied).toBe(false);
      expect(fs.existsSync(path.join(dir, '.env'))).toBe(false);

      const conflicting = fs.mkdtempSync(path.join(os.tmpdir(), 'env-prod-step-'));
      fs.writeFileSync(path.join(conflicting, '.env.production'), 'SITE=https://other.example\n');
      expect(() => stepEnvProduction(conflicting, CANONICAL)).toThrow(/PREFLIGHT_UNRECOGNIZED_SHAPE/);
      fs.writeFileSync(path.join(conflicting, '.env.production'), `SITE=${CANONICAL}\nPUBLIC_X=1\n`);
      expect(() => stepEnvProduction(conflicting, CANONICAL)).toThrow(/PREFLIGHT_UNRECOGNIZED_SHAPE/);
      fs.rmSync(conflicting, { recursive: true, force: true });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('--site-url validation rejects non-https and path-bearing values', () => {
    for (const bad of ['http://insecure.example', 'https://canonical.example/path', 'not-a-url']) {
      const res = spawnSync('node', [enginePath, '/nonexistent', '--site-url', bad], { encoding: 'utf8' });
      expect(res.status, res.stderr.slice(-400)).not.toBe(0);
      expect(res.stderr).toContain('MIGRATION_USAGE');
    }
  });

  test('preflight halts PREFLIGHT_UNRECOGNIZED_SHAPE on an existing foreign .env.production', () => {
    const fx = createFixtureRoot(ORIGIN);
    try {
      fs.writeFileSync(path.join(fx.fixtureDir, '.env.production'), 'SITE=https://other.example\n');
      const res = spawnSync('node', [enginePath, fx.fixtureDir, '--site-url', CANONICAL], { encoding: 'utf8', cwd: fx.fixtureDir });
      expect(res.status).not.toBe(0);
      expect(res.stderr).toContain('PREFLIGHT_UNRECOGNIZED_SHAPE');
      expect(res.stderr).toContain('.env.production');
      fs.rmSync(path.join(fx.fixtureDir, '.env.production'));
      fs.writeFileSync(path.join(fx.fixtureDir, '.env.production'), 'OTHER=1\n');
      const res2 = spawnSync('node', [enginePath, fx.fixtureDir, '--site-url', CANONICAL], { encoding: 'utf8', cwd: fx.fixtureDir });
      expect(res2.status).not.toBe(0);
      expect(res2.stderr).toContain('PREFLIGHT_UNRECOGNIZED_SHAPE');
    } finally {
      fx.dispose();
    }
  }, 120_000);

  test('an applied migration writes .env.production holding exactly the canonical SITE and no localhost anywhere', () => {
    let reportDir = null;
    let reportDir2 = null;
    const fx = createFixtureRoot(ORIGIN, { installs: ['.'] });
    try {
      reportDir = fs.mkdtempSync(path.join(os.tmpdir(), 'env-prod-report-'));
      const res = spawnSync('node', [enginePath, fx.fixtureDir, '--apply', '--site-url', CANONICAL, '--report-dir', reportDir],
        { encoding: 'utf8', cwd: fx.fixtureDir });
      expect(res.status, res.stderr.slice(-1500)).toBe(0);
      expect(fs.readFileSync(path.join(fx.fixtureDir, '.env.production'), 'utf8')).toBe(`SITE=${CANONICAL}\n`);
      const report = JSON.parse(fs.readFileSync(path.join(reportDir, 'migration_report.json'), 'utf8'));
      expect(report.steps.envProduction.applied).toBe(true);
      for (const rel of listAllFiles(fx.fixtureDir)) {
        const body = fs.readFileSync(path.join(fx.fixtureDir, rel), 'utf8');
        expect(body.includes('SITE=http://localhost'), `${rel} holds build-time localhost SITE`).toBe(false);
      }
      // A rerun of the same apply changes nothing.
      reportDir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'env-prod-report-'));
      const res2 = spawnSync('node', [enginePath, fx.fixtureDir, '--apply', '--site-url', CANONICAL, '--report-dir', reportDir2],
        { encoding: 'utf8', cwd: fx.fixtureDir });
      expect(res2.status, res2.stderr.slice(-1500)).toBe(0);
      const report2 = JSON.parse(fs.readFileSync(path.join(reportDir2, 'migration_report.json'), 'utf8'));
      expect(report2.steps.envProduction.applied).toBe(false);
      expect(fs.readFileSync(path.join(fx.fixtureDir, '.env.production'), 'utf8')).toBe(`SITE=${CANONICAL}\n`);
      // Without --site-url the migrator writes nothing.
      expect(fs.existsSync(path.join(fx.fixtureDir, '.env'))).toBe(false);
    } finally {
      fx.dispose();
      if (reportDir) fs.rmSync(reportDir, { recursive: true, force: true });
      if (reportDir2) fs.rmSync(reportDir2, { recursive: true, force: true });
    }
  }, 600_000);
});
