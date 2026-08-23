import { readConfig } from '../lifecycle';
import {
  DRILL_CONFIDENCE_THRESHOLD,
  drillResultsForReport,
  refreshThermostat,
  resolveDrillConfig,
  reportWindow,
  type DrillThermostatState,
  type RollingOutcomeSummary
} from './thermostat';
import { reducePendingDrillResults } from './drill-reduction';
import { DRILL_RESULT_PROTOCOL, type DrillResultEvent } from './drill-model';

export type DrillGroupReport = RollingOutcomeSummary;

export interface DrillReport {
  protocol: typeof DRILL_RESULT_PROTOCOL;
  events: number;
  results: readonly DrillResultEvent[];
  measured: number;
  designedControls: number;
  catchRate: number;
  confidence: 'low' | 'measured';
  bySeat: Readonly<Record<string, DrillGroupReport>>;
  byRole: Readonly<Record<string, DrillGroupReport>>;
  byModel: Readonly<Record<string, DrillGroupReport>>;
  rolling: RollingOutcomeSummary;
  thermostat: DrillThermostatState;
}

export function reportDrills(controlRoot: string): DrillReport {
  reducePendingDrillResults(controlRoot);
  const events = drillResultsForReport(controlRoot);
  const thermostat = refreshThermostat(controlRoot, resolveDrillConfig(readConfig(controlRoot)));
  const rolling = reportWindow(events, thermostat.state.window);
  const measured = rolling.overall.total;
  const catches = rolling.overall.catches;
  return {
    protocol: DRILL_RESULT_PROTOCOL,
    events: events.length,
    results: events,
    measured,
    designedControls: events.filter((event) => event.class === 'designed-control').length,
    catchRate: measured === 0 ? 1 : catches / measured,
    confidence: measured < DRILL_CONFIDENCE_THRESHOLD ? 'low' : 'measured',
    bySeat: rolling.bySeat,
    byRole: rolling.byRole,
    byModel: rolling.byModel,
    rolling: rolling.overall,
    thermostat: thermostat.state
  };
}
