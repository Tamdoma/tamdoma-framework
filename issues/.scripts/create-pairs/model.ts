export type Slot = 'a' | 'b';

export interface PairSlotConfig {
  runtime: 'claude' | 'pi';
  model?: string;
}

export interface PairSlots {
  a: PairSlotConfig;
  b: PairSlotConfig;
}

export interface TargetLocator {
  args: readonly string[];
  slug: string;
}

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
