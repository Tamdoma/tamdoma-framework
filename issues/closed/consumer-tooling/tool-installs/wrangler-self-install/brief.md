# Brief: wrangler-self-install

## What

The pages deploy installs its own pinned wrangler tool folder (`.claude/tools/pages-wrangler`) at the moment it needs it, instead of halting with an install command for the operator to type:

1. `assertWranglerVersion` in `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts`: when the probe status is not `ok` and the tool folder holds a `package.json`, it prints one line naming the folder and the pinned version, removes `<root>/node_modules`, runs `bun install --frozen-lockfile --cwd <root>` with `process.execPath` as the Bun binary, removes `node_modules` again if the install fails with the process environment, and probes again. A second non-ok probe halts `WRANGLER_NOT_INSTALLED` (missing) or `WRANGLER_VERSION_MISMATCH` (failed or wrong version), carrying the install output and probe stderr through `redact`, the expected and reported version, and the install command for a manual offline retry.
2. When the tool folder holds no `package.json`, no install runs and the halt names the missing `package.json` instead of the install command.
3. The installer is a parameter of `assertWranglerVersion` whose default is the real install. Callers are unchanged: both pages preflights keep calling it as today.

## Why

Tamdoma/tamdoma-framework#803 (deploy half): a consumer's walk reached network-deploy after the domain purchase, and every site halted `WRANGLER_NOT_INSTALLED` because nothing had installed the tool folder (fresh clone, or an updater run that stopped before its root-only install). The halt text already contains the whole fix and no decision, so the reader of the tool installs it.

## Done-criteria

1. A deploy preflight in a checkout whose tool folder has `package.json` and `bun.lock` but no `node_modules` installs wrangler 4.54.0 and passes, with no operator step. Proof: `admin-factory-update/test/project-wrangler.fixtures.ts` criterion 4a, rewritten: the first pages preflight on the updated consumer installs from the shipped manifest and lock and passes (own end-to-end test, run with `bun .claude/skills/admin-factory-update/test/run-fixtures.ts`). This is the one real registry install of the tool folder: the fixture's hand-run command step (criterion 4b) and the `deploy-core.test.ts` test "the named install command installs the real 4.54.0 pin from another directory" are deleted with this reason.
2. When the install fails or the second probe is still not `ok`, the run ends in one halt carrying the install output, the expected and the reported version, and the manual install command. A damaged install (`failed`) and a wrong version both reach the installer. Proof: own test through the installer parameter, red before the change.
3. A tool folder with no `package.json` makes no install call and halts naming the missing `package.json`. Proof: one direct call of `assertWranglerVersion` with a recording installer on the fixture tool folder shows zero installer calls; the existing preflight halt tests in `deploy-core.test.ts` keep only their updated message assertions.
4. A hash-identical network update still makes no wrangler call. Proof: the existing `redeploy-reconcile.test.ts` test "hash-identical update publishes the snapshot and closes without any wrangler call" passes unchanged.
