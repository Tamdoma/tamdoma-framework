import * as path from 'node:path';
import type { IssuesQuality } from './lifecycle-model';
import type { YamlNode } from './run-status-protocol';
import { asMap, asStringArray, assertExactKeys } from './run-status-protocol';

export function parseQuality(value: YamlNode, field: string): IssuesQuality {
  const record = asMap(value, field);
  assertExactKeys(record, ['analyzed_scopes'], field);
  const analyzedScopes = asStringArray(record.analyzed_scopes, `${field}.analyzed_scopes`);
  if (analyzedScopes.length === 0) {
    throw new Error(`Expected ${field}.analyzed_scopes to contain at least one path`);
  }
  for (const scope of analyzedScopes) {
    const normalized = scope.replace(/\\/g, '/');
    if (path.isAbsolute(scope) || /^[A-Za-z]:\//.test(normalized) || normalized.split('/').includes('..')) {
      throw new Error(`Expected ${field}.analyzed_scopes to contain repository-relative non-escaping paths`);
    }
  }
  return { analyzed_scopes: analyzedScopes };
}
