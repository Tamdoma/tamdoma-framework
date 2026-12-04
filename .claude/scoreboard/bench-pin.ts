/**
 * BENCH PIN - the bench-only PATH wrapper pinning Claude Code for bench trials.
 *
 * <PIN_DIR>/claude-bin is a reflink copy of /usr/lib/claude-code/claude;
 * <PIN_DIR>/claude is a POSIX sh wrapper that sets DISABLE_UPDATES=1, appends
 * one marker line to the file named by TAMDOMA_BENCH_MARKER_FILE only when
 * some argument is exactly -p or --print (a session-shaped invocation; prompt
 * text never matches because only whole argv entries compare), then execs the
 * copied binary. PATH ordering puts the omarchy account dispatchers first, so
 * omarchy-agent-account-exec resolves this wrapper as the first non-dispatcher
 * claude and keeps the default account.
 */

import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import * as os from 'node:os';
import path from 'node:path';

export const MARKER_ENV: string = 'TAMDOMA_BENCH_MARKER_FILE';

export const PIN_DIR: string = path.join(os.homedir(), '.cache', 'tamdoma', 'step-bench', 'bin');

const CLAUDE_SOURCE: string = '/usr/lib/claude-code/claude';

function shQuote(value: string): string {
  return "'" + value.replace(/'/g, "'\\''") + "'";
}

export function wrapperScript(pinDir: string): string {
  const bin: string = shQuote(path.join(pinDir, 'claude-bin'));
  return (
    '#!/bin/sh\n' +
    'export DISABLE_UPDATES=1\n' +
    'bench_session=0\n' +
    'for bench_arg in "$@"\n' +
    'do\n' +
    '  if [ "$bench_arg" = "-p" ] || [ "$bench_arg" = "--print" ]; then bench_session=1; fi\n' +
    'done\n' +
    'if [ "$bench_session" = "1" ] && [ -n "$' + MARKER_ENV + '" ]; then\n' +
    '  printf \'%s\\n\' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$' + MARKER_ENV + '"\n' +
    'fi\n' +
    'exec ' + bin + ' "$@"\n'
  );
}

export function installPin(): string {
  mkdirSync(PIN_DIR, { recursive: true });
  const binary: string = path.join(PIN_DIR, 'claude-bin');
  execFileSync('cp', ['--reflink=auto', CLAUDE_SOURCE, binary]);
  const wrapper: string = path.join(PIN_DIR, 'claude');
  writeFileSync(wrapper, wrapperScript(PIN_DIR));
  chmodSync(binary, 0o755);
  chmodSync(wrapper, 0o755);
  return execFileSync(binary, ['--version'], { encoding: 'utf8' }).trim();
}
