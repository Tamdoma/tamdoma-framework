import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  BrowserCoreError,
  ChromeNotFoundError,
  ConnectionRefusedError,
  WebSocketDroppedError,
  CDPProtocolError,
  ActionFailedError,
  ProfileUnusableError,
} from '../../scripts/cdp-core.mjs';

test('BrowserCoreError carries code, retryable, context, and serializes via toJSON', () => {
  const err = new BrowserCoreError('boom', {
    code: 'test_code',
    retryable: true,
    context: { foo: 'bar' },
  });
  assert.equal(err.name, 'BrowserCoreError');
  assert.equal(err.code, 'test_code');
  assert.equal(err.retryable, true);
  assert.deepEqual(err.context, { foo: 'bar' });
  assert.ok(err instanceof Error);

  const json = err.toJSON();
  assert.deepEqual(json, {
    name: 'BrowserCoreError',
    code: 'test_code',
    retryable: true,
    message: 'boom',
    context: { foo: 'bar' },
  });
});

test('ChromeNotFoundError has stable code and includes searched_paths', () => {
  const err = new ChromeNotFoundError({ searched_paths: ['/a', '/b'] });
  assert.ok(err instanceof BrowserCoreError);
  assert.ok(err instanceof ChromeNotFoundError);
  assert.equal(err.code, 'chrome_not_found');
  assert.equal(err.retryable, false);
  assert.deepEqual(err.context.searched_paths, ['/a', '/b']);
});

test('ConnectionRefusedError is retryable', () => {
  const err = new ConnectionRefusedError({ endpoint: 'ws://x/y', reason: 'ECONNREFUSED' });
  assert.equal(err.code, 'connection_refused');
  assert.equal(err.retryable, true);
  assert.match(err.message, /ws:\/\/x\/y/);
});

test('WebSocketDroppedError is retryable', () => {
  const err = new WebSocketDroppedError({ method: 'Page.navigate' });
  assert.equal(err.code, 'websocket_dropped');
  assert.equal(err.retryable, true);
});

test('CDPProtocolError is not retryable by default', () => {
  const err = new CDPProtocolError({ method: 'Target.attach', chrome_error: 'no such target' });
  assert.equal(err.code, 'cdp_protocol_error');
  assert.equal(err.retryable, false);
  assert.match(err.message, /Target\.attach/);
  assert.match(err.message, /no such target/);
});

test('ActionFailedError honors retryable override and selector context', () => {
  const err = new ActionFailedError({
    action: 'click',
    selector: '.btn',
    underlying: 'element detached',
    retryable: true,
  });
  assert.equal(err.code, 'action_failed');
  assert.equal(err.retryable, true);
  assert.match(err.message, /\.btn/);

  const defaulted = new ActionFailedError({ action: 'click', underlying: 'bad' });
  assert.equal(defaulted.retryable, false);
});

test('toJSON output is round-trippable through JSON.stringify', () => {
  const err = new ActionFailedError({ action: 'type', underlying: 'no focus' });
  const wire = JSON.parse(JSON.stringify(err.toJSON()));
  assert.equal(wire.name, 'ActionFailedError');
  assert.equal(wire.code, 'action_failed');
  assert.equal(wire.retryable, false);
  assert.equal(wire.context.action, 'type');
});

test('ProfileUnusableError names the dir and carries reason', () => {
  const err = new ProfileUnusableError({ dir: '/tmp/prof', reason: 'EACCES: permission denied' });
  assert.ok(err instanceof BrowserCoreError);
  assert.equal(err.name, 'ProfileUnusableError');
  assert.equal(err.code, 'profile-unusable');
  assert.equal(err.retryable, false);
  assert.equal(err.context.dir, '/tmp/prof');
  assert.equal(err.context.reason, 'EACCES: permission denied');
  assert.ok(err.message.includes('/tmp/prof'));
});
