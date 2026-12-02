/**
 * satellite-replay fetch trap (bun --preload module).
 *
 * Loaded inside every consumer-side bun process via BUN_OPTIONS. Wraps
 * globalThis.fetch: a request to api.anthropic.com is appended to
 * SATELLITE_REPLAY_TRAP_LOG as one JSON line {url, at} and then throws, so no
 * paid Anthropic API call can leave the machine during a live replay. Any
 * other hostname forwards to the real fetch untouched.
 */

import { appendFileSync } from 'node:fs';

const TRAP_LOG_ENV = 'SATELLITE_REPLAY_TRAP_LOG';
const TRAP_HOST = 'api.anthropic.com';

const passthrough = globalThis.fetch;

const trapLogPath = process.env[TRAP_LOG_ENV];
if (trapLogPath) {
  appendFileSync(trapLogPath, JSON.stringify({ event: 'armed', at: new Date().toISOString() }) + '\n');
}

globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const url =
    typeof input === 'string' ? input
    : input instanceof URL ? input.href
    : input.url;
  if (new URL(url).hostname === TRAP_HOST) {
    const logPath = process.env[TRAP_LOG_ENV];
    if (logPath) {
      appendFileSync(logPath, JSON.stringify({ url, at: new Date().toISOString() }) + '\n');
    }
    throw new Error('satellite-replay-fetch-trap: blocked ' + TRAP_HOST + ' request (' + url + ')');
  }
  return passthrough(input, init);
}) as typeof fetch;
