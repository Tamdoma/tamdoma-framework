import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { DataforseoInputError, requireTaskLocation, runPaidBatch } from '../shared';

const MAX_SEEDS = 20;

// Task fields from docs.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live/ (2026-11-15).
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

const keywordIdeas: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> =>
  runPaidBatch(ctx, {
    command: 'keyword-ideas',
    endpoint: 'keywords_data/google_ads/keywords_for_keywords/live',
    allowedFields: ALLOWED_FIELDS,
    validateTask: (task, index) => {
      if (!Array.isArray(task.keywords) || task.keywords.length < 1 || task.keywords.length > MAX_SEEDS) {
        throw new DataforseoInputError(`--input task ${index}: keywords must be a list of 1 to ${MAX_SEEDS} seeds`);
      }
      requireTaskLocation(task, index);
    }
  });

export default keywordIdeas;
