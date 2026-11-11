import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import { BASE_REV, REPLAY_RELS, runReplay } from './content-batch-replay';

const DATA_DIR = join(process.cwd(), '.claude', 'skills', 'write-satellite-content', 'data');
const ajv = new Ajv2020({ allErrors: true, strict: false });

function validator(file: string) {
  const schema = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8')) as object;
  return ajv.compile(schema);
}

const validateBrief = validator('page-brief.schema.json');
const validateEvidence = validator('page-evidence.schema.json');
const validateManifest = validator('weave-manifest.schema.json');

const HASH = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);

const VALID_BRIEF = {
  _schema_version: '1.0.0',
  site_id: 'site-1',
  slug: 'best-phoenix-hvac',
  page_kind: 'topn_list',
  url_path: '/best-phoenix-hvac/',
  title: 'Best Phoenix HVAC Providers',
  schema_payload_path: '02-schema/best-phoenix-hvac.json',
  client_link: {
    url: 'https://www.sunwardair.example/',
    anchor_type: 'branded',
    anchor_text: 'Sunward Air',
    position: 'footer'
  },
  dilutors: [
    { url: 'https://energy.gov/example', title: 'Energy Saver Guide' }
  ],
  proper_noun_allowlist: ['Sunward Air', 'Phoenix'],
  provider_context: {
    target_city: 'Phoenix',
    providers: [{ name: 'Sunward Air' }]
  },
  editorial_identity: {
    identity_id: 'ed-07',
    site_reason: 'Document how Tucson homeowners compare cooling contractors.',
    topic_focus: 'Residential cooling repair and maintenance',
    research_method: 'Permit records plus published provider pricing',
    voice: 'Measured technician-adjacent explainer'
  },
  direction: {
    reader_purpose: 'A Phoenix homeowner comparing HVAC providers gets a grounded ranking here.',
    required_facts: ['the named Phoenix providers', 'the linked sources behind claims'],
    section_intents: ['open on the reader problem', 'show what the evidence says', 'close on the next step']
  },
  tone_of_voice: 'The site sounds measured and plain, with grounded explanations for readers.',
  temperament: 'neutral',
  writing_instructions: 'Write as a measured technician-adjacent explainer: favor grounded comparisons, calm confidence and concrete details without sounding salesy.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 },
    formality: 3,
    clause_depth_target: 2
  }
};

const VALID_BRIEF_WITH_UPDATE = {
  ...VALID_BRIEF,
  update: {
    cycle_id: 'cycle-2026-09',
    bound_body_sha256: HASH,
    ideas: [
      {
        idea: { kind: 'refresh', idea_id: 'idea-1', slug: 'best-phoenix-hvac', source_body_sha256: HASH, angle: 'seasonal', rationale: 'stale' },
        outcome: { status: 'pending' },
        planned_slug: null
      },
      {
        idea: { kind: 'dilutor_refresh', idea_id: 'idea-2', replace_url: 'https://old.example/', candidate_urls: ['https://new.example/'] },
        outcome: { status: 'applied', slugs: ['best-phoenix-hvac'], dilutor_url: 'https://new.example/' },
        planned_slug: null
      }
    ],
    sources: [{ slug: 'best-phoenix-hvac', body_sha256: HASH_B, body: 'Body text [old](https://old.example/).' }]
  }
};

const VALID_EVIDENCE = {
  _schema_version: '1.0.0',
  slug: 'best-phoenix-hvac',
  meta_description: 'Ranked Phoenix HVAC providers with sources.',
  anchor_judgments_body_sha256: HASH,
  anchor_judgments: [
    {
      anchor_text: 'Sunward Air',
      target_url: 'https://www.sunwardair.example/',
      verdict: 'YES',
      rationale: 'Anchors the client naturally.',
      session_id: 'session-1',
      tool_use_id: 'toolu_1'
    }
  ],
  claim_bindings: [],
  applied_ideas: [{ cycle_id: 'cycle-2026-09', idea_id: 'idea-1' }],
  session_id: 'session-1',
  tool_use_id: 'toolu_1',
  disclaimer_sentences: ['This site is published independently of the companies it covers.'],
  disclaimer_body_sha256: HASH_B,
  generation: {
    source: 'session',
    session_id: 'session-1',
    tool_use_id: 'toolu_1',
    body_sha256: HASH
  }
};

const VALID_MANIFEST = {
  _schema_version: '1.0.0',
  site_id: 'site-1',
  placed_dilutor_urls: [
    { site_id: 'site-1', page_slug: 'best-phoenix-hvac', url: 'https://energy.gov/example', iso_timestamp: '2026-09-27T00:00:00Z' }
  ],
  pages: [
    {
      slug: 'best-phoenix-hvac',
      kind: 'topn_list',
      generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu_1', body_sha256: HASH },
      links: [
        { kind: 'client', anchor_text: 'Sunward Air', anchor_type: 'branded', target_url: 'https://www.sunwardair.example/', position: 'footer' },
        { kind: 'dilutor', anchor_text: 'Energy Saver Guide', anchor_type: 'descriptor', target_url: 'https://energy.gov/example', position: 'body' }
      ],
      anchor_judgments_body_sha256: HASH,
      anchor_judgments: [
        { anchor_text: 'Sunward Air', target_url: 'https://www.sunwardair.example/', verdict: 'YES', rationale: 'Natural.', session_id: 'session-1', tool_use_id: 'toolu_1' },
        { anchor_text: 'Energy Saver Guide', target_url: 'https://energy.gov/example', verdict: 'YES', rationale: 'Topical.', session_id: 'session-1', tool_use_id: 'toolu_1' }
      ]
    }
  ]
};

test('page-brief schema accepts a brief with and without the update block', () => {
  expect(validateBrief(VALID_BRIEF), JSON.stringify(validateBrief.errors)).toBe(true);
  expect(validateBrief(VALID_BRIEF_WITH_UPDATE), JSON.stringify(validateBrief.errors)).toBe(true);
});

test('page-brief schema rejects a brief missing page_kind', () => {
  const invalid = { ...VALID_BRIEF } as Record<string, unknown>;
  delete invalid.page_kind;
  expect(validateBrief(invalid)).toBe(false);
});

test('page-brief schema rejects a malformed update block', () => {
  const invalid = { ...VALID_BRIEF, update: { cycle_id: 'cycle-2026-09' } };
  expect(validateBrief(invalid)).toBe(false);
});

test('page-brief schema requires editorial_identity with a valid id and nonblank fields', () => {
  const missing = { ...VALID_BRIEF } as Record<string, unknown>;
  delete missing.editorial_identity;
  expect(validateBrief(missing)).toBe(false);
  const badId = structuredClone(VALID_BRIEF);
  badId.editorial_identity = { ...badId.editorial_identity, identity_id: 'id-07' };
  expect(validateBrief(badId)).toBe(false);
  const blank = structuredClone(VALID_BRIEF);
  blank.editorial_identity = { ...blank.editorial_identity, site_reason: '   ' };
  expect(validateBrief(blank)).toBe(false);
  const extra = structuredClone(VALID_BRIEF);
  extra.editorial_identity = { ...extra.editorial_identity, persona_id: 'x' } as never;
  expect(validateBrief(extra)).toBe(false);
});

test('page-brief schema accepts supplied_facts only as a non-empty known-key object', () => {
  const withFacts = structuredClone(VALID_BRIEF) as Record<string, unknown>;
  withFacts.supplied_facts = { author_name: 'Dana Ruiz', narrator_headcount: 'two reviewers' };
  expect(validateBrief(withFacts), JSON.stringify(validateBrief.errors)).toBe(true);
  const unknownKey = structuredClone(VALID_BRIEF) as Record<string, unknown>;
  unknownKey.supplied_facts = { author_name: 'Dana Ruiz', title: 'Dr.' };
  expect(validateBrief(unknownKey)).toBe(false);
  const emptyObject = structuredClone(VALID_BRIEF) as Record<string, unknown>;
  emptyObject.supplied_facts = {};
  expect(validateBrief(emptyObject)).toBe(false);
  const emptyString = structuredClone(VALID_BRIEF) as Record<string, unknown>;
  emptyString.supplied_facts = { author_name: '' };
  expect(validateBrief(emptyString)).toBe(false);
});

test('page-evidence schema accepts a final evidence record', () => {
  expect(validateEvidence(VALID_EVIDENCE), JSON.stringify(validateEvidence.errors)).toBe(true);
});

// The recorded weave output carries invented worker ids (issue #519: every
// write-satellite-batch session stamped its own). Loosening `required` must
// keep those committed files valid at every level they carry the ids — draft
// root, generation stamp, each anchor judgment — under the same
// _schema_version (optional-evidence-ids D1).
const FIXTURE_SITES = join(process.cwd(), '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'sites');

test('recorded fixture manifests carrying session/tool ids still validate', () => {
  const sites = readdirSync(FIXTURE_SITES, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((site) => existsSync(join(FIXTURE_SITES, site, '04-content', 'weave-manifest.json')));
  expect(sites.length).toBeGreaterThan(0);
  type RecordedManifest = { pages: { generation: Record<string, unknown>; anchor_judgments: Record<string, unknown>[] }[] };
  // session_id/tool_use_id are optional: the fixture-weave re-recording
  // stamps generation without them. Assert ids where a recorded page carries
  // them and return how many pages do.
  const checkManifest = (label: string, manifest: RecordedManifest): number => {
    expect(validateManifest(manifest), label + ': ' + JSON.stringify(validateManifest.errors)).toBe(true);
    const idPages = manifest.pages.filter((page) => page.generation.session_id !== undefined);
    for (const page of idPages) {
      expect(page.anchor_judgments.length, label + ' anchor_judgments').toBeGreaterThan(0);
      expect(page.anchor_judgments.every((judgment) => typeof judgment.session_id === 'string')).toBe(true);
    }
    return idPages.length;
  };
  for (const site of sites) {
    checkManifest(site, JSON.parse(readFileSync(join(FIXTURE_SITES, site, '04-content', 'weave-manifest.json'), 'utf8')) as RecordedManifest);
  }
  // The live population was re-recorded without ids, so the id-bearing proof
  // reads the committed #519 recordings at BASE_REV: real worker-stamped
  // output that must keep validating.
  let idBearing = 0;
  for (const site of sites) {
    const rel = '.claude/workspaces/seo/satellite-network/test/fixture-network/sites/' + site + '/04-content/weave-manifest.json';
    const historical = JSON.parse(execFileSync('git', ['show', BASE_REV + ':' + rel], { cwd: process.cwd(), encoding: 'utf8' })) as RecordedManifest;
    idBearing += checkManifest(site + '@' + BASE_REV.slice(0, 10), historical);
  }
  expect(idBearing).toBeGreaterThan(0);
});

// Criterion 2's byte-identical leg: replay the real assembler over the
// recorded 04-content population on both the leaf's base revision and this
// head. Inputs are reconstructed only from committed files — bodies via the
// same rebuildSessionBodies the fixture spine uses, and the contact page's
// evidence draft reconstituted from its manifest row (judgments, hash, ids)
// plus its page's front-matter meta_description. The contact page is the only
// fixture page whose brief is recorded, so it is the replayable slice; its
// assembly must emit the same bytes on both revisions, proving id-carrying
// content assembles byte-identically across the loosening. The machinery
// lives in content-batch-replay.ts so the cleanup regression exercises the
// same path without spawning a nested test run.
test('recorded fixture contact pages reassemble byte-identically on the base and head revisions', () => {
  const outputs = runReplay();
  for (const site of ['site-2', 'site-4']) {
    // With equivalent inputs staged from the recorded 04-content population,
    // the assembler emits identical bytes on the base and head revisions —
    // page file, evidence draft (id-carrying generation stamp included) and
    // manifest (id-carrying row included). Equality to the recorded files
    // themselves is not asserted: the committed contact brief's `title`
    // postdates the recording (`24 7 Services` vs the recorded `Contact`), so
    // no revision can re-emit the recorded page bytes. Site-1/site-3 contact
    // carry a recorded body h1 the body_h1 gate (on base and head) aborts on,
    // so they have no re-assembly output to compare.
    for (const rel of REPLAY_RELS) {
      expect(outputs.get('HEAD')!.get(site + '/' + rel), site + '/' + rel + ' base-vs-head').toBe(outputs.get(BASE_REV)!.get(site + '/' + rel));
    }
  }
});

test('recorded fixture evidence drafts carrying session/tool ids still validate', () => {
  const dir = join(process.cwd(), '.claude', 'skills', 'write-satellite-content', 'test', 'fixtures', 'readable-outbound-links', 'evidence');
  const files = readdirSync(dir).filter((name) => name.endsWith('.json'));
  expect(files.length).toBeGreaterThan(0);
  for (const name of files) {
    const evidence = JSON.parse(readFileSync(join(dir, name), 'utf8')) as Record<string, unknown>;
    expect(evidence.session_id, name + ' session_id').toBeDefined();
    expect(validateEvidence(evidence), name + ': ' + JSON.stringify(validateEvidence.errors)).toBe(true);
  }
});

test('page-evidence schema accepts a meta_description over 180 characters', () => {
  const long = { ...VALID_EVIDENCE, meta_description: 'x'.repeat(200) };
  expect(validateEvidence(long), JSON.stringify(validateEvidence.errors)).toBe(true);
});

test('page-evidence schema rejects evidence without anchor judgments', () => {
  const invalid = { ...VALID_EVIDENCE } as Record<string, unknown>;
  delete invalid.anchor_judgments;
  expect(validateEvidence(invalid)).toBe(false);
});

test('page-evidence schema rejects an applied_ideas entry without idea_id', () => {
  const invalid = { ...VALID_EVIDENCE, applied_ideas: [{ cycle_id: 'cycle-2026-09' }] };
  expect(validateEvidence(invalid)).toBe(false);
});

test('page-brief schema accepts a brief without a client_link and rejects qa_client_cta', () => {
  const noLink = structuredClone(VALID_BRIEF) as Record<string, unknown>;
  delete noLink.client_link;
  expect(validateBrief(noLink), JSON.stringify(validateBrief.errors)).toBe(true);
  const withFlag = structuredClone(VALID_BRIEF);
  withFlag.client_link = { ...withFlag.client_link, qa_client_cta: true };
  expect(validateBrief(withFlag)).toBe(false);
});

test('page-evidence schema accepts the optional client_anchor_text override', () => {
  const withAnchor = { ...VALID_EVIDENCE, client_anchor_text: 'this Tucson plumbing crew' };
  expect(validateEvidence(withAnchor), JSON.stringify(validateEvidence.errors)).toBe(true);
  expect(validateEvidence({ ...VALID_EVIDENCE, client_anchor_text: '' })).toBe(false);
});

const VALID_REFUSAL = {
  page_slug: 'best-phoenix-hvac',
  planned_anchor: 'Sunward Air',
  planned_position: 'body',
  planned_target_url: 'https://www.sunwardair.example/',
  reason: 'anchor_text_mismatch',
  candidate_section_excerpt: '',
  probe_response: 'NO',
  weaver_recommended_action: 'Re-run link planning with a topically compatible body-link target.'
};

test('page-evidence schema accepts an optional refusals array of refusal entries', () => {
  const withRefusals = { ...VALID_EVIDENCE, refusals: [VALID_REFUSAL] };
  expect(validateEvidence(withRefusals), JSON.stringify(validateEvidence.errors)).toBe(true);
});

test('page-evidence schema rejects a malformed refusal entry', () => {
  const missingReason = { ...VALID_EVIDENCE, refusals: [{ ...VALID_REFUSAL, reason: undefined }] };
  expect(validateEvidence(missingReason)).toBe(false);
  const badReason = { ...VALID_EVIDENCE, refusals: [{ ...VALID_REFUSAL, reason: 'typo_reason' }] };
  expect(validateEvidence(badReason)).toBe(false);
  const extra = { ...VALID_EVIDENCE, refusals: [{ ...VALID_REFUSAL, extra_field: 1 }] };
  expect(validateEvidence(extra)).toBe(false);
});

test('page-evidence schema gates disclaimer_sentences on disclaimer_body_sha256', () => {
  const missingHash = { ...VALID_EVIDENCE } as Record<string, unknown>;
  delete missingHash.disclaimer_body_sha256;
  expect(validateEvidence(missingHash)).toBe(false);
  const twoSentences = {
    ...VALID_EVIDENCE,
    disclaimer_sentences: [...VALID_EVIDENCE.disclaimer_sentences, 'A second disclaimer sentence.']
  };
  // content-length-caps D2: marked sentences carry no count cap.
  expect(validateEvidence(twoSentences), JSON.stringify(validateEvidence.errors)).toBe(true);
  const badHash = { ...VALID_EVIDENCE, disclaimer_body_sha256: 'not-a-hash' };
  expect(validateEvidence(badHash)).toBe(false);
  const unmarked = { ...VALID_EVIDENCE } as Record<string, unknown>;
  delete unmarked.disclaimer_sentences;
  delete unmarked.disclaimer_body_sha256;
  expect(validateEvidence(unmarked), JSON.stringify(validateEvidence.errors)).toBe(true);
});

// topic-facts-writing D1/D5: the brief's optional topic_facts are the page's
// full research-leaf fact records (arch-discover-providers topic-facts.schema
// fact shape); topic_bindings join the repair brief a verify rebuild carries.
const VALID_TOPIC_FACT = {
  id: '0123456789abcdef',
  excerpt: 'Falls are the leading cause of injury for adults 65 and older.',
  source_url: 'https://www.cdc.gov/falls/',
  publisher: 'Centers for Disease Control and Prevention',
  observed_at: '2026-10-23T00:00:00Z',
  capture_sha256: HASH
};
const VALID_TOPIC_BINDING = { fact_id: '0123456789abcdef', passage: 'falls are the leading cause of injury for adults 65 and older' };

test('page-brief schema accepts optional topic_facts and topic_bindings', () => {
  const withFacts = { ...VALID_BRIEF, topic_facts: [VALID_TOPIC_FACT] };
  expect(validateBrief(withFacts), JSON.stringify(validateBrief.errors)).toBe(true);
  const repairBrief = { ...VALID_BRIEF, topic_facts: [VALID_TOPIC_FACT], topic_bindings: [VALID_TOPIC_BINDING] };
  expect(validateBrief(repairBrief), JSON.stringify(validateBrief.errors)).toBe(true);
  const withBindingsOnly = { ...VALID_BRIEF, topic_bindings: [VALID_TOPIC_BINDING] };
  expect(validateBrief(withBindingsOnly), JSON.stringify(validateBrief.errors)).toBe(true);
});

test('page-brief schema rejects malformed topic_facts and topic_bindings', () => {
  const missingId = { ...VALID_BRIEF, topic_facts: [{ excerpt: 'text', source_url: 'https://www.cdc.gov/falls/', publisher: 'Centers for Disease Control and Prevention', observed_at: '2026-10-23T00:00:00Z', capture_sha256: HASH }] };
  expect(validateBrief(missingId)).toBe(false);
  const extraKey = { ...VALID_BRIEF, topic_facts: [{ ...VALID_TOPIC_FACT, quote: 'x' }] };
  expect(validateBrief(extraKey)).toBe(false);
  const bindingMissingPassage = { ...VALID_BRIEF, topic_bindings: [{ fact_id: '0123456789abcdef' }] };
  expect(validateBrief(bindingMissingPassage)).toBe(false);
  const bindingExtra = { ...VALID_BRIEF, topic_bindings: [{ ...VALID_TOPIC_BINDING, note: 'x' }] };
  expect(validateBrief(bindingExtra)).toBe(false);
  const emptyPassage = { ...VALID_BRIEF, topic_bindings: [{ fact_id: '0123456789abcdef', passage: '' }] };
  expect(validateBrief(emptyPassage)).toBe(false);
});

// finding-remedy-records: repair briefs carry `remedies`, one {code, remedy}
// entry per distinct emitted item code. The field is optional so prep briefs
// stay untouched; entries are closed records.
test('page-brief schema accepts optional remedies and rejects malformed entries', () => {
  const withRemedies = {
    ...VALID_BRIEF,
    remedies: [
      { code: 'unknown_proper_noun', remedy: 'Rewrite the named paragraph to use only names in the allowlist.' },
      { code: 'link_target_missing', remedy: 'The injected link never landed; give the client link a host or record a refusal.' }
    ]
  };
  expect(validateBrief(withRemedies), JSON.stringify(validateBrief.errors)).toBe(true);
  const missingCode = { ...VALID_BRIEF, remedies: [{ remedy: 'x' }] };
  expect(validateBrief(missingCode)).toBe(false);
  const missingRemedy = { ...VALID_BRIEF, remedies: [{ code: 'body_h1' }] };
  expect(validateBrief(missingRemedy)).toBe(false);
  const extraKey = { ...VALID_BRIEF, remedies: [{ code: 'body_h1', remedy: 'x', note: 'y' }] };
  expect(validateBrief(extraKey)).toBe(false);
  const blankRemedy = { ...VALID_BRIEF, remedies: [{ code: 'body_h1', remedy: '' }] };
  expect(validateBrief(blankRemedy)).toBe(false);
});

test('page-evidence schema accepts optional topic_bindings and rejects malformed entries', () => {
  const withBindings = { ...VALID_EVIDENCE, topic_bindings: [VALID_TOPIC_BINDING] };
  expect(validateEvidence(withBindings), JSON.stringify(validateEvidence.errors)).toBe(true);
  const missingFactId = { ...VALID_EVIDENCE, topic_bindings: [{ passage: 'x' }] };
  expect(validateEvidence(missingFactId)).toBe(false);
  const extra = { ...VALID_EVIDENCE, topic_bindings: [{ ...VALID_TOPIC_BINDING, source_url: 'https://www.cdc.gov/falls/' }] };
  expect(validateEvidence(extra)).toBe(false);
});

test('weave-manifest schema accepts the contract manifest', () => {
  expect(validateManifest(VALID_MANIFEST), JSON.stringify(validateManifest.errors)).toBe(true);
});

test('weave-manifest schema rejects a non-session generation source and unknown link kinds', () => {
  const badSource = structuredClone(VALID_MANIFEST);
  badSource.pages[0].generation.source = 'replay';
  expect(validateManifest(badSource)).toBe(false);
  const badLink = structuredClone(VALID_MANIFEST);
  badLink.pages[0].links[0].kind = 'cross';
  expect(validateManifest(badLink)).toBe(false);
});
