// home-display-complete gate: loads one site's 04-content/home-display.json
// through parseHomeDisplay and runs the shared field check on headline and
// each line. Prints one HOME_DISPLAY_INVALID line per failure; never writes.
// Usage: check-home-display.ts <network_config_path> <network_root> <site_id> <providers_path>

import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ArtifactLoadStop } from '../../_shared/libraries/artifact-contract';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import {
  HomeDisplayHalt,
  homeDisplayFieldErrors,
  loadDisplayCheckCtx,
  parseHomeDisplay,
} from './home-display';
import { loadProvidersDossier } from './content-weaver-contract';
import type { SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

interface HomeDisplayFailure {
  site: string;
  file: string;
  field: string;
  code: string;
  detail: string;
}

function formatFailure(failure: HomeDisplayFailure): string {
  return 'HOME_DISPLAY_INVALID: site=' + failure.site
    + ' file=' + failure.file
    + ' field=' + failure.field
    + ' code=' + failure.code
    + ' detail=' + failure.detail;
}

function checkSite(networkRoot: string, siteId: string, config: SatelliteNetworkConfig, providersPath: string): HomeDisplayFailure[] {
  const siteRoot = join(networkRoot, siteId);
  const sidecarRel = siteId + '/04-content/home-display.json';
  if ((config.sites ?? []).find((entry) => entry.site_id === siteId) === undefined) {
    return [{ site: siteId, file: sidecarRel, field: 'file', code: 'HOME_DISPLAY_INVALID', detail: 'site not in config sites[]' }];
  }
  const dossier = loadProvidersDossier(providersPath);
  let ctx: ReturnType<typeof loadDisplayCheckCtx>;
  try {
    ctx = loadDisplayCheckCtx(siteRoot, siteId, config, dossier);
  } catch (error) {
    if (!(error instanceof ArtifactLoadStop)) throw error;
    return [{ site: siteId, file: relative(networkRoot, error.file), field: error.field === '' ? 'file' : error.field, code: 'HOME_DISPLAY_INVALID', detail: error.message }];
  }
  const sidecarFile = join(networkRoot, sidecarRel);
  if (!existsSync(sidecarFile)) {
    return [{ site: siteId, file: sidecarRel, field: 'file', code: 'HOME_DISPLAY_INVALID', detail: 'missing ' + sidecarRel }];
  }
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(sidecarFile, 'utf8'));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return [{ site: siteId, file: sidecarRel, field: 'file', code: 'HOME_DISPLAY_INVALID', detail: 'malformed JSON: ' + error.message }];
  }
  let display: ReturnType<typeof parseHomeDisplay>;
  try {
    display = parseHomeDisplay(value, siteId);
  } catch (error) {
    if (!(error instanceof HomeDisplayHalt)) throw error;
    return [{ site: siteId, file: sidecarRel, field: 'file', code: 'HOME_DISPLAY_INVALID', detail: error.field + ': ' + error.detail }];
  }
  return [
    { name: 'headline', field: display.headline },
    ...display.lines.map((line, index) => ({ name: 'lines[' + index + ']', field: line })),
  ].flatMap((entry) =>
    homeDisplayFieldErrors(entry.field, ctx).map((failure) => ({
      site: siteId,
      file: sidecarRel,
      field: entry.name,
      code: failure.code,
      detail: failure.detail,
    }))
  );
}

export async function main(args: string[]): Promise<number> {
  if (args.length !== 4) {
    process.stderr.write('usage: check-home-display.ts <network_config_path> <network_root> <site_id> <providers_path>\n');
    return 2;
  }
  const configPath = resolveRepoPathField(args[0]);
  const networkRoot = resolveRepoPathField(args[1]);
  const siteId = args[2];
  const providersPath = resolveRepoPathField(args[3]);
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as SatelliteNetworkConfig;
  const failures = checkSite(networkRoot, siteId, config, providersPath);
  for (const failure of failures) process.stdout.write(formatFailure(failure) + '\n');
  return failures.length > 0 ? 1 : 0;
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
