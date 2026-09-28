import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';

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
  banned_tokens: ['best-in-class', 'guaranteed'],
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
  expect(validateEvidence(twoSentences)).toBe(false);
  const badHash = { ...VALID_EVIDENCE, disclaimer_body_sha256: 'not-a-hash' };
  expect(validateEvidence(badHash)).toBe(false);
  const unmarked = { ...VALID_EVIDENCE } as Record<string, unknown>;
  delete unmarked.disclaimer_sentences;
  delete unmarked.disclaimer_body_sha256;
  expect(validateEvidence(unmarked), JSON.stringify(validateEvidence.errors)).toBe(true);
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
