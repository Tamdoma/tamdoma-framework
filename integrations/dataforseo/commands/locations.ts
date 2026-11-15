import fsp from 'node:fs/promises';
import path from 'node:path';
import Ajv, { type ValidateFunction } from 'ajv';
import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { DataforseoApiError, DataforseoInputError, dataforseoFetch, requireOutDir } from '../shared';

interface LocationsResponse {
  status_code: number;
  tasks: { status_code: number; result: object[] | null }[] | null;
}

const validateResponse: ValidateFunction<LocationsResponse> = new Ajv().compile<LocationsResponse>({
  type: 'object',
  required: ['status_code', 'tasks'],
  properties: {
    status_code: { type: 'integer' },
    tasks: {
      type: ['array', 'null'],
      items: {
        type: 'object',
        required: ['status_code', 'result'],
        properties: {
          status_code: { type: 'integer' },
          result: { type: ['array', 'null'], items: { type: 'object' } }
        }
      }
    }
  }
});

const LISTS: Record<string, { endpoint: string; filePrefix: string }> = {
  serp: { endpoint: 'serp/google/locations', filePrefix: 'locations' },
  ads: { endpoint: 'keywords_data/google_ads/locations', filePrefix: 'locations-ads' }
};

const locations: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> => {
  const country = ctx.args.country;
  if (typeof country !== 'string' || country.trim() === '') {
    throw new DataforseoInputError('Missing required --country <country>');
  }
  const outDir = requireOutDir(ctx);
  const listName = ctx.args.list ?? 'serp';
  const list = typeof listName === 'string' && Object.hasOwn(LISTS, listName) ? LISTS[listName] : undefined;
  if (list === undefined) {
    throw new DataforseoInputError(`--list must be one of ${Object.keys(LISTS).join('|')}: ${String(listName)}`);
  }
  const endpoint = `${list.endpoint}/${encodeURIComponent(country.trim())}`;
  const { url, status, body } = await dataforseoFetch(ctx, 'GET', endpoint);
  const failure = (message: string, taskStatus: number | null): DataforseoApiError => new DataforseoApiError({
    message: `locations request failed: ${message}`,
    url,
    requestBody: '',
    httpStatus: status,
    taskStatus,
    responseBody: body
  });
  if (status !== 200) {
    throw failure(`HTTP ${status}`, null);
  }
  let parsed: LocationsResponse;
  try {
    parsed = JSON.parse(body) as LocationsResponse;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw failure('invalid JSON', null);
  }
  if (!validateResponse(parsed)) {
    throw failure('invalid response envelope', null);
  }
  if (parsed.status_code !== 20000) {
    throw failure(`status ${parsed.status_code}`, parsed.status_code);
  }
  const task: NonNullable<LocationsResponse['tasks']>[number] | undefined = parsed.tasks?.[0];
  if (task?.status_code !== 20000 || task.result === null) {
    throw failure(`task status ${task?.status_code ?? 'missing location list'}`, task?.status_code ?? null);
  }
  const fileName = `${list.filePrefix}-${country.trim()}.json`;
  const filePath = path.join(outDir, fileName);
  try {
    await fsp.writeFile(filePath, body, { encoding: 'utf8', flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new DataforseoInputError(`locations answer file already exists: ${fileName}`);
    }
    throw error;
  }
  return {
    ok: true,
    action: 'locations',
    integration: ctx.integration,
    profile: ctx.profile,
    file: fileName,
    cost: 0
  };
};

export default locations;
