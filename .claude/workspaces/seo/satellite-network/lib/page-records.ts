// One record per planned page for the record-backed page kinds. The single
// value check lives here so pool build and any other consumer share it; the
// reserved set is byte-identical to the sitemap's list.
import { smellPoolValues, type BanFile } from '../../../../skills/_shared/scripts/pool-smell';

export interface PageRecord {
  record_id: string;
  subject: string;
  title: string;
  slug: string;
  group: string;
  page_kind: 'article' | 'topic_hub' | 'topn_list' | 'comparison';
  route_key: string;
}

export type PageRecordObservation = Omit<PageRecord, 'record_id'> & { source_url: string; observed_at: string };

export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  'home', 'index', 'admin', 'wp-admin', 'api', 'sitemap', 'robots', 'feed', 'rss'
]);

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export class PageRecordError extends Error {
  readonly code: string;
  readonly detail: string;

  constructor(detail: string) {
    super('INVALID_PAGE_RECORD: ' + detail);
    this.name = 'PageRecordError';
    this.code = 'INVALID_PAGE_RECORD';
    this.detail = detail;
  }
}

export function assertValidPageRecord(record: PageRecord, bans: BanFile): void {
  if (record.subject.trim().length === 0) throw new PageRecordError(record.record_id + ': subject is empty');
  if (record.title.trim().length === 0) throw new PageRecordError(record.record_id + ': title is empty');
  if (!SLUG_PATTERN.test(record.slug)) throw new PageRecordError(record.record_id + ': slug ' + record.slug + ' is outside ' + SLUG_PATTERN.source);
  if (RESERVED_SLUGS.has(record.slug)) throw new PageRecordError(record.record_id + ': slug ' + record.slug + ' is reserved');
  for (const reason of smellPoolValues([record.title], bans)) {
    throw new PageRecordError(record.record_id + ': title ' + reason);
  }
  for (const reason of smellPoolValues([record.slug], bans)) {
    throw new PageRecordError(record.record_id + ': slug ' + reason);
  }
}
