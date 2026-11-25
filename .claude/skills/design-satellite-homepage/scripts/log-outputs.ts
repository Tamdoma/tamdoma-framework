#!/usr/bin/env bun
/**
 * Log outputs producer (design-log-outputs plan D1/D2).
 *
 * Prints the one list a design unit copies verbatim into its log-facts
 * units[].outputs: the design directory's manifest.json first, then every
 * entry declaredFiles returns, each joined to the design directory in the
 * argument's own written form — bare repo-relative in production, which
 * resolveDeclaredPath joins to the repo root. Declared entries print
 * unfiltered: a declared-but-missing or directory entry must reach the log
 * so the evaluator names it, never silently drop out of the revision.
 *
 * Usage: bun log-outputs.ts <site_root>
 *
 * Exits 1 printing one "rule: <manifest path>: detail" line when the
 * manifest is missing or does not parse; exits 2 on a wrong argument count.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  declaredFiles,
  parseSitePackage,
  SITE_PACKAGE_DIR,
  SitePackageViolation,
  type SitePackage,
} from '../../_shared/libraries/site-design';

const args = process.argv.slice(2);
const [siteRoot] = args;
if (siteRoot === undefined || args.length !== 1) {
  console.error('usage: bun log-outputs.ts <site_root>');
  process.exit(2);
}

const manifestPath = join(siteRoot, SITE_PACKAGE_DIR, 'manifest.json');
const refuse = (rule: string, detail: string): never => {
  console.log(rule + ': ' + manifestPath + ': ' + detail);
  process.exit(1);
};

if (!existsSync(manifestPath)) refuse('SITE_PACKAGE_MANIFEST', 'missing');
let pkg: SitePackage;
try {
  pkg = parseSitePackage(readFileSync(manifestPath, 'utf8'));
} catch (error) {
  if (error instanceof SitePackageViolation) refuse(error.rule, error.detail);
  throw error;
}

console.log(manifestPath);
for (const entry of declaredFiles(pkg)) {
  console.log(join(siteRoot, SITE_PACKAGE_DIR, entry));
}
