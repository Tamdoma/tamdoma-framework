export interface RouteVerdictsOptions {
  checker: string;
  projectPath: string;
  distRoot: string;
  dependsOn: string[];
  settings: unknown;
}

export interface RouteVerdicts<T> {
  key(htmlRel: string): string;
  reused(htmlRel: string): T | null | undefined;
  pass(htmlRel: string, data?: T): void;
  save(): void;
  counts(): { reused: number; passed: number };
}

export function openRouteVerdicts<T = null>(opts: RouteVerdictsOptions): RouteVerdicts<T>;
export function sharedOutputsHash(distRoot: string): string;
export function dependsOnHash(paths: string[]): string;
export function storePath(projectPath: string, checker: string): string;
