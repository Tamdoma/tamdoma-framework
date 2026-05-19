import yaml from 'js-yaml';
import type { ValidationReport } from './types';

export function emitReport(report: ValidationReport, format: 'json' | 'yaml'): string {
  return format === 'yaml'
    ? yaml.dump(report, { lineWidth: 120 })
    : `${JSON.stringify(report, null, 2)}\n`;
}
