// Thin argv wrapper over the hosting ledger. Run from any checkout:
// bun --env-file=<framework>/.env <framework>/.claude/skills/_shared/libraries/hosting-ledger/cli.ts <command>
// Commands: import-sheet <csv> | release <network_key> <site_id> --ref <evidence> | list [--network <network_key>]
// assign is intentionally not a command; foundation-init owns allocation.

import { readFileSync } from 'node:fs';
import { createHostingLedger, type AccountRow, type AssignmentRow } from './index';

const USAGE = [
  'usage: cli.ts <command>',
  '  import-sheet <csv>                              upsert accounts and legacy assignments from the sheet export',
  '  release <network_key> <site_id> --ref <evidence> mark one assignment released (never deletes)',
  '  list [--network <network_key>]                  accounts with score and networks, or one network key'
].join('\n');

type AssignmentScore = { account_id: string; unreleased: number; network_keys: string };

const main = async (args: string[]): Promise<number> => {
  const command = args[0];
  if (command === 'import-sheet') {
    const csvPath = args[1];
    if (csvPath === undefined) {
      console.log(USAGE);
      return 1;
    }
    const ledger = await createHostingLedger();
    const counts = await ledger.importSheet(readFileSync(csvPath, 'utf8'));
    console.log(
      'accounts=' + counts.accounts +
      ' enabled=' + counts.enabledAccounts +
      ' legacy_assignments=' + counts.legacyAssignments +
      ' networks=' + counts.networks +
      ' reported_rows=' + counts.reportedRows
    );
    return 0;
  }
  if (command === 'release') {
    const networkKey = args[1];
    const siteId = args[2];
    const refIndex = args.indexOf('--ref');
    const ref = refIndex >= 0 ? args[refIndex + 1] : undefined;
    if (networkKey === undefined || siteId === undefined || ref === undefined) {
      console.log(USAGE);
      return 1;
    }
    const ledger = await createHostingLedger();
    console.log(await ledger.release(networkKey, siteId, ref));
    return 0;
  }
  if (command === 'list') {
    const networkIndex = args.indexOf('--network');
    const networkKey = networkIndex >= 0 ? args[networkIndex + 1] : undefined;
    const ledger = await createHostingLedger();
    if (networkKey !== undefined) {
      const rows = (await ledger.assignmentsFor(networkKey)) as AssignmentRow[];
      for (const row of rows) {
        console.log(
          row.site_id +
          '\taccount_id=' + row.account_id +
          '\tlegacy=' + row.legacy +
          '\treleased_at=' + (row.released_at ?? '-') +
          '\trelease_ref=' + (row.release_ref ?? '-')
        );
      }
      return 0;
    }
    const accounts = (await ledger.listAccounts()) as AccountRow[];
    const usage = (await ledger.query(
      'SELECT account_id, COUNT(*) AS unreleased, ' +
        "COALESCE(GROUP_CONCAT(DISTINCT network_key), '') AS network_keys " +
        'FROM assignments WHERE released_at IS NULL GROUP BY account_id'
    )) as AssignmentScore[];
    const byAccount = new Map(usage.map((row) => [row.account_id, row]));
    for (const account of accounts) {
      const row = byAccount.get(account.account_id);
      const unreleased = row?.unreleased ?? 0;
      console.log(
        account.label +
        '\taccount_id=' + account.account_id +
        '\tenabled=' + account.enabled +
        '\tscore=' + (account.other_sites + unreleased) +
        '\tnetworks=' + (row && row.network_keys !== '' ? row.network_keys : '-')
      );
    }
    return 0;
  }
  console.log(USAGE);
  return 1;
};

try {
  const code = await main(process.argv.slice(2));
  process.exit(code);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
