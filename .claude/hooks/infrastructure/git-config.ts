/**
 * GIT AUTOMATION CONFIG LOADER
 *
 * Reads .spec/orchestrator/git-config.yaml and returns typed config with defaults.
 * If file missing or enabled: false, all automation is no-op.
 */

import * as fs from 'fs';
import * as yaml from 'js-yaml';
import { rootSpecPath } from './paths';

export interface GitAutomationConfig {
  enabled: boolean;
}

export interface GitConfigFile {
  git_automation: GitAutomationConfig;
}

/** Shape of the YAML file before validation — field values are untrusted. */
interface RawGitConfigFile {
  git_automation?: { enabled?: unknown };
}

const DEFAULTS: Readonly<GitAutomationConfig> = {
  enabled: true
};

let cachedConfig: GitAutomationConfig | null = null;

/**
 * Load git automation config from YAML.
 * Returns defaults if file missing or malformed.
 * Returns config with enabled: false if explicitly disabled.
 */
export function loadGitConfig(): GitAutomationConfig {
  if (cachedConfig) return cachedConfig;

  const configPath = rootSpecPath('orchestrator', 'git-config.yaml');

  try {
    if (!fs.existsSync(configPath)) {
      cachedConfig = { ...DEFAULTS };
      return cachedConfig;
    }

    const content = fs.readFileSync(configPath, 'utf8');
    const parsed = yaml.load(content) as RawGitConfigFile | null;

    if (!parsed || typeof parsed !== 'object' || !parsed.git_automation) {
      cachedConfig = { ...DEFAULTS };
      return cachedConfig;
    }

    const ga = parsed.git_automation;
    cachedConfig = {
      enabled: typeof ga.enabled === 'boolean' ? ga.enabled : DEFAULTS.enabled
    };

    return cachedConfig;
  } catch {
    cachedConfig = { ...DEFAULTS };
    return cachedConfig;
  }
}

/**
 * Invalidate cached config (for testing or after config changes).
 */
export function invalidateGitConfigCache(): void {
  cachedConfig = null;
}
