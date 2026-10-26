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
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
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
const REPO = path.join(import.meta.dir, '..', '..', '..', '..', '..');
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

  test('assembled pages and evidence drafts are byte-identical to the pre-extraction assembler', () => {
    // Baseline: the same fixture assembled by the script at the last commit
    // before the transform was extracted (c13538d8c, the leaf's test commit).
    // Both runs see identical inputs in twin content dirs; every file under
    // pages/ and evidence/ must match byte for byte.
    const baselineSha = 'c13538d8c';
    const project = createTempProjectRoot('binding-parity-');
    projects.push(project);
    const baselineTree = fs.mkdtempSync(
      path.join(os.tmpdir(), 'binding-parity-wt-'),
    );
    try {
      const wt = spawnSync(
        'git',
        ['worktree', 'add', '--detach', baselineTree, baselineSha],
        { cwd: REPO, encoding: 'utf8' },
      );
      expect(wt.status).toBe(0);
      // Bun resolves node_modules from the importing file's tree.
      fs.symlinkSync(
        path.join(REPO, 'node_modules'),
        path.join(baselineTree, 'node_modules'),
      );

      const inputs = parityInputs();
      // The new schema requires direction/voice fields the baseline schema
      // forbids, so the baseline dir writes the stripped briefs; the fields
      // are assembly inputs only and never reach page or evidence output.
      const newDir = writeParityContent(path.join(project.root, 'new'), inputs, true);
      const oldDir = writeParityContent(path.join(project.root, 'old'), inputs, false);
      const runAssemble = (
        scriptDir: string,
        contentDir: string,
        slug: string,
      ) => {
        const result = spawnSync(
          process.execPath,
          [
            path.join(
              scriptDir,
              '.claude/skills/write-satellite-content/scripts/assemble-page.ts',
            ),
            path.join(contentDir, 'briefs', slug + '.json'),
            path.join(contentDir, 'bodies', slug + '.body.md'),
          ],
          { cwd: project.root, encoding: 'utf8' },
        );
        expect(
          result.status,
          `assemble ${slug} exit ${result.status}: ${result.stdout} ${result.stderr}`,
        ).toBe(0);
        return result;
      };
      for (const slug of [inputs.sentinelSlug, inputs.swapSlug]) {
        runAssemble(baselineTree, oldDir, slug);
        const current = runAssemble(REPO, newDir, slug);
        expect(current.stdout).toContain('ASSEMBLY_OK ' + slug);
        expect(
          fs.readFileSync(path.join(newDir, 'pages', slug + '.md'), 'utf8'),
          'page identical to pre-extraction output',
        ).toBe(fs.readFileSync(path.join(oldDir, 'pages', slug + '.md'), 'utf8'));
        // The topic-facts-writing leaf added the schema-permitted
        // topic_bindings field (empty when the page carries no topic facts);
        // the baseline assembler predates it. Compare every other field
        // byte-for-byte via the parsed documents and pin the new shape.
        const newEvidence = JSON.parse(
          fs.readFileSync(path.join(newDir, 'evidence', slug + '.json'), 'utf8'),
        ) as Record<string, unknown>;
        const oldEvidence = JSON.parse(
          fs.readFileSync(path.join(oldDir, 'evidence', slug + '.json'), 'utf8'),
        ) as Record<string, unknown>;
        expect(
          newEvidence.topic_bindings,
          'new evidence carries the topic_bindings array this leaf added',
        ).toEqual([]);
        delete newEvidence.topic_bindings;
        expect(newEvidence, 'evidence identical to pre-extraction output').toEqual(
          oldEvidence,
        );
      }
    } finally {
      spawnSync('git', ['worktree', 'remove', '--force', baselineTree], {
        cwd: REPO,
        encoding: 'utf8',
      });
      fs.rmSync(baselineTree, { recursive: true, force: true });
    }
  }, 60_000);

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

interface ParityInputs {
  sentinelSlug: string;
  swapSlug: string;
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

function parityInputs(): ParityInputs {
  return { sentinelSlug: 'frozen-pipes', swapSlug: 'repair-page' };
}

// Writes one content dir carrying the two pages the extraction branches
// cover: a normal client-link page whose session body keeps the sentinel
// (injectClientLink path) and a swap-mode update page whose body is the
// already-published Markdown (swap path). Both evidence drafts seed the
// exact hash the page's body will produce — the way the real writer binds.
function writeParityContent(root: string, inputs: ParityInputs, withDirection: boolean): string {
  const contentDir = path.join(
    root,
    'seo',
    'satellite-network',
    NETWORK_ID,
    SITE,
    '04-content',
  );

  // Page 1: sentinel session body + client link (the injectClientLink path).
  const sentinelBody = [
    'Cold mornings strain old pipe joints in Tucson homes.',
    '',
    'See [the permit checklist](https://gov.example/permits) before starting.',
    '',
    `Crews photograph each shutoff. ${BODY_LINK_SENTINEL}`,
    '',
  ].join('\n');
  writeParityPage(contentDir, inputs.sentinelSlug, {
    brief: {
      _schema_version: '1.0.0',
      site_id: SITE,
      slug: inputs.sentinelSlug,
      page_kind: 'article',
      url_path: '/' + inputs.sentinelSlug,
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
      ...(withDirection ? BRIEF_DIRECTION : {}),
    },
    sessionBody: sentinelBody,
    evidenceBody: sentinelBody.replace(
      BODY_LINK_SENTINEL,
      `[${CLIENT.anchor_text}](${CLIENT.url})`,
    ),
  });

  // Page 2: swap-mode update page. The session body is the published
  // post-repair body — no sentinel, no client link, only the applied dilutor
  // link — and the brief carries the dilutor_refresh update that puts
  // assembly on the swap path (the exact branch finalBodyFor extracts).
  const dilutorUrl = 'https://gov.example/new-guide';
  const swapBody = `Fixture prose. See [the guide](${dilutorUrl}).\n`;
  writeParityPage(contentDir, inputs.swapSlug, {
    brief: {
      _schema_version: '1.0.0',
      site_id: SITE,
      slug: inputs.swapSlug,
      page_kind: 'article',
      url_path: '/' + inputs.swapSlug,
      title: 'Repair Page',
      schema_payload_path: '02-schema/schema.json',
      client_url: CLIENT.url,
      dilutors: [{ url: dilutorUrl, title: 'Guide' }],
      proper_noun_allowlist: [],
      provider_context: null,
      editorial_identity: {
        identity_id: 'ed-08',
        site_reason: 'Keep the repaired page consistent.',
        topic_focus: 'Residential cooling repair and maintenance',
        research_method: 'Permit records plus published provider pricing',
        voice: 'Measured technician-adjacent explainer',
      },
      update: {
        cycle_id: 'cycle-1',
        bound_body_sha256: null,
        sources: [
          {
            slug: inputs.swapSlug,
            body: 'Fixture prose. See [the guide](https://gov.example/old-guide).\n',
            body_sha256: sha256(
              'Fixture prose. See [the guide](https://gov.example/old-guide).\n',
            ),
          },
        ],
        ideas: [
          {
            idea: {
              kind: 'dilutor_refresh',
              idea_id: 'idea-1',
              replace_url: 'https://gov.example/old-guide',
              candidate_urls: [dilutorUrl],
            },
            outcome: { status: 'applied', slugs: [inputs.swapSlug], dilutor_url: dilutorUrl },
            planned_slug: null,
          },
        ],
      },
      ...(withDirection ? BRIEF_DIRECTION : {}),
    },
    sessionBody: swapBody,
    evidenceBody: swapBody,
  });

  return contentDir;
}

function writeParityPage(
  contentDir: string,
  slug: string,
  page: { brief: Record<string, unknown>; sessionBody: string; evidenceBody: string },
): void {
  writeJson(path.join(contentDir, 'briefs', slug + '.json'), page.brief);
  write(path.join(contentDir, 'bodies', slug + '.body.md'), page.sessionBody);
  const finalBody = parseMarkdownDocument(
    serializeMarkdownDocument({ slug }, page.evidenceBody),
  ).body;
  const judgedHash = sha256(finalBody);
  writeJson(path.join(contentDir, 'evidence', slug + '.json'), {
    _schema_version: '1.0.0',
    slug,
    meta_description: 'Notes on ' + slug + '.',
    anchor_judgments_body_sha256: judgedHash,
    anchor_judgments: bodyLinks(finalBody).map((link, index) => ({
      anchor_text: link.anchor_text,
      target_url: link.target_url,
      verdict: 'YES',
      rationale: 'Anchor ' + index + ' fits the surrounding sentence.',
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    })),
    claim_bindings: [],
    applied_ideas: [],
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
  });
}
