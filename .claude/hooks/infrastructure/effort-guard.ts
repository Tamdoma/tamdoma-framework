/**
 * EFFORT DISPATCH GUARD - pure rules
 *
 * Pure decision logic for the effort-dispatch guard. All inputs arrive as
 * values; file and env reads live in effort-settings.ts and the hook
 * callers.
 */

export const EFFORT_ORDER = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
export const HOST_VERSION_FLOOR = '2.1.280';

export type GuardReason =
  | 'effort-override-mismatch'
  | 'effort-cap-below-pin'
  | 'model-not-available'
  | 'slot-worker-pin-mismatch'
  | 'effort-pin-missing'
  | 'host-version-below-floor'
  | 'host-version-unreadable';

export interface EffortPin {
  model: string;
  effort: string;
}

export interface EffortCap {
  source: string;
  level: string;
}

export interface AvailableModels {
  managed: string[] | null;
  user: string[] | null;
}

export interface EvaluateInput {
  pin: EffortPin | null;
  pinRequired: boolean;
  slotPin?: EffortPin | null;
  envOverride: string | null;
  caps: EffortCap[];
  availableModels: AvailableModels;
}

export type EvaluateResult = { allow: true } | { allow: false; reason: GuardReason; detail: string };

export interface EvidenceExpected {
  model: string;
  effort: string;
}

export interface EvidenceObserved {
  models: string[];
  efforts: string[];
  hookEffortLevel: string | null;
  hostVersions: string[];
  complete: boolean;
  assistantMessages: number;
}

export type EvidenceStatus = 'verified' | 'mismatch' | 'unverified' | 'no-model-request';

function effortRank(level: string): number {
  return (EFFORT_ORDER as readonly string[]).indexOf(level);
}

/**
 * Compare two dotted numeric versions as tuples. Returns negative, zero or
 * positive. Missing segments count as zero; non-numeric segments count as zero.
 */
export function compareVersions(a: string, b: string): number {
  const aParts = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const bParts = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const length = Math.max(aParts.length, bParts.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (aParts[i] ?? 0) - (bParts[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function modelFamily(modelId: string): string | null {
  const match = modelId.match(/^claude-(opus|sonnet|haiku)-/);
  return match ? match[1] : null;
}

function modelPermitted(pin: EffortPin, list: string[]): boolean {
  const family = modelFamily(pin.model);
  return list.some((entry) => entry === pin.model || (family !== null && entry === family));
}

function block(reason: GuardReason, detail: string): EvaluateResult {
  return { allow: false, reason, detail };
}

export function evaluateDispatch(input: EvaluateInput): EvaluateResult {
  const { pin } = input;
  if (pin === null) {
    return input.pinRequired
      ? block('effort-pin-missing', 'skill frontmatter has no model/effort pin')
      : { allow: true };
  }

  if (input.slotPin && (input.slotPin.model !== pin.model || input.slotPin.effort !== pin.effort)) {
    return block(
      'slot-worker-pin-mismatch',
      `worker pin ${pin.model}/${pin.effort} differs from slot pin ${input.slotPin.model}/${input.slotPin.effort}`,
    );
  }

  if (input.envOverride !== null && input.envOverride !== pin.effort) {
    return block(
      'effort-override-mismatch',
      `CLAUDE_CODE_EFFORT_LEVEL=${input.envOverride} differs from pinned effort ${pin.effort}`,
    );
  }

  const pinRank = effortRank(pin.effort);
  const readableCaps = input.caps.filter((cap) => effortRank(cap.level) >= 0);
  const lowestCap = readableCaps.reduce<EffortCap | null>(
    (lowest, cap) => (lowest === null || effortRank(cap.level) < effortRank(lowest.level) ? cap : lowest),
    null,
  );
  if (lowestCap !== null && effortRank(lowestCap.level) < pinRank) {
    return block(
      'effort-cap-below-pin',
      `${lowestCap.source} caps effort at ${lowestCap.level}, below pinned effort ${pin.effort}`,
    );
  }

  const effectiveModels = input.availableModels.managed ?? input.availableModels.user;
  if (effectiveModels !== null && !modelPermitted(pin, effectiveModels)) {
    return block('model-not-available', `pinned model ${pin.model} is not in the effective availableModels list`);
  }

  return { allow: true };
}

/**
 * Check the running host version against the required floor. An unreadable
 * stamp blocks, as does a version below the floor. The floor parameter
 * exists only so a unit test can lower it by one patch for a deliberate
 * below-floor case; callers use the default HOST_VERSION_FLOOR.
 */
export function evaluateHostVersion(
  stamp: string | null,
  source: string,
  floor: string = HOST_VERSION_FLOOR,
): EvaluateResult {
  if (stamp === null) {
    return block('host-version-unreadable', 'running version could not be read from ' + source);
  }
  if (compareVersions(stamp, floor) < 0) {
    return block(
      'host-version-below-floor',
      'running version ' + stamp + ' is below the required host version floor ' + floor,
    );
  }
  return { allow: true };
}

/**
 * Classify collected evidence against the launch-time pin.
 * Incomplete evidence is unverified; a closed interval with zero assistant
 * entries is no-model-request; any disagreement on complete evidence is a
 * mismatch.
 */
export function classifyEvidence(expected: EvidenceExpected, observed: EvidenceObserved): EvidenceStatus {
  if (!observed.complete) return 'unverified';
  if (observed.assistantMessages === 0) return 'no-model-request';

  const modelsOk = observed.models.length === observed.assistantMessages
    && observed.models.every((model) => model === expected.model);
  const effortsOk = observed.efforts.length === observed.assistantMessages
    && observed.efforts.every((effort) => effort === expected.effort);
  const versionsOk = observed.hostVersions.length === observed.assistantMessages
    && observed.hostVersions.every((version) => compareVersions(version, HOST_VERSION_FLOOR) >= 0);
  const hookOk = observed.hookEffortLevel === null || observed.hookEffortLevel === expected.effort;

  return modelsOk && effortsOk && versionsOk && hookOk ? 'verified' : 'mismatch';
}
