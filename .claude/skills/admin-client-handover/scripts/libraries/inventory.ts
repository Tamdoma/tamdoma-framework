import * as fs from 'node:fs';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import { parse as parseHtml } from 'node-html-parser';
import { repoRootOf, walkFiles } from './util';
import { isEnvName } from './archive';
import { collectRequests } from '../../../_shared/libraries/csp/effective-policy';

export interface Row {
  key: string;
  subject: string;
  record: string;
  literal: string;
}

export interface DeployRecord {
  file: string;
  bucket: string | null;
  uploadsBase: string | null;
  workersDevUrl: string | null;
  customDomains: string[];
}

export interface Records {
  rows: Row[];
  deploys: DeployRecord[];
  forms: { action: string; formId: string; record: string }[];
  lensOrigins: string[];
  accountHosts: string[];
  uploadsBase: string | null;
  absentRecords: string[];
  externalOrigins: { origin: string; record: string }[];
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;

const loadYaml = (file: string): unknown => {
  try {
    return yaml.load(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

const URL_LITERAL = /https?:\/\/[^\s"'<>\]\[}{);,]+/g;

export const urlLiteralsIn = (text: string): string[] => {
  const found: string[] = [];
  for (const match of text.matchAll(URL_LITERAL)) {
    const url = match[0];
    try {
      new URL(url);
      found.push(url);
    } catch {
      // not a usable literal
    }
  }
  return found;
};

const originOf = (literal: string): string | null => {
  try {
    return new URL(literal).origin;
  } catch {
    return null;
  }
};

const parseDeployFile = (repo: string, file: string): DeployRecord | null => {
  const doc = asRecord(loadYaml(file));
  const worker = asRecord(doc?.worker);
  if (worker === null) return null;
  const uploads = asRecord(worker.uploads);
  const domains = Array.isArray(worker.custom_domains)
    ? worker.custom_domains.filter((d): d is string => typeof d === 'string')
    : [];
  return {
    file: path.relative(repo, file).split(path.sep).join('/'),
    bucket: typeof uploads?.bucket_name === 'string' ? uploads.bucket_name : null,
    uploadsBase: typeof worker.uploads_public_base_url === 'string' ? worker.uploads_public_base_url : null,
    workersDevUrl: typeof worker.workers_dev_url === 'string' ? worker.workers_dev_url : null,
    customDomains: domains,
  };
};

const findFiles = (root: string, suffix: string): string[] =>
  walkFiles(root).filter((rel) => rel.endsWith(suffix)).map((rel) => path.join(root, rel));

// Lens hosts from REVIEW_*_ORIGIN string literals: consumer repo copy first,
// then the project copy, then this script repo's contract (brief item 4).
export const lensOrigins = (repo: string, project: string): string[] => {
  const candidates = [
    path.join(repo, 'integrations', 'lens', 'review-csp-contract.ts'),
    path.join(repo, project, 'review-csp-contract.ts'),
    path.join(repoRootOf(), 'integrations', 'lens', 'review-csp-contract.ts'),
  ];
  const file = candidates.find((candidate) => fs.existsSync(candidate));
  if (file === undefined) return [];
  const text = fs.readFileSync(file, 'utf8');
  const origins: string[] = [];
  for (const match of text.matchAll(/REVIEW_\w+_ORIGIN\s*=\s*'([^']+)'/g)) {
    origins.push(match[1]);
  }
  return origins;
};

// Media-bearing absolute URLs come from the original build's dist: request
// kinds collectRequests emits for img/media elements (src, srcset, poster),
// data-src attributes the script parses from built HTML itself, and absolute
// http(s) literals under src/data/**. Requests whose origin is the build's
// own page origin are local, not media to move.
export interface MediaSeed {
  url: string;
  record: string;
}

const MEDIA_KINDS = new Set(['image', 'media']);

// Requests the original build emits, per route, outside the page origin.
// Services reachable only in built output (a remote script an .astro page
// renders) enter the inventory through these, never through source scans.
export const builtRequestOrigins = (distRoot: string, baseUrl: string): { origin: string; record: string }[] => {
  const found = new Map<string, string>();
  for (const collected of collectRequests(distRoot, baseUrl)) {
    for (const request of collected.requests) {
      const origin = originOf(request.url);
      if (origin === null || origin === new URL(baseUrl).origin) continue;
      if (!found.has(origin)) found.set(origin, 'dist ' + collected.route);
    }
  }
  return [...found.entries()].map(([origin, record]) => ({ origin, record })).sort((a, b) => a.origin.localeCompare(b.origin));
};

export const collectMediaSeeds = (distRoot: string, workRoot: string, uploadsBase: string | null, baseUrl: string): { seeds: MediaSeed[]; prefixes: MediaSeed[]; dataUrls: MediaSeed[] } => {
  const seeds = new Map<string, MediaSeed>();
  const prefixes = new Map<string, MediaSeed>();
  const dataUrls = new Map<string, MediaSeed>();
  const push = (map: Map<string, MediaSeed>, url: string, record: string): void => {
    if (!map.has(url)) map.set(url, { url, record });
  };
  const pageOrigin = new URL(baseUrl).origin;

  for (const collected of collectRequests(distRoot, baseUrl)) {
    for (const request of collected.requests) {
      if (!MEDIA_KINDS.has(request.kind)) continue;
      if (!/^https?:\/\//.test(request.url)) continue;
      try {
        if (new URL(request.url).origin === pageOrigin) continue;
      } catch { continue; }
      push(seeds, request.url, 'dist ' + collected.route);
    }
  }
  for (const rel of walkFiles(distRoot)) {
    if (!rel.endsWith('.html')) continue;
    const doc = parseHtml(fs.readFileSync(path.join(distRoot, rel), 'utf8'));
    for (const el of doc.querySelectorAll('[data-src]')) {
      const raw = el.getAttribute('data-src');
      if (raw !== undefined && /^https?:\/\//.test(raw)) push(seeds, raw, 'dist ' + rel);
    }
  }
  for (const rel of walkFiles(workRoot)) {
    if (!rel.startsWith('src/data/')) continue;
    for (const literal of urlLiteralsIn(fs.readFileSync(path.join(workRoot, rel), 'utf8'))) {
      push(dataUrls, literal, rel);
      try {
        if (new URL(literal).pathname.endsWith('/')) push(prefixes, literal, rel);
        else push(seeds, literal, rel);
      } catch {
        // ignored by urlLiteralsIn already
      }
    }
  }
  const underUploads = (url: string): boolean => uploadsBase !== null && url.startsWith(uploadsBase);
  return {
    seeds: [...seeds.values()].filter((seed) => !underUploads(seed.url)).sort((a, b) => a.url.localeCompare(b.url)),
    prefixes: [...prefixes.values()].sort((a, b) => a.url.localeCompare(b.url)),
    dataUrls: [...dataUrls.values()].sort((a, b) => a.url.localeCompare(b.url)),
  };
};

// External (absolute http(s)) origins the handover must decide on: every
// origin the original build requests, data literals, and CSP source tokens
// in public/_headers.
const externalOrigins = (root: string, dataUrls: MediaSeed[], builtOrigins: { origin: string; record: string }[]): { origin: string; record: string }[] => {
  const found = new Map<string, string>();
  const add = (literal: string, record: string): void => {
    const origin = originOf(literal);
    if (origin !== null && !found.has(origin)) found.set(origin, record);
  };
  for (const seed of dataUrls) add(seed.url, seed.record);
  for (const built of builtOrigins) {
    if (!found.has(built.origin)) found.set(built.origin, built.record);
  }
  const headers = path.join(root, 'public', '_headers');
  if (fs.existsSync(headers)) {
    for (const literal of urlLiteralsIn(fs.readFileSync(headers, 'utf8'))) {
      add(literal, 'public/_headers');
    }
  }
  return [...found.entries()].map(([origin, record]) => ({ origin, record })).sort((a, b) => a.origin.localeCompare(b.origin));
};

export const collectRecords = (repo: string, project: string, workRoot: string, envFiles: string[], cspPolicy: string, distRoot: string, baseUrl: string): Records => {
  const rows: Row[] = [];
  const absentRecords: string[] = [];
  const deploys: DeployRecord[] = [];
  const forms: { action: string; formId: string; record: string }[] = [];

  // Deploy records.
  const deployFiles = findFiles(path.join(repo, '.spec', 'workspaces'), 'infrastructure/deploy.yaml');
  if (deployFiles.length === 0) absentRecords.push('.spec/workspaces/*/infrastructure/deploy.yaml');
  let uploadsBase: string | null = null;
  const accountHostSet = new Set<string>();
  for (const file of deployFiles) {
    const parsed = parseDeployFile(repo, file);
    if (parsed === null) continue;
    deploys.push(parsed);
    if (parsed.bucket !== null) {
      rows.push({ key: 'storage:' + parsed.bucket, subject: 'visitor uploads bucket ' + parsed.bucket, record: parsed.file, literal: parsed.bucket });
    }
    if (parsed.uploadsBase !== null) uploadsBase = parsed.uploadsBase;
    if (parsed.workersDevUrl !== null) {
      rows.push({ key: 'host:' + parsed.workersDevUrl, subject: 'workers.dev deploy URL', record: parsed.file, literal: parsed.workersDevUrl });
      const host = originOf(parsed.workersDevUrl);
      if (host !== null) accountHostSet.add(new URL(host).hostname);
    }
    for (const domain of parsed.customDomains) {
      rows.push({ key: 'domain:' + domain, subject: 'custom domain ' + domain, record: parsed.file, literal: domain });
      if (domain.endsWith('.pages.dev')) accountHostSet.add(domain);
    }
    for (const match of fs.readFileSync(file, 'utf8').matchAll(/[a-z0-9-]+\.pages\.dev/g)) {
      accountHostSet.add(match[0]);
    }
  }

  // Form declarations.
  const formsFiles = findFiles(path.join(repo, '.spec', 'workspaces'), 'deliverables/development/forms/forms.yaml');
  if (formsFiles.length === 0) absentRecords.push('.spec/workspaces/*/deliverables/development/forms/forms.yaml');
  for (const file of formsFiles) {
    const record = path.relative(repo, file).split(path.sep).join('/');
    const doc = asRecord(loadYaml(file));
    const entries = Array.isArray(doc?.forms) ? doc.forms : [];
    for (const entry of entries) {
      const form = asRecord(entry);
      if (form === null || typeof form.action !== 'string') continue;
      const formId = typeof form.form_id === 'string' ? form.form_id : form.action.split('/').pop() ?? form.action;
      const name = typeof form.name === 'string' ? form.name : form.action;
      const provider = typeof form.provider === 'string' ? form.provider : 'form';
      forms.push({ action: form.action, formId, record });
      rows.push({ key: 'form:' + form.action, subject: provider + ' form "' + name + '" id ' + formId, record, literal: formId });
    }
  }

  // Shared integration receipts.
  const integrationsDir = path.join(repo, '.spec', 'shared', 'business', 'integrations');
  if (!fs.existsSync(integrationsDir)) {
    absentRecords.push('.spec/shared/business/integrations/*.yaml');
  } else {
    for (const rel of walkFiles(integrationsDir).filter((rel) => /\.ya?ml$/.test(rel))) {
      const file = path.join(integrationsDir, rel);
      const record = path.relative(repo, file).split(path.sep).join('/');
      const doc = asRecord(loadYaml(file));
      const origin = typeof doc?.origin === 'string' ? doc.origin : null;
      const provider = typeof doc?.provider === 'string' ? doc.provider : rel.replace(/\.ya?ml$/, '');
      rows.push({ key: 'service:' + (origin ?? provider), subject: provider + ' integration', record, literal: origin ?? provider });
    }
  }

  // CSP contributions from the project record, when present.
  if (fs.existsSync(cspPolicy)) {
    for (const literal of urlLiteralsIn(fs.readFileSync(cspPolicy, 'utf8'))) {
      const origin = originOf(literal);
      if (origin !== null) {
        rows.push({ key: 'service:' + origin, subject: 'csp-policy.json contribution', record: 'csp-policy.json', literal: origin });
      }
    }
  }

  // Provider dependencies in package.json.
  const pkgFile = path.join(workRoot, 'package.json');
  if (fs.existsSync(pkgFile)) {
    const pkg = asRecord(JSON.parse(fs.readFileSync(pkgFile, 'utf8')));
    for (const field of ['dependencies', 'devDependencies'] as const) {
      const deps = asRecord(pkg?.[field]);
      if (deps === null) continue;
      for (const name of Object.keys(deps)) {
        if (/botpoison|formspark/i.test(name)) {
          rows.push({ key: 'service:' + name, subject: field + ' provider ' + name, record: 'package.json', literal: name });
        }
      }
    }
  }

  const { dataUrls } = collectMediaSeeds(distRoot, workRoot, uploadsBase, baseUrl);
  const externals = externalOrigins(workRoot, dataUrls, builtRequestOrigins(distRoot, baseUrl));
  const seen = new Set(rows.map((row) => row.key));
  for (const { origin, record } of externals) {
    const key = 'service:' + origin;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ key, subject: 'external origin ' + origin, record, literal: origin });
  }

  rows.sort((a, b) => a.key.localeCompare(b.key));
  return {
    rows,
    deploys,
    forms,
    lensOrigins: lensOrigins(repo, project),
    accountHosts: [...accountHostSet].sort(),
    uploadsBase,
    absentRecords,
    externalOrigins: externals,
  };
};

export const frameworkSkillNames = (): string[] =>
  fs.readdirSync(path.join(repoRootOf(), '.claude', 'skills'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => /^[a-z]+-[a-z0-9-]+$/.test(name))
    .sort();

export const envRows = (envFiles: string[]): Row[] =>
  envFiles.filter((rel) => !rel.includes('/')).concat(envFiles.filter((rel) => rel.includes('/')))
    .map((rel) => ({ key: 'env:' + path.posix.basename(rel), subject: 'env file ' + rel + ' (removed, contents never read)', record: 'archive', literal: path.posix.basename(rel) }));

export { isEnvName };
