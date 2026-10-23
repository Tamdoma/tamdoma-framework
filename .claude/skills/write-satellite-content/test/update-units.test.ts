import { expect, test } from 'bun:test';
import { buildUpdateBlock, ideaSlug, isValidChoiceFile, type ChoiceFile } from '../scripts/update-units';
import { sha256 } from '../scripts/content-weaver-contract';
import type { CycleIdea } from '../../../workspaces/seo/satellite-network/lib/update-cycle';

const HASH_A = sha256('body-one');
const HASH_B = sha256('body-two');

const IDEA = {
  cycle_id: 'cycle-1',
  idea_id: 'idea-1',
  candidate_urls: ['https://one.example/', 'https://two.example/'],
  replace_url: 'https://old.example/res'
};

const BODIES: Record<string, string> = {
  'page-one': 'body-one',
  'page-two': 'body-two'
};
const hashOf = (slug: string): string | null => BODIES[slug] ?? null;

const VALID_CHOICE: ChoiceFile = {
  cycle_id: 'cycle-1',
  idea_id: 'idea-1',
  candidate_urls: ['https://one.example/', 'https://two.example/'],
  judged_sources: [
    { slug: 'page-one', body_sha256: HASH_A },
    { slug: 'page-two', body_sha256: HASH_B }
  ],
  dilutor_url: 'https://two.example/',
  session_id: 'session-1',
  tool_use_id: 'toolu_1'
};

test('isValidChoiceFile accepts a valid choice', () => {
  expect(isValidChoiceFile(VALID_CHOICE, IDEA, hashOf)).toBe(true);
});

test('isValidChoiceFile accepts the null choice', () => {
  expect(isValidChoiceFile({ ...VALID_CHOICE, dilutor_url: null }, IDEA, hashOf)).toBe(true);
});

test('isValidChoiceFile rejects a cycle_id mismatch', () => {
  expect(isValidChoiceFile({ ...VALID_CHOICE, cycle_id: 'cycle-2' }, IDEA, hashOf)).toBe(false);
});

test('isValidChoiceFile rejects an idea_id mismatch', () => {
  expect(isValidChoiceFile({ ...VALID_CHOICE, idea_id: 'idea-2' }, IDEA, hashOf)).toBe(false);
});

test('isValidChoiceFile rejects candidate_urls that differ from the idea', () => {
  const reordered = { ...VALID_CHOICE, candidate_urls: ['https://two.example/', 'https://one.example/'] };
  expect(isValidChoiceFile(reordered, IDEA, hashOf)).toBe(false);
  const extra = { ...VALID_CHOICE, candidate_urls: [...IDEA.candidate_urls, 'https://three.example/'] };
  expect(isValidChoiceFile(extra, IDEA, hashOf)).toBe(false);
});

test('isValidChoiceFile rejects a dilutor_url outside the candidates', () => {
  expect(isValidChoiceFile({ ...VALID_CHOICE, dilutor_url: 'https://three.example/' }, IDEA, hashOf)).toBe(false);
});

test('isValidChoiceFile rejects a judged source whose hash differs from the current body', () => {
  const stale = {
    ...VALID_CHOICE,
    judged_sources: [
      { slug: 'page-one', body_sha256: 'c'.repeat(64) },
      { slug: 'page-two', body_sha256: HASH_B }
    ]
  };
  expect(isValidChoiceFile(stale, IDEA, hashOf)).toBe(false);
});

test('isValidChoiceFile rejects a judged source with no current body', () => {
  const missing = {
    ...VALID_CHOICE,
    judged_sources: [{ slug: 'page-gone', body_sha256: HASH_A }]
  };
  expect(isValidChoiceFile(missing, IDEA, hashOf)).toBe(false);
});

test('isValidChoiceFile rejects missing judged_sources and non-objects', () => {
  const { judged_sources, ...noSources } = VALID_CHOICE;
  expect(isValidChoiceFile(noSources, IDEA, hashOf)).toBe(false);
  expect(isValidChoiceFile(null, IDEA, hashOf)).toBe(false);
  expect(isValidChoiceFile('choice', IDEA, hashOf)).toBe(false);
});

test('ideaSlug resolves planned_slug then the authored slug, never the title', () => {
  const newArticle: CycleIdea = {
    idea: {
      kind: 'new_article',
      idea_id: 'idea-1',
      subject: 'tankless water heaters',
      title: 'Authored Title With Words',
      slug: 'authored-slug',
      page_kind: 'article',
      group: 'Pipes',
      rationale: 'new'
    },
    outcome: { status: 'pending' },
    planned_slug: null
  };
  expect(ideaSlug(newArticle)).toBe('authored-slug');
  expect(ideaSlug({ ...newArticle, planned_slug: 'planned-slug' })).toBe('planned-slug');
  const refresh: CycleIdea = {
    idea: { kind: 'refresh', idea_id: 'idea-2', slug: 'page-one', source_body_sha256: HASH_A, angle: 'seasonal', rationale: 'stale' },
    outcome: { status: 'pending' },
    planned_slug: null
  };
  expect(ideaSlug(refresh)).toBe('page-one');
});

test('buildUpdateBlock returns the cycle block with the bound hash', () => {
  const ideas: CycleIdea[] = [
    {
      idea: { kind: 'refresh', idea_id: 'idea-1', slug: 'page-one', source_body_sha256: HASH_A, angle: 'seasonal', rationale: 'stale' },
      outcome: { status: 'pending' },
      planned_slug: null
    }
  ];
  expect(buildUpdateBlock('cycle-1', ideas, HASH_A)).toEqual({
    cycle_id: 'cycle-1',
    ideas,
    bound_body_sha256: HASH_A
  });
  expect(buildUpdateBlock('cycle-1', ideas, null)).toEqual({
    cycle_id: 'cycle-1',
    ideas,
    bound_body_sha256: null
  });
});
