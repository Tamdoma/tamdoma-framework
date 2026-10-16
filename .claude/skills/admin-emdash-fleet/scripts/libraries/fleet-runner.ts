import type { ResolvedCloudflareAccount } from "../../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { emdashWranglerPin } from "../../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import { assertWranglerVersion, createWranglerRunner, type WranglerRunner } from "../../../dev-cf-workers-deploy/scripts/libraries/wrangler-runner";

// The fleet's only wrangler runner factory (stub recordings 2a). Every runner
// proves its project root's local wrangler matches the EmDash pin before the
// first wrangler call in that root: each runner instance memoizes one
// assertWranglerVersion promise that gates its first call, so the restored
// worktree's deployRunner checks the worktree root just like the repo root's
// runner checks the repo root. Read-only calls are gated the same way.
export const createFleetRunner = (account: ResolvedCloudflareAccount, dryRun: boolean, projectRoot: string): WranglerRunner => {
  const inner = createWranglerRunner(account, dryRun, projectRoot);
  let checked: Promise<void> | null = null;
  const check = (): Promise<void> => {
    checked ??= emdashWranglerPin().then((pin) => assertWranglerVersion(pin, projectRoot));
    return checked;
  };
  return {
    invocations: inner.invocations,
    json: <T>(...args: Parameters<WranglerRunner["json"]>) => check().then(() => inner.json<T>(...args)),
    text: (...args: Parameters<WranglerRunner["text"]>) => check().then(() => inner.text(...args)),
    secretPut: (...args: Parameters<WranglerRunner["secretPut"]>) => check().then(() => inner.secretPut(...args)),
    exportToFile: (...args: Parameters<WranglerRunner["exportToFile"]>) => check().then(() => inner.exportToFile(...args)),
  };
};
