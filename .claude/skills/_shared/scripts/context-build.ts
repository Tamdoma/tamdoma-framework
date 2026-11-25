// Pure context builder for forked skills. buildContext assembles the sections a skill's
// frontmatter routes declare (handoff, principles, kit, contracts, libraries, docs, unit
// briefs, subroutines) in the one fixed order; buildSlotRender splices that build into a
// worker SKILL.md body for --render. Both return BuildResult instead of exiting; the CLI
// (inject-context.ts) prefixes failures with 'inject-context:' and exits 1.
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as nodePath from 'node:path';
import { load } from 'js-yaml';
import { resolveRepoPathWithOps, TEST_SPEC_ROOT_ENV } from '../libraries/repo-paths/index';
import { deriveUnitMode } from './check-batch-reads';
import { REPAIR_OWNERS, PAGE_REPAIR_KINDS } from './gate-repairs';
import { resolveHandoffPhaseDetailed } from '../../../hooks/infrastructure/handoff-route';
import { phaseRouteForSkill } from '../../../hooks/infrastructure/phase-actor';
import { renderLogFactsContract } from '../../../hooks/infrastructure/log-facts';
import { renderEvidenceDraftContract } from '../../write-satellite-content/scripts/evidence-draft-contract';
import { SITE_PACKAGE_RULES } from '../libraries/site-design';
import { EXPECTED_WORKER_PAGE_LINES } from './context-pages';

// The script lives at <root>/.claude/skills/_shared/scripts; never trust cwd or CLAUDE_PROJECT_DIR.
const root = join(import.meta.dir, '..', '..', '..', '..');

export type BuildResult =
  | {
      status: 'ok';
      text: string;
      routeName: string | null;
      batchName: string | null;
      handoffText: string;
    }
  | { status: 'fail'; reason: string };

const fail = (reason: string): BuildResult => ({ status: 'fail', reason });

const isRecordLike = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
type Frontmatter = {
  kit?: { quickref?: string; contracts?: string };
  libraries?: { required?: { path: string }[] };
  docs?: { library: string; query: string; version_source: string; source_url?: string; subject?: string }[];
  routes?: Record<string, string[]>;
  batch?: {
    parent: string;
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

type HandoffItem = {
  unit_id?: string;
  unit_type?: string;
  review_only?: boolean;
  repair?: { kind?: string } | null;
  [key: string]: unknown;
};

type SubjectIdentityEntry = {
  name?: string;
  resolution?: 'installed' | 'planned';
  version?: string;
  api_revision?: string;
  links?: string[];
  unavailable?: string[];
};

type HandoffData = {
  mode?: string;
  skill?: string;
  blueprint?: string;
  phase?: string;
  scope?: string;
  route?: string;
  work?: { items?: HandoffItem[] };
  inputs?: Record<string, unknown>;
  outputs?: { scratch_dir?: string };
  subject_identity?: SubjectIdentityEntry[];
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

// Exported so callers can gate on the resolved file existing the same way the build
// resolves it (specRoot env, repo-root-relative '/.spec' forms) before attempting a build.
export const resolveHandoffPath = (handoffArg: string): string => {
  return resolveRepoPathWithOps(repoPathOps(), handoffArg);
};

// Same check buildContext runs first. Lets callers gate on the skill being present at
// this anchor before attempting a build (test fixtures register skills under a
// CLAUDE_PROJECT_DIR .claude that this anchor cannot see).
export const skillBuildable = (skillName: string): boolean =>
  existsSync(join(root, '.claude', 'skills', skillName, 'SKILL.md'));

// True when the hook environment's project root names the same .claude tree this
// builder reads (realpath compare: a symlinked .claude counts). A copied or
// relocated tree means the build would validate against frontmatter the dispatch
// never sees.
export const buildSeesProjectDir = (projectDir: string | null | undefined): boolean => {
  if (!projectDir) return true;
  try {
    return realpathSync(join(projectDir, '.claude')) === realpathSync(join(root, '.claude'));
  } catch {
    return false;
  }
};

const loadHandoff = (handoffPath: string): { text: string; data: HandoffData } | BuildResult => {
  if (!existsSync(handoffPath)) return fail(`handoff file missing: ${handoffPath}`);
  const text = readFileSync(handoffPath, 'utf8');
  try {
    return { text, data: JSON.parse(text) as HandoffData };
  } catch {
    return fail(`handoff file malformed: ${handoffPath}`);
  }
};



export const buildContext = (args: {
  skillName: string;
  handoffPath: string;
  routeArg?: string;
}): BuildResult => {
  const { skillName, handoffPath: handoffArg, routeArg } = args;
  const skillDir = join(root, '.claude', 'skills', skillName);
  if (!existsSync(join(skillDir, 'SKILL.md'))) return fail(`skill not found: ${skillDir}/SKILL.md`);
  const fm = parseFrontmatter(readFileSync(join(skillDir, 'SKILL.md'), 'utf8')) as Frontmatter;
  const handoffPath = resolveHandoffPath(handoffArg);
  const loaded = loadHandoff(handoffPath);
  if ('status' in loaded) return loaded;
  const { text: handoffText, data: handoff } = loaded;

  const resolveRouteName = (): string | null | BuildResult => {
    if (routeArg) return routeArg;
    if (handoff.blueprint) {
      const resolution = resolveHandoffPhaseDetailed(handoff, skillName || handoff.skill, { repoRoot: root });
      if (resolution.status !== 'resolved') return fail(resolution.reason);
      const phaseRoute = phaseRouteForSkill(resolution.phase, skillName || handoff.skill || '');
      if (phaseRoute === undefined && !batch && fm.routes && Object.keys(fm.routes).length > 0) {
        return fail('phase ' + resolution.phase.name + ' in blueprint ' + handoff.blueprint + ' declares no route; add route: to the phase');
      }
      if (typeof handoff.route === 'string' && handoff.route.trim() !== '') return handoff.route;
      return phaseRoute ?? null;
    }
    if (typeof handoff.route === 'string' && handoff.route.trim() !== '') return handoff.route;
    if (!batch && fm.routes && Object.keys(fm.routes).length > 0) {
      const declared = Object.entries(fm.routes).map(([name, subs]) => name + ' (' + subs.join(', ') + ')').join(', ');
      return fail('no route: handoff carries no blueprint or route; skill ' + skillName + ' routes: ' + declared);
    }
    return null;
  };

  const batch = fm.batch;
  let emitDir = skillDir;
  let emitFm = fm;
  if (batch) {
    emitDir = join(root, '.claude', 'skills', batch.parent);
    const parentSkillMd = join(emitDir, 'SKILL.md');
    if (!existsSync(parentSkillMd)) return fail(`batch parent skill not found: ${parentSkillMd}`);
    emitFm = parseFrontmatter(readFileSync(parentSkillMd, 'utf8')) as Frontmatter;
  }

  const hasSubroutinesDir = existsSync(join(skillDir, 'subroutines'));
  const routes = fm.routes ?? {};
  if (!batch && hasSubroutinesDir && !fm.routes) return fail(`skill ${skillName} has subroutines/ but no routes: frontmatter map`);

  const selected: string[] = [];
  let routeName: string | null = null;
  if (batch) {
    const workItems: unknown = handoff.work?.items;
    if (!Array.isArray(workItems)) return fail('batch-missing-work-items: handoff.work.items absent or not an array');
    const items = workItems as HandoffItem[];
    const seen = new Set<string>();
    for (const item of items) {
      if (deriveUnitMode(item) === 'repair') {
        const kind: unknown = item.repair?.kind;
        const owner = typeof kind === 'string' ? REPAIR_OWNERS[kind] : undefined;
        if (owner !== undefined && owner.skill !== skillName) {
          return fail(`cross-owner-write: unit ${item.unit_id ?? '<unknown>'} kind ${kind} is owned by ${owner.skill}${owner.route === null ? '' : '/' + owner.route}, not ${skillName}`);
        }
        if (typeof kind !== 'string' || !batch.repairs?.[kind]) {
          return fail(`batch-unmapped-repair-kind: unit ${item.unit_id ?? '<unknown>'} kind ${typeof kind === 'string' ? kind : '<missing>'} not in batch.repairs`);
        }
      } else if (typeof item.unit_type !== 'string' || !batch.units?.[item.unit_type]) {
        return fail(`batch-unmapped-unit-type: unit ${item.unit_id ?? '<unknown>'} type ${typeof item.unit_type === 'string' ? item.unit_type : '<missing>'} not in batch.units`);
      }
      for (const mapped of [item.unit_type && batch.units?.[item.unit_type], item.repair?.kind && batch.repairs?.[item.repair.kind]]) {
        if (mapped && !seen.has(mapped)) {
          seen.add(mapped);
          selected.push(mapped);
        }
      }
    }
  } else {
    const resolved = resolveRouteName();
    if (resolved !== null && typeof resolved !== 'string') return resolved;
    routeName = resolved;
    const route = routeName === null ? undefined : routes[routeName];
    if (fm.routes && routeName !== null && !(routeName in fm.routes)) return fail(`route ${routeName} not declared in ${skillName} routes:`);
    const repairInput: unknown = handoff.inputs?.repair;
    if (isRecordLike(repairInput)) {
      const kind: unknown = repairInput.kind;
      const owner = typeof kind === 'string' ? REPAIR_OWNERS[kind] : undefined;
      const here = `${skillName}/${routeName}`;
      if (owner === undefined) {
        return fail(`cross-owner-write: kind ${typeof kind === 'string' ? kind : '<missing>'} has no registered owner for ${here}`);
      }
      if (owner.skill !== skillName || owner.route !== routeName) {
        return fail(`cross-owner-write: kind ${kind} is owned by ${owner.skill}${owner.route === null ? '' : '/' + owner.route}, not ${here}`);
      }
    }
    selected.push(...(route ?? []));
  }

  const sections: string[] = [];
  const section = (title: string, file: string): BuildResult | null => {
    if (!existsSync(file)) return fail(`${title} file missing: ${file}`);
    sections.push(`## ${title}\n\n${readFileSync(file, 'utf8').trim()}\n`);
    return null;
  };

  const scratchDir: string | undefined = handoff.outputs?.scratch_dir;
  if (batch && scratchDir !== undefined) {
    sections.push(`## Batch scratch\n\nTemporary files go only in ${scratchDir}. Never delete anything outside this folder.\n`);
  }

  const prefix = skillName.split('-')[0];
  const principlesFile = join(root, '.claude', 'skills', '_principles', `principles-${prefix}.md`);
  if (existsSync(principlesFile)) {
    const r = section('Principles', principlesFile);
    if (r) return r;
  }
  if (emitFm.kit?.quickref) {
    const r = section('Quick reference', join(emitDir, emitFm.kit.quickref));
    if (r) return r;
  }
  if (emitFm.kit?.contracts) {
    const r = section('Contracts', join(emitDir, emitFm.kit.contracts));
    if (r) return r;
  }

  const cl = emitFm.context_loading;
  const libraryList: string[] = cl
    ? [
        ...(cl.always?.libraries ?? []),
        ...(selected.length > 0
          ? selected.flatMap((s) => cl.targets?.subroutines?.[s]?.libraries ?? [])
          : batch
            ? []
            : cl.targets?.full?.libraries ?? []),
      ]
    : (emitFm.libraries?.required ?? []).map((l) => l.path);
  for (const lib of [...new Set(libraryList)]) {
    const r = section(`Library: ${lib}`, join(emitDir, lib));
    if (r) return r;
  }

  if (batch && Array.isArray(emitFm.docs) && emitFm.docs.length > 0) {
    const yamlList = emitFm.docs
      .map((d) => {
        const lines = [`- library: ${d.library}`, `  query: ${d.query}`, `  version_source: ${d.version_source}`];
        if (d.source_url) lines.push(`  source_url: ${d.source_url}`);
        if (d.subject) lines.push(`  subject: ${d.subject}`);
        return lines.join('\n');
      })
      .join('\n');
    sections.push(`## Docs declarations\n\n${yamlList}\n`);
  }

  // Non-array subject_identity renders nothing and adds no failure; upstream
  // validation owns the field's shape (handoff-schema.md).
  if (batch && Array.isArray(handoff.subject_identity) && handoff.subject_identity.length > 0) {
    const yamlList = handoff.subject_identity
      .map((s) => {
        const lines = [`- name: ${s.name}`, `  resolution: ${s.resolution}`];
        if (s.api_revision !== undefined) lines.push(`  api_revision: ${s.api_revision}`);
        else if (s.version !== undefined) lines.push(`  version: ${s.version}`);
        lines.push(`  links: [${(s.links ?? []).join(', ')}]`);
        lines.push(`  unavailable: [${(s.unavailable ?? []).join(', ')}]`);
        return lines.join('\n');
      })
      .join('\n');
    sections.push(`## Subject identity\n\n${yamlList}\n`);
  }

  if (batch?.inject?.create) {
    for (const item of handoff.work?.items ?? []) {
      if (item.repair !== undefined && item.repair !== null) continue;
      if (item.review_only === true) continue;
      for (const key of batch.inject.create) {
        const value = item[key];
        if (typeof value !== 'string' || value.trim() === '') {
          return fail(`unit ${item.unit_id ?? '<unknown>'} key ${key} path <missing>`);
        }
        const file =
          value.startsWith('/') && !value.startsWith(`${root}/`) && !existsSync(value)
            ? join(root, value.slice(1))
            : resolveRepoPathWithOps(repoPathOps(), value);
        if (!existsSync(file)) return fail(`unit ${item.unit_id ?? '<unknown>'} key ${key} path ${value}`);
        sections.push(`## Unit brief: ${item.unit_id ?? '<unknown>'}\n\n${readFileSync(file, 'utf8').trim()}\n`);
      }
    }
  }

  const subroutineFile = (entry: string): string | BuildResult => {
    const flat = join(emitDir, 'subroutines', `${entry}.md`);
    if (existsSync(flat)) return flat;
    const nested = join(emitDir, 'subroutines', entry, 'SKILL.md');
    if (existsSync(nested)) return nested;
    return fail(`Subroutine: ${entry} file missing: ${flat}`);
  };

  for (const s of selected) {
    const file = subroutineFile(s);
    if (typeof file !== 'string') return file;
    const text = readFileSync(file, 'utf8');
    sections.push(`## Subroutine: ${s}\n\n${text.trim()}\n`);
    // Wrappers that delegate to the shared apply-change skeleton get it printed
    // right after them, once; the key is the selected file's text, not its id.
    if (
      text.includes('_shared/subroutines/targeted/apply-change.md') &&
      !sections.some((x) => x.startsWith('## Shared subroutine: targeted/apply-change\n'))
    ) {
      const r = section(
        'Shared subroutine: targeted/apply-change',
        join(root, '.claude', 'skills', '_shared', 'subroutines', 'targeted', 'apply-change.md'),
      );
      if (r) return r;
    }
  }

  // Units carrying form_keys invoke forms/formspark during page wiring; the
  // shared subroutine lives outside the parent skill's subroutines tree, so
  // batch injection adds it as a context section keyed on the unit field.
  if (batch && (handoff.work?.items ?? []).some((item) => Array.isArray(item?.form_keys) && item.form_keys.length > 0)) {
    const formsDoc = join(root, '.claude', 'skills', '_shared', 'subroutines', 'forms', 'formspark.md');
    if (!existsSync(formsDoc)) return fail(`Subroutine: forms/formspark file missing: ${formsDoc}`);
    sections.push(`## Subroutine: forms/formspark\n\n${readFileSync(formsDoc, 'utf8').trim()}\n`);
  }

  // Page-repair kinds share one procedure file the repair writer reads in
  // place of the per-kind docs' removed mechanics sections; a batch holding
  // any of them gets it exactly once.
  if (batch && (handoff.work?.items ?? []).some((item) => typeof item.repair?.kind === 'string' && PAGE_REPAIR_KINDS.has(item.repair.kind))) {
    const r = section('Subroutine: shared/repair-page-procedure', join(emitDir, 'subroutines/shared/repair-page-procedure.md'));
    if (r) return r;
  }

  // display-design-rule-owner: each writer-facing rule text has one owner.
  // Prose with no computed value is a file the builder includes; the package
  // rules print from sitePackageRules' export, never a copy in a document.
  // Both appends key on the existing skillName and the selected subroutine
  // documents only — no frontmatter key, no registry.
  const skillPair = skillName === 'write-satellite-content' || skillName === 'write-satellite-batch';
  if (skillPair && (selected.includes('targeted/display-copy') || selected.includes('targeted/repair-display'))) {
    const r = section('Rule: display copy', join(emitDir, 'subroutines/shared/display-copy-rule.md'));
    if (r) return r;
  }
  // satellite-writer-contract: the citation rule's one owner file reaches the
  // create writers of the three cited page kinds and each page repair writer.
  // Every other context holds no copy.
  const CITED_WRITER_SUBROUTINES = [
    'targeted/page-kind-topn_list',
    'targeted/page-kind-comparison',
    'targeted/page-kind-provider_review',
    'targeted/repair-paragraphs',
    'targeted/repair-links',
    'targeted/repair-review',
  ];
  if (skillPair && CITED_WRITER_SUBROUTINES.some((entry) => selected.includes(entry))) {
    const r = section('Subroutine: shared/citation-rule', join(emitDir, 'subroutines/shared/citation-rule.md'));
    if (r) return r;
  }
  if (skillName === 'design-satellite-homepage' && selected.includes('units/site-design') && selected.includes('repairs/site-design-repair')) {
    sections.push(`## Rule: site package\n\n${SITE_PACKAGE_RULES}\n`);
  }

  if (batch && batch.reads) {
    for (const item of handoff.work?.items ?? []) {
      const mode = deriveUnitMode(item);
      for (const key of batch.reads[mode] ?? []) {
        if (!(key in item) || item[key] === undefined) {
          return fail(`batch-missing-read: unit ${item.unit_id ?? '<unknown>'} mode ${mode} missing required key ${key}`);
        }
      }
    }
  }

  // Stale dilutor choices are repaired as links, but never write page evidence.
  if (batch && skillName === 'write-satellite-batch' && handoff.work!.items!.some((item): boolean =>
    item.unit_type !== 'dilutor_choice' &&
    (deriveUnitMode(item) !== 'repair' || PAGE_REPAIR_KINDS.has(item.repair!.kind!)),
  )) {
    const schemaFile: string = join(emitDir, 'data', 'page-evidence.schema.json');
    if (!existsSync(schemaFile)) return fail(`evidence contract schema missing: ${schemaFile}`);
    sections.push(`## Evidence draft fields\n\n${renderEvidenceDraftContract(schemaFile)}\n`);
  }

  // Chrome writers get the instruction file: prep's selected phase doc, or a
  // batch carrying a chrome repair unit (chrome-label-owner). Both writers
  // share one rule with no second copy.
  const chromeWriter =
    (batch && skillName === 'write-satellite-batch' && selected.includes('targeted/repair-chrome')) ||
    (!batch && skillName === 'write-satellite-content' && selected.includes('phases/prep'));
  if (chromeWriter) {
    const file = subroutineFile('shared/chrome-copy-instruction');
    if (typeof file !== 'string') return file;
    sections.push(`## Subroutine: shared/chrome-copy-instruction\n\n${readFileSync(file, 'utf8').trim()}\n`);
  }

  // The facts contract is unconditional so writers always see it, including the
  // build spliced into a --render slot page.
  sections.push(`## Log facts\n\n${renderLogFactsContract().trim()}\n`);

  sections.unshift(`## Handoff\n\n${handoffText.trim()}\n`);

  return {
    status: 'ok',
    text: sections.join('\n---\n\n'),
    routeName,
    batchName: batch ? skillName : null,
    handoffText,
  };
};

export const buildSlotRender = (slotName: string, handoffArg: string): BuildResult => {
  void slotName;
  const handoffPath = resolveHandoffPath(handoffArg);
  const loaded = loadHandoff(handoffPath);
  if ('status' in loaded) return loaded;
  const { text: handoffText, data: handoff } = loaded;
  const worker = handoff.skill;
  if (typeof worker !== 'string' || worker.trim() === '') return fail(`handoff skill missing: ${handoffPath}`);
  const workerMd = join(root, '.claude', 'skills', worker, 'SKILL.md');
  if (!existsSync(workerMd)) return fail(`skill not found: ${workerMd}`);
  const workerSrc = readFileSync(workerMd, 'utf8');
  const workerFm = parseFrontmatter(workerSrc) as Frontmatter;
  if (!workerFm.batch) return fail(`skill ${worker} has no batch: frontmatter`);
  const body = stripFrontmatter(workerSrc);
  const lines = body.split('\n');
  const matches: number[] = [];
  lines.forEach((l, i) => {
    if (/^!`.*inject-context\.ts/.test(l)) matches.push(i);
  });
  if (matches.length !== EXPECTED_WORKER_PAGE_LINES) {
    return fail(`worker ${worker} has ${matches.length} inject lines, want exactly ${EXPECTED_WORKER_PAGE_LINES}`);
  }
  if (EXPECTED_WORKER_PAGE_LINES === 10) {
    // Page lines must carry --page 1..10 ascending; a misordered rewrite refuses
    // loudly instead of paging the rendered slot out of order.
    const ordered = matches.every((lineIndex, i) => {
      const m = /--page\s+(\d+)/.exec(lines[lineIndex]);
      return m !== null && Number(m[1]) === i + 1;
    });
    if (!ordered) return fail(`worker ${worker} page lines are not --page 1..10 ascending`);
  }
  const context = buildContext({ skillName: worker, handoffPath: handoffArg });
  if (context.status === 'fail') return context;
  // First inject line becomes the worker context once; the rest are dropped.
  const out = lines
    .map((l, i) => (i === matches[0] ? context.text : l.replaceAll('$ARGUMENTS', handoffArg)))
    .filter((_, i) => i === matches[0] || !matches.includes(i));
  return {
    status: 'ok',
    text: out.join('\n'),
    routeName: context.routeName,
    batchName: context.batchName,
    handoffText,
  };
};
