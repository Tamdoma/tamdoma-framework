import type { Alert, FleetHeartbeat, WatchState } from "../../scripts/libraries/contracts";
import { BACKUP_MAX_AGE_MINUTES, HEALTH_MAX_AGE_MINUTES } from "../../scripts/libraries/health-rules";

export type RunnerAlert = {
  inbox: string;
  kind: "backup" | "health";
  heartbeat_finished_at: string;
};

export type WatchPlan = {
  sends: Alert[];
  runnerAlerts: RunnerAlert[];
};

const MAX_AGE_MINUTES: Record<RunnerAlert["kind"], number> = {
  health: HEALTH_MAX_AGE_MINUTES,
  backup: BACKUP_MAX_AGE_MINUTES,
};

export const planWatch = (now: Date, heartbeats: FleetHeartbeat[], queued: Alert[], state: WatchState): WatchPlan => {
  const latestByKind = new Map<RunnerAlert["kind"], FleetHeartbeat>();
  for (const heartbeat of heartbeats) {
    const previous = latestByKind.get(heartbeat.kind);
    if (!previous || Date.parse(heartbeat.finished_at) > Date.parse(previous.finished_at)) {
      latestByKind.set(heartbeat.kind, heartbeat);
    }
  }
  const runnerAlerts: RunnerAlert[] = [];
  for (const [kind, heartbeat] of latestByKind) {
    const ageMinutes = (now.getTime() - Date.parse(heartbeat.finished_at)) / 60_000;
    if (ageMinutes <= MAX_AGE_MINUTES[kind]) continue;
    const inboxes = new Set(heartbeat.sites.map((site) => site.alert_inbox));
    for (const inbox of inboxes) {
      const alreadySent = state.runner_alerts.some(
        (entry) =>
          entry.inbox === inbox &&
          entry.kind === kind &&
          Date.parse(entry.sent_for_heartbeat_finished_at) >= Date.parse(heartbeat.finished_at),
      );
      if (!alreadySent) runnerAlerts.push({ inbox, kind, heartbeat_finished_at: heartbeat.finished_at });
    }
  }
  return { sends: [...queued], runnerAlerts };
};
