// Cuts the page plan to the pages one wireframe-evidence fixture case parses, in page-plan shape (routes: [...]).
// buffalo: every page holding a Buffalo-office read, every entry whose office is the Buffalo office (geo entries
// carry no reads), plus every read-less page whose page key a reads-plan unread entry at the Buffalo place holds.
// national, ecommerce: the pages holding one read each.
//
// Usage: bun cut-scope.ts --case buffalo|national|ecommerce   (writes evidence/<case>/scope.yaml)
import * as fs from 'fs';
import * as path from 'path';
import { parseArgs } from 'util';
import { dump, load } from 'js-yaml';

export type ScopeCase = 'buffalo' | 'national' | 'ecommerce';
export type ScopeEntry = { route: string; reads?: string[]; pages?: string[] } & Record<string, unknown>;
export type ScopePlan = { routes: ScopeEntry[] };
type ReadsPlanFile = {
  reads: { id: string; place: string; office: string }[];
  unread: { place: string; pages: string[] }[];
};

const FIXTURES = path.resolve(import.meta.dir, '..');
const BUFFALO_OFFICE = 'buffalo-ny';
const ONE_READ: Record<Exclude<ScopeCase, 'buffalo'>, string> = {
  national: 'united-states--payroll-services-for-small-business',
  ecommerce: 'united-states--sencha-green-tea'
};

export function cutScope(plan: ScopePlan, readsPlan: ReadsPlanFile, readIds: ReadonlySet<string>, unreadPlace: string | null, office: string | null): ScopePlan {
  const unreadPages = new Set(readsPlan.unread.filter((entry) => entry.place === unreadPlace).flatMap((entry) => entry.pages));
  return {
    routes: plan.routes.filter((entry: ScopeEntry) =>
      office !== null && entry.office === office ? true : entry.reads === undefined ? (entry.pages ?? []).some((page: string) => unreadPages.has(page)) : entry.reads.some((read: string) => readIds.has(read))
    )
  };
}

const readYaml = <T>(file: string): T => load(fs.readFileSync(file, 'utf8')) as T;

export function scopeOf(name: ScopeCase): ScopePlan {
  const plan = readYaml<ScopePlan>(path.join(FIXTURES, 'ia', name, 'run', 'page-plan.yaml'));
  const readsPlan = readYaml<ReadsPlanFile>(path.join(FIXTURES, 'reads', name, 'run', 'reads-plan.yaml'));
  if (name !== 'buffalo') return cutScope(plan, readsPlan, new Set([ONE_READ[name]]), null, null);
  const office = readsPlan.reads.filter((read) => read.office === BUFFALO_OFFICE);
  return cutScope(plan, readsPlan, new Set(office.map((read) => read.id)), office[0]!.place, BUFFALO_OFFICE);
}

export const scopeFile = (name: ScopeCase): string => path.join(FIXTURES, 'evidence', name, 'scope.yaml');

if (import.meta.main) {
  const name = parseArgs({ options: { case: { type: 'string' } }, strict: true }).values.case;
  if (name !== 'buffalo' && name !== 'national' && name !== 'ecommerce') {
    console.error('cut-scope: usage: --case buffalo|national|ecommerce');
    process.exit(2);
  }
  fs.mkdirSync(path.dirname(scopeFile(name)), { recursive: true });
  fs.writeFileSync(scopeFile(name), dump(scopeOf(name), { lineWidth: -1, noRefs: true }), 'utf8');
  console.log(scopeFile(name));
}
