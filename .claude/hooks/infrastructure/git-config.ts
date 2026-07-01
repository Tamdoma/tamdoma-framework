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
  commit_on_phase_complete: boolean;
  commit_on_task_complete: boolean;
  merge_on_blueprint_complete: boolean;
  merge_on_task_complete: boolean;
  delete_branch_after_merge: boolean;
  co_author: string;
}

export interface GitConfigFile {
  git_automation: GitAutomationConfig;
}

/** Shape of the YAML file before validation — field values are untrusted. */
interface RawGitConfigFile {
  git_automation?: Partial<Record<keyof GitAutomationConfig, unknown>>;
}

const DEFAULTS: Readonly<GitAutomationConfig> = {
  enabled: true,
  commit_on_phase_complete: true,
  commit_on_task_complete: true,
  merge_on_blueprint_complete: true,
  merge_on_task_complete: true,
  delete_branch_after_merge: true,
  co_author: 'Claude Opus 4.6 <noreply@anthropic.com>'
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
      enabled: typeof ga.enabled === 'boolean' ? ga.enabled : DEFAULTS.enabled,
      commit_on_phase_complete: typeof ga.commit_on_phase_complete === 'boolean' ? ga.commit_on_phase_complete : DEFAULTS.commit_on_phase_complete,
      commit_on_task_complete: typeof ga.commit_on_task_complete === 'boolean' ? ga.commit_on_task_complete : DEFAULTS.commit_on_task_complete,
      merge_on_blueprint_complete: typeof ga.merge_on_blueprint_complete === 'boolean' ? ga.merge_on_blueprint_complete : DEFAULTS.merge_on_blueprint_complete,
      merge_on_task_complete: typeof ga.merge_on_task_complete === 'boolean' ? ga.merge_on_task_complete : DEFAULTS.merge_on_task_complete,
      delete_branch_after_merge: typeof ga.delete_branch_after_merge === 'boolean' ? ga.delete_branch_after_merge : DEFAULTS.delete_branch_after_merge,
      co_author: typeof ga.co_author === 'string' ? ga.co_author : DEFAULTS.co_author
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
