/**
 * body-binding.test.ts (body-binding-floor criteria 1-4, plan U2/U4)
 *
 * Unit coverage for the shared body-binding check on a temp fixture network:
 * clean rows return [], a post-review body edit flags the page, an
 * evidence-only binding still flags (a manifest-only implementation misses
 * it), a missing body file flags, a swap-mode update page passes verbatim,
 * and a real assemble-page run is rebindable — the exported transform
 * reproduces exactly the generation.body_sha256 assembly stamped.
 */

import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import {
  resetRepoRootCache,
  setRepoRootOverride,
} from '../../../../skills/_shared/libraries/repo-paths';
import {
  BODY_LINK_SENTINEL,
  bodyLinks,
  parseMarkdownDocument,
  sha256,
  serializeMarkdownDocument,
  type AnchorJudgment,
} from '../../../../skills/write-satellite-content/scripts/content-weaver-contract';
import { main as assembleMain } from '../../../../skills/write-satellite-content/scripts/assemble-page';
import { runMain } from '../../../../skills/write-satellite-content/test/run-in-process';
import {
  assertBodyBindings,
  BodyBindingHalt,
  staleBodyBindings,
} from '../lib/body-binding';

const NETWORK_ID = 'binding-fixture-2026-q4';
const SITE = 'site-1';
const CLIENT = {
  url: 'https://client.example/',
  anchor_type: 'branded',
  anchor_text: 'Client Home',
};

const projects: ReturnType<typeof createTempProjectRoot>[] = [];
afterEach(() => {
  for (const project of projects.splice(0)) project.cleanup();
  setRepoRootOverride('');
  resetRepoRootCache();
});

interface NetFixture {
  root: string;
  contentDir: string;
}

function write(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function writeJson(file: string, value: unknown): void {
  write(file, JSON.stringify(value, null, 2) + '\n');
}

function makeNetwork(): NetFixture {
  const project = createTempProjectRoot('body-binding-');
  projects.push(project);
  setRepoRootOverride(project.root);
  resetRepoRootCache();
  return {
    root: project.root,
    contentDir: path.join(
      project.root,
      'seo',
      'satellite-network',
      NETWORK_ID,
      SITE,
      '04-content',
    ),
  };
}

// The bound hash exactly as assembly computes it: sha256 of '\n' +
// injected.trimStart(), where injected is the session body with its sentinel
// replaced by the emitted client link (or the body untouched).
function boundHash(sessionBody: string, linkedBody: string | null): string {
  const injected =
    linkedBody === null
      ? sessionBody
      : sessionBody.replace(BODY_LINK_SENTINEL, linkedBody);
  return sha256('\n' + injected.trimStart());
}

interface PageRow {
  slug: string;
  kind?: string;
  sessionBody: string;
  manifestClientLink?: typeof CLIENT;
  withBodyFile?: boolean;
  withEvidence?: boolean;
  manifestGeneration?: boolean;
}

// Writes bodies/, evidence/ and weave-manifest rows for one page. The
// manifest client link (when given) is the emitted anchor pair, mirroring
// what assemble writes into the manifest entry.
function writePage(fix: NetFixture, page: PageRow): string {
  const emitted = `[${CLIENT.anchor_text}](${CLIENT.url})`;
  const hash = boundHash(
    page.sessionBody,
    page.manifestClientLink === undefined ? null : emitted,
  );
  if (page.withBodyFile !== false) {
    write(
      path.join(fix.contentDir, 'bodies', page.slug + '.body.md'),
      page.sessionBody,
    );
  }
  if (page.withEvidence !== false) {
    writeJson(path.join(fix.contentDir, 'evidence', page.slug + '.json'), {
      _schema_version: '1.0.0',
      slug: page.slug,
      meta_description: 'Description for ' + page.slug,
      anchor_judgments_body_sha256: hash,
      anchor_judgments: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
      generation: {
        source: 'session',
        session_id: 'session-1',
        tool_use_id: 'toolu-1',
        body_sha256: hash,
      },
    });
  }
  return hash;
}

function writeManifest(
  fix: NetFixture,
  entries: { slug: string; kind: string; hash?: string; clientLink?: typeof CLIENT }[],
): void {
  writeJson(path.join(fix.contentDir, 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: SITE,
    placed_dilutor_urls: [],
    pages: entries.map((entry) => ({
      slug: entry.slug,
      kind: entry.kind,
      ...(entry.hash === undefined
        ? {}
        : {
            generation: {
              source: 'session',
              session_id: 'session-1',
              tool_use_id: 'toolu-1',
              body_sha256: entry.hash,
            },
          }),
      links:
        entry.clientLink === undefined
          ? []
          : [
              {
                kind: 'client',
                anchor_text: entry.clientLink.anchor_text,
                anchor_type: entry.clientLink.anchor_type,
                target_url: entry.clientLink.url,
                position: 'body',
              },
            ],
      anchor_judgments_body_sha256: entry.hash ?? '0'.repeat(64),
      anchor_judgments: [],
    })),
  });
}

describe('staleBodyBindings', () => {
  test('clean rows return [], including a sentinel-bearing client-link page', async () => {
    const fix = makeNetwork();
    const plainHash = writePage(fix, {
      slug: 'about',
      sessionBody: 'Fixture prose about the site.\n',
    });
    const sentinelHash = writePage(fix, {
      slug: 'home',
      sessionBody: `Fixture prose. ${BODY_LINK_SENTINEL} More prose.\n`,
      manifestClientLink: CLIENT,
    });
    writeManifest(fix, [
      { slug: 'about', kind: 'about', hash: plainHash },
      { slug: 'home', kind: 'home', hash: sentinelHash, clientLink: CLIENT },
    ]);

    expect(await staleBodyBindings(NETWORK_ID, [SITE])).toEqual([]);
    await expect(assertBodyBindings(NETWORK_ID, [SITE])).resolves.toBeUndefined();
  });

  test('a post-binding body edit flags site and page and names content-review', async () => {
    const fix = makeNetwork();
    const hash = writePage(fix, {
      slug: 'home',
      sessionBody: `Fixture prose. ${BODY_LINK_SENTINEL}\n`,
      manifestClientLink: CLIENT,
    });
    writeManifest(fix, [{ slug: 'home', kind: 'home', hash, clientLink: CLIENT }]);
    write(
      path.join(fix.contentDir, 'bodies', 'home.body.md'),
      `Edited after review. ${BODY_LINK_SENTINEL}\n`,
    );

    const stale = await staleBodyBindings(NETWORK_ID, [SITE]);
    expect(stale).toHaveLength(1);
    expect(stale[0].site_id).toBe(SITE);
    expect(stale[0].slug).toBe('home');
    await expect(assertBodyBindings(NETWORK_ID, [SITE])).rejects.toThrow(BodyBindingHalt);
    await expect(assertBodyBindings(NETWORK_ID, [SITE])).rejects.toThrow(
      /SATELLITE_BODY_BINDING_STALE[\s\S]*site=site-1[\s\S]*page=home[\s\S]*content-review/,
    );
  });

  test('an evidence-only binding still flags a body edit', async () => {
    const fix = makeNetwork();
    const hash = writePage(fix, {
      slug: 'home',
      sessionBody: 'Bound prose.\n',
    });
    writeManifest(fix, [{ slug: 'home', kind: 'home' }]);
    write(path.join(fix.contentDir, 'bodies', 'home.body.md'), 'Edited prose.\n');

    const stale = await staleBodyBindings(NETWORK_ID, [SITE]);
    expect(stale.map((row) => row.slug)).toEqual(['home']);
  });

  test('a manifest-only binding flags a body edit when no evidence exists', async () => {
    const fix = makeNetwork();
    const sessionBody = 'Bound prose.\n';
    const hash = boundHash(sessionBody, null);
    write(path.join(fix.contentDir, 'bodies', 'home.body.md'), sessionBody);
    writeManifest(fix, [{ slug: 'home', kind: 'home', hash }]);
    write(path.join(fix.contentDir, 'bodies', 'home.body.md'), 'Edited prose.\n');

    const stale = await staleBodyBindings(NETWORK_ID, [SITE]);
    expect(stale.map((row) => row.slug)).toEqual(['home']);
  });

  test('a missing body file flags instead of skipping the page', async () => {
    const fix = makeNetwork();
    writeJson(path.join(fix.contentDir, 'evidence', 'home.json'), {
      slug: 'home',
      generation: { body_sha256: 'a'.repeat(64) },
    });
    writeManifest(fix, [{ slug: 'home', kind: 'home', hash: 'a'.repeat(64) }]);

    const stale = await staleBodyBindings(NETWORK_ID, [SITE]);
    expect(stale).toHaveLength(1);
    expect(stale[0].detail).toContain('body_missing');
  });

  test('a swap-mode update page whose body is the published body stays bound', async () => {
    const fix = makeNetwork();
    // Post-repair body: the old dilutor target is gone, the applied dilutor is
    // linked and no sentinel remains, exactly what assemble left final_body.
    const dilutor = 'https://gov.example/new-guide';
    const sessionBody = `Fixture prose. See [the guide](${dilutor}).\n`;
    const hash = boundHash(sessionBody, null);
    write(path.join(fix.contentDir, 'bodies', 'home.body.md'), sessionBody);
    writeJson(path.join(fix.contentDir, 'evidence', 'home.json'), {
      slug: 'home',
      generation: { body_sha256: hash },
    });
    writeJson(path.join(fix.contentDir, 'briefs', 'home.json'), {
      update: {
        cycle_id: 'cycle-1',
        bound_body_sha256: null,
        ideas: [
          {
            idea: {
              kind: 'dilutor_refresh',
              idea_id: 'idea-1',
              replace_url: 'https://gov.example/old-guide',
              candidate_urls: [dilutor],
            },
            outcome: { status: 'applied', slugs: ['home'], dilutor_url: dilutor },
            planned_slug: null,
          },
        ],
      },
    });
    writeManifest(fix, [{ slug: 'home', kind: 'home', hash, clientLink: CLIENT }]);

    // Swap mode means the manifest client link is not re-injected.
    expect(await staleBodyBindings(NETWORK_ID, [SITE])).toEqual([]);
  });
});

describe('assemble parity (criterion 4)', () => {
  const SLUG = 'frozen-pipes';
  const SESSION_BODY = [
    'Cold mornings strain old pipe joints in Tucson homes.',
    '',
    'See [the permit checklist](https://gov.example/permits) before starting.',
    '',
    `Crews photograph each shutoff. ${BODY_LINK_SENTINEL}`,
    '',
  ].join('\n');

  function baseBrief(): Record<string, unknown> {
    return {
      _schema_version: '1.0.0',
      site_id: SITE,
      slug: SLUG,
      page_kind: 'article',
      url_path: '/' + SLUG,
      title: 'Why Pipes Burst',
      schema_payload_path: '02-schema/schema.json',
      client_link: { ...CLIENT, position: 'body' },
      client_url: CLIENT.url,
      dilutors: [{ url: 'https://gov.example/permits', title: 'Permit Guide' }],
      proper_noun_allowlist: ['Tucson'],
      provider_context: null,
      editorial_identity: {
        identity_id: 'ed-07',
        site_reason: 'Document how Tucson homeowners compare cooling contractors.',
        topic_focus: 'Residential cooling repair and maintenance',
        research_method: 'Permit records plus published provider pricing',
        voice: 'Measured technician-adjacent explainer',
      },
      ...BRIEF_DIRECTION,
    };
  }

  function judgmentsFor(finalBody: string): AnchorJudgment[] {
    return bodyLinks(finalBody).map((link, index) => ({
      anchor_text: link.anchor_text,
      target_url: link.target_url,
      verdict: 'YES',
      rationale: 'Anchor ' + index + ' fits the surrounding sentence.',
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    }));
  }

  // assembly-brief-recorded criteria 1-2: a swap-repaired page records the
  // repair brief it assembled with; the resolver returns it, the page brief
  // for fieldless evidence; a later link-preserving edit reassembles through
  // it while the page brief still reports a finding, and the binding passes.
  describe('assembly brief recorded', () => {
    const OLD_URL = 'https://old.example/guide';
    const NEW_URL = 'https://new.example/guide';

    interface SwapFixture {
      fix: NetFixture;
      contentDir: string;
      briefPath: string;
      repairBriefPath: string;
      bodyPath: string;
      evidencePath: string;
      pagePath: string;
      publishedBody: string;
    }

    // Assembles the page once with its session body so the published page,
    // bound hash and manifest row are what assemble really wrote.
    async function publishPage(): Promise<SwapFixture> {
      const fix = makeNetwork();
      const contentDir = fix.contentDir;
      const brief = {
        ...baseBrief(),
        client_link: { ...CLIENT, position: 'body' },
        dilutors: [{ url: OLD_URL, title: 'Old Guide' }],
      };
      const briefPath = path.join(contentDir, 'briefs', SLUG + '.json');
      const bodyPath = path.join(contentDir, 'bodies', SLUG + '.body.md');
      const evidencePath = path.join(contentDir, 'evidence', SLUG + '.json');
      const pagePath = path.join(contentDir, 'pages', SLUG + '.md');
      const sessionBody = [
        'Cold mornings strain old pipe joints in Tucson homes.',
        '',
        'See [the old guide](' + OLD_URL + ') for the checklist.',
        '',
        'Crews document each valve. ' + BODY_LINK_SENTINEL,
        '',
      ].join('\n');
      writeJson(briefPath, brief);
      write(bodyPath, sessionBody);
      const { injectClientLink } = await import(
        '../../../../skills/write-satellite-content/scripts/content-weaver-contract'
      );
      const linked = injectClientLink(sessionBody, {
        slug: SLUG,
        page_kind: 'article',
        client_link: { ...CLIENT, position: 'body' },
        cross_links: [],
      });
      const publishedBody = parseMarkdownDocument(
        serializeMarkdownDocument({ slug: SLUG }, linked.body),
      ).body;
      writeJson(evidencePath, {
        _schema_version: '1.0.0',
        slug: SLUG,
        meta_description: 'Practical notes on frozen pipes for Tucson homes.',
        anchor_judgments_body_sha256: sha256(publishedBody),
        anchor_judgments: judgmentsFor(publishedBody),
        claim_bindings: [],
        applied_ideas: [],
        session_id: 'session-1',
        tool_use_id: 'toolu-1',
      });
      const run = await runMain(assembleMain, [briefPath, bodyPath], { repoRoot: fix.root });
      expect(run.code, run.stdout + run.stderr).toBe(0);
      return {
        fix,
        contentDir,
        briefPath,
        repairBriefPath: path.join(contentDir, 'briefs', 'repairs', SLUG + '.json'),
        bodyPath,
        evidencePath,
        pagePath,
        publishedBody,
      };
    }

    function swapRepairBrief(): Record<string, unknown> {
      return {
        ...baseBrief(),
        client_link: { ...CLIENT, position: 'body' },
        dilutors: [{ url: OLD_URL, title: 'Old Guide' }],
        update: {
          cycle_id: 'cycle-1',
          bound_body_sha256: null,
          ideas: [
            {
              idea: {
                kind: 'dilutor_refresh',
                idea_id: 'd1',
                replace_url: OLD_URL,
                candidate_urls: [NEW_URL],
              },
              outcome: { status: 'applied', slugs: [SLUG], dilutor_url: NEW_URL },
              planned_slug: null,
            },
          ],
        },
      };
    }

    function writeSwapDraft(fx: SwapFixture, finalBody: string, extra: Record<string, unknown> = {}): void {
      const evidence: Record<string, unknown> = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8'));
      writeJson(fx.evidencePath, {
        ...evidence,
        anchor_judgments_body_sha256: sha256(finalBody),
        anchor_judgments: judgmentsFor(finalBody),
        ...extra,
      });
    }

    async function assemblyBriefPathOf(contentDir: string): Promise<string> {
      const { assemblyBriefPath } = await import(
        '../../../../skills/write-satellite-content/scripts/assembly-brief'
      );
      return assemblyBriefPath(contentDir, SLUG);
    }

    // The 2026-11-29 rescue was bun's default 5000ms test timeout expiring
    // mid-assemble under parallel verify load, not a product failure: the
    // case runs the real assemble-page repeatedly in-process plus two
    // check-review-edit subprocesses. The explicit budget keeps the suite
    // green at verify concurrency.
    test('a swap-repaired page records its repair brief and reassembles through it', { timeout: 30000 }, async () => {
      const fx = await publishPage();
      writeJson(fx.repairBriefPath, swapRepairBrief());
      const repairedBody = fx.publishedBody.replace('[the old guide](' + OLD_URL + ')', '[the fresh guide](' + NEW_URL + ')');
      write(fx.bodyPath, repairedBody.trimStart());
      // assemble's swap-mode final body is '\n' + the session body trimmed.
      writeSwapDraft(fx, '\n' + repairedBody.trimStart(), {
        applied_ideas: [{ cycle_id: 'cycle-1', idea_id: 'd1' }],
      });
      const repaired = await runMain(assembleMain, [fx.repairBriefPath, fx.bodyPath], { repoRoot: fx.fix.root });
      expect(repaired.code, repaired.stdout + repaired.stderr).toBe(0);

      // Criterion 2: the evidence records the assembly brief relative to
      // 04-content, and the manifest row carries it.
      const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as {
        generation?: { brief?: string };
      };
      expect(evidence.generation?.brief).toBe('briefs/repairs/' + SLUG + '.json');
      const manifest = JSON.parse(
        fs.readFileSync(path.join(fx.contentDir, 'weave-manifest.json'), 'utf8'),
      ) as { pages: { slug: string; generation?: { brief?: string } }[] };
      expect(manifest.pages.find((page) => page.slug === SLUG)?.generation?.brief).toBe(
        'briefs/repairs/' + SLUG + '.json',
      );
      expect(await assemblyBriefPathOf(fx.contentDir)).toBe(fx.repairBriefPath);

      const reviewScript: string = path.resolve(import.meta.dir, '../../../../skills/write-review-copy/scripts/check-review-edit.ts');
      const networkRoot: string = path.join(fx.fix.root, 'seo', 'satellite-network', NETWORK_ID);
      const reviewArgs: string[] = ['satellite', networkRoot, path.join(fx.fix.root, 'review.before.json')];
      const before = Bun.spawnSync([process.execPath, reviewScript, 'record', ...reviewArgs]);
      expect(before.exitCode, before.stderr.toString()).toBe(0);

      // A link-preserving body edit: prose changed, every link target kept.
      const editedBody = repairedBody.replace(
        'Crews document each valve.',
        'Crews photograph and document each valve.',
      );
      write(fx.bodyPath, editedBody.trimStart());
      writeSwapDraft(fx, '\n' + editedBody.trimStart());

      // Red contrast (brief criterion 1): the page brief gives an assembly
      // finding on the same body the recorded brief accepts.
      const viaPageBrief = await runMain(assembleMain, [fx.briefPath, fx.bodyPath], { repoRoot: fx.fix.root });
      expect(viaPageBrief.code).toBe(1);
      expect(viaPageBrief.stdout).toContain('ASSEMBLY_FINDING');

      const viaRecorded = await runMain(
        assembleMain,
        [await assemblyBriefPathOf(fx.contentDir), fx.bodyPath],
        { repoRoot: fx.fix.root },
      );
      expect(viaRecorded.code, viaRecorded.stdout + viaRecorded.stderr).toBe(0);
      expect(viaRecorded.stdout).toContain('ASSEMBLY_OK ' + SLUG);
      await expect(assertBodyBindings(NETWORK_ID, [SITE])).resolves.toBeUndefined();
      const checked = Bun.spawnSync([process.execPath, reviewScript, 'check', ...reviewArgs]);
      expect(checked.exitCode, checked.stdout.toString() + checked.stderr.toString()).toBe(0);
    });

    test('the CLI prints the resolved brief as an absolute path', async () => {
      const fix = makeNetwork();
      const contentDir = fix.contentDir;
      writeJson(path.join(contentDir, 'evidence', SLUG + '.json'), {
        generation: { brief: 'briefs/repairs/' + SLUG + '.json' },
      });
      // Review handoffs carry repo-relative network paths, so the lane can
      // pass a relative <site>/04-content; the printed path must still name
      // the file from any cwd.
      const relativeDir = path.relative(process.cwd(), contentDir);
      const { main: assemblyBriefMain } = await import(
        '../../../../skills/write-satellite-content/scripts/assembly-brief'
      );
      const run = await runMain(assemblyBriefMain, [relativeDir, SLUG], { repoRoot: fix.root });
      expect(run.code).toBe(0);
      expect(run.stdout.trim()).toBe(path.join(contentDir, 'briefs', 'repairs', SLUG + '.json'));
    });

    test('a page-brief assembly records the page brief; fieldless evidence resolves to it', async () => {
      const fx = await publishPage();
      const evidence = JSON.parse(fs.readFileSync(fx.evidencePath, 'utf8')) as {
        generation?: { brief?: string };
      };
      expect(evidence.generation?.brief).toBe('briefs/' + SLUG + '.json');
      delete evidence.generation?.brief;
      writeJson(fx.evidencePath, evidence);
      expect(await assemblyBriefPathOf(fx.contentDir)).toBe(fx.briefPath);
    });

    test('the binding replays the recorded brief, not the page brief', async () => {
      const fix = makeNetwork();
      const contentDir = fix.contentDir;
      // A page whose last assembly ran under a swap brief while its body file
      // still carries a sentinel: the recorded brief's swap context recompute
      // is verbatim (bound), the page brief's non-swap recompute injects
      // (stale). The bound hash is what assemble stamps for the recorded
      // brief: '\n' + session body, client link not re-injected.
      const sessionBody = `Fixture prose. ${BODY_LINK_SENTINEL} See [the fresh guide](${NEW_URL}).\n`;
      const bound = sha256('\n' + sessionBody.trimStart());
      write(path.join(contentDir, 'bodies', SLUG + '.body.md'), sessionBody);
      writeJson(path.join(contentDir, 'briefs', 'repairs', SLUG + '.json'), swapRepairBrief());
      writeJson(path.join(contentDir, 'evidence', SLUG + '.json'), {
        _schema_version: '1.0.0',
        slug: SLUG,
        meta_description: 'Description for ' + SLUG,
        anchor_judgments_body_sha256: bound,
        anchor_judgments: [],
        applied_ideas: [{ cycle_id: 'cycle-1', idea_id: 'd1' }],
        session_id: 'session-1',
        tool_use_id: 'toolu-1',
        generation: {
          source: 'session',
          session_id: 'session-1',
          tool_use_id: 'toolu-1',
          body_sha256: bound,
          brief: 'briefs/repairs/' + SLUG + '.json',
        },
      });
      writeManifest(fix, [{ slug: SLUG, kind: 'article', hash: bound, clientLink: CLIENT }]);
      expect(await staleBodyBindings(NETWORK_ID, [SITE])).toEqual([]);
    });
  });

  test('the check accepts the page the real assemble just wrote', async () => {
    const fix = makeNetwork();
    const contentDir = fix.contentDir;
    const briefPath = path.join(contentDir, 'briefs', SLUG + '.json');
    const bodyPath = path.join(contentDir, 'bodies', SLUG + '.body.md');
    const evidencePath = path.join(contentDir, 'evidence', SLUG + '.json');
    writeJson(briefPath, baseBrief());
    write(bodyPath, SESSION_BODY);
    // The draft hash must cover the final body; recompute it the way the
    // writer did: session body through the real injector, serialized as the
    // page will be written.
    const { injectClientLink } = await import(
      '../../../../skills/write-satellite-content/scripts/content-weaver-contract'
    );
    const linked = injectClientLink(SESSION_BODY, {
      slug: SLUG,
      page_kind: 'article',
      client_link: { ...CLIENT, position: 'body' },
      cross_links: [],
    });
    const finalBody = parseMarkdownDocument(
      serializeMarkdownDocument({ slug: SLUG }, linked.body),
    ).body;
    const judgedHash = sha256(finalBody);
    writeJson(evidencePath, {
      _schema_version: '1.0.0',
      slug: SLUG,
      meta_description: 'Practical notes on frozen pipes for Tucson homes.',
      anchor_judgments_body_sha256: judgedHash,
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });

    const run = await runMain(assembleMain, [briefPath, bodyPath], {
      repoRoot: fix.root,
    });
    expect(run.code).toBe(0);
    expect(run.stdout).toContain('ASSEMBLY_OK ' + SLUG);
    const pagePath = path.join(contentDir, 'pages', SLUG + '.md');
    const generated = JSON.parse(fs.readFileSync(evidencePath, 'utf8')) as {
      generation: { body_sha256: string };
      links?: unknown;
    };
    const manifestEntry = {
      slug: SLUG,
      kind: 'article',
      hash: generated.generation.body_sha256,
      clientLink: CLIENT,
    };
    writeManifest(fix, [manifestEntry]);

    // The extracted transform recomputes from the same session body the hash
    // assembly stamped; this stays green only while assemble's output and the
    // recomputation are byte-identical.
    expect(await staleBodyBindings(NETWORK_ID, [SITE])).toEqual([]);
    expect(existsSyncPage(pagePath)).toBe(true);
  });
});

function existsSyncPage(file: string): boolean {
  return fs.existsSync(file);
}

// The fields prepare-briefs now emits on every brief; fixtures that feed
// real assemble must carry them under the tightened page-brief schema.
const BRIEF_DIRECTION = {
  direction: {
    reader_purpose: 'A Tucson homeowner comparing plumbing work gets a grounded answer.',
    required_facts: ['the named Tucson conditions'],
    section_intents: ['open on the reader problem', 'show the evidence', 'close on the next step'],
  },
  tone_of_voice: 'Fixture Journal sounds steady and plain.',
  temperament: 'neutral',
  writing_instructions: 'Write as Fixture Journal: favor grounded explanations and concrete details.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 },
    formality: 3,
    clause_depth_target: 2,
  },
};


