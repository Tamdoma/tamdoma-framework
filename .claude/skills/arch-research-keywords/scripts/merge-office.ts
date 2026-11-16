// Merges one office's targeted-run entries into phrases.yaml.
//
// Usage: bun merge-office.ts --phrases <file> --office <name> --entries <file>
// Pinned mode (the entries office has pinned services): changes only each pinned service's head fields and its city/<city>/<slug> query.
// Replace mode: replaces that office's offices[] item, its geo_areas rows and its city/<city> and city/<city>/* pages,
// keeping every base pinned service and its page query. Office order stays as in the file.
// Prints `merged <office>`, `office total: <office> <sum>` per office and `hub not recomputed: <page>` per service/ hub page.
// Exit 1 (OFFICE_UNKNOWN, ENTRIES_INVALID) leaves the file unchanged.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { mergeOffice, readPhrases, readYamlFile, runCli, toYaml, writeAtomic } from './keyword-research';

if (import.meta.main) {
  runCli('merge-office', ['phrases', 'office', 'entries'] as const, [] as const, (args) => {
    const file = resolveRepoPathField(args.phrases);
    const merged = mergeOffice(readPhrases(file), args.office, readYamlFile(resolveRepoPathField(args.entries)));
    writeAtomic(file, toYaml(merged.phrases));
    return [`merged ${args.office}`, ...merged.notes];
  });
}
