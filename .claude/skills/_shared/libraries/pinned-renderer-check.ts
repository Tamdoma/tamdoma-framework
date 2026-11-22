import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import {
  PACKAGE_MIN_RENDERER,
  RenderNetworkHalt,
  resolveRendererVersion,
  runFrozenPrepare,
  versionDirFor,
  versionLt,
} from '../../dev-render-satellite/scripts/render-sites';
import { BuildRecordHalt } from './build-record';
import { stagePersonasFor } from './frozen-bundle-inputs';
import { SitePackageViolation } from './site-design';

// The pinned-renderer input (renderer-package-cutover): 00-network/
// renderer-upgrade.json declares the to_version + site_ids the gate's version
// resolution honors. An absent file means no pin; a present but malformed
// file throws RENDERER_UPGRADE_INVALID.
export const readRendererUpgrade = (upgradeFilePath: string): { to_version: string; site_ids: string[] } | undefined => {
  if (!existsSync(upgradeFilePath)) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(upgradeFilePath, 'utf8'));
  } catch (error) {
    throw new RenderNetworkHalt(
      'RENDERER_UPGRADE_INVALID',
      null,
      upgradeFilePath + ': ' + (error instanceof Error ? error.message : String(error)),
    );
  }
  const shape = parsed as { to_version?: unknown; site_ids?: unknown };
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)
    || typeof shape.to_version !== 'string'
    || !Array.isArray(shape.site_ids)
    || shape.site_ids.some((entry) => typeof entry !== 'string')) {
    throw new RenderNetworkHalt(
      'RENDERER_UPGRADE_INVALID',
      null,
      upgradeFilePath + ': expected {to_version: string, site_ids: string[]}',
    );
  }
  return { to_version: shape.to_version, site_ids: shape.site_ids };
};

// pinned-package-check: after the live rules, resolve the site's renderer
// like the build does (00-network/renderer-upgrade.json, then the site's
// build record, then RENDERER_VERSION) and run that version's frozen bundle
// in prepare mode on a byte copy of the site root. Bundle refusals and
// resolution failures print 'rule: detail' violations; the real site root
// is never written.
interface ResolvedPin {
  version: string;
  source: string;
}

const pinLabel = (pin: { version?: string; source?: string }): string =>
  ' (renderer ' + (pin.version ?? 'unresolved') + ' via ' + (pin.source ?? 'unresolved') + ')';

// One mapper for every failure the pinned pass can raise: the error's own
// halt code leads, the flattened message carries the detail, and the
// resolved version plus its deciding source close the line so a pin
// refusal always names what decided it.
const haltToViolation = (error: unknown, pin: { version?: string; source?: string }): SitePackageViolation => {
  const code = (error as { code?: unknown }).code;
  const rule = typeof code === 'string' ? code : 'RENDER_CHECK_FAILED';
  const message = (error instanceof Error ? error.message : String(error)).replace(/\s*\n\s*/g, '; ');
  return new SitePackageViolation(rule, message + pinLabel(pin));
};

// skillDir is the dev-render-satellite skill directory whose renderers/
// holds the frozen versions; omitted, versionDirFor uses the live skill.
export const pinnedRendererViolations = async (siteRoot: string, skillDir?: string): Promise<SitePackageViolation[]> => {
  const upgradeFilePath = join(dirname(siteRoot), '00-network', 'renderer-upgrade.json');
  const buildRecordFile = join(siteRoot, '07-build', 'build-record.json');
  const siteId = basename(siteRoot);
  const pinViolations: SitePackageViolation[] = [];
  let resolved: ResolvedPin | null = null;
  let upgrade: { to_version: string; site_ids: string[] } | undefined;
  try {
    upgrade = readRendererUpgrade(upgradeFilePath);
    const listed = upgrade?.site_ids.includes(siteId) === true;
    resolved = {
      version: await resolveRendererVersion({ siteRoot, siteId, upgrade }),
      source: listed ? upgradeFilePath : existsSync(buildRecordFile) ? buildRecordFile : 'RENDERER_VERSION',
    };
  } catch (error) {
    pinViolations.push(
      haltToViolation(error, {
        version: upgrade?.site_ids.includes(siteId) === true ? upgrade.to_version : undefined,
        source: error instanceof BuildRecordHalt ? buildRecordFile : existsSync(upgradeFilePath) ? upgradeFilePath : 'RENDERER_VERSION',
      }),
    );
  }
  if (resolved !== null && versionLt(resolved.version, PACKAGE_MIN_RENDERER)) {
    pinViolations.push(
      new SitePackageViolation(
        'SITE_PACKAGE_VERSION_UNSUPPORTED',
        'site ' + siteId + ' resolved renderer ' + resolved.version + ' below ' + PACKAGE_MIN_RENDERER + pinLabel(resolved),
      ),
    );
    resolved = null;
  }
  if (resolved !== null) {
    const scratch = mkdtempSync(join(tmpdir(), 'check-site-design-prepare-'));
    try {
      const version = versionDirFor(resolved.version, siteId, skillDir);
      const copy = join(scratch, siteId);
      mkdirSync(copy, { recursive: true });
      for (const entry of readdirSync(siteRoot, { withFileTypes: true })) {
        if (entry.name === '06-images' || entry.name === '07-build') continue;
        cpSync(join(siteRoot, entry.name), join(copy, entry.name), { recursive: true });
      }
      stagePersonasFor(version.dir, [copy]);
      await runFrozenPrepare(version, siteId, copy);
    } catch (error) {
      pinViolations.push(haltToViolation(error, resolved));
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
  return pinViolations;
};
