import { plugin } from 'bun';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { ENTRY_EXECUTION_HOOK, formatEntryExecutionLine, instrumentEntry } from './entry-execution.ts';

// Loaded ahead of a self-test entry (`bun --preload <this> <entry> --self-test`): the entry module
// alone is instrumented as it loads, each executed top-level statement bumps the counter, and the
// process reports the count on its last line of stdout so the gate can read it back.
const LOADERS: Readonly<Record<string, 'ts' | 'tsx' | 'js' | 'jsx'>> = {
  '.ts': 'ts',
  '.mts': 'ts',
  '.tsx': 'tsx',
  '.js': 'js',
  '.mjs': 'js',
  '.cjs': 'js',
  '.jsx': 'jsx'
};

const entry = path.resolve(process.argv[1]);
const loader = LOADERS[path.extname(entry)];
if (loader === undefined) throw new Error(`entry execution preload: no loader for ${entry}`);
let executed = 0;
(globalThis as Record<string, unknown>)[ENTRY_EXECUTION_HOOK] = (): void => {
  executed += 1;
};
process.on('exit', () => {
  console.log(formatEntryExecutionLine(executed));
});
plugin({
  name: 'quality-entry-execution',
  setup(build) {
    const escaped = entry.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    build.onLoad({ filter: new RegExp(`^${escaped}$`) }, (args) => ({
      contents: instrumentEntry(fs.readFileSync(args.path, 'utf8'), args.path),
      loader
    }));
  }
});
