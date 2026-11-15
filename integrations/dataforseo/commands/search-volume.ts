import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { requireTaskLocation, runPaidBatch } from '../shared';

// Task fields from docs.dataforseo.com/v3/keywords_data/google_ads/search_volume/live/ (2026-11-15).
// location_coordinate is left out on purpose: the docs return country-level data for coordinates.
const ALLOWED_FIELDS: ReadonlySet<string> = new Set([
  'keywords',
  'location_name',
  'location_code',
  'language_name',
  'language_code',
  'search_partners',
  'date_from',
  'date_to',
  'sort_by',
  'include_adult_keywords',
  'tag'
]);

const searchVolume: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> =>
  runPaidBatch(ctx, {
    command: 'search-volume',
    endpoint: 'keywords_data/google_ads/search_volume/live',
    allowedFields: ALLOWED_FIELDS,
    validateTask: requireTaskLocation
  });

export default searchVolume;
