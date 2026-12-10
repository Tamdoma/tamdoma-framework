import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { requireTaskLocation, runPaidBatch } from '../shared';

// Task fields from docs.dataforseo.com/v3/serp/google/maps/live/advanced/ (2026-12-10).
const ALLOWED_FIELDS: ReadonlySet<string> = new Set([
  'keyword',
  'location_name',
  'location_code',
  'language_code',
  'language_name',
  'depth',
  'tag'
]);

const maps: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> =>
  runPaidBatch(ctx, {
    command: 'maps',
    endpoint: 'serp/google/maps/live/advanced',
    allowedFields: ALLOWED_FIELDS,
    validateTask: requireTaskLocation
  });

export default maps;
