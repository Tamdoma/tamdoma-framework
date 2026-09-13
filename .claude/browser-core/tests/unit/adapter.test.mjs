import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  COMMAND_MAP,
  resolveCommand,
  buildUsage,
} from '../../scripts/browser-core.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ADAPTER = resolve(HERE, '..', '..', 'scripts', 'browser-core.mjs');

test('COMMAND_MAP covers the canonical framework contract', () => {
  const expected = [
    'launch',
    'list_tabs', 'open_tab', 'navigate', 'click', 'click_xy',
    'type', 'eval', 'snapshot', 'screenshot', 'html', 'network', 'stop',
    'set_geolocation', 'set_locale', 'set_timezone', 'set_viewport',
    'set_user_agent', 'emulate_device',
    'press_key', 'scroll', 'select_option', 'wait_for_selector',
    'upload_file', 'back', 'reload',
    'render_html', 'extract_text_style_evidence', 'capture_creative', 'render_pdf',
  ];
  for (const name of expected) {
    assert.ok(name in COMMAND_MAP, `missing canonical op: ${name}`);
    const b = COMMAND_MAP[name];
    assert.ok(b.engine === 'cdp' || b.engine === 'render', `${name} engine invalid: ${b.engine}`);
    assert.equal(typeof b.internal, 'string');
    assert.ok(b.internal.length > 0);
  }
});

test('control ops route to cdp and render ops route to render', () => {
  const controlOps = ['launch', 'list_tabs', 'open_tab', 'navigate', 'click', 'click_xy',
    'type', 'eval', 'snapshot', 'screenshot', 'html', 'network', 'stop',
    'set_geolocation', 'set_locale', 'set_timezone', 'set_viewport',
    'set_user_agent', 'emulate_device',
    'press_key', 'scroll', 'select_option', 'wait_for_selector',
    'upload_file', 'back', 'reload'];
  for (const op of controlOps) assert.equal(COMMAND_MAP[op].engine, 'cdp', op);

  const renderOps = ['render_html', 'extract_text_style_evidence', 'capture_creative', 'render_pdf'];
  for (const op of renderOps) assert.equal(COMMAND_MAP[op].engine, 'render', op);
});

test('resolveCommand returns binding for known ops and null for unknown', () => {
  const nav = resolveCommand('navigate');
  assert.ok(nav);
  assert.equal(nav.engine, 'cdp');
  assert.equal(nav.internal, 'nav');

  const render = resolveCommand('render_html');
  assert.ok(render);
  assert.equal(render.engine, 'render');

  const pdf = resolveCommand('render_pdf');
  assert.ok(pdf);
  assert.equal(pdf.engine, 'render');

  assert.equal(resolveCommand('does_not_exist'), null);
  assert.equal(resolveCommand(''), null);
  assert.equal(resolveCommand(/** @type {any} */ (null)), null);
});

test('legacy short names (list, nav, snap, shot) are NOT canonical adapter commands', () => {
  // These remain valid on the engine CLIs directly, but the adapter surface
  // uses the canonical names to match the plan's framework contract.
  assert.equal(resolveCommand('list'), null);
  assert.equal(resolveCommand('nav'), null);
  assert.equal(resolveCommand('snap'), null);
  assert.equal(resolveCommand('shot'), null);
});

test('buildUsage contains the canonical op list with signatures', () => {
  const usage = buildUsage();
  for (const name of Object.keys(COMMAND_MAP)) {
    assert.ok(usage.includes(name), `usage missing ${name}`);
  }
  assert.ok(/browser-core v\d/.test(usage));
  assert.ok(/Control \(CDP\)/.test(usage));
  assert.ok(/Render \(managed CDP/.test(usage));
});

test('CLI: --version prints a version string', () => {
  const r = spawnSync(process.execPath, [ADAPTER, '--version'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout.trim(), /^\d+\.\d+\.\d+/);
});

test('CLI: --help prints usage with canonical ops', () => {
  const r = spawnSync(process.execPath, [ADAPTER, '--help'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.ok(r.stdout.includes('list_tabs'));
  assert.ok(r.stdout.includes('render_html'));
  assert.ok(r.stdout.includes('extract_text_style_evidence'));
  assert.ok(r.stdout.includes('render_pdf'));
});

test('CLI: unknown command exits non-zero with usage on stderr', () => {
  const r = spawnSync(process.execPath, [ADAPTER, 'not_a_real_op'], { encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes('unknown command: not_a_real_op'));
  assert.ok(r.stderr.includes('Usage:'));
});

test('CLI: --self-check reports unified + per-engine status', () => {
  const r = spawnSync(process.execPath, [ADAPTER, '--self-check'], { encoding: 'utf8' });
  const payload = JSON.parse(r.stdout.trim());
  assert.equal(payload.skill, 'browser-core');
  assert.equal(payload.adapter, 'unified');
  assert.ok(Array.isArray(payload.commands));
  assert.ok(payload.commands.includes('navigate'));
  assert.ok(payload.commands.includes('render_pdf'));
  assert.ok(payload.commands.includes('extract_text_style_evidence'));
  assert.ok(payload.engines.cdp);
  assert.ok(payload.engines.render);
});
