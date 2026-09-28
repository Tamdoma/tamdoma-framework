export type SiteState =
  | 'planned'
  | 'building'
  | 'built'
  | 'audited'
  | 'awaiting_approval'
  | 'approved'
  | 'domain_ready'
  | 'deploying'
  | 'live'
  | 'handed_off'
  | 'halted'
  | 'tearing_down'
  | 'archived'
  | 'aborted';

export const SITE_STATE_TRANSITIONS: Record<SiteState, readonly SiteState[]> = {
  planned: ['building', 'built', 'audited', 'domain_ready', 'halted'],
  building: ['built', 'halted'],
  built: ['audited', 'building', 'halted'],
  audited: ['awaiting_approval', 'domain_ready', 'building', 'halted'],
  awaiting_approval: ['approved', 'building', 'halted'],
  approved: ['domain_ready', 'building', 'halted'],
  domain_ready: ['deploying', 'building', 'halted'],
  deploying: ['live', 'domain_ready', 'building', 'halted'],
  live: ['deploying', 'handed_off', 'tearing_down', 'built', 'halted'],
  handed_off: ['tearing_down', 'halted'],
  halted: ['building', 'built', 'audited', 'domain_ready', 'live'],
  tearing_down: ['archived', 'aborted', 'halted'],
  archived: [],
  aborted: []
};

export function canTransitionSiteState(from: string, to: string): boolean {
  const edges = SITE_STATE_TRANSITIONS[from as SiteState];
  return edges !== undefined && edges.includes(to as SiteState);
}

export function canForceResetSiteState(state: string): boolean {
  return canTransitionSiteState(state, 'building');
}
