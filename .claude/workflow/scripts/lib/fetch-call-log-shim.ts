// FETCH CALL LOG SHIM — preload module for the formspark-build-wiring proof
// (plan D11). The proof consumer's bunfig.toml carries a top-level
// `preload = ["<consumer>/.temp/formspark-build-wiring-proof/fetch-call-log-shim.ts"]`,
// so every bun process started under the consumer root — including the
// forked worker's `bun run integration formspark provision` — loads this
// before user code. It wraps globalThis.fetch and appends {method, path}
// JSONL lines to the file named by $CALL_LOG. With $CALL_LOG unset the shim
// does not touch fetch at all (non-proof bun work under the consumer pays
// nothing). A failed append is reported on stderr and never reaches the
// caller's fetch promise: logging must not break the call it observes.
//
// BUN_OPTIONS is not a bun feature (verified on bun 1.4.2): env propagation
// via BUN_OPTIONS does nothing, which is why the proof writes the consumer
// bunfig instead of exporting a flag.
//
// CALL_LOG_READ_ONLY arms the read-only request boundary
// (forms-capture-cases): with it set non-empty, a fetch whose method is not
// GET, HEAD or OPTIONS is logged as {method, path, refused: 'read-only'} and
// rejected with FORMSPARK_READ_ONLY_REFUSED before it is sent — a provider
// mutation is refused before the wire, never logged after forwarding. Read
// methods pass unchanged. The flag is unset for every existing case, so their
// behavior is byte-identical.

import { appendFileSync } from 'node:fs';

declare global {
  // eslint-disable-next-line no-var
  var __formsparkCallLogWrapped: boolean | undefined;
}

const CALL_LOG = process.env.CALL_LOG;

if (CALL_LOG !== undefined && CALL_LOG !== '' && globalThis.__formsparkCallLogWrapped !== true) {
  globalThis.__formsparkCallLogWrapped = true;
  const logPath = CALL_LOG;
  const original = globalThis.fetch;

  function urlPath(input: unknown): string {
    const raw =
      typeof input === 'string' ? input
      : input instanceof URL ? input.href
      : typeof input === 'object' && input !== null && 'url' in input ? String((input as { url: unknown }).url)
      : String(input);
    try {
      const parsed = new URL(raw);
      return parsed.host + parsed.pathname + parsed.search;
    } catch {
      return raw;
    }
  }

  function methodOf(input: unknown, init: RequestInit | undefined): string {
    const initMethod = typeof init?.method === 'string' ? init.method : '';
    if (initMethod !== '') return initMethod.toUpperCase();
    if (typeof input === 'object' && input !== null && 'method' in input) {
      const requestMethod = (input as { method: unknown }).method;
      if (typeof requestMethod === 'string' && requestMethod !== '') return requestMethod.toUpperCase();
    }
    return 'GET';
  }

  const READ_ONLY = process.env.CALL_LOG_READ_ONLY;
  const readOnly = READ_ONLY !== undefined && READ_ONLY !== '';
  const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

  globalThis.fetch = (async (input: unknown, init?: RequestInit): Promise<Response> => {
    const method = methodOf(input, init);
    const entry = { method, path: urlPath(input) };
    const refused = readOnly && !READ_METHODS.has(method);
    try {
      appendFileSync(logPath, JSON.stringify(refused ? { ...entry, refused: 'read-only' } : entry) + '\n');
    } catch (error) {
      process.stderr.write('fetch-call-log-shim: append failed: ' + String(error) + '\n');
    }
    if (refused) {
      throw new Error('FORMSPARK_READ_ONLY_REFUSED: ' + entry.method + ' ' + entry.path);
    }
    return await original.call(globalThis, input as Parameters<typeof fetch>[0], init);
  }) as typeof fetch;
}
