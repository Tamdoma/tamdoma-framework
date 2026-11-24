#!/usr/bin/env bun
// assembly-brief.ts <content_dir> <slug>
//
// Resolves the brief a page last assembled with: the path its evidence
// records under generation.brief (relative to the site's 04-content), else
// the page brief briefs/<slug>.json. Callers are the satellite review lane's
// prose (this CLI), finalize-network's printed assemble command and
// body-binding's pageUpdate; every one must see the same brief the producer
// stamped, or a swap-repaired page reassembles against the page brief and
// refuses.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export function assemblyBriefPath(contentDir: string, slug: string): string {
  const evidencePath = join(contentDir, 'evidence', `${slug}.json`);
  let recorded: unknown;
  if (existsSync(evidencePath)) {
    try {
      const evidence = JSON.parse(readFileSync(evidencePath, 'utf8')) as { generation?: { brief?: unknown } };
      recorded = evidence.generation?.brief;
    } catch {
      recorded = undefined;
    }
  }
  return join(contentDir, typeof recorded === 'string' && recorded.length > 0 ? recorded : join('briefs', `${slug}.json`));
}

export function main(args: string[]): number {
  const [contentDir, slug] = args;
  if (contentDir === undefined || slug === undefined || args.length !== 2) {
    process.stderr.write('usage: assembly-brief.ts <content_dir> <slug>\n');
    return 2;
  }
  // Review handoffs carry repo-relative network paths; the printed command
  // must work from any cwd, so the CLI resolves the result.
  process.stdout.write(resolve(assemblyBriefPath(contentDir, slug)) + '\n');
  return 0;
}

if (import.meta.main) {
  process.exitCode = main(process.argv.slice(2));
}
