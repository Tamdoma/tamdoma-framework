// Merges one office's targeted-run entries into phrases.yaml.
//
// Usage: bun merge-office.ts --phrases <file> --office <name> --entries <file> [--head-terms <file>]
// With --head-terms (a YAML mapping of service to term): changes only each named service's head fields and its city/<city>/<service> query, from the entries.
// Without: replaces that office's offices[] item, its geo_areas rows and its city/<city> and city/<city>/* pages. Office order stays as in the file.
// Prints `merged <office>`, `office total: <office> <sum>` per office and `hub not recomputed: <page>` per service/ hub page.
// Writes only phrases.yaml. Exit 1 (OFFICE_UNKNOWN, ENTRIES_INVALID, FIELD_INVALID) leaves the file unchanged.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { type ServiceTerm, mergeOffice, readHeadTerms, readPhrases, readYamlFile, runCli, toYaml, writeAtomic } from './keyword-research';

if (import.meta.main) {
  runCli('merge-office', ['phrases', 'office', 'entries'] as const, ['head-terms'] as const, (args) => {
    const file = resolveRepoPathField(args.phrases);
    const headTerms = args['head-terms'];
    const headServices = headTerms === undefined ? undefined : readHeadTerms(resolveRepoPathField(headTerms)).map((entry: ServiceTerm) => entry.service);
    const merged = mergeOffice(readPhrases(file), args.office, readYamlFile(resolveRepoPathField(args.entries)), headServices);
    writeAtomic(file, toYaml(merged.phrases));
    return [`merged ${args.office}`, ...merged.notes];
  });
}
