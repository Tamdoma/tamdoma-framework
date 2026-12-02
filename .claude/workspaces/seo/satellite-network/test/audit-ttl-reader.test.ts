// audit-ttl-reader: one exported reader resolves strategy.audit_evidence_ttl_days
// from the config or the nested schema default, refusing anything that is not
// a positive integer with a plain error naming the field. readSatelliteConfig
// refuses the refused values by schema first, so the gate never sees them.
import { afterAll, expect, test } from 'bun:test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { satelliteConfigFixture } from '../../../../hooks/tests/harness/satellite-config-fixture';
import { auditEvidenceTtlDays, readSatelliteConfig } from '../scripts/satellite-ledger';
import { networkConfigPath } from '../lib/network-paths';
import { stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';

const project = createTempProjectRoot('audit-ttl-reader-');
const networkId = 'audit-ttl-reader-2026-q2';

afterAll(() => {
  project.cleanup();
});

function writeConfig(value: unknown): void {
  const config = satelliteConfigFixture({ network_id: networkId }) as unknown as { strategy: Record<string, unknown> };
  config.strategy.audit_evidence_ttl_days = value;
  if (value === undefined) delete config.strategy.audit_evidence_ttl_days;
  const path = networkConfigPath(networkId);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(config as never), 'utf8');
}

test('an omitted field resolves the nested schema default 30', () => {
  expect(auditEvidenceTtlDays({ strategy: {} })).toBe(30);
});

test('an omitted strategy resolves the nested schema default 30', () => {
  expect(auditEvidenceTtlDays({})).toBe(30);
});

test('a configured positive integer wins over the default', () => {
  expect(auditEvidenceTtlDays({ strategy: { audit_evidence_ttl_days: 14 } })).toBe(14);
});

test('the reader refuses 0, -1, 1.5 and a string with a plain error naming the field', () => {
  for (const ttl of [0, -1, 1.5, '30'] as const) {
    let thrown: Error | null = null;
    try {
      auditEvidenceTtlDays({ strategy: { audit_evidence_ttl_days: ttl } });
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown, String(ttl)).not.toBeNull();
    expect(thrown!.constructor.name, String(ttl)).toBe('Error');
    expect(thrown!.message, String(ttl)).toContain('strategy.audit_evidence_ttl_days');
  }
});

test('readSatelliteConfig refuses those TTLs by schema first, so the gate never sees them', async () => {
  for (const ttl of [0, -1, 1.5, '30'] as const) {
    writeConfig(ttl);
    let message = '';
    try {
      await readSatelliteConfig(networkId);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message, String(ttl)).toContain('SATELLITE_CONFIG_SCHEMA_MISMATCH');
  }
  rmSync(networkConfigPath(networkId), { force: true });
});
