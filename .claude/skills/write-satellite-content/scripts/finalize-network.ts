#!/usr/bin/env bun
// finalize-network.ts <network_id>
//
// Deterministic content-phase finalize for one satellite network. Order:
// resolve roots, the unstamped-evidence preflight (one EVIDENCE_UNSTAMPED
// halt before any write when a keep-set page's evidence file lacks a
// generation stamp), batch-lane sync on the prep manifest, then per affected
// site the three evidence-built outputs (weave-manifest.json, refusals.json,
// refusals-explained.md), the dilutor choice loop (the single sequential
// writer of link-plan.json and dilutors.json, temp files plus renames), and
// idea outcome writes. Sites with no page evidence get no writes at all.
// Every ledger mutation goes through updateNetworkLedger; this file never
// writes a ledger path directly. Exit 0 on success, 1 on failure.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import * as yaml from 'js-yaml';
import {
  networkArtifactRoot,
  networkControlRoot,
  networkLedgerPath,
} from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  affectedSites,
  openCycleSite,
  setIdeaOutcome,
  type CycleIdea,
  type IdeaOutcome,
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import {
  readNetworkLedger,
  readSatelliteConfig,
  updateNetworkLedger,
} from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  applyDilutorSwaps,
  type DilutorsFile,
  type DilutorSwap,
  type LinkPlanFile,
} from '../../arch-plan-satellite-network/scripts/link-allocator';
import { loadSitemap } from '../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract';
import { loadDilutors, loadLinkPlan, parseDilutors } from '../../arch-plan-satellite-network/scripts/link-plan-contract';
import { checkPageEvidence } from '../../_shared/libraries/page-evidence';
import { main as batchLaneMain } from '../../_shared/scripts/batch-lane';

import {
  bodyLinks,
  pageBodySha256,
  parseMarkdownDocument,
  renderRefusals,
  sha256,
  type AnchorJudgment,
  type Refusal,
} from './content-weaver-contract';
import { assemblyBriefPath } from './assembly-brief';
import { rootSpecDir } from '../../../hooks/infrastructure/paths';
import { ideaSlug, resolveDilutorEntry } from './update-units';
import { keepSetSlugs } from './prepare-briefs';

const SKILL_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateManifest = ajv.compile(
  JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'weave-manifest.schema.json'), 'utf8')) as object
);
const validateRefusals = ajv.compile(
  JSON.parse(readFileSync(join(SKILL_DIR, 'data', 'refusals.schema.json'), 'utf8')) as object
);

function fail(detail: string): never {
  throw new Error('FINALIZE_' + detail);
}

function readJsonFile<T>(file: string): T {
  return JSON.parse(readFileSync(file, 'utf8')) as T;
}

function atomicWrite(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = file + '.' + process.pid + '.tmp';
  writeFileSync(tmp, content);
  renameSync(tmp, file);
}

function atomicWriteIfChanged(file: string, content: string): void {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return;
  atomicWrite(file, content);
}

// ---------- producer shapes, read-only at this boundary ----------

interface BriefDoc {
  page_kind?: string;
  client_link?: { url: string; anchor_type: string; anchor_text: string; position: 'footer' | 'body' };
  dilutors?: { url: string; title: string }[];
  update?: { bound_body_sha256?: string | null };
}

interface EvidenceDoc {
  slug?: string;
  generation?: { source: string; session_id?: string; tool_use_id?: string; body_sha256: string; brief?: string };
  anchor_judgments_body_sha256?: string;
  anchor_judgments?: AnchorJudgment[];
  applied_ideas?: { cycle_id: string; idea_id: string }[];
  refusals?: Refusal[];
}

interface ManifestLink {
  kind: 'client' | 'dilutor';
  anchor_text: string;
  anchor_type: string;
  target_url: string;
  position: string;
}

interface ManifestPage {
  slug: string;
  kind: string;
  generation: { source: string; session_id?: string; tool_use_id?: string; body_sha256: string; brief?: string };
  links: ManifestLink[];
  anchor_judgments_body_sha256: string;
  anchor_judgments: AnchorJudgment[];
}

// ---------- per-site collection ----------

interface SiteContent {
  contentDir: string;
  evidenceBySlug: Map<string, EvidenceDoc>;
  briefsBySlug: Map<string, BriefDoc>;
  bodies: Map<string, string>;
}

function pageFile(contentDir: string, slug: string): string {
  return join(contentDir, 'pages', slug + '.md');
}

function pageExists(site: SiteContent, slug: string): boolean {
  return existsSync(pageFile(site.contentDir, slug));
}

function bodyOf(site: SiteContent, slug: string): string | null {
  if (!site.bodies.has(slug)) {
    const file = pageFile(site.contentDir, slug);
    site.bodies.set(slug, existsSync(file) ? parseMarkdownDocument(readFileSync(file, 'utf8')).body : '');
  }
  const body = site.bodies.get(slug) as string;
  return body === '' ? null : body;
}

function hashOf(site: SiteContent, slug: string): string | null {
  const body = bodyOf(site, slug);
  return body === null ? null : sha256(body);
}

function loadSite(siteRootAbs: string, keepSet: ReadonlySet<string>): SiteContent {
  const contentDir = join(siteRootAbs, '04-content');
  const evidenceBySlug = new Map<string, EvidenceDoc>();
  const evidenceDir = join(contentDir, 'evidence');
  if (existsSync(evidenceDir)) {
    for (const file of readdirSync(evidenceDir).filter((name) => name.endsWith('.json')).sort()) {
      const doc = readJsonFile<EvidenceDoc>(join(evidenceDir, file));
      const slug = doc.slug ?? file.slice(0, -'.json'.length);
      if (keepSet.has(slug) && existsSync(pageFile(contentDir, slug))) {
        evidenceBySlug.set(slug, doc);
      }
    }
  }
  const briefsBySlug = new Map<string, BriefDoc>();
  const briefsDir = join(contentDir, 'briefs');
  if (existsSync(briefsDir)) {
    for (const file of readdirSync(briefsDir).filter((name) => name.endsWith('.json')).sort()) {
      const slug = file.slice(0, -'.json'.length);
      if (keepSet.has(slug)) {
        briefsBySlug.set(slug, readJsonFile<BriefDoc>(join(briefsDir, file)));
      }
    }
  }
  return { contentDir, evidenceBySlug, briefsBySlug, bodies: new Map() };
}

interface ContentManifestUnit {
  group: string;
  path: string;
}

// Page units the content manifest selected for one site; choice units are not pages.
function selectedPageSlugs(manifestPath: string, siteId: string): string[] {
  const units = (yaml.load(readFileSync(manifestPath, 'utf8')) as { units: ContentManifestUnit[] }).units;
  const pagePrefix = siteId + '/04-content/pages/';
  return units
    .filter((unit) => unit.group === siteId && unit.path.startsWith(pagePrefix))
    .map((unit) => unit.path.slice(pagePrefix.length, -'.md'.length));
}

// The weave manifest lists only keep-set pages: sitemap order first, then the
// pending new_article slugs network-plan has not yet appended, sorted by slug.
function slugOrder(site: SiteContent, keepSet: ReadonlySet<string>, sitemapSlugs: ReadonlySet<string>): string[] {
  const sitemapFile = join(dirname(site.contentDir), '03-ia', 'sitemap.json');
  const order = loadSitemap(sitemapFile).pages.map((page) => page.slug);
  const pending = [...keepSet].filter((slug) => !sitemapSlugs.has(slug)).sort();
  return order.filter((slug) => site.evidenceBySlug.has(slug))
    .concat(pending.filter((slug) => site.evidenceBySlug.has(slug)));
}

function manifestEntry(siteId: string, slug: string, site: SiteContent, plan: LinkPlanFile, dilutors: DilutorsFile): ManifestPage {
  const evidence = site.evidenceBySlug.get(slug) as EvidenceDoc;
  const brief = site.briefsBySlug.get(slug);
  const doc = parseMarkdownDocument(readFileSync(pageFile(site.contentDir, slug), 'utf8'));
  const planPage = plan.pages.find((page) => page.slug === slug);
  const kind = typeof doc.frontmatter.kind === 'string' ? doc.frontmatter.kind : brief?.page_kind;
  if (kind === undefined) fail('PAGE_KIND_MISSING: ' + siteId + '/' + slug);
  const clientLink = planPage?.client_link;
  const links: ManifestLink[] = [];
  // The manifest records the anchor text actually emitted in the assembled
  // page body, never the planning suggestion: a phrased partial link and a
  // refused or absent link both resolve from what landed on the page.
  const emitted = clientLink === undefined
    ? undefined
    : bodyLinks(doc.body).find((link) => link.target_url === clientLink.url);
  if (clientLink !== undefined && emitted !== undefined) {
    links.push({
      kind: 'client',
      anchor_text: emitted.anchor_text,
      anchor_type: clientLink.anchor_type,
      target_url: clientLink.url,
      position: clientLink.position,
    });
  }
  const dilutorPage = dilutors.pages.find((page) => page.slug === slug);
  const dilutorList = dilutorPage !== undefined ? dilutorPage.dilutors : (brief?.dilutors ?? []);
  // D8: the manifest records the anchor the writer put in the final body, not
  // the planned title; an unlinked dilutor falls back to the title so the entry
  // stays schema-valid for verify to flag.
  const writtenLinks = bodyLinks(doc.body);
  for (const dilutor of dilutorList) {
    links.push({
      kind: 'dilutor',
      anchor_text: writtenLinks.find((link) => link.target_url === dilutor.url)?.anchor_text ?? dilutor.title,
      anchor_type: 'dilutor',
      target_url: dilutor.url,
      position: 'dilutor',
    });
  }
  return {
    slug,
    kind,
    generation: evidence.generation as ManifestPage['generation'],
    links,
    anchor_judgments_body_sha256: evidence.anchor_judgments_body_sha256 as string,
    anchor_judgments: evidence.anchor_judgments as AnchorJudgment[],
  };
}

// ---------- update-cycle outcomes ----------

interface SiteOutcomes {
  writes: { ideaId: string; outcome: IdeaOutcome }[];
  swaps: DilutorSwap[];
}

function evidencedIds(evidence: EvidenceDoc | undefined, cycleId: string): Set<string> {
  const ids = new Set<string>();
  for (const entry of evidence?.applied_ideas ?? []) {
    if (entry.cycle_id === cycleId) ids.add(entry.idea_id);
  }
  return ids;
}

function resolveCycleSite(
  site: SiteContent,
  cycleId: string,
  ideas: CycleIdea[],
  withdrawn: ReadonlySet<string>,
  dilutorsDoc: DilutorsFile,
  scanSlugs: ReadonlySet<string>
): SiteOutcomes {
  const out: SiteOutcomes = { writes: [], swaps: [] };
  for (const entry of ideas) {
    const status = entry.outcome.status;
    const reprocessable = status === 'rejected' && entry.outcome.reason === 'NO_REPLACEMENT_CHOSEN';
    if (status !== 'pending' && !reprocessable) continue;
    const idea = entry.idea;

    if (idea.kind === 'dilutor_refresh') {
      const resolved = resolveDilutorEntry(site.contentDir, cycleId, entry, (slug) => bodyOf(site, slug));
      // Withdrawal drop, the same predicate as verify: the replace_url is
      // withdrawn network-wide and no valid choice for a non-withdrawn
      // candidate stands. A valid null choice drops regardless of live
      // candidates — the walk chose nothing and the withdrawal owns the
      // outcome — a stored NO_REPLACEMENT_CHOSEN rejection reprocesses into
      // the drop, and a candidate list with nothing non-withdrawn never
      // reaches the rejection path. A valid choice for a non-withdrawn
      // candidate keeps the normal swap path. The scope is the idea's own
      // pages: its slugs, or the body scan for a legacy slug-less idea.
      const dropping = withdrawn.has(idea.replace_url)
        && !(resolved.swap !== null && !withdrawn.has(resolved.swap.dilutor_url))
        && (reprocessable
          || (resolved.choice !== null && resolved.choice.dilutor_url === null)
          || !idea.candidate_urls.some((url) => !withdrawn.has(url)));
      if (dropping) {
        let slugs: string[];
        if (idea.slugs !== undefined) {
          slugs = [...new Set(idea.slugs)].sort();
        } else {
          const scope = new Set<string>();
          for (const page of dilutorsDoc.pages) {
            if (page.dilutors.some((dilutor) => dilutor.url === idea.replace_url)) scope.add(page.slug);
          }
          for (const slug of scanSlugs) {
            const body = bodyOf(site, slug);
            if (body !== null && bodyLinks(body).some((link) => link.target_url === idea.replace_url)) scope.add(slug);
          }
          slugs = [...scope].sort();
        }
        out.swaps.push({ page_slugs: slugs, replace_url: idea.replace_url, dilutor_url: null });
        out.writes.push({
          ideaId: idea.idea_id,
          outcome: { status: 'applied', slugs, dilutor_url: null },
        });
        continue;
      }
      if (status !== 'pending') continue;
      if (resolved.choice === null) continue;
      if (resolved.choice.dilutor_url === null) {
        out.writes.push({
          ideaId: idea.idea_id,
          outcome: {
            status: 'rejected',
            reason: 'NO_REPLACEMENT_CHOSEN',
            detail: 'choice ' + idea.idea_id + ' chose null',
          },
        });
        continue;
      }
      if (resolved.swap === null) continue;
      out.swaps.push(resolved.swap);
      if (resolved.applied) {
        out.writes.push({
          ideaId: idea.idea_id,
          outcome: { status: 'applied', slugs: resolved.swap.page_slugs, dilutor_url: resolved.swap.dilutor_url },
        });
      }
      continue;
    }

    const slug = ideaSlug(entry);
    const evidence = site.evidenceBySlug.get(slug);
    const current = hashOf(site, slug);
    if (current !== null && evidencedIds(evidence, cycleId).has(idea.idea_id) && evidence?.generation?.body_sha256 === current) {
      out.writes.push({
        ideaId: idea.idea_id,
        outcome: { status: 'applied', slugs: [slug], dilutor_url: null },
      });
      continue;
    }
    // The assembly-refused case: the evidence does not list the idea under this
    // cycle and the page hash drifted from the prep-bound hash.
    const bound = site.briefsBySlug.get(slug)?.update?.bound_body_sha256 ?? null;
    if (current !== null && bound !== null && current !== bound && !evidencedIds(evidence, cycleId).has(idea.idea_id)) {
      out.writes.push({
        ideaId: idea.idea_id,
        outcome: {
          status: 'rejected',
          reason: 'SOURCE_CHANGED',
          detail: 'page ' + slug + ' body hash differs from the brief bound hash',
        },
      });
    }
  }
  return out;
}

// ---------- main ----------

// Runs one in-process call with its stdio captured, so the caller can forward
// the output exactly like the spawned child's pipes did.
function captureStdio(fn: () => number): { code: number; stdout: string; stderr: string } {
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];
  const stdoutWrite = process.stdout.write.bind(process.stdout);
  const stderrWrite = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((chunk: unknown): boolean => {
    stdoutChunks.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: unknown): boolean => {
    stderrChunks.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;
  try {
    return { code: fn(), stdout: stdoutChunks.join(''), stderr: stderrChunks.join('') };
  } finally {
    process.stdout.write = stdoutWrite;
    process.stderr.write = stderrWrite;
  }
}

interface SiteOutputs {
  siteId: string;
  contentDir: string;
  manifest: string;
  refusals: string;
  refusalsExplained: string;
  dilutors: { path: string; content: string } | null;
  cycle: { id: string; outcomes: SiteOutcomes } | null;
}

export async function main(args: string[]): Promise<number> {
  const networkId = args[0];
  if (!networkId || args.length !== 1) {
    process.stderr.write('usage: finalize-network.ts <network_id>\n');
    return 2;
  }
  const artifactRoot = networkArtifactRoot(networkId);
  const manifestPath = join(artifactRoot, '_content-manifest.yaml');
  if (!existsSync(manifestPath)) fail('MANIFEST_MISSING: ' + manifestPath);

  const config = await readSatelliteConfig(networkId);
  const ledger = await readNetworkLedger(networkId);
  const affected = affectedSites(ledger, config);

  // A batch unit logged done without its assembly run leaves a hand-written
  // evidence file: no generation stamp. Finalize never repairs that itself —
  // an assemble here writes page bytes the unit's completion record did not
  // hash, and this run's own sync would flip the unit back to pending while
  // still exiting 0 (#634). Instead this read-only pass collects every
  // keep-set page whose evidence fails the shared check and halts once,
  // before loadSite, sync or any write, naming the recovery per group. A
  // failing draft is found by its file name, never by the slug inside it;
  // evidence outside the keep-set is skipped entirely, as before.
  const keepSets = new Map<string, ReadonlySet<string>>();
  const sitemapSlugSets = new Map<string, ReadonlySet<string>>();
  const rewriteUnits: { unit: string; reasons: string[] }[] = [];
  const assembleCommands: { slug: string; reasons: string[]; command: string }[] = [];
  const missingDrafts: { slug: string; reasons: string[]; missing: string[] }[] = [];
  for (const siteId of affected) {
    const siteRootAbs = join(artifactRoot, siteId);
    const sitemap = loadSitemap(join(siteRootAbs, '03-ia', 'sitemap.json'));
    const sitemapSlugs = new Set(sitemap.pages.map((page) => page.slug));
    sitemapSlugSets.set(siteId, sitemapSlugs);
    keepSets.set(siteId, keepSetSlugs(sitemapSlugs, openCycleSite(ledger, siteId)?.site.ideas ?? []));
    const contentDir = join(siteRootAbs, '04-content');
    const evidenceDir = join(contentDir, 'evidence');
    if (!existsSync(evidenceDir)) continue;
    const selected = new Set(selectedPageSlugs(manifestPath, siteId));
    for (const file of readdirSync(evidenceDir).filter((name) => name.endsWith('.json')).sort()) {
      const slug = file.slice(0, -'.json'.length);
      if (!keepSets.get(siteId)!.has(slug)) continue;
      let pageHash: string | null;
      try {
        pageHash = pageBodySha256(pageFile(contentDir, slug));
      } catch {
        pageHash = null;
      }
      const check = checkPageEvidence({ slug, evidencePath: join(evidenceDir, file), pageBodySha256: pageHash });
      if (check.reasons.length === 0) continue;
      // The printed re-assembly command must use the brief the page last
      // assembled with: a swap-repaired page's page brief has no update block
      // and refuses the sentinel-free body its repair brief accepts.
      const specPath = assemblyBriefPath(contentDir, slug);
      const bodyPath = join(contentDir, 'bodies', slug + '.body.md');
      if (selected.has(slug)) {
        rewriteUnits.push({ unit: siteId + '/' + slug, reasons: check.reasons });
      } else if (existsSync(specPath) && existsSync(bodyPath)) {
        assembleCommands.push({
          slug: siteId + '/' + slug,
          reasons: check.reasons,
          command: 'bun .claude/skills/write-satellite-content/scripts/assemble-page.ts ' + specPath + ' ' + bodyPath,
        });
      } else {
        missingDrafts.push({
          slug: siteId + '/' + slug,
          reasons: check.reasons,
          missing: [specPath, bodyPath].filter((file) => !existsSync(file)),
        });
      }
    }
  }
  if (rewriteUnits.length > 0 || assembleCommands.length > 0 || missingDrafts.length > 0) {
    const handoffsRoot = join(networkControlRoot(networkId), 'content-handoffs');
    const rounds = existsSync(handoffsRoot)
      ? readdirSync(handoffsRoot)
          .map((name) => /^round-(\d+)$/.exec(name))
          .filter((m): m is RegExpExecArray => m !== null)
          .map((m) => Number(m[1]))
      : [];
    const round = rounds.length === 0 ? 1 : Math.max(...rounds) + 1;
    const handoffDir = join(handoffsRoot, 'round-' + round);
    const parentPath = join(handoffDir, 'parent.json');
    if (rewriteUnits.length > 0) {
      mkdirSync(handoffDir, { recursive: true });
      writeFileSync(parentPath, JSON.stringify({
        '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-satellite-content',
        blueprint: 'satellite-network-v2', phase: 'content-writing',
        inputs: {}, outputs: { log_path: '/parent.md' },
      }, null, 2) + '\n');
    }
    const detail = ['EVIDENCE_UNSTAMPED:'];
    if (rewriteUnits.length > 0) {
      detail.push(
        '  content-manifest units: re-enter at content-writing and re-dispatch these units with the printed rewrite command:',
        '    ' + rewriteUnits.map((entry) => entry.unit + ' (' + entry.reasons.join(', ') + ')').join(', '),
        '    bun .claude/skills/_shared/scripts/batch-lane.ts rewrite ' +
          [
            manifestPath,
            join(artifactRoot, '_batch-assignments.yaml'),
            handoffDir,
            'content-' + networkId,
            String(round),
            join(handoffDir, 'objective.md'),
            join(rootSpecDir(), 'writing', 'logs', 'write-satellite-batch'),
            parentPath,
            'write-satellite-batch',
            '--units ' + rewriteUnits.map((entry) => entry.unit).join(','),
          ].join(' ')
      );
    }
    if (assembleCommands.length > 0) {
      detail.push(
        '  retained keep-set pages with their drafts on disk: run the printed assemble command for each, then rerun finalize:',
        ...assembleCommands.map((entry) => '    ' + entry.slug + ' (' + entry.reasons.join(', ') + '): ' + entry.command)
      );
    }
    if (missingDrafts.length > 0) {
      detail.push(
        '  retained keep-set pages missing a draft: restore the missing files, or select the page in a new cycle and run content-prep and content-writing before finalizing:',
        ...missingDrafts.map(
          (entry) => '    ' + entry.slug + ' (' + entry.reasons.join(', ') + '): missing ' + entry.missing.join(', ')
        )
      );
    }
    fail(detail.join('\n'));
  }

  // withdrawn_dilutors is optional on ledgers written before the record.
  const withdrawn = new Set((ledger.withdrawn_dilutors ?? []).map((entry) => entry.url));

  // Every site input is read and checked before the first write (sync included).
  const outputs: SiteOutputs[] = affected.flatMap((siteId): SiteOutputs[] => {
    const keepSet = keepSets.get(siteId)!;
    const site = loadSite(join(artifactRoot, siteId), keepSet);
    if (site.evidenceBySlug.size === 0) {
      const selected = selectedPageSlugs(manifestPath, siteId);
      if (selected.length === 0) return [];
      fail('EVIDENCE_MISSING: site=' + siteId + ' slugs=' + selected.join(','));
    }
    const plan: LinkPlanFile = loadLinkPlan(join(site.contentDir, 'link-plan.json'));
    const dilutorsPath: string = join(site.contentDir, 'dilutors.json');
    const dilutorsDoc: DilutorsFile = loadDilutors(dilutorsPath);
    const openCycle = openCycleSite(ledger, siteId);
    const cycle: SiteOutputs['cycle'] = openCycle === null
      ? null
      : { id: openCycle.cycle_id, outcomes: resolveCycleSite(site, openCycle.cycle_id, openCycle.site.ideas, withdrawn, dilutorsDoc, keepSet) };
    // ponytail: the manifest reads the post-drop document — drops applied,
    // ordinary swaps not yet — so a run with no drops produces exactly the
    // manifest it produced before this reordering.
    const manifestDilutors: DilutorsFile = cycle !== null && cycle.outcomes.swaps.some((swap) => swap.dilutor_url === null)
      ? applyDilutorSwaps(plan, dilutorsDoc, cycle.outcomes.swaps.filter((swap) => swap.dilutor_url === null)).dilutors
      : dilutorsDoc;
    const pages: ManifestPage[] = slugOrder(site, keepSet, sitemapSlugSets.get(siteId)!).map((slug) => manifestEntry(siteId, slug, site, plan, manifestDilutors));
    const placed = pages.flatMap((page) =>
      page.links
        .filter((link) => link.kind === 'dilutor')
        .map((link) => ({ site_id: siteId, page_slug: page.slug, url: link.target_url }))
    );
    const manifest = {
      _schema_version: '1.0.0',
      site_id: siteId,
      placed_dilutor_urls: placed,
      pages,
    };
    if (!validateManifest(manifest)) {
      fail('MANIFEST_SCHEMA_INVALID: ' + siteId + ': ' + JSON.stringify(validateManifest.errors));
    }
    const refusals = [...site.evidenceBySlug.values()].flatMap((doc) => doc.refusals ?? []);
    const refusalsDoc = { _schema_version: '1.0.0', refusals };
    if (!validateRefusals(refusalsDoc)) {
      fail('REFUSALS_SCHEMA_INVALID: ' + siteId + ': ' + JSON.stringify(validateRefusals.errors));
    }
    const dilutors: SiteOutputs['dilutors'] = cycle === null || cycle.outcomes.swaps.length === 0
      ? null
      : {
        path: dilutorsPath,
        content: JSON.stringify(parseDilutors(applyDilutorSwaps(plan, dilutorsDoc, cycle.outcomes.swaps).dilutors, dilutorsPath), null, 2) + '\n',
      };
    return [{
      siteId,
      contentDir: site.contentDir,
      manifest: JSON.stringify(manifest, null, 2) + '\n',
      refusals: JSON.stringify(refusalsDoc, null, 2) + '\n',
      refusalsExplained: renderRefusals(refusals),
      dilutors,
      cycle,
    }];
  });

  const sync = captureStdio(() => batchLaneMain(['sync', manifestPath]));
  if (sync.code !== 0) {
    process.stderr.write(sync.stderr);
    return 1;
  }
  process.stdout.write(sync.stdout);

  for (const output of outputs) {
    atomicWriteIfChanged(join(output.contentDir, 'weave-manifest.json'), output.manifest);
    atomicWriteIfChanged(join(output.contentDir, 'refusals.json'), output.refusals);
    atomicWriteIfChanged(join(output.contentDir, 'refusals-explained.md'), output.refusalsExplained);
    if (output.dilutors !== null) {
      atomicWriteIfChanged(output.dilutors.path, output.dilutors.content);
    }
    if (output.cycle !== null && output.cycle.outcomes.writes.length > 0) {
      const cycle: NonNullable<SiteOutputs['cycle']> = output.cycle;
      await updateNetworkLedger(networkLedgerPath(networkId), (current) => {
        let next = current;
        for (const write of cycle.outcomes.writes) {
          next = setIdeaOutcome(next, cycle.id, output.siteId, write.ideaId, write.outcome);
        }
        return next;
      });
    }
  }
  return 0;
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
      process.exitCode = 1;
    });
}
