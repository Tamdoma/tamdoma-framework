import type * as LifecycleModel from './lifecycle-model';
import type { YamlMap, YamlNode } from './run-status-protocol';
import { asBoolean, asMap, asPositiveInteger, assertExactKeys } from './run-status-protocol';

export function parseOptionalOrchestratorDrill(
  record: YamlMap,
  field: string
): Partial<LifecycleModel.IssuesOrchestrator> {
  return record.drill === undefined ? {} : { drill: parseOrchestratorDrill(record.drill, `${field}.drill`) };
}

export function parseOrchestratorDrill(value: YamlNode, field: string): LifecycleModel.IssuesOrchestratorDrill {
  const record = asMap(value, field);
  assertExactKeys(record, ['enabled', 'window', 'floor'], field);
  const floor = record.floor;
  if (floor !== undefined && (typeof floor !== 'number' || !Number.isFinite(floor) || floor < 0 || floor > 1)) {
    throw new Error(`Expected ${field}.floor to be a number between 0 and 1`);
  }
  return {
    ...(record.enabled === undefined ? {} : { enabled: asBoolean(record.enabled, `${field}.enabled`) }),
    ...(record.window === undefined ? {} : { window: asPositiveInteger(record.window, `${field}.window`) }),
    ...(floor === undefined ? {} : { floor })
  };
}
