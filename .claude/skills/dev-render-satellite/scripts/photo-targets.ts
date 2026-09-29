/**
 * Per-page photo target catalog: hero availability, data-section ids and
 * content blocks, all derived from the same markdown parse render-page.ts
 * emits. The placement agent and entry validator both resolve against this.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { PhotoHalt, type PhotoCatalog } from './photo-image';
import { parseBodyBlocks } from './render-page';

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
const SLUG_RE = /^slug:\s*"?([^"\n]+?)"?\s*$/m;

/**
 * List the photo targets for the page with the given slug under
 * <siteRoot>/04-content/pages. Halts PHOTO_TARGET_UNRESOLVED naming the slug
 * and site root when no page file declares it.
 */
export function listPhotoTargets(siteRoot: string, slug: string): PhotoCatalog {
  const pagesDir = join(siteRoot, '04-content', 'pages');
  let body: string | null = null;
  if (existsSync(pagesDir)) {
    for (const file of readdirSync(pagesDir)) {
      if (!file.endsWith('.md')) continue;
      const match = readFileSync(join(pagesDir, file), 'utf8').match(FRONTMATTER_RE);
      if (match === null) continue;
      const slugMatch = (match[1] as string).match(SLUG_RE);
      if (slugMatch?.[1] !== slug) continue;
      body = match[2] as string;
      break;
    }
  }
  if (body === null) {
    throw new PhotoHalt('PHOTO_TARGET_UNRESOLVED', 'no page with slug "' + slug + '" under ' + pagesDir);
  }
  const blocks = parseBodyBlocks(body);
  const hasText = new Map<string, boolean>();
  for (const block of blocks) {
    if (block.sectionId === null) continue;
    const prior = hasText.get(block.sectionId) ?? false;
    hasText.set(block.sectionId, prior || block.headingText === null);
  }
  const sections = [...new Set(blocks.flatMap((block) => (block.sectionId === null ? [] : [block.sectionId])))].map(
    (id) => ({ id, hasText: hasText.get(id) ?? false })
  );
  return {
    hero: true,
    sections,
    blocks: blocks.map((block) => ({ index: block.index, excerptHash: sha256(block.raw) }))
  };
}
