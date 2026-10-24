// Rebuild one site's 04-content/bodies/<slug>.body.md staging from the
// committed recorded weave: the weave never recorded the writer's bodies/
// staging, so a bound session body is derived per manifest page. A client
// link the weave emitted re-enters the body file as the [[BODY_LINK_HOST]]
// sentinel, matching the transform a real writer body took. The manifest's
// recorded generation.body_sha256 is rebased to the rebuilt body's real hash
// (the recorded hash still describes the source recording; assertBodyBindings
// would flag it stale). Body-binding asserts over this staging accept the
// recorded network.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BODY_LINK_SENTINEL,
  sha256,
  type ClientLink,
  type LinkPlanPage,
} from '../../../../skills/write-satellite-content/scripts/content-weaver-contract';
import { finalBodyFor } from '../../../../skills/write-satellite-content/scripts/assemble-page';

interface ManifestPage {
  slug: string;
  kind?: string;
  links?: Array<{ kind: string; anchor_text?: string; target_url?: string; anchor_type?: string; position?: string }>;
  generation?: { body_sha256?: string; [key: string]: unknown };
}

export const rebuildSessionBodies = (contentDir: string): void => {
  const manifestPath = join(contentDir, 'weave-manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    pages?: ManifestPage[];
  };
  const pages = manifest.pages ?? [];
  let manifestMutated = false;
  for (const entry of pages) {
    const pagePath = join(contentDir, 'pages', entry.slug + '.md');
    if (!existsSync(pagePath)) continue;
    const raw = readFileSync(pagePath, 'utf8');
    const bodyStart = raw.indexOf('\n---\n');
    if (bodyStart < 0) {
      throw new Error('session-bodies: ' + pagePath + ' has no frontmatter closing fence; cannot derive a bound session body');
    }
    const pageBody = raw.slice(bodyStart + 5);
    const rawClientLink = (entry.links ?? []).find(
      (link): link is ClientLink & { kind: string } =>
        link.kind === 'client' &&
        link.position === 'body' &&
        typeof link.anchor_text === 'string' &&
        typeof link.target_url === 'string' &&
        typeof link.anchor_type === 'string',
    );
    const clientLink: ClientLink | undefined = rawClientLink === undefined ? undefined : {
      url: rawClientLink.target_url as string,
      anchor_text: rawClientLink.anchor_text as string,
      anchor_type: rawClientLink.anchor_type as ClientLink['anchor_type'],
      position: 'body',
    };
    // The bound hash covers the emitted final body: client link injected for
    // body-position links, raw session body otherwise.
    let sessionBody = pageBody;
    if (clientLink !== undefined) {
      sessionBody = pageBody.replace(`[${clientLink.anchor_text}](${clientLink.url})`, BODY_LINK_SENTINEL);
    }
    const recomputed = sha256(finalBodyFor({ slug: entry.slug, page_kind: entry.kind ?? '', client_link: clientLink, cross_links: [] }, sessionBody, false).final_body);
    mkdirSync(join(contentDir, 'bodies'), { recursive: true });
    writeFileSync(join(contentDir, 'bodies', entry.slug + '.body.md'), sessionBody);
    const generation = entry.generation;
    if (generation !== undefined && typeof generation.body_sha256 === 'string' && generation.body_sha256 !== recomputed) {
      generation.body_sha256 = recomputed;
      manifestMutated = true;
    }
  }
  if (manifestMutated) writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
};
