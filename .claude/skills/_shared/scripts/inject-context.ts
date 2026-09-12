// Prints the context a forked skill needs, chosen by the skill's own frontmatter routes:
// principles, kit quickref and contracts, the libraries mapped to the route's subroutines, and the
// route's subroutine documents. Used from a SKILL.md `!` line so the worker starts with everything loaded.
//
// Usage: bun .claude/skills/_shared/scripts/inject-context.ts <skill-name> <handoff-path> [route-name]
// Route resolution: argv override -> handoff blueprint+phase(+scope) -> phase record `route:` -> `default`.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as nodePath from 'node:path';
import { load } from 'js-yaml';
import { resolveRepoPathWithOps, TEST_SPEC_ROOT_ENV } from '../libraries/repo-paths/index';

const [skillName, handoffArg, routeArg] = process.argv.slice(2);
if (!skillName || !handoffArg) {
  console.error('inject-context: usage: inject-context.ts <skill-name> <handoff-path> [route-name]');
  process.exit(2);
}

// The script lives at <root>/.claude/skills/_shared/scripts; never trust cwd or CLAUDE_PROJECT_DIR.
const root = join(import.meta.dir, '..', '..', '..', '..');
const skillDir = join(root, '.claude', 'skills', skillName);

const fail = (message: string): never => {
  console.error(`inject-context: ${message}`);
  process.exit(1);
};

type Frontmatter = {
  kit?: { quickref?: string; contracts?: string };
  libraries?: { required?: { path: string }[] };
  routes?: Record<string, string[]>;
  context_loading?: {
    always?: { libraries?: string[] };
    targets?: {
      full?: { libraries?: string[] };
      subroutines?: Record<string, { libraries?: string[] }>;
    };
  };
};

type BlueprintPhase = { name?: string; scope?: string; skill?: string; route?: string };

const parseFrontmatter = (source: string): Record<string, unknown> => {
  const match = /^---\n([\s\S]*?)\n---/.exec(source);
  return (match ? (load(match[1]) as Record<string, unknown>) : {}) ?? {};
};

if (!existsSync(join(skillDir, 'SKILL.md'))) fail(`skill not found: ${skillDir}/SKILL.md`);
const fm = parseFrontmatter(readFileSync(join(skillDir, 'SKILL.md'), 'utf8')) as Frontmatter;

const handoffPath = resolveRepoPathWithOps(
  {
    operations: nodePath,
    repositoryRoot: root,
    specRoot: process.env[TEST_SPEC_ROOT_ENV]
      ? resolve(process.env[TEST_SPEC_ROOT_ENV] as string)
      : join(root, '.spec'),
  },
  handoffArg,
);
if (!existsSync(handoffPath)) fail(`handoff file missing: ${handoffPath}`);
const handoff = JSON.parse(readFileSync(handoffPath, 'utf8')) as {
  blueprint?: string | null;
  phase?: string | null;
  scope?: string | null;
};

const blueprintDirs = (): string[] => {
  const dirs: string[] = [];
  for (const base of ['workspaces', 'extensions']) {
    const parent = join(root, '.claude', base);
    if (!existsSync(parent)) continue;
    for (const pkg of readdirSync(parent, { withFileTypes: true })) {
      if (!pkg.isDirectory()) continue;
      const bd = join(parent, pkg.name, 'blueprints');
      if (existsSync(bd)) dirs.push(bd);
    }
  }
  return dirs;
};

const findBlueprintFile = (name: string): string => {
  const qualified = name.includes('/');
  const filename = qualified ? `${name.split('/')[1]}.md` : `${name}.md`;
  const matches = blueprintDirs().filter((dir) => {
    if (qualified && !dir.endsWith(join(name.split('/')[0], 'blueprints'))) return false;
    return existsSync(join(dir, filename));
  });
  if (matches.length === 0) fail(`blueprint not found: ${name}`);
  if (matches.length > 1) fail(`ambiguous blueprint name ${name}: ${matches.join(', ')}`);
  return join(matches[0], filename);
};

const resolveRouteName = (): string => {
  if (routeArg) return routeArg;
  if (!handoff.blueprint) return 'default';
  const blueprintFile = findBlueprintFile(handoff.blueprint);
  const phases = (parseFrontmatter(readFileSync(blueprintFile, 'utf8')).phases ?? []) as BlueprintPhase[];
  const nameMatches = phases.filter((p) => p.name === handoff.phase);
  const scoped = handoff.scope ? nameMatches.filter((p) => p.scope === handoff.scope) : nameMatches;
  if (scoped.length === 0) fail(`phase ${handoff.phase}${handoff.scope ? ` scope ${handoff.scope}` : ''} not found in blueprint ${handoff.blueprint}`);
  if (scoped.length > 1) fail(`phase ${handoff.phase} matches ${scoped.length} phases in blueprint ${handoff.blueprint}; handoff needs scope`);
  return scoped[0].route ?? 'default';
};

const hasSubroutinesDir = existsSync(join(skillDir, 'subroutines'));
const routes = fm.routes ?? {};
if (hasSubroutinesDir && !fm.routes) fail(`skill ${skillName} has subroutines/ but no routes: frontmatter map`);

const routeName = resolveRouteName();
const route = routes[routeName];
if (hasSubroutinesDir && !route) fail(`route ${routeName} not declared in ${skillName} routes:`);
const selected = route ?? [];

const sections: string[] = [];
const section = (title: string, file: string): void => {
  if (!existsSync(file)) fail(`${title} file missing: ${file}`);
  sections.push(`## ${title}\n\n${readFileSync(file, 'utf8').trim()}\n`);
};

const prefix = skillName.split('-')[0];
const principlesFile = join(root, '.claude', 'skills', '_principles', `principles-${prefix}.md`);
if (existsSync(principlesFile)) section('Principles', principlesFile);
if (fm.kit?.quickref) section('Quick reference', join(skillDir, fm.kit.quickref));
if (fm.kit?.contracts) section('Contracts', join(skillDir, fm.kit.contracts));

const cl = fm.context_loading;
const libraryList: string[] = cl
  ? [
      ...(cl.always?.libraries ?? []),
      ...(selected.length > 0
        ? selected.flatMap((s) => cl.targets?.subroutines?.[s]?.libraries ?? [])
        : cl.targets?.full?.libraries ?? []),
    ]
  : (fm.libraries?.required ?? []).map((l) => l.path);
for (const lib of [...new Set(libraryList)]) section(`Library: ${lib}`, join(skillDir, lib));

const subroutineFile = (entry: string): string => {
  const flat = join(skillDir, 'subroutines', `${entry}.md`);
  if (existsSync(flat)) return flat;
  const nested = join(skillDir, 'subroutines', entry, 'SKILL.md');
  if (existsSync(nested)) return nested;
  fail(`Subroutine: ${entry} file missing: ${flat}`);
};

for (const s of selected) {
  const file = subroutineFile(s);
  sections.push(`## Subroutine: ${s}\n\n${readFileSync(file, 'utf8').trim()}\n`);
}

process.stdout.write(sections.join('\n---\n\n'));
