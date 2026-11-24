// Builds facts/office-coordinates.yaml from the same saved business-info answers and confirmation as
// build-gbp-profiles.ts, one row per office in its order.
//
// Usage: bun build-office-coordinates.ts --offices <offices.yaml> --serp-list <file> --ads-list <file> [--confirm <confirmation.yaml>]
// Exit 0 printing the record YAML on stdout: listing coordinates for a plb office, null for a sab office or a
// listing without them. Writes no file.
// Exit 1 with nothing on stdout when the profiles build stops on any office. Exit 2 on bad usage.
import { parseArgs } from 'util';
import { dump } from 'js-yaml';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { BusinessFactsError, readLocationLists, type OfficeCoordinates } from './business-facts';
import { BuildError, buildCheckedProfiles, type Built } from './build-gbp-profiles';

const coordinatesRow = ({ office, listing }: Built): OfficeCoordinates['offices'][number] => ({
  name: office.name,
  coordinates: office.office_type === 'sab' || listing.latitude === null || listing.longitude === null
    ? null
    : { latitude: listing.latitude, longitude: listing.longitude }
});

function usage(message: string): never {
  console.error(`build-office-coordinates: usage: ${message}; expected --offices <offices.yaml> --serp-list <file> --ads-list <file> [--confirm <confirmation.yaml>]`);
  process.exit(2);
}

const OPTIONS = {
  offices: { type: 'string' },
  'serp-list': { type: 'string' },
  'ads-list': { type: 'string' },
  confirm: { type: 'string' }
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
  const { offices, 'serp-list': serpList, 'ads-list': adsList, confirm } = cliArgs();
  if (offices === undefined || serpList === undefined || adsList === undefined) usage('missing argument');
  try {
    const lists = readLocationLists(resolveRepoPathField(serpList), resolveRepoPathField(adsList));
    const { built, stops } = buildCheckedProfiles(resolveRepoPathField(offices), confirm === undefined ? null : resolveRepoPathField(confirm), lists);
    if (stops.length > 0) {
      console.error(stops.map((line: string) => `build-office-coordinates: ${line}`).join('\n'));
      process.exit(1);
    }
    const record: OfficeCoordinates = { offices: built.map(coordinatesRow) };
    process.stdout.write(dump(record));
  } catch (error) {
    if (!(error instanceof BusinessFactsError || error instanceof BuildError)) throw error;
    console.error(`build-office-coordinates: ${error.message}`);
    process.exit(1);
  }
}
