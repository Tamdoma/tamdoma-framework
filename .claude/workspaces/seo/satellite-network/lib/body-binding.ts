// Shared satellite body-binding check (body-binding-floor D3/D5). Recomputes
// each manifest page's expected final body from the session body file through
// assemble-page's exported finalBodyFor and flags every (site, page) whose
// recomputed hash differs from the bound generation.body_sha256. The binding
// is the page evidence's generation.body_sha256 when present and parseable,
// else the manifest entry's; a page with neither is unverifiable, never
// skipped. assertBodyBindings throws BodyBindingHalt whose message leads with
// SATELLITE_BODY_BINDING_STALE so haltReject(message.split(':')[0]) surfaces
// the code.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  sha256,
  type ClientLink,
  type LinkPlanPage,
} from '../../../../skills/write-satellite-content/scripts/content-weaver-contract';
import {
  finalBodyFor,
  swapContexts,
  type UpdateBlock,
} from '../../../../skills/write-satellite-content/scripts/assemble-page';
import { assemblyBriefPath } from '../../../../skills/write-satellite-content/scripts/assembly-brief';
import { siteArtifactRoot } from './network-paths';

export interface StaleBodyBinding {
  site_id: string;
  slug: string;
  detail: string;
}

export class BodyBindingHalt extends Error {
  readonly code = 'SATELLITE_BODY_BINDING_STALE';
  readonly pairs: StaleBodyBinding[];
  constructor(pairs: StaleBodyBinding[]) {
    super(
      'SATELLITE_BODY_BINDING_STALE: ' +
        pairs
          .map((pair) => `site=${pair.site_id} page=${pair.slug} detail=${pair.detail}`)
          .join(' ') +
        ' rebind=content-review'
    );
    this.pairs = pairs;
  }
}

type JsonObject = Record<string, unknown>;

function readJsonOrNull(file: string): JsonObject | null {
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? (parsed as JsonObject)
      : null;
  } catch {
    return null;
  }
}

function bodyShaOf(record: JsonObject | null): string | null {
  const generation = record?.generation;
  if (typeof generation !== 'object' || generation === null) return null;
  const hash = (generation as JsonObject).body_sha256;
  return typeof hash === 'string' ? hash : null;
}

// The manifest's client link is the emitted anchor pair: assemble only emits
// body-position links, so the recorded anchor_text is what was injected.
function manifestClientLink(entry: JsonObject): ClientLink | undefined {
  const links = entry.links;
  if (!Array.isArray(links)) return undefined;
  const link = links.find(
    (candidate): candidate is JsonObject =>
      typeof candidate === 'object' &&
      candidate !== null &&
      (candidate as JsonObject).kind === 'client'
  );
  if (link === undefined) return undefined;
  const { target_url, anchor_type, anchor_text, position } = link;
  if (
    typeof target_url !== 'string' ||
    typeof anchor_type !== 'string' ||
    typeof anchor_text !== 'string' ||
    (position !== 'body' && position !== 'footer')
  ) {
    return undefined;
  }
  return { url: target_url, anchor_type, anchor_text, position };
}

function pageUpdate(contentDir: string, slug: string): UpdateBlock | undefined {
  const brief = readJsonOrNull(assemblyBriefPath(contentDir, slug));
  const update = brief?.update;
  return typeof update === 'object' && update !== null ? (update as UpdateBlock) : undefined;
}

function checkPage(siteId: string, contentDir: string, entry: JsonObject): StaleBodyBinding | null {
  const slug = String(entry.slug);
  const bodyPath = join(contentDir, 'bodies', `${slug}.body.md`);
  if (!existsSync(bodyPath)) {
    return { site_id: siteId, slug, detail: 'body_missing' };
  }
  const bound =
    bodyShaOf(readJsonOrNull(join(contentDir, 'evidence', `${slug}.json`))) ?? bodyShaOf(entry);
  if (bound === null) {
    return { site_id: siteId, slug, detail: 'unverifiable' };
  }
  const sessionBody = readFileSync(bodyPath, 'utf8');
  const clientLink = manifestClientLink(entry);
  const planPage: LinkPlanPage = {
    slug,
    page_kind: typeof entry.kind === 'string' ? entry.kind : '',
    ...(clientLink === undefined ? {} : { client_link: clientLink }),
    cross_links: [],
  };
  const swapRepair = swapContexts(pageUpdate(contentDir, slug), slug).length > 0;
  let recomputed: string;
  try {
    recomputed = sha256(finalBodyFor(planPage, sessionBody, swapRepair).final_body);
  } catch (error) {
    return {
      site_id: siteId,
      slug,
      detail: `binding_unreadable: ${(error as Error).message}`,
    };
  }
  if (recomputed !== bound) {
    return {
      site_id: siteId,
      slug,
      detail: `hash_mismatch bound=${bound} recomputed=${recomputed}`,
    };
  }
  return null;
}

// A site without 04-content or a manifest without a pages array binds nothing.
export async function staleBodyBindings(
  networkId: string,
  siteIds: readonly string[]
): Promise<StaleBodyBinding[]> {
  const stale: StaleBodyBinding[] = [];
  for (const siteId of siteIds) {
    const contentDir = join(siteArtifactRoot(networkId, siteId), '04-content');
    if (!existsSync(contentDir)) continue;
    const manifest = readJsonOrNull(join(contentDir, 'weave-manifest.json'));
    const pages = manifest?.pages;
    if (!Array.isArray(pages)) continue;
    for (const entry of pages) {
      if (typeof entry !== 'object' || entry === null) continue;
      const finding = checkPage(siteId, contentDir, entry as JsonObject);
      if (finding !== null) stale.push(finding);
    }
  }
  return stale;
}

export async function assertBodyBindings(
  networkId: string,
  siteIds: readonly string[]
): Promise<void> {
  const stale = await staleBodyBindings(networkId, siteIds);
  if (stale.length > 0) throw new BodyBindingHalt(stale);
}
