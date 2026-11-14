import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { runPaidBatch } from '../shared';

// Task fields from docs.dataforseo.com/v3/business_data/google/my_business_info/live/ (2026-11-15).
const ALLOWED_FIELDS: ReadonlySet<string> = new Set([
  'keyword',
  'location_name',
  'location_code',
  'location_coordinate',
  'language_name',
  'language_code',
  'tag'
]);

const businessInfo: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> =>
  runPaidBatch(ctx, {
    command: 'business-info',
    endpoint: 'business_data/google/my_business_info/live',
    allowedFields: ALLOWED_FIELDS
  });

export default businessInfo;
