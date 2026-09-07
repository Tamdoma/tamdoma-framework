import * as fs from 'node:fs';
import * as path from 'node:path';
import { readGroupedIssueIndex, type IndexedLeaf } from './grouped-issue-index';

export interface ItemLocation {
  readonly slug: string;
  readonly directory: string;
  readonly group?: { readonly issue: string; readonly index: string; readonly leaf: IndexedLeaf };
}

export class ItemIdentityError extends Error {}

export type ItemLocationRead =
  | { readonly status: 'found'; readonly location: ItemLocation }
  | {
      readonly status: 'invalid';
      readonly slug: string;
      readonly file: string;
      readonly directories: readonly string[];
      readonly message: string;
    };

function readDirectory(directory: string, slug: string): readonly ItemLocationRead[] {
  const index: string = path.join(directory, 'SERIES.md');
  const state: string = path.join(directory, 'state.yaml');
  // State-bearing legacy containers retain their existing lifecycle reader during migration.
  if (fs.existsSync(state)) return [{ status: 'found', location: { slug, directory } }];
  if (!fs.existsSync(index)) return [];
  const parsed = readGroupedIssueIndex(fs.readFileSync(index, 'utf8'), index);
  if (parsed.status === 'invalid')
    return [
      {
        status: 'invalid',
        slug,
        file: index,
        directories: [directory],
        message: `Invalid grouped issue index: ${JSON.stringify({ index, reasons: parsed.reasons })}`
      }
    ];
  return parsed.leaves.map((leaf): ItemLocationRead => ({
    status: 'found',
    location: {
      slug: leaf.slug,
      directory: path.dirname(path.join(directory, leaf.path)),
      group: { issue: slug, index, leaf }
    }
  }));
}

export function readItemLocations(root: string, issuesRoot: string): readonly ItemLocationRead[] {
  const open: string = path.join(root, issuesRoot, 'open');
  if (!fs.existsSync(open)) return [];
  const entries: readonly ItemLocationRead[] = fs
    .readdirSync(open, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => readDirectory(path.join(open, entry.name), entry.name));
  const identities: Map<string, readonly string[]> = new Map();
  for (const entry of entries)
    if (entry.status === 'found')
      identities.set(entry.location.slug, [...(identities.get(entry.location.slug) ?? []), entry.location.directory]);
  return entries.map((entry): ItemLocationRead => {
    if (entry.status === 'invalid') return entry;
    const directories: readonly string[] = identities.get(entry.location.slug) ?? [];
    return directories.length < 2
      ? entry
      : {
          status: 'invalid',
          slug: entry.location.slug,
          file: entry.location.group?.index ?? path.join(entry.location.directory, 'state.yaml'),
          directories,
          message: `Duplicate leaf identity: ${JSON.stringify({ slug: entry.location.slug, directories })}`
        };
  });
}

export function itemLocations(root: string, issuesRoot: string): readonly ItemLocation[] {
  return readItemLocations(root, issuesRoot).flatMap((entry) => (entry.status === 'found' ? [entry.location] : []));
}

export function itemDirectory(root: string, issuesRoot: string, slug: string): string {
  const entries: readonly ItemLocationRead[] = readItemLocations(root, issuesRoot);
  const location = entries.find((entry) => entry.status === 'found' && entry.location.slug === slug);
  if (location?.status === 'found') return location.location.directory;
  const invalid = entries.find((entry) => entry.status === 'invalid' && entry.slug === slug);
  if (invalid?.status === 'invalid' && invalid.directories.length === 1) return invalid.directories[0];
  const unresolved = entries.find((entry) => entry.status === 'invalid');
  if (unresolved?.status === 'invalid')
    throw new ItemIdentityError(
      `Leaf identity cannot be resolved: ${JSON.stringify({ slug, file: unresolved.file, reason: unresolved.message })}`
    );
  return path.join(root, issuesRoot, 'open', slug);
}
