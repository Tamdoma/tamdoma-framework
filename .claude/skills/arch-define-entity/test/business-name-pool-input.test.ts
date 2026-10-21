import { expect, test } from 'bun:test';
import { businessNameCandidates, businessNameDrawn, type NamePool, type HandoffInputs } from '../scripts/generate-persona';

test('name traversal accepts parsed pool data without filesystem inputs', () => {
  const inputs: Pick<HandoffInputs, 'geography' | 'site_type'> = {
    geography: 'Austin',
    site_type: 'local_qa'
  };
  const pool: NamePool = {
    _schema_version: '1.0.0',
    brand_archetype: 'patient_teacher',
    stems: ['Metric Anchor'],
    descriptors: ['Patient'],
    topics: ['Lip Enhancement'],
    geo_suffixes: ['Austin'],
    type_suffixes: ['Studio'],
    publication_suffixes: ['Journal']
  };
  const data: { pool: NamePool; topics: string[] } = { pool, topics: pool.topics };
  const candidates: string[] = businessNameCandidates(inputs, data, 'parsed-pool');
  expect(candidates[0]).toBe(businessNameDrawn(inputs, data, 'parsed-pool'));
  expect(candidates.toSorted()).toEqual([
    'Austin Lip Enhancement Answers',
    'Metric Anchor Journal',
    'Patient Lip Enhancement Desk'
  ]);
});
