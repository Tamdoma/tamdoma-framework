// ownership-helpers.ts: explicit topic ownership for test networks
// (theme-owned-research-plan). A not-live network plans only from a bound
// pools/topic-ownership.json, so every test setup that plans one writes the
// record here, bound through the real binder (bindTopicOwnership) to the
// config and the frozen stock on disk. The default rows give each site its
// whole kind: every topical id goes to a config site whose type draws it,
// split by group in config order when several sites share the type.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { configHash } from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import {
  bindTopicOwnership,
  TOPIC_OWNERSHIP_FILENAME,
  type OwnershipBinding,
  type TopicOwnership,
  type TopicOwnershipRow
} from '../../../workspaces/seo/satellite-network/lib/topic-ownership';

interface StockRecord { record_id: string; page_kind: string; group: string }
interface StockQuestion { slug: string; group: string }
interface ConfigSites { sites: Array<{ site_id: string; site_type: string }> }

export interface FrozenStock {
  records: StockRecord[];
  topics: string[];
  questions: StockQuestion[];
}

const RECORD_KINDS: Record<string, string[]> = {
  info_or_blog: ['topic_hub', 'article'],
  review_or_comparison: ['topn_list', 'comparison']
};

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

export function readFrozenStock(net00: string): FrozenStock {
  const pools = join(net00, 'pools');
  return {
    records: readJson<{ records: StockRecord[] }>(join(pools, 'page-records.json')).records,
    topics: readJson<{ topics: string[] }>(join(pools, 'qa-topics.json')).topics,
    questions: readJson<{ questions: StockQuestion[] }>(join(pools, 'qa-questions.json')).questions
  };
}

// The binding a judgment over the frozen stock carries: the config hash and
// the sha256 of the three stock files as the pool build wrote them.
export function frozenBinding(configPath: string, net00: string): OwnershipBinding {
  const fileHash = (name: string): string => sha256(readFileSync(join(net00, 'pools', name)));
  return {
    config_sha256: configHash(readJson<unknown>(configPath)),
    page_records_sha256: fileHash('page-records.json'),
    qa_topics_sha256: fileHash('qa-topics.json'),
    qa_questions_sha256: fileHash('qa-questions.json')
  };
}

export function wholeKindRows(configPath: string, net00: string): TopicOwnershipRow[] {
  const config = readJson<ConfigSites>(configPath);
  const stock = readFrozenStock(net00);
  const rows = new Map<string, TopicOwnershipRow>(config.sites.map((site) => [site.site_id, { site_id: site.site_id, record_ids: [], qa_topics: [], qa_question_slugs: [] }]));
  const sitesOf = (siteType: string): string[] => config.sites.filter((site) => site.site_type === siteType).map((site) => site.site_id);
  for (const [siteType, kinds] of Object.entries(RECORD_KINDS)) {
    const owners = sitesOf(siteType);
    if (owners.length === 0) continue;
    const groups = [...new Set(stock.records.filter((entry) => entry.page_kind === kinds[0]).map((entry) => entry.group))];
    stock.records.filter((entry) => kinds.includes(entry.page_kind)).forEach((entry) => {
      const at = groups.indexOf(entry.group);
      (rows.get(owners[(at < 0 ? 0 : at) % owners.length]) as TopicOwnershipRow).record_ids.push(entry.record_id);
    });
  }
  const qaOwners = sitesOf('local_qa');
  if (qaOwners.length > 0) {
    stock.topics.forEach((topic, at) => {
      const row = rows.get(qaOwners[at % qaOwners.length]) as TopicOwnershipRow;
      row.qa_topics.push(topic);
      row.qa_question_slugs.push(...stock.questions.filter((entry) => entry.group === topic).map((entry) => entry.slug));
    });
  }
  return [...rows.values()];
}

// Binds rows to the frozen stock through the real binder and writes the
// normalized record where network-plan and --check read it.
export function writeBoundOwnership(configPath: string, net00: string, rows: TopicOwnershipRow[] = wholeKindRows(configPath, net00)): TopicOwnership {
  const config = readJson<ConfigSites>(configPath);
  const stock = readFrozenStock(net00);
  const path = join(net00, 'pools', TOPIC_OWNERSHIP_FILENAME);
  const bound = bindTopicOwnership({ _schema_version: '1.0.0', binding: frozenBinding(configPath, net00), sites: rows }, path, {
    binding: frozenBinding(configPath, net00),
    siteIds: config.sites.map((site) => site.site_id),
    recordIds: stock.records.map((entry) => entry.record_id),
    qaTopics: stock.topics,
    questionSlugs: stock.questions.map((entry) => entry.slug)
  });
  writeFileSync(path, stableJsonForHash(bound as never), 'utf8');
  return bound;
}

// Writes rows as given (any order, any binding) with no binder, for the
// refusal and reorder cases that must reach the reader unnormalized.
export function writeRawOwnership(net00: string, record: unknown): string {
  const path = join(net00, 'pools', TOPIC_OWNERSHIP_FILENAME);
  writeFileSync(path, JSON.stringify(record, null, 2) + '\n', 'utf8');
  return path;
}
