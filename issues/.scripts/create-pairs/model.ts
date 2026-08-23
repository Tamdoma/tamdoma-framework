import type { ModelEffort } from '../lifecycle';

export type Slot = 'a' | 'b';

// The staffing a pane launches on, already resolved from `orchestrator.model_roles` and the
// runtime's launch-flag grammar. It is absent only where the runtime has no bindings at all, which
// is the one configuration that leaves the runtime's own default standing.
export interface PairSlotLaunch {
  model: string;
  effort: ModelEffort;
  modelFlag: string;
  effortFlag: string;
}

export interface PairSlotConfig {
  runtime: 'claude' | 'pi';
  launch?: PairSlotLaunch;
}

export interface PairSlots {
  a: PairSlotConfig;
  b: PairSlotConfig;
}

export type TargetLocator =
  | { kind: 'lifecycle'; args: readonly string[]; slug: string }
  | { kind: 'seed-only'; args: readonly ['issue', string]; slug: string; seedPath: string };

export interface PairRequest {
  controlRoot: string;
  workspaceId: string;
  launcherPath: string;
  lifecyclePath: string;
  bunPath: string;
  slots: PairSlots;
  targets: readonly TargetLocator[];
}

export interface CreatedPair {
  slug: string;
  tabId: string;
  leftPaneId: string;
  rightPaneId: string;
}

export type PairResult =
  { slug: string; outcome: 'created'; pair: CreatedPair } | { slug: string; outcome: 'failed'; error: string };

export interface SnapshotTab {
  tabId: string;
  workspaceId: string;
  label: string;
}

export interface SnapshotPane {
  paneId: string;
  tabId: string;
  workspaceId: string;
  cwd: string;
}

export interface SnapshotAgent extends SnapshotPane {
  runtime: string;
  status: string;
  name?: string;
}

export interface SnapshotLayoutPane {
  paneId: string;
  x: number;
  y: number;
}

export interface SnapshotLayout {
  tabId: string;
  workspaceId: string;
  panes: readonly SnapshotLayoutPane[];
}

export interface PairSnapshot {
  tabs: readonly SnapshotTab[];
  panes: readonly SnapshotPane[];
  agents: readonly SnapshotAgent[];
  layouts: readonly SnapshotLayout[];
}
