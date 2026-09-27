#!/usr/bin/env bun
// Ledger mutation entry for instructions. Each command calls the named
// satellite-ledger.ts helper, which runs inside updateNetworkLedger.
// Exit 0 prints the updated ledger path; exit 1 prints the typed error and the arguments.
//
// Usage: bun satellite-ledger-cli.ts <command> --network <id> [--site <id>] <args>
//   write-site-domain   --network --site --mode --name --status
//   write-site-state    --network --site --state
//   write-halt-reason   --network --site --reason
//   write-network-state --network --state
//   append-phase-log    --network --entry <json>
//   write-teardown      --network --fields <json>

import {
  appendPhaseLog,
  writeHaltReason,
  writeNetworkState,
  writeSiteDomain,
  writeSiteState,
  updateNetworkLedger,
  type NetworkLedger,
  type PhaseLogEntry,
  type SiteDomainRecord
} from './satellite-ledger';
import { networkLedgerPath } from '../lib/network-paths';
import type { SiteState } from '../lib/site-state';

const USAGE = 'bun satellite-ledger-cli.ts <command> --network <id> [--site <id>] <args> (write-site-domain|write-site-state|write-halt-reason|write-network-state|append-phase-log|write-teardown)';

function parseFlags(args: string[]): Record<string, string> {
  const flags: Record<string, string> = {};
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    if (!flag.startsWith('--') || i + 1 >= args.length) {
      throw new Error('HALT: LEDGER_CLI_USAGE: ' + USAGE);
    }
    flags[flag.slice(2)] = args[i + 1];
  }
  return flags;
}

function required(flags: Record<string, string>, name: string): string {
  const value = flags[name];
  if (value === undefined) throw new Error('HALT: LEDGER_CLI_MISSING_FLAG: --' + name);
  return value;
}

function parseJsonFlag(flags: Record<string, string>, name: string): unknown {
  const raw = required(flags, name);
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error('HALT: LEDGER_CLI_INVALID_JSON: --' + name + ': ' + (error as Error).message);
  }
}

// The decommission field update moved here from finalize/update-ledger.md: a patch merge over the ledger.
async function writeTeardownFields(networkId: string, fields: Partial<NetworkLedger>): Promise<void> {
  await updateNetworkLedger(networkLedgerPath(networkId), (ledger) => ({ ...ledger, ...fields }));
}

async function run(command: string, flags: Record<string, string>): Promise<string> {
  const networkId = required(flags, 'network');
  switch (command) {
    case 'write-site-domain':
      await writeSiteDomain(networkId, required(flags, 'site'), {
        mode: required(flags, 'mode'),
        name: required(flags, 'name'),
        status: required(flags, 'status')
      } as SiteDomainRecord);
      break;
    case 'write-site-state':
      await writeSiteState(networkId, required(flags, 'site'), required(flags, 'state') as SiteState);
      break;
    case 'write-halt-reason':
      await writeHaltReason(networkId, required(flags, 'site'), required(flags, 'reason'));
      break;
    case 'write-network-state':
      await writeNetworkState(networkId, required(flags, 'state'));
      break;
    case 'append-phase-log':
      await appendPhaseLog(networkId, parseJsonFlag(flags, 'entry') as PhaseLogEntry);
      break;
    case 'write-teardown':
      await writeTeardownFields(networkId, parseJsonFlag(flags, 'fields') as Partial<NetworkLedger>);
      break;
    default:
      throw new Error('HALT: LEDGER_CLI_USAGE: ' + USAGE);
  }
  return networkLedgerPath(networkId);
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  try {
    const flags = parseFlags(rest);
    const path = await run(command ?? '', flags);
    process.stdout.write(path + '\n');
  } catch (error) {
    process.stderr.write(((error as Error).message ?? String(error)) + '\nargs: ' + process.argv.slice(2).join(' ') + '\n');
    process.exitCode = 1;
  }
}

await main();
