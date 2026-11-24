// Checks the business facts records under <business>/facts/: gbp-profiles.yaml, services.yaml,
// market.yaml and trust.yaml. Each present file is checked; only gbp-profiles.yaml can be required.
//
// Usage: bun check-business-facts.ts --business <dir> --scope local|national|ecommerce --serp-list <file> --ads-list <file>
// Exit 0 printing `ok`, then one line per file checked.
// Exit 1 printing `check-business-facts: <CODE>: <file>: <office or key>.<field>: <detail>` on stderr.
// Exit 2 on bad usage. --scope local requires facts/gbp-profiles.yaml.
import { parseArgs } from 'util';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import {
  BusinessFactsError,
  GBP_FILE,
  MARKET_FILE,
  SERVICES_FILE,
  TRUST_FILE,
  checkGbpProfiles,
  checkMarketFacts,
  factsFileExists,
  parseGbpProfiles,
  parseServicesFacts,
  parseTrustFacts,
  readFactsYaml,
  readLocationLists,
  type LocationLists
} from './business-facts';

const SCOPES = ['local', 'national', 'ecommerce'] as const;
type Scope = (typeof SCOPES)[number];

const isScope = (value: string | undefined): value is Scope => (SCOPES as readonly (string | undefined)[]).includes(value);

const CHECKS: { file: string; run: (businessDir: string, lists: LocationLists) => void }[] = [
  { file: GBP_FILE, run: (dir: string, lists: LocationLists) => void checkGbpProfiles(readFactsYaml(dir, GBP_FILE), lists) },
  { file: SERVICES_FILE, run: (dir: string) => void parseServicesFacts(readFactsYaml(dir, SERVICES_FILE)) },
  { file: MARKET_FILE, run: (dir: string, lists: LocationLists) => void checkMarketFacts(readFactsYaml(dir, MARKET_FILE), lists, officeNames(dir)) },
  { file: TRUST_FILE, run: (dir: string) => void parseTrustFacts(readFactsYaml(dir, TRUST_FILE)) }
];

const officeNames = (businessDir: string): string[] =>
  factsFileExists(businessDir, GBP_FILE) ? parseGbpProfiles(readFactsYaml(businessDir, GBP_FILE)).offices.map((office) => office.name) : [];

export function checkBusinessFacts(businessDir: string, scope: Scope, lists: LocationLists): string[] {
  if (scope === 'local' && !factsFileExists(businessDir, GBP_FILE)) throw new BusinessFactsError('MISSING_BUSINESS_DATA', GBP_FILE);
  const present = CHECKS.filter((check) => factsFileExists(businessDir, check.file));
  for (const check of present) check.run(businessDir, lists);
  return present.map((check) => `checked ${check.file}`);
}

function usage(message: string): never {
  console.error(`check-business-facts: usage: ${message}; expected --business <dir> --scope ${SCOPES.join('|')} --serp-list <file> --ads-list <file>`);
  process.exit(2);
}

const OPTIONS = {
  business: { type: 'string' },
  scope: { type: 'string' },
  'serp-list': { type: 'string' },
  'ads-list': { type: 'string' }
} as const;

function cliArgs(): ReturnType<typeof parseArgs<{ options: typeof OPTIONS; strict: true }>>['values'] {
  try {
    return parseArgs({ options: OPTIONS, strict: true }).values;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return usage(error.message);
  }
}

if (import.meta.main) {
  const { business, scope, 'serp-list': serpList, 'ads-list': adsList } = cliArgs();
  if (business === undefined || serpList === undefined || adsList === undefined) usage('missing argument');
  if (!isScope(scope)) usage(`unknown scope "${scope}"`);
  try {
    const lines = checkBusinessFacts(
      resolveRepoPathField(business),
      scope,
      readLocationLists(resolveRepoPathField(serpList), resolveRepoPathField(adsList))
    );
    console.log(['ok', ...lines].join('\n'));
  } catch (error) {
    if (!(error instanceof BusinessFactsError)) throw error;
    console.error(`check-business-facts: ${error.message}`);
    process.exit(1);
  }
}
