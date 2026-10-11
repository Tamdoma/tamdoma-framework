/**
 * context-paging-walk.test.ts
 *
 * The blocking static gate of done-criterion 7: every route, every
 * blueprint-phase binding, every extension-inserted phase binding, and the
 * ten fixture batch cases run through the real buildContext/buildSlotRender
 * and the real paginate in-process. A case needing more than PAGE_COUNT pages
 * fails naming the case and page count; a case needing exactly PAGE_COUNT
 * pages warns and passes. Any injected source-file line over PAGE_USABLE
 * fails naming file and line.
 *
 * Live batch briefs are runtime data: this gate covers the fixture batch
 * handoffs only. batch-size-fit's regroup owns real batches (design D10).
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import {
  buildContext,
  buildSlotRender,
  skillBuildable,
  type BuildResult,
} from '../../skills/_shared/scripts/context-build';
import { PAGE_COUNT, PAGE_USABLE, paginate, pageBodies } from '../../skills/_shared/scripts/context-pages';
import { setTestSpecRoot } from '../infrastructure/paths';

const repoRoot = path.resolve(__dirname, '../../..');
const filesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'paging-walk-files-'));
const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'paging-walk-spec-'));
let restoreSpecRoot: (() => void) | undefined;

type PhaseRecord = {
  name: string;
  skill: string;
  scope?: string;
};

type SkillFrontmatter = {
  'argument-kind'?: string;
  routes?: Record<string, string[]>;
  kit?: { quickref?: string; contracts?: string };
  libraries?: { required?: { path: string }[] };
  context_loading?: {
    always?: { libraries?: string[] };
    targets?: {
      full?: { libraries?: string[] };
      subroutines?: Record<string, { libraries?: string[] }>;
    };
  };
  batch?: {
    parent?: string;
    libraries?: string[];
    units?: Record<string, string>;
    reads?: Record<string, string[]>;
  };
};

type BlueprintFrontmatter = {
  phases?: unknown[];
  extension_points?: { after_phase?: string; extension_ids?: unknown[] }[];
};

const skillsDir = path.join(repoRoot, '.claude/skills');

const listDirs = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

const walk = (dir: string, out: string[] = []): string[] => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
};

const parseFrontmatter = (file: string): Record<string, unknown> => {
  const src = fs.readFileSync(file, 'utf8');
  const m = /^---\n([\s\S]*?)\n---/.exec(src);
  return (m ? (load(m[1]) as Record<string, unknown>) : {}) ?? {};
};

const skillMd = (skill: string): string => path.join(skillsDir, skill, 'SKILL.md');

const skillFm = (skill: string): SkillFrontmatter => parseFrontmatter(skillMd(skill)) as SkillFrontmatter;

const asPhaseRecord = (raw: unknown): PhaseRecord | null => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.name !== 'string' || typeof o.skill !== 'string') return null;
  return { name: o.name, skill: o.skill, scope: typeof o.scope === 'string' ? o.scope : undefined };
};

// ---------------------------------------------------------------------------
// Handoff/state writers (shape copied from inject-context.test.ts and
// slot-render.test.ts: same $schema envelope, same spec stub, same keys).
// ---------------------------------------------------------------------------

const writeJson = (name: string, body: Record<string, unknown>): string => {
  const file = path.join(filesDir, name);
  fs.writeFileSync(file, JSON.stringify(body, null, 2) + '\n');
  return file;
};

const writeDirectHandoff = (skill: string): string =>
  writeJson('direct-' + skill + '.json', {
    $schema: 'handoff-v1', mode: 'direct', blueprint: null, phase: null, skill, objective: 'paging-walk', inputs: {}, outputs: {},
  });

const writeBlueprintHandoff = (skill: string, blueprint: string, phase: PhaseRecord, items?: Record<string, unknown>[]): string =>
  writeJson('bp-' + skill + '-' + phase.name + '-' + Math.random().toString(36).slice(2) + '.json', {
    $schema: 'handoff-v1', mode: 'blueprint', blueprint, phase: phase.name, skill,
    ...(phase.scope ? { scope: phase.scope } : {}),
    objective: 'paging-walk', inputs: {}, outputs: {},
    ...(items ? { work: { items } } : {}),
  });

const writeBlueprintState = (rootDir: string, blueprint: string, selectedExtensionIds?: string[]): void => {
  const dir = path.join(rootDir, 'orchestrator');
  fs.mkdirSync(dir, { recursive: true });
  const selection = selectedExtensionIds ? 'selected_extension_ids: [' + selectedExtensionIds.join(', ') + ']\n' : '';
  fs.writeFileSync(path.join(dir, 'state.md'), '---\nmode: blueprint\nblueprint: ' + blueprint + '\n' + selection + '---\n');
};

const firstUnitType = (worker: string): string => {
  const units = skillFm(worker).batch?.units;
  return units ? Object.keys(units)[0] : '';
};

const createReadsKeys = (worker: string): string[] => skillFm(worker).batch?.reads?.create ?? [];

const batchItem = (worker: string, specFile: string): Record<string, unknown> => {
  const item: Record<string, unknown> = { unit_id: 'u1', unit_type: firstUnitType(worker), spec_path: specFile };
  for (const key of createReadsKeys(worker)) {
    if (!(key in item)) item[key] = specFile;
  }
  return item;
};

const specStubFor = (worker: string): string => {
  const file = path.join(filesDir, 'spec-' + worker + '.md');
  fs.writeFileSync(file, '# spec\n');
  return file;
};

const writeBatchHandoff = (worker: string): string =>
  writeJson('batch-' + worker + '.json', {
    $schema: 'handoff-v1', id: 't', skill: worker, mode: 'direct',
    inputs: {}, outputs: { log_path: '/.spec/x/log.md' },
    work: { items: [batchItem(worker, specStubFor(worker))] },
  });

// ---------------------------------------------------------------------------
// Case enumeration
// ---------------------------------------------------------------------------

const routeCases: { skill: string; route: string }[] = listDirs(skillsDir).flatMap((skill) => {
  const file = skillMd(skill);
  // _template/SKILL.md is placeholder YAML that does not parse; it never dispatches.
  if (!fs.existsSync(file) || skill === '_template') return [];
  const fm = parseFrontmatter(file) as SkillFrontmatter;
  if (fm['argument-kind'] !== 'handoff' || !fm.routes) return [];
  return Object.keys(fm.routes).map((route) => ({ skill, route }));
});

const blueprintFiles: { qualified: string; file: string; fm: BlueprintFrontmatter }[] =
  walk(path.join(repoRoot, '.claude/workspaces'))
    .filter((f) => f.includes(path.sep + 'blueprints' + path.sep) && f.endsWith('.md') && path.basename(f) !== '_template.md')
    .map((file) => ({
      qualified: path.basename(path.dirname(path.dirname(file))) + '/' + path.basename(file, '.md'),
      file,
      fm: parseFrontmatter(file) as BlueprintFrontmatter,
    }));

const dispatchable = (p: PhaseRecord): boolean =>
  // skill: manual (user/system phases) and skills outside this repo are never
  // dispatched through inject-context; skillBuildable is the build's own check.
  p.skill !== 'manual' && skillBuildable(p.skill);

const blueprintCases = blueprintFiles.flatMap(({ qualified, fm }) =>
  (fm.phases ?? [])
    .map(asPhaseRecord)
    .filter((p): p is PhaseRecord => p !== null)
    .filter(dispatchable)
    .map((p) => ({ qualified, phase: p }))
);

const extensionPhases = (id: string): PhaseRecord[] => {
  const file = path.join(repoRoot, '.claude/extensions', id, 'extension.yaml');
  if (!fs.existsSync(file)) return [];
  // extension.yaml is plain YAML, no frontmatter fence.
  const fm = (load(fs.readFileSync(file, 'utf8')) ?? {}) as { phases?: unknown[] };
  return (fm.phases ?? [])
    .map(asPhaseRecord)
    .filter((p): p is PhaseRecord => p !== null)
    .filter(dispatchable);
};

const extensionCases = blueprintFiles.flatMap(({ qualified, fm }) =>
  (fm.extension_points ?? []).flatMap((point) =>
    (point.extension_ids ?? [])
      .filter((id): id is string => typeof id === 'string')
      .flatMap((id) => extensionPhases(id).map((phase) => ({ qualified, extensionId: id, phase })))
  )
);

const WORKERS = [
  'arch-template-build-batch',
  'design-compose-batch',
  'design-variant-batch',
  'dev-assemble-batch',
  'dev-extract-batch',
  'test-check-batch',
  'test-meta-tag-batch',
  'test-schema-batch',
  'write-batch',
];

// ---------------------------------------------------------------------------
// Walk gate
// ---------------------------------------------------------------------------

const checkPages = (caseName: string, text: string): void => {
  const cut = pageBodies(text);
  expect(
    cut.status === 'ok',
    caseName + ' has a line over PAGE_USABLE=' + PAGE_USABLE +
      (cut.status === 'fail' ? ' (line ' + cut.lineIndex + ', length ' + cut.lineLength + ')' : ''),
  ).toBe(true);
  if (cut.status !== 'ok') return;
  const needed = cut.bodies.length;
  const paged = paginate(text);
  expect(paged.status === 'ok').toBe(true);
  expect(
    needed <= PAGE_COUNT,
    caseName + ' needs ' + needed + ' pages, over the ' + PAGE_COUNT + '-page limit',
  ).toBe(true);
  if (needed === PAGE_COUNT) {
    console.warn('paging-walk: ' + caseName + ' needs ' + needed + ' pages - at the ' + PAGE_COUNT + '-page limit');
  }
};

const checkBuild = (caseName: string, result: BuildResult): void => {
  expect(
    result.status === 'ok',
    caseName + ' build failed: ' + (result.status === 'fail' ? result.reason : ''),
  ).toBe(true);
  if (result.status === 'ok') checkPages(caseName, result.text);
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test('route cases: every handoff skill route paginates within the page budget', () => {
  expect(routeCases.length > 0).toBe(true);
  for (const { skill, route } of routeCases) {
    checkBuild(skill + '/' + route, buildContext({ skillName: skill, handoffPath: writeDirectHandoff(skill), routeArg: route }));
  }
});

test('blueprint cases: every dispatchable blueprint-phase binding paginates within the page budget', () => {
  expect(blueprintCases.length > 0).toBe(true);
  for (const { qualified, phase } of blueprintCases) {
    restoreSpecRoot ??= setTestSpecRoot(specRoot);
    writeBlueprintState(specRoot, qualified);
    const items = skillFm(phase.skill).batch ? [batchItem(phase.skill, specStubFor(phase.skill))] : undefined;
    checkBuild(qualified + '/' + phase.name + ' (' + phase.skill + ')', buildContext({
      skillName: phase.skill,
      handoffPath: writeBlueprintHandoff(phase.skill, qualified, phase, items),
    }));
  }
});

test('extension bindings: every extension-inserted phase paginates within the page budget', () => {
  expect(extensionCases.length > 0).toBe(true);
  for (const { qualified, extensionId, phase } of extensionCases) {
    restoreSpecRoot ??= setTestSpecRoot(specRoot);
    writeBlueprintState(specRoot, qualified, [extensionId]);
    checkBuild(qualified + '+' + extensionId + '/' + phase.name + ' (' + phase.skill + ')', buildContext({
      skillName: phase.skill,
      handoffPath: writeBlueprintHandoff(phase.skill, qualified, phase),
    }));
  }
});

test('fixture batch cases: every worker slot render paginates within the page budget', () => {
  for (const worker of WORKERS) {
    checkBuild('batch ' + worker, buildSlotRender('meta-batch-slot-1', writeBatchHandoff(worker)));
  }
});

test('source-line walk: no line a builder may inject exceeds PAGE_USABLE', () => {
  const files = new Set<string>();
  const principlesDir = path.join(skillsDir, '_principles');
  for (const n of fs.readdirSync(principlesDir).filter((n) => /^principles-.*\.md$/.test(n))) {
    files.add(path.join(principlesDir, n));
  }
  for (const skill of listDirs(skillsDir)) {
    const dir = path.join(skillsDir, skill);
    const fmFile = skillMd(skill);
    if (!fs.existsSync(fmFile) || skill === '_template') continue;
    const fm = parseFrontmatter(fmFile) as SkillFrontmatter;
    const emitDir = fm.batch?.parent ? path.join(skillsDir, fm.batch.parent) : dir;
    const emitFm = fm.batch?.parent ? skillFm(fm.batch.parent) : fm;
    const declared = [
      emitFm.kit?.quickref,
      emitFm.kit?.contracts,
      ...(emitFm.libraries?.required ?? []).map((l) => l.path),
      ...(emitFm.context_loading?.always?.libraries ?? []),
      ...(emitFm.context_loading?.targets?.full?.libraries ?? []),
      ...Object.values(emitFm.context_loading?.targets?.subroutines ?? {}).flatMap((s) => s.libraries ?? []),
      ...(fm.batch?.libraries ?? []),
    ].filter((p): p is string => typeof p === 'string' && p.length > 0);
    for (const rel of declared) {
      const file = path.resolve(emitDir, rel);
      expect(fs.existsSync(file), skill + ' declares missing injected file ' + rel).toBe(true);
      files.add(file);
    }
    const subDir = path.join(dir, 'subroutines');
    if (fs.existsSync(subDir)) {
      for (const f of walk(subDir).filter((p) => p.endsWith('.md'))) files.add(f);
    }
  }
  const failures: string[] = [];
  for (const file of files) {
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (line.length > PAGE_USABLE) {
        failures.push(path.relative(repoRoot, file) + ':' + (i + 1) + ' line length ' + line.length + ' over PAGE_USABLE=' + PAGE_USABLE);
      }
    });
  }
  expect(failures, failures.join('\n')).toEqual([]);
});

afterAll(() => {
  restoreSpecRoot?.();
  fs.rmSync(filesDir, { recursive: true, force: true });
  fs.rmSync(specRoot, { recursive: true, force: true });
});
