// Prints the context a forked skill needs, chosen by the skill's own frontmatter routes:
// principles, kit quickref and contracts, the libraries mapped to the route's subroutines, and the
// route's subroutine documents. Used from a SKILL.md `!` line so the worker starts with everything loaded.
//
// Usage: bun .claude/skills/_shared/scripts/inject-context.ts <skill-name> <handoff-path> [route-name]
//        bun .claude/skills/_shared/scripts/inject-context.ts --render <slot-name> <handoff-path>
// Route resolution: argv override -> handoff.route -> handoff blueprint+phase(+scope) -> phase record `route:` -> `default`.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as nodePath from 'node:path';
import { load } from 'js-yaml';
import { resolveRepoPathWithOps, TEST_SPEC_ROOT_ENV } from '../libraries/repo-paths/index';
import { deriveUnitMode } from './check-batch-reads';

// The script lives at <root>/.claude/skills/_shared/scripts; never trust cwd or CLAUDE_PROJECT_DIR.
const root = join(import.meta.dir, '..', '..', '..', '..');

const fail = (message: string): never => {
  console.error(`inject-context: ${message}`);
  process.exit(1);
};

type Frontmatter = {
  kit?: { quickref?: string; contracts?: string };
  libraries?: { required?: { path: string }[] };
  docs?: { library: string; query: string; version_source: string; source_url?: string }[];
  routes?: Record<string, string[]>;
  batch?: {
    parent: string;
    libraries?: string[];
    inject?: { create?: string[] };
    units?: Record<string, string>;
    repairs?: Record<string, string>;
    reads?: Record<string, string[]>;
  };
  context_loading?: {
    always?: { libraries?: string[] };
    targets?: {
      full?: { libraries?: string[] };
      subroutines?: Record<string, { libraries?: string[] }>;
    };
  };
};

type BlueprintPhase = { name?: string; scope?: string; skill?: string; route?: string };

type HandoffItem = {
  unit_id?: string;
  unit_type?: string;
  review_only?: boolean;
  repair?: { kind?: string } | null;
  [key: string]: unknown;
};

type HandoffData = {
  skill?: string;
  blueprint?: string | null;
  phase?: string | null;
  scope?: string | null;
  route?: string | null;
  work?: { items?: HandoffItem[] };
};

const parseFrontmatter = (source: string): Record<string, unknown> => {
  const match = /^---\n([\s\S]*?)\n---/.exec(source);
  return (match ? (load(match[1]) as Record<string, unknown>) : {}) ?? {};
};

const stripFrontmatter = (source: string): string => {
  const m = /^---\n[\s\S]*?\n---\n?/.exec(source);
  return m ? source.slice(m[0].length) : source;
};

const repoPathOps = () => ({
  operations: nodePath,
  repositoryRoot: root,
  specRoot: process.env[TEST_SPEC_ROOT_ENV]
    ? resolve(process.env[TEST_SPEC_ROOT_ENV] as string)
    : join(root, '.spec'),
});

const resolveHandoffPath = (handoffArg: string): string => {
  return resolveRepoPathWithOps(repoPathOps(), handoffArg);
};

const loadHandoff = (handoffPath: string): { text: string; data: HandoffData } => {
  if (!existsSync(handoffPath)) fail(`handoff file missing: ${handoffPath}`);
  const text = readFileSync(handoffPath, 'utf8');
  try {
    return { text, data: JSON.parse(text) as HandoffData };
  } catch {
    fail(`handoff file malformed: ${handoffPath}`);
  }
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

const buildContext = (skillName: string, handoffArg: string, routeArg?: string): string => {
  const skillDir = join(root, '.claude', 'skills', skillName);
  if (!existsSync(join(skillDir, 'SKILL.md'))) fail(`skill not found: ${skillDir}/SKILL.md`);
  const fm = parseFrontmatter(readFileSync(join(skillDir, 'SKILL.md'), 'utf8')) as Frontmatter;
  const handoffPath = resolveHandoffPath(handoffArg);
  const { text: handoffText, data: handoff } = loadHandoff(handoffPath);

  const resolveRouteName = (): string => {
    if (routeArg) return routeArg;
    if (typeof handoff.route === 'string' && handoff.route.trim() !== '') return handoff.route;
    if (!handoff.blueprint) return 'default';
    const blueprintFile = findBlueprintFile(handoff.blueprint);
    const phases = (parseFrontmatter(readFileSync(blueprintFile, 'utf8')).phases ?? []) as BlueprintPhase[];
    const nameMatches = phases.filter((p) => p.name === handoff.phase);
    const scoped = handoff.scope ? nameMatches.filter((p) => p.scope === handoff.scope) : nameMatches;
    if (scoped.length === 0) fail(`phase ${handoff.phase}${handoff.scope ? ` scope ${handoff.scope}` : ''} not found in blueprint ${handoff.blueprint}`);
    if (scoped.length > 1) fail(`phase ${handoff.phase} matches ${scoped.length} phases in blueprint ${handoff.blueprint}; handoff needs scope`);
    return scoped[0].route ?? 'default';
  };

  const batch = fm.batch;
  let emitDir = skillDir;
  let emitFm = fm;
  if (batch) {
    emitDir = join(root, '.claude', 'skills', batch.parent);
    const parentSkillMd = join(emitDir, 'SKILL.md');
    if (!existsSync(parentSkillMd)) fail(`batch parent skill not found: ${parentSkillMd}`);
    emitFm = parseFrontmatter(readFileSync(parentSkillMd, 'utf8')) as Frontmatter;
  }

  const hasSubroutinesDir = existsSync(join(skillDir, 'subroutines'));
  const routes = fm.routes ?? {};
  if (!batch && hasSubroutinesDir && !fm.routes) fail(`skill ${skillName} has subroutines/ but no routes: frontmatter map`);

  const selected: string[] = [];
  if (batch) {
    const workItems: unknown = handoff.work?.items;
    if (!Array.isArray(workItems)) fail('batch-missing-work-items: handoff.work.items absent or not an array');
    const items = workItems as HandoffItem[];
    const seen = new Set<string>();
    for (const item of items) {
      if (deriveUnitMode(item) === 'repair') {
        const kind: unknown = item.repair?.kind;
        if (typeof kind !== 'string' || !batch.repairs?.[kind]) {
          fail(`batch-unmapped-repair-kind: unit ${item.unit_id ?? '<unknown>'} kind ${typeof kind === 'string' ? kind : '<missing>'} not in batch.repairs`);
        }
      } else if (typeof item.unit_type !== 'string' || !batch.units?.[item.unit_type]) {
        fail(`batch-unmapped-unit-type: unit ${item.unit_id ?? '<unknown>'} type ${typeof item.unit_type === 'string' ? item.unit_type : '<missing>'} not in batch.units`);
      }
      for (const mapped of [item.unit_type && batch.units?.[item.unit_type], item.repair?.kind && batch.repairs?.[item.repair.kind]]) {
        if (mapped && !seen.has(mapped)) {
          seen.add(mapped);
          selected.push(mapped);
        }
      }
    }
  } else {
    const routeName = resolveRouteName();
    const route = routes[routeName];
    if (hasSubroutinesDir && !route) fail(`route ${routeName} not declared in ${skillName} routes:`);
    selected.push(...(route ?? []));
  }

  const sections: string[] = [];
  const section = (title: string, file: string): void => {
    if (!existsSync(file)) fail(`${title} file missing: ${file}`);
    sections.push(`## ${title}\n\n${readFileSync(file, 'utf8').trim()}\n`);
  };

  const prefix = skillName.split('-')[0];
  const principlesFile = join(root, '.claude', 'skills', '_principles', `principles-${prefix}.md`);
  if (existsSync(principlesFile)) section('Principles', principlesFile);
  if (emitFm.kit?.quickref) section('Quick reference', join(emitDir, emitFm.kit.quickref));
  if (emitFm.kit?.contracts) section('Contracts', join(emitDir, emitFm.kit.contracts));

  const cl = emitFm.context_loading;
  const libraryList: string[] = cl
    ? [
        ...(cl.always?.libraries ?? []),
        ...(batch
          ? (batch.libraries ?? [])
          : selected.length > 0
            ? selected.flatMap((s) => cl.targets?.subroutines?.[s]?.libraries ?? [])
            : cl.targets?.full?.libraries ?? []),
      ]
    : (emitFm.libraries?.required ?? []).map((l) => l.path);
  for (const lib of [...new Set(libraryList)]) section(`Library: ${lib}`, join(emitDir, lib));

  if (batch && Array.isArray(emitFm.docs) && emitFm.docs.length > 0) {
    const yamlList = emitFm.docs
      .map((d) => {
        const lines = [`- library: ${d.library}`, `  query: ${d.query}`, `  version_source: ${d.version_source}`];
        if (d.source_url) lines.push(`  source_url: ${d.source_url}`);
        return lines.join('\n');
      })
      .join('\n');
    sections.push(`## Docs declarations\n\n${yamlList}\n`);
  }

  if (batch?.inject?.create) {
    for (const item of handoff.work?.items ?? []) {
      if (item.repair !== undefined && item.repair !== null) continue;
      if (item.review_only === true) continue;
      for (const key of batch.inject.create) {
        const value = item[key];
        if (typeof value !== 'string' || value.trim() === '') {
          fail(`unit ${item.unit_id ?? '<unknown>'} key ${key} path <missing>`);
        }
        const file =
          value.startsWith('/') && !value.startsWith(`${root}/`) && !existsSync(value)
            ? join(root, value.slice(1))
            : resolveRepoPathWithOps(repoPathOps(), value);
        if (!existsSync(file)) fail(`unit ${item.unit_id ?? '<unknown>'} key ${key} path ${value}`);
        sections.push(`## Unit brief: ${item.unit_id ?? '<unknown>'}\n\n${readFileSync(file, 'utf8').trim()}\n`);
      }
    }
  }

  const subroutineFile = (entry: string): string => {
    const flat = join(emitDir, 'subroutines', `${entry}.md`);
    if (existsSync(flat)) return flat;
    const nested = join(emitDir, 'subroutines', entry, 'SKILL.md');
    if (existsSync(nested)) return nested;
    fail(`Subroutine: ${entry} file missing: ${flat}`);
  };

  for (const s of selected) {
    const file = subroutineFile(s);
    sections.push(`## Subroutine: ${s}\n\n${readFileSync(file, 'utf8').trim()}\n`);
  }

  if (batch && batch.reads) {
    for (const item of handoff.work?.items ?? []) {
      const mode = deriveUnitMode(item);
      for (const key of batch.reads[mode] ?? []) {
        if (!(key in item) || item[key] === undefined) {
          fail(`batch-missing-read: unit ${item.unit_id ?? '<unknown>'} mode ${mode} missing required key ${key}`);
        }
      }
    }
  }

  sections.unshift(`## Handoff\n\n${handoffText.trim()}\n`);

  return sections.join('\n---\n\n');
};

const renderSlot = (_slotName: string, handoffArg: string): void => {
  void _slotName;
  const handoffPath = resolveHandoffPath(handoffArg);
  const { data: handoff } = loadHandoff(handoffPath);
  const worker = handoff.skill;
  if (typeof worker !== 'string' || worker.trim() === '') fail(`handoff skill missing: ${handoffPath}`);
  const workerMd = join(root, '.claude', 'skills', worker, 'SKILL.md');
  if (!existsSync(workerMd)) fail(`skill not found: ${workerMd}`);
  const workerSrc = readFileSync(workerMd, 'utf8');
  const workerFm = parseFrontmatter(workerSrc) as Frontmatter;
  if (!workerFm.batch) fail(`skill ${worker} has no batch: frontmatter`);
  const body = stripFrontmatter(workerSrc);
  const lines = body.split('\n');
  const matches: number[] = [];
  lines.forEach((l, i) => {
    if (/^!`.*inject-context\.ts/.test(l)) matches.push(i);
  });
  if (matches.length !== 1) fail(`worker ${worker} has ${matches.length} inject lines, want exactly 1`);
  const context = buildContext(worker, handoffArg);
  const out = lines.map((l, i) => (i === matches[0] ? context : l.replaceAll('$ARGUMENTS', handoffArg)));
  process.stdout.write(out.join('\n'));
};

const [arg1, arg2, arg3] = process.argv.slice(2);
if (arg1 === '--render') {
  if (!arg2 || !arg3) {
    console.error('inject-context: usage: inject-context.ts --render <slot-name> <handoff-path>');
    process.exit(2);
  }
  renderSlot(arg2, arg3);
} else {
  if (!arg1 || !arg2) {
    console.error('inject-context: usage: inject-context.ts <skill-name> <handoff-path> [route-name]');
    process.exit(2);
  }
  process.stdout.write(buildContext(arg1, arg2, arg3));
}
