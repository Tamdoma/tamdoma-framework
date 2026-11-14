import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { runPaidBatch } from '../shared';

// Task fields from docs.dataforseo.com/v3/serp/google/organic/live/advanced/ (2026-11-15).
const ALLOWED_FIELDS: ReadonlySet<string> = new Set([
  'keyword',
  'location_code',
  'location_name',
  'location_coordinate',
  'language_code',
  'language_name',
  'depth',
  'resolve_goto_urls',
  'device',
  'os',
  'load_async_ai_overview',
  'tag',
  'max_crawl_pages',
  'search_param',
  'remove_from_url',
  'people_also_ask_click_depth',
  'group_organic_results',
  'calculate_rectangles',
  'browser_screen_width',
  'browser_screen_height',
  'browser_screen_resolution_ratio',
  'url',
  'se_domain',
  'target'
]);

const serp: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> =>
  runPaidBatch(ctx, {
    command: 'serp',
    endpoint: 'serp/google/organic/live/advanced',
    allowedFields: ALLOWED_FIELDS
  });

export default serp;
