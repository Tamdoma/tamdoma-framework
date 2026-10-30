import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { assignImageSlots } from '/home/ivan/.akrogon/worktrees/framework/photo-width-candidates/.claude/skills/_shared/scripts/image-slot-assignment';
import { computeMediaMap, publishMedia, type SiteMediaMap } from '/home/ivan/.akrogon/worktrees/framework/photo-width-candidates/.claude/skills/dev-build-astro/scripts/site-media-publisher';

const root: string = fs.mkdtempSync(path.join(tmpdir(), 'review-b-photo-'));
const writeJson = (file: string, value: object): void => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value));
};
try {
  const spec: string = path.join(root, 'spec');
  const bundle: string = path.join(spec, '.spec/shared/mockup/bundle');
  const compositions: string = path.join(spec, '.spec/workspaces/ws/deliverables/design/compositions');
  const project: string = path.join(root, 'project');
  const delivered: string = 'assets/photos/home/hero.webp';
  const identity: string = '/.spec/shared/mockup/bundle/' + delivered;
  const bytes: Buffer = fs.readFileSync('/home/ivan/.akrogon/worktrees/framework/photo-width-candidates/.claude/skills/dev-build-astro/test/hero-first-paint/site/public/media/photos/hero.webp');
  fs.mkdirSync(path.dirname(path.join(bundle, delivered)), { recursive: true });
  fs.writeFileSync(path.join(bundle, delivered), bytes);
  writeJson(path.join(bundle, 'assets/provenance.json'), {
    files: [{ delivered_path: delivered, source_path: delivered, derivative_hash: createHash('sha256').update(bytes).digest('hex'), kind: 'photo' }],
    video_groups: [],
  });
  const pool: string = path.join(spec, '.spec/shared/business/media/web/photo-map.json');
  writeJson(pool, { revision: 'poolrev01', recipe_version: '1', entries: [], excluded: [] });
  writeJson(path.join(compositions, 'custom/home.json'), {
    $schema: 'composition-v1', slug: 'home',
    sections: [{ order: 1, component: 'comp-hero', images: [{ slot: 'hero', media_path: identity }] }],
  });
  const manifest: ReturnType<typeof assignImageSlots> = assignImageSlots({ compositions_dir: compositions, pool_map_path: pool });
  const input = { projectPath: project, specRoot: spec, bundleRoot: bundle, compositionsDir: compositions };
  const map: SiteMediaMap = await computeMediaMap(input);
  writeJson(path.join(project, 'public/site-media-map.json'), map);
  await publishMedia(input);
  console.log(JSON.stringify({
    producer: manifest.slots.map((slot) => slot.assigned),
    delivered: map.entries[delivered],
    alias: map.entries[identity],
    published: map.files.map((file) => file.url_path),
    largestOffered: map.entries[delivered].candidates?.some((candidate) => candidate.url === map.entries[delivered].url),
    aliasOffersCandidates: map.entries[identity].candidates !== undefined,
  }, null, 2));
  assert.deepEqual({
    largestOffered: map.entries[delivered].candidates?.some((candidate) => candidate.url === map.entries[delivered].url),
    aliasOffersCandidates: map.entries[identity].candidates !== undefined,
  }, { largestOffered: true, aliasOffersCandidates: true });
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
