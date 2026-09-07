import * as fs from 'fs';
import * as path from 'path';
import { parseDependsOn } from './issue-state-fields-codec';
import { loadYamlMap } from './run-status-protocol';
import { itemDirectory, itemLocations } from './item-locations';

export class DependencyError extends Error {}

function archived(issuesRoot: string, slug: string): boolean {
  const closed: string = path.join(issuesRoot, 'closed', slug);
  return (
    fs.existsSync(closed) &&
    fs
      .readdirSync(closed, { withFileTypes: true })
      .some(
        (entry: fs.Dirent): boolean => entry.isDirectory() && fs.existsSync(path.join(closed, entry.name, 'merge.yaml'))
      )
  );
}

function declaredDependencies(issuesRoot: string, slug: string): readonly string[] {
  const root: string = path.dirname(issuesRoot);
  const file: string = path.join(itemDirectory(root, path.basename(issuesRoot), slug), 'state.yaml');
  if (!fs.existsSync(file)) {
    if (archived(issuesRoot, slug)) return [];
    throw new DependencyError(`Dependency issue does not exist: ${JSON.stringify({ slug, file })}`);
  }
  const record = loadYamlMap(fs.readFileSync(file, 'utf8'), file);
  const declared: readonly string[] =
    record.depends_on === undefined ? [] : parseDependsOn(record.depends_on, `${file}.depends_on`);
  const grouped: readonly string[] =
    itemLocations(root, path.basename(issuesRoot))
      .find((entry) => entry.slug === slug)
      ?.group?.leaf.dependencies.map((dependency) => dependency.leaf) ?? [];
  return [...new Set([...declared, ...grouped])];
}

function visit(issuesRoot: string, slug: string, route: readonly string[]): void {
  if (route.includes(slug)) throw new DependencyError(`Issue dependency cycle: ${[...route, slug].join(' -> ')}`);
  for (const dependency of declaredDependencies(issuesRoot, slug)) visit(issuesRoot, dependency, [...route, slug]);
}

export function validateIssueDependencies(issuesRoot: string, slug: string, dependencies: readonly string[]): void {
  parseDependsOn([slug, ...dependencies], 'dependency-set.slugs');
  for (const dependency of dependencies) visit(issuesRoot, dependency, [slug]);
}
