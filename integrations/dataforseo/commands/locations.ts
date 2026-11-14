import fsp from 'node:fs/promises';
import path from 'node:path';
import type { IntegrationCommand, IntegrationCommandResult } from '../../_internal/types';
import { DataforseoInputError, dataforseoFetch, requireOutDir } from '../shared';

const locations: IntegrationCommand = async (ctx): Promise<IntegrationCommandResult> => {
  const country = ctx.args.country;
  if (typeof country !== 'string' || country.trim() === '') {
    throw new DataforseoInputError('Missing required --country <country>');
  }
  const outDir = requireOutDir(ctx);
  const endpoint = `serp/google/locations/${encodeURIComponent(country.trim())}`;
  const { status, body } = await dataforseoFetch(ctx, 'GET', endpoint);
  if (status !== 200) {
    throw new DataforseoInputError(`locations request failed: HTTP ${status}`);
  }
  let cost = 0;
  try {
    const parsed = JSON.parse(body) as { cost?: number };
    if (typeof parsed.cost === 'number') cost = parsed.cost;
  } catch {
    // keep the raw body anyway; the file is the deliverable
  }
  const fileName = `locations-${country.trim()}.json`;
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
    cost
  };
};

export default locations;
