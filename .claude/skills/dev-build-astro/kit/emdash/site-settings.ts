/**
 * Kit site-settings loader (seo-surfaces S4 rule).
 * Copied into consumer projects at src/emdash/site-settings.ts.
 * Routes read each needed key with getSiteSetting(key), one call per key,
 * and tag the page with the literal "emdash:settings" — siteSettingsTag()
 * is not exported from the package. The batch readers are never called
 * here: getSiteSetting() reuses a primed batch, which can be stale.
 */

import { getSiteSetting, type SiteSettingKey, type SiteSettings } from "emdash";

export const EMDASH_SETTINGS_TAG = "emdash:settings";

export interface SiteSettingsHint {
  tags: [typeof EMDASH_SETTINGS_TAG];
}

export interface SiteSettingsResult<K extends SiteSettingKey> {
  values: Pick<SiteSettings, K>;
  cacheHint: SiteSettingsHint;
}

export async function loadSiteSettings<K extends SiteSettingKey>(
  keys: readonly K[],
): Promise<SiteSettingsResult<K>> {
  const values = await Promise.all(keys.map((key) => getSiteSetting(key)));
  return {
    values: Object.fromEntries(keys.map((key, index) => [key, values[index]])) as Pick<
      SiteSettings,
      K
    >,
    cacheHint: { tags: [EMDASH_SETTINGS_TAG] },
  };
}
