// The per-site topic ownership record (topic-stock-contract): which page
// records, QA topics and QA questions each config site may draw. One schema
// for the pool build's --ownership input and the frozen
// 00-network/pools/topic-ownership.json. Scripts check function only (B5):
// site ids, one row per site, ids exist, no id owned twice (QA topics also by
// emitted slug) and the binding to the config and the three stock files.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import { ArtifactLoadStop, loadJsonArtifact, parseWithSchema } from '../../../../skills/_shared/libraries/artifact-contract';
import { sha256 } from '../../../../hooks/infrastructure/hash-canonical';
import { slugify } from './pool-paths';

export const TOPIC_OWNERSHIP_FILENAME = 'topic-ownership.json';

export interface OwnedStock {
  record_ids: string[];
  qa_topics: string[];
  qa_question_slugs: string[];
}

export interface TopicOwnershipRow extends OwnedStock {
  site_id: string;
}

export interface OwnershipBinding {
  config_sha256: string;
  page_records_sha256: string;
  qa_topics_sha256: string;
  qa_questions_sha256: string;
}

export interface TopicOwnership {
  _schema_version: '1.0.0';
  binding: OwnershipBinding;
  sites: TopicOwnershipRow[];
}

export type OwnershipAxis = 'config' | 'page_records' | 'qa_topics' | 'qa_questions';

// What a record is bound against: the expected binding, the config site ids
// in config order and each stock list in pool order.
export interface OwnershipExpected {
  binding: OwnershipBinding;
  siteIds: string[];
  recordIds: string[];
  qaTopics: string[];
  questionSlugs: string[];
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
const schemaPath = fileURLToPath(new URL('../schemas/topic-ownership.schema.json', import.meta.url));
const validateOwnership = ajv.compile<TopicOwnership>(JSON.parse(readFileSync(schemaPath, 'utf8')) as Record<string, unknown>);

export function parseTopicOwnership(value: unknown, file: string): TopicOwnership {
  return parseWithSchema(value, file, 'TOPIC_OWNERSHIP', validateOwnership);
}

export function loadTopicOwnership(file: string): TopicOwnership {
  return loadJsonArtifact(file, 'TOPIC_OWNERSHIP', parseTopicOwnership);
}

const AXES: OwnershipAxis[] = ['config', 'page_records', 'qa_topics', 'qa_questions'];

// The first binding axis that disagrees, in the fixed order above.
export function ownershipStaleAxis(record: TopicOwnership, expected: OwnershipBinding): OwnershipAxis | null {
  return AXES.find((axis) => record.binding[`${axis}_sha256`] !== expected[`${axis}_sha256`]) ?? null;
}

const LISTS = ['record_ids', 'qa_topics', 'qa_question_slugs'] as const;

// Binds a parsed record: stale axis first (ids may not exist in other stock),
// then the B5 checks. Returns the record normalized to rows in config order
// and ids in pool order, so its bytes depend on membership only.
export function bindTopicOwnership(record: TopicOwnership, file: string, expected: OwnershipExpected): TopicOwnership {
  const axis = ownershipStaleAxis(record, expected.binding);
  if (axis !== null) {
    throw new ArtifactLoadStop('TOPIC_OWNERSHIP_STALE', file, `/binding/${axis}_sha256`, `bound to other ${axis} than the build stages`);
  }
  const invalid = (field: string, detail: string): never => {
    throw new ArtifactLoadStop('TOPIC_OWNERSHIP_INVALID', file, field, detail);
  };
  const stock: Record<(typeof LISTS)[number], Set<string>> = {
    record_ids: new Set(expected.recordIds),
    qa_topics: new Set(expected.qaTopics),
    qa_question_slugs: new Set(expected.questionSlugs)
  };
  const configSites = new Set(expected.siteIds);
  const rowSites = new Map<string, number>();
  const owners = new Map<string, string>();
  record.sites.forEach((row, index) => {
    if (!configSites.has(row.site_id)) invalid(`/sites/${index}`, `site ${row.site_id} is not a config site`);
    if (rowSites.has(row.site_id)) invalid(`/sites/${index}`, `site ${row.site_id} has two rows`);
    rowSites.set(row.site_id, index);
    for (const list of LISTS) {
      row[list].forEach((id, at) => {
        const field = `/sites/${index}/${list}/${at}`;
        if (!stock[list].has(id)) invalid(field, `site ${row.site_id} ${list} id ${id} is not in the stock`);
        const key = list === 'qa_topics' ? `qa_topic_slug/${slugify(id)}` : `${list}/${id}`;
        const owner = owners.get(key);
        if (owner !== undefined) invalid(field, `site ${row.site_id} ${list} id ${id} is already owned (${owner})`);
        owners.set(key, `site ${row.site_id} id ${id}`);
      });
    }
  });
  const missing = expected.siteIds.find((siteId) => !rowSites.has(siteId));
  if (missing !== undefined) invalid('/sites', `config site ${missing} has no row`);
  const order: Record<(typeof LISTS)[number], string[]> = {
    record_ids: expected.recordIds,
    qa_topics: expected.qaTopics,
    qa_question_slugs: expected.questionSlugs
  };
  return {
    _schema_version: '1.0.0',
    binding: record.binding,
    sites: expected.siteIds.map((siteId) => {
      const row = record.sites[rowSites.get(siteId) as number];
      const owned = (list: (typeof LISTS)[number]): string[] => order[list].filter((id) => row[list].includes(id));
      return { site_id: siteId, record_ids: owned('record_ids'), qa_topics: owned('qa_topics'), qa_question_slugs: owned('qa_question_slugs') };
    })
  };
}

// A not-live draw's refusal over the frozen record: the load stop's code,
// file and detail, plus the step that writes or refreshes the record.
export class TopicOwnershipStop extends Error {
  readonly code: string;
  readonly file: string;
  readonly detail: string;

  constructor(code: string, file: string, detail: string, remedy: string) {
    super(`HALT: ${code}: ${file}: ${detail}; ${remedy}`);
    this.name = 'TopicOwnershipStop';
    this.code = code;
    this.file = file;
    this.detail = detail;
  }
}

// The binding of the frozen stock: the config hash and the sha256 of the
// three stock files' bytes under poolsDir.
export function frozenStockBinding(configHash: string, poolsDir: string): OwnershipBinding {
  const fileHash = (name: string): string => sha256(readFileSync(join(poolsDir, name)));
  return {
    config_sha256: configHash,
    page_records_sha256: fileHash('page-records.json'),
    qa_topics_sha256: fileHash('qa-topics.json'),
    qa_questions_sha256: fileHash('qa-questions.json')
  };
}

// Reads poolsDir/topic-ownership.json and binds it; each load stop becomes a
// TopicOwnershipStop naming the remedy. A stale record's detail is its axis.
export function loadBoundOwnership(poolsDir: string, expected: OwnershipExpected, remedy: string): TopicOwnership {
  const file = join(poolsDir, TOPIC_OWNERSHIP_FILENAME);
  try {
    return bindTopicOwnership(loadTopicOwnership(file), file, expected);
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    const reason = error.message.slice(`${error.code}: file=${error.file} field=${error.field}: `.length);
    const detail = error.code === 'TOPIC_OWNERSHIP_STALE'
      ? error.field.slice('/binding/'.length, -'_sha256'.length)
      : error.field === '' ? reason : `${error.field}: ${reason}`;
    throw new TopicOwnershipStop(error.code, file, detail, remedy);
  }
}
