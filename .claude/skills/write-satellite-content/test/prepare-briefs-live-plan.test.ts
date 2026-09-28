// Live-plan regression: the real network pipeline (init + providers + pools +
// network-plan) emits link plans and dilutors, then the real prepare-briefs.ts
// runs on that output inside the same temp repo. Fields the plan adds must
// never break brief schema validation silently again: no hand-written
// fixtures stand between the producer and this check.

import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import {
  NETWORK_ID,
  execNetworkInit,
  execNetworkPlan,
  execPoolBuild,
  execProviderBuild,
  seedRun,
  trap,
  type Ctx,
} from '../../../workspaces/seo/satellite-network/test/run-fixture-network';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const PREP = path.join(WORKTREE, '.claude/skills/write-satellite-content/scripts/prepare-briefs.ts');
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateBriefSchema = ajv.compile(
  JSON.parse(
    fs.readFileSync(
      path.join(WORKTREE, '.claude/skills/write-satellite-content/data/page-brief.schema.json'),
      'utf8'
    )
  ) as object
);

const tmpRoots: string[] = [];

afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
});

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;

interface LinkPlanDoc {
  pages: { slug: string; client_link?: { body_link_planning?: unknown } }[];
}

interface DilutorsDoc {
  pages: { slug: string; dilutors: { url: string; source?: string; verified_at?: string }[] }[];
}

interface SitemapDoc {
  pages: { slug: string; page_kind: string }[];
}

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

// prepare-briefs resolves its roots through CLAUDE_PROJECT_DIR plus
// TAMDOMA_TEST_SPEC_ROOT; its spawned batch-lane resolves REPO via git, so the
// temp root needs a git init (seedRun recreates the root, init comes after).
function runPrep(root: string): RunResult {
  const proc = Bun.spawnSync({
    cmd: [process.execPath, PREP, NETWORK_ID],
    cwd: root,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: root,
      TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec')
    },
    stdout: 'pipe',
    stderr: 'pipe'
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

describe('prepare-briefs against live plan output', () => {
  test('B2.1/B2.2: real pipeline artifacts feed real prep and every brief validates', async () => {
    const runRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'prep-live-plan-')));
    tmpRoots.push(runRoot);
    const ctx: Ctx = {
      runRoot,
      artifactRoot: path.join(runRoot, 'seo', 'satellite-network', NETWORK_ID),
      controlRoot: path.join(runRoot, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID),
      report: []
    };

    const prevProjectDir = process.env.CLAUDE_PROJECT_DIR;
    const prevSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
    const prevCwd = process.cwd();
    const untrap = trap();
    try {
      seedRun(ctx);
      Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: runRoot });
      process.env.CLAUDE_PROJECT_DIR = runRoot;
      process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(runRoot, '.spec');
      process.chdir(runRoot);
      await execNetworkInit(ctx);
      await execProviderBuild(ctx);
      await execPoolBuild(ctx);
      await execNetworkPlan(ctx);
    } finally {
      process.chdir(prevCwd);
      untrap();
      if (prevProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
      else process.env.CLAUDE_PROJECT_DIR = prevProjectDir;
      if (prevSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
      else process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpecRoot;
    }

    const ledger = readJson<{ sites: { site_id: string }[] }>(path.join(ctx.controlRoot, 'ledger.json'));
    const siteIds = ledger.sites.map((site) => site.site_id);
    expect(siteIds.length).toBeGreaterThan(0);

    // Briefs require editorial_identity. Once the generator emits it into
    // persona.json this backfill is a no-op; until then it authors the same
    // 1.1.0 shape so brief validation exercises the real consumer path.
    siteIds.forEach((siteId, index) => {
      const personaPath = path.join(ctx.artifactRoot, siteId, '01-persona/persona.json');
      const persona = readJson<{ editorial_identity?: Record<string, string> }>(personaPath);
      if (persona.editorial_identity === undefined) {
        persona.editorial_identity = {
          identity_id: 'ed-' + String(index + 1).padStart(2, '0'),
          site_reason: 'Help ' + siteId + ' readers compare local work.',
          topic_focus: 'Residential service repair and maintenance',
          research_method: 'Permit records and provider documentation',
          voice: 'Plain-spoken local explainer'
        };
        fs.writeFileSync(personaPath, JSON.stringify(persona, null, 2) + '\n');
      }
    });

    // B2.2 precondition: the real plan output must actually carry the fields
    // that broke briefs before, so this test cannot pass vacuously.
    let bodyPlanned = 0;
    let dilutorEntries = 0;
    for (const siteId of siteIds) {
      const linkPlan = readJson<LinkPlanDoc>(path.join(ctx.artifactRoot, siteId, '04-content/link-plan.json'));
      bodyPlanned += linkPlan.pages.filter((page) => page.client_link?.body_link_planning !== undefined).length;
      const dilutors = readJson<DilutorsDoc>(path.join(ctx.artifactRoot, siteId, '04-content/dilutors.json'));
      for (const page of dilutors.pages) {
        for (const dilutor of page.dilutors) {
          expect(typeof dilutor.source).toBe('string');
          expect(dilutor.source!.length).toBeGreaterThan(0);
          expect(typeof dilutor.verified_at).toBe('string');
          expect(dilutor.verified_at!.length).toBeGreaterThan(0);
          dilutorEntries += 1;
        }
      }
    }
    expect(bodyPlanned).toBeGreaterThan(0);
    expect(dilutorEntries).toBeGreaterThan(0);

    const result = runPrep(runRoot);
    expect(result.code, 'prepare-briefs exit ' + result.code + ': ' + result.stderr + result.stdout).toBe(0);

    let briefCount = 0;
    let sitemapPages = 0;
    for (const siteId of siteIds) {
      sitemapPages += readJson<SitemapDoc>(path.join(ctx.artifactRoot, siteId, '03-ia/sitemap.json')).pages.length;
      const briefsDir = path.join(ctx.artifactRoot, siteId, '04-content/briefs');
      const files = fs.readdirSync(briefsDir).filter((name) => name.endsWith('.json'));
      for (const file of files) {
        const brief = readJson<{ editorial_identity?: { identity_id?: string } }>(path.join(briefsDir, file));
        expect(
          validateBriefSchema(brief),
          siteId + '/' + file + ': ' + JSON.stringify(validateBriefSchema.errors)
        ).toBe(true);
        expect(brief.editorial_identity?.identity_id).toMatch(/^ed-[0-9]{2}$/);
        briefCount += 1;
      }
    }
    expect(briefCount).toBe(sitemapPages);
    expect(briefCount).toBeGreaterThan(0);
  }, 240000);
});
