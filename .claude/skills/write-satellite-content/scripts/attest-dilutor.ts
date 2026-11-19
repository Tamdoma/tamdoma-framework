#!/usr/bin/env bun
// attest-dilutor.ts <network_id> <url> <note>
//
// Records the operator's attestation that a cited dilutor URL is live, as one
// dilutor_attestations row in the network ledger under the ledger lock. It
// never probes the URL. Halts DILUTOR_ATTEST_NOTE_BLANK, DILUTOR_ATTEST_NOT_CITED
// and DILUTOR_ATTEST_WITHDRAWN. Exit 0 on success, 1 on failure, 2 on wrong args.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  networkLedgerPath,
  siteArtifactRoot,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  readSatelliteConfig,
  updateNetworkLedger,
  type DilutorAttestation,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { loadDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';

function halt(code: string, detail: string): never {
  throw new Error('HALT: ' + code + ': ' + detail);
}

export async function main(args: string[]): Promise<number> {
  if (args.length !== 3) {
    process.stderr.write('usage: attest-dilutor.ts <network_id> <url> <note>\n');
    return 2;
  }
  const [networkId, url, note] = args;
  if (note.trim() === '') halt('DILUTOR_ATTEST_NOTE_BLANK', url);

  const config = await readSatelliteConfig(networkId);
  const cited: Set<string> = new Set(
    config.sites.flatMap((site) => {
      const file = join(siteArtifactRoot(networkId, site.site_id), '04-content', 'dilutors.json');
      return existsSync(file)
        ? loadDilutors(file).pages.flatMap((page) => page.dilutors.map((dilutor) => dilutor.url))
        : [];
    })
  );
  if (!cited.has(url)) halt('DILUTOR_ATTEST_NOT_CITED', url);

  const row: DilutorAttestation = { url, attested_at: new Date().toISOString(), note };
  await updateNetworkLedger(networkLedgerPath(networkId), (ledger) => {
    if ((ledger.withdrawn_dilutors ?? []).some((entry) => entry.url === url)) {
      halt('DILUTOR_ATTEST_WITHDRAWN', url);
    }
    const rows: DilutorAttestation[] = ledger.dilutor_attestations ?? [];
    return {
      ...ledger,
      dilutor_attestations: rows.some((existing) => existing.url === url)
        ? rows.map((existing) => (existing.url === url ? row : existing))
        : [...rows, row],
    };
  });
  process.stdout.write(JSON.stringify(row) + '\n');
  return 0;
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
      process.exitCode = 1;
    });
}
