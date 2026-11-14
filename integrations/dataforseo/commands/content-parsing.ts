import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { runPaidBatch } from '../shared';

// Task fields from docs.dataforseo.com/v3/on_page/content_parsing/live/ (2026-11-15).
const ALLOWED_FIELDS: ReadonlySet<string> = new Set([
  'url',
  'custom_user_agent',
  'browser_preset',
  'browser_screen_width',
  'browser_screen_height',
  'browser_screen_scale_factor',
  'store_raw_html',
  'disable_cookie_popup',
  'accept_language',
  'enable_javascript',
  'enable_browser_rendering',
  'enable_xhr',
  'switch_pool',
  'ip_pool_for_scan',
  'markdown_view'
]);

const contentParsing: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> =>
  runPaidBatch(ctx, {
    command: 'content-parsing',
    endpoint: 'on_page/content_parsing/live',
    allowedFields: ALLOWED_FIELDS
  });

export default contentParsing;
