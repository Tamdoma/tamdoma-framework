#!/usr/bin/env bun
/**
 * CHECK HOMEPAGE LINE BINDINGS - verifies every {{display.line.<n>}} binding
 * in a homepage design's home.html resolves against each given
 * home-display.json lines[] (run-local self-check injected by
 * record-homepage-chain.ts so a planted look-alike never meets an
 * out-of-range display binding).
 *
 * Usage: bun check-homepage-line-bindings.ts --html <home.html>
 *          --display <home-display.json> [--display <home-display.json> ...]
 *
 * Exit 0: every display.line binding resolves under every --display.
 * Exit 1: at least one binding is out of range; findings print as
 *         LINE_BINDING_OUT_OF_RANGE lines the session fixes.
 * Exit 3: unreadable input.
 */

import * as fs from 'fs';
import { displayLineOverruns } from './lib/homepage-lookalike';

function usage(): never {
  console.error(
    'usage: check-homepage-line-bindings.ts --html <home.html> --display <home-display.json> [--display <home-display.json> ...]',
  );
  process.exit(2);
}

const argv = process.argv.slice(2);
let htmlPath: string | undefined;
const displayPaths: string[] = [];
for (let index = 0; index < argv.length; index += 1) {
  const arg = argv[index];
  const next = (): string => {
    const value = argv[++index];
    if (value === undefined) usage();
    return value;
  };
  if (arg === '--html') htmlPath = next();
  else if (arg === '--display') displayPaths.push(next());
  else usage();
}
if (htmlPath === undefined || displayPaths.length === 0) usage();

try {
  const html = fs.readFileSync(htmlPath, 'utf8');
  let failures = 0;
  for (const displayPath of displayPaths) {
    const display = JSON.parse(fs.readFileSync(displayPath, 'utf8')) as { lines?: unknown };
    const lineCount = Array.isArray(display.lines) ? display.lines.length : 0;
    for (const index of displayLineOverruns(html, lineCount)) {
      failures += 1;
      console.log(
        'LINE_BINDING_OUT_OF_RANGE: {{display.line.' + String(index) + '}} in ' + htmlPath
          + ' exceeds ' + displayPath + ' lines[] (' + String(lineCount) + ')',
      );
    }
  }
  process.exitCode = failures === 0 ? 0 : 1;
} catch (error) {
  console.error('check-homepage-line-bindings: ' + (error instanceof Error ? error.message : String(error)));
  process.exitCode = 3;
}
