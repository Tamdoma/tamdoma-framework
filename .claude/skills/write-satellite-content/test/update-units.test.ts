import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { buildUpdateBlock, ideaSlug, isValidChoiceFile, resolveDilutorEntry, type ChoiceFile } from '../scripts/update-units';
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
  // The same choice that validated before a withdrawal drain is rejected
  // against the persisted drained list.
  expect(isValidChoiceFile(VALID_CHOICE, { ...IDEA, candidate_urls: ['https://one.example/'] }, hashOf)).toBe(false);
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

// dilutor-page-groups: a choice for an idea carrying `slugs` is valid only
// when judged_sources membership equals the group (order-free) and each
// bound body is unchanged or swapped.
const GROUPED_IDEA = { ...IDEA, slugs: ['page-one', 'page-two'] };

test('grouped idea: judged_sources must equal the declared group', () => {
  expect(isValidChoiceFile(VALID_CHOICE, GROUPED_IDEA, hashOf)).toBe(true);
  const permuted = {
    ...VALID_CHOICE,
    judged_sources: [VALID_CHOICE.judged_sources[1], VALID_CHOICE.judged_sources[0]]
  };
  expect(isValidChoiceFile(permuted, GROUPED_IDEA, hashOf)).toBe(true);
  const missing = {
    ...VALID_CHOICE,
    judged_sources: [VALID_CHOICE.judged_sources[0]]
  };
  expect(isValidChoiceFile(missing, GROUPED_IDEA, hashOf)).toBe(false);
  const extra = {
    ...VALID_CHOICE,
    judged_sources: [...VALID_CHOICE.judged_sources, { slug: 'page-three', body_sha256: sha256('body-three') }]
  };
  expect(isValidChoiceFile(extra, GROUPED_IDEA, hashOf)).toBe(false);
});

test('grouped idea: a never-linked member counts toward applied once the rest swapped', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'update-units-'));
  try {
    const contentDir = path.join(root, '04-content');
    const choiceDir = path.join(contentDir, 'update-choices', 'cycle-1');
    fs.mkdirSync(choiceDir, { recursive: true });
    const swappedBody = 'intro.\n\nsee [New](https://two.example/) here.\n';
    const stillBody = 'intro.\n\nno outbound links.\n';
    fs.writeFileSync(
      path.join(choiceDir, 'idea-1.json'),
      JSON.stringify({
        cycle_id: 'cycle-1',
        idea_id: 'idea-1',
        candidate_urls: ['https://one.example/', 'https://two.example/'],
        judged_sources: [
          { slug: 'page-one', body_sha256: sha256('intro.\n\nsee [Old](https://old.example/res) here.\n') },
          { slug: 'page-two', body_sha256: sha256(stillBody) }
        ],
        dilutor_url: 'https://two.example/'
      })
    );
    const entry: CycleIdea = {
      idea: {
        kind: 'dilutor_refresh',
        idea_id: 'idea-1',
        replace_url: 'https://old.example/res',
        candidate_urls: ['https://one.example/', 'https://two.example/'],
        slugs: ['page-one', 'page-two']
      },
      outcome: { status: 'pending' },
      planned_slug: null
    };
    const bodies: Record<string, string> = { 'page-one': swappedBody, 'page-two': stillBody };
    const resolved = resolveDilutorEntry(contentDir, 'cycle-1', entry, (slug) => bodies[slug] ?? null);
    // page-two never linked the replaced URL: 'unchanged' satisfies it, and
    // the applied swap covers the whole group.
    expect(resolved.applied).toBe(true);
    expect(resolved.swap).not.toBeNull();
    expect(resolved.swap!.page_slugs).toEqual(['page-one', 'page-two']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a legacy choice with no judged sources never resolves applied', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'update-units-'));
  try {
    const choiceDir: string = path.join(root, 'update-choices', IDEA.cycle_id);
    fs.mkdirSync(choiceDir, { recursive: true });
    fs.writeFileSync(path.join(choiceDir, IDEA.idea_id + '.json'), JSON.stringify({
      ...VALID_CHOICE,
      judged_sources: []
    }));
    const entry: CycleIdea = {
      idea: { kind: 'dilutor_refresh', idea_id: IDEA.idea_id, replace_url: IDEA.replace_url, candidate_urls: IDEA.candidate_urls },
      outcome: { status: 'pending' },
      planned_slug: null
    };
    expect(resolveDilutorEntry(root, IDEA.cycle_id, entry, hashOf).applied).toBe(false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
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
