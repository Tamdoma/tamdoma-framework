/**
 * Config Defaults Merger Pattern
 * @version 1.0.0
 *
 * Deep merges user config with defaults, handling nested objects.
 * Preserves type safety and handles arrays correctly.
 *
 * Usage:
 *   const config = mergeConfig(defaults, userConfig);
 */

type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/**
 * Check if value is a plain object (not array, null, etc.)
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.prototype.toString.call(value) === '[object Object]'
  );
}

/**
 * Deep merge user config into defaults
 * Arrays are replaced (not merged)
 * Objects are recursively merged
 *
 * @param defaults - Default configuration
 * @param overrides - User overrides (partial)
 * @returns Merged configuration
 */
export function mergeConfig<T extends Record<string, unknown>>(
  defaults: T,
  overrides?: DeepPartial<T>
): T {
  if (!overrides) return { ...defaults };

  const result = { ...defaults } as T;

  for (const key of Object.keys(overrides) as Array<keyof T>) {
    const defaultValue = defaults[key];
    const overrideValue = overrides[key as keyof DeepPartial<T>];

    if (overrideValue === undefined) continue;

    if (isPlainObject(defaultValue) && isPlainObject(overrideValue)) {
      // Recursively merge objects
      result[key] = mergeConfig(
        defaultValue as Record<string, unknown>,
        overrideValue as DeepPartial<Record<string, unknown>>
      ) as T[keyof T];
    } else {
      // Replace value (including arrays)
      result[key] = overrideValue as T[keyof T];
    }
  }

  return result;
}

/**
 * Validate config against required keys
 * @param config - Config to validate
 * @param requiredKeys - Keys that must be present
 * @returns Validation result
 */
export function validateConfig<T>(
  config: T,
  requiredKeys: Array<keyof T>
): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const key of requiredKeys) {
    if (config[key] === undefined || config[key] === null) {
      missing.push(String(key));
    }
  }

  return {
    valid: missing.length === 0,
    missing
  };
}
