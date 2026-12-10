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
import { evaluateTextStyleEvidence } from '../../test-audit-satellite-network/scripts/contrast-core';
import { BuildRecordHalt } from './build-record';
import { stagePersonasFor } from './frozen-bundle-inputs';
import { measuredStateFailures } from './measured-state-failures';
import {
  captureAnchor,
  closeBrowser,
  closeCaseBrowser,
  launchIsolatedBrowser,
  measureHeaderFit,
  measurePhoneHeader,
  measureStateContrast,
  openCaseBrowser,
} from './page-measure.mjs';
import { serveStatic } from './static-http.mjs';
import {
  firstHeadingId,
  HEADER_MEASURE_WIDTHS,
  rankedSitemapPages,
  type SitemapPage,
} from './satellite-site-capture';
import { SitePackageViolation, type ThemeMode } from './site-design';

// link-states-stay-readable D3: the first renderer without the
// .text-role-link:hover color rule; a literal so later bumps keep naming it.
export const STATE_CONTRAST_FIXED_RENDERER = '1.19.0';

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
// measureHeaderFit asks the prepared preview to be measured through the
// review's judge (header-fit-at-save); it runs last in the save check so it
// only ever runs on a package the other rules accepted.
export const pinnedRendererViolations = async (
  siteRoot: string,
  skillDir?: string,
  opts?: { measureHeaderFit?: boolean },
): Promise<SitePackageViolation[]> => {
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
      if (opts?.measureHeaderFit === true) {
        if (process.env.SATELLITE_REVIEW_CAPTURE_STUB === '1') {
          process.stderr.write('check-site-design: header fit, state contrast and anchor cover not measured (SATELLITE_REVIEW_CAPTURE_STUB=1)\n');
        } else {
          const sitemap = JSON.parse(readFileSync(join(copy, '03-ia', 'sitemap.json'), 'utf8')) as { pages?: SitemapPage[] };
          const home = (sitemap.pages ?? []).find((page) => page.url_path === '/')
            ?? (sitemap.pages ?? []).find((page) => page.page_kind === 'home');
          if (home === undefined) {
            throw new Error('sitemap ' + join(copy, '03-ia', 'sitemap.json') + ' carries no home page');
          }
          const slug = home.slug ?? home.url_path.replaceAll('/', '');
          const previewDir = join(copy, '06-images', 'preview');
          const server = await serveStatic(previewDir, null);
          try {
            const browser = await launchIsolatedBrowser();
            try {
              const caseBrowser = await openCaseBrowser(browser);
              try {
                const url = server.origin + '/' + slug + '.html';
                for (const width of HEADER_MEASURE_WIDTHS) {
                  const measured = width < 1024
                    ? await measurePhoneHeader(caseBrowser, url, width, 800, null)
                    : await measureHeaderFit(caseBrowser, url, width, 800, null);
                  for (const failure of measuredStateFailures('header', { ...measured }, width)) {
                    pinViolations.push(new SitePackageViolation('SITE_PACKAGE_HEADER_FIT', width + ': ' + failure));
                  }
                }
                // header-in-view D1-D4: the anchor cover measure runs in this
                // same measure block on the highest-ranked preview page
                // carrying an h2 id, at 390 and 1440 wide. No such page, or
                // an invisible target, reads not measured and never refuses.
                const ranked = await rankedSitemapPages(copy, sitemap.pages ?? []);
                let anchorPage: { slug: string; headingId: string } | null = null;
                for (const page of ranked) {
                  const pageSlug = page.slug ?? page.url_path.replaceAll('/', '');
                  const file = join(previewDir, pageSlug + '.html');
                  if (!existsSync(file)) continue;
                  const headingId = await firstHeadingId(file);
                  if (headingId !== null) {
                    anchorPage = { slug: pageSlug, headingId };
                    break;
                  }
                }
                if (anchorPage === null) {
                  process.stderr.write('check-site-design: anchor cover not measured (no preview page carries an h2 id)\n');
                } else {
                  const anchorUrl = server.origin + '/' + anchorPage.slug + '.html';
                  for (const width of [390, 1440] as const) {
                    const anchor = await captureAnchor(caseBrowser, anchorUrl, anchorPage.headingId, width, 800, null);
                    if (!anchor.target_visible) {
                      process.stderr.write('check-site-design: anchor cover not measured at ' + width + ' (target not visible)\n');
                    } else if (anchor.covered_by_pinned) {
                      pinViolations.push(new SitePackageViolation(
                        'SITE_PACKAGE_HEADER_FIT',
                        width + ': anchor target #' + anchorPage.headingId + ' on ' + anchorPage.slug + ' covered by pinned header',
                      ));
                    }
                  }
                }
                // link-states-stay-readable D10: hovered and focused text in
                // every emitted scheme refuses below WCAG AA; unresolved
                // backgrounds and untestable targets only print to stderr.
                const { theme_mode: themeMode } = JSON.parse(
                  readFileSync(join(copy, '05-design-system', 'site-design', 'manifest.json'), 'utf8'),
                ) as { theme_mode: ThemeMode };
                const schemes: Array<'light' | 'dark'> = themeMode === 'both' ? ['light', 'dark'] : [themeMode];
                const hoverRuleNote = versionLt(resolved.version, STATE_CONTRAST_FIXED_RENDERER)
                  ? '; renderer ' + resolved.version + ' applies the renderer .text-role-link:hover color rule, which renderer '
                    + STATE_CONTRAST_FIXED_RENDERER + ' removes'
                  : '';
                const refusals = new Set<string>();
                const unmeasured = new Set<string>();
                for (const scheme of schemes) {
                  const states = await measureStateContrast(caseBrowser, url, { widths: [...HEADER_MEASURE_WIDTHS], height: 800, scheme });
                  for (const entry of states.measured) {
                    for (const finding of evaluateTextStyleEvidence(entry.records)) {
                      const where = entry.width + ' ' + entry.scheme + ' ' + entry.state + ' ' + finding.selector;
                      if (finding.measuredRatio !== undefined) {
                        refusals.add(where + ': ratio ' + finding.measuredRatio.toFixed(2) + ' below ' + (finding.requiredRatio as number).toFixed(2)
                          + ' (' + finding.foreground + ' on ' + finding.background + ')' + (entry.state === 'hover' ? hoverRuleNote : ''));
                      } else if (finding.unresolvedReason !== undefined) {
                        unmeasured.add(where + ': ' + finding.unresolvedReason);
                      }
                    }
                  }
                  for (const entry of states.unmeasured) {
                    unmeasured.add(entry.width + ' ' + entry.scheme + ' ' + entry.state + ' ' + entry.selector + ': ' + entry.reason);
                  }
                }
                for (const detail of refusals) pinViolations.push(new SitePackageViolation('SITE_PACKAGE_STATE_CONTRAST', detail));
                for (const line of unmeasured) process.stderr.write('check-site-design: state contrast unmeasured: ' + line + '\n');
              } finally {
                await closeCaseBrowser(caseBrowser);
              }
            } finally {
              await closeBrowser(browser);
            }
          } finally {
            await server.close();
          }
        }
      }
    } catch (error) {
      pinViolations.push(haltToViolation(error, resolved));
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
  return pinViolations;
};
