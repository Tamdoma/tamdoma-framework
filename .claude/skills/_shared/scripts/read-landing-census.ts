#!/usr/bin/env bun
// Landing census CLI: the documented entry point subroutine docs cite. Reads one
// landing copy deliverable dir through the shared reader (libraries/landing-census)
// and prints the census as JSON. Census rules live in that reader only; never
// re-derive them here or in a doc.
//
// Usage:
//   read-landing-census.ts <landing-copy-dir>
//
// A missing base page or legal page, or an empty section sequence, exits 1 naming
// the file. Missing argument or extra arguments exit 2.
import { readLandingCensus } from '../libraries/landing-census';

const usage = (): void => {
  process.stderr.write('usage: read-landing-census.ts <landing-copy-dir>\n');
  process.exit(2);
};

const main = (): void => {
  const dir = process.argv[2];
  if (dir === undefined || dir === '' || process.argv.length > 3) {
    usage();
    throw new Error('unreachable: usage() exits');
  }
  try {
    process.stdout.write(JSON.stringify(readLandingCensus(dir), null, 2) + '\n');
  } catch (e) {
    process.stderr.write((e instanceof Error ? e.message : String(e)) + '\n');
    process.exit(1);
  }
};

if (import.meta.main) main();
