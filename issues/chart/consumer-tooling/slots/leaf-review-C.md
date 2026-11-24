# Slot C — Leaf Review: `consumer-tooling`

Date: 2026-11-24 | Slot: C | HEAD: `cd021adb3d`

---

## `seo-spider-list/list-crawl`

none

---

## `tool-installs/wrangler-self-install`

1. **Unconditional network-level `assertWranglerVersion` breaks an existing test outside `Owned surfaces` (categories 1 & 3):**
   - *Where:* `tool-installs/wrangler-self-install/brief.md` (`## What`, item 4) and `design.md` (`## Leaf architecture`, `Owned surfaces` and `Consumers of changed state`).
   - *Evidence:* `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (`test("hash-identical update publishes the snapshot and closes without any wrangler call", ...)` asserts `expect(await wranglerCalls(fixture, /.+/)).toHaveLength(0)`), and `.claude/skills/dev-cf-pages-deploy/SKILL.md` (network route description: *"a hash-identical update publishes the snapshot and closes the cycle entry without a wrangler call"*). Calling `assertWranglerVersion` unconditionally before the reconcile loop on every non-dry run spawns `wrangler --version` through the offline seam stub, recording `{ kind: "wrangler", detail: "--version" }` on a hash-identical update and failing `redeploy-reconcile.test.ts` — which is not listed in `Owned surfaces`.
   - *Smallest fix:* Either (a) add `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` to `Owned surfaces` and narrow that assertion to exclude `--version` (e.g. `/^(deploy|versions|deployments) /`), or (b) narrow `What 4` so `runNetworkDeploy` runs `assertWranglerVersion` once before the reconcile/deploy work only when the run has a pending holder or a site that will invoke wrangler (preserving zero wrangler calls on hash-identical snapshot-only updates, as `SKILL.md` states).

2. **Nonexistent doc file listed in `Owned surfaces` (category 3):**
   - *Where:* `tool-installs/wrangler-self-install/design.md` (`## Leaf architecture`, `Owned surfaces`).
   - *Evidence:* Inspected `.claude/skills/dev-cf-pages-deploy/SKILL.md`, `kit/quickref.md`, `subroutines/validation/preflight.md`, `subroutines/validation/pitch-preflight.md`, and grepped all non-test files under `.claude/skills/dev-cf-pages-deploy/` for `bun install`, `frozen-lockfile`, `pages-wrangler`, and `WRANGLER_NOT_INSTALLED`. No doc file in the pages skill names the manual install command — only `scripts/libraries/wrangler-runner.ts` (`assertWranglerVersion`) does (`preflight.md` says only *"pinned Wrangler version"*; `kit/quickref.md` lists only `- WRANGLER_NOT_INSTALLED`).
   - *Smallest fix:* Remove `"the pages skill's preflight doc text that names the manual install"` from `Owned surfaces` in `design.md`.

3. **Dangling criterion reference in `design.md` (category 3):**
   - *Where:* `tool-installs/wrangler-self-install/design.md` (`### Standing design`).
   - *Evidence:* `design.md` writes `"Two tests are deleted under signpost 5a (criterion 5)."`, while `brief.md` (`## Done-criteria`) has only 4 criteria (1–4) and places both deletions (`project-wrangler.fixtures.ts` criterion 4b and `deploy-core.test.ts` `"the named install command installs the real 4.54.0 pin from another directory"`) in criterion 1.
   - *Smallest fix:* Change `(criterion 5)` to `(criterion 1)` in `design.md` (`### Standing design`).

---

## `tool-installs/no-auto-install`

none

*(Verified cross-leaf independence and Done-criterion 2 on Bun 1.4.5 in a scratch folder under `/tmp`: (1) copying `package.json`, `bun.lock`, `bunfig.toml` with `[install] auto = "disable"`, `.claude/hooks`, and `.claude/skills/_shared` with no `node_modules` and running `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/index.ts"` exits 1 with `Cannot find package 'js-yaml'`; (2) `bun install --lockfile-only --frozen-lockfile --cwd <tool>` with `.claude/tools/pages-wrangler/{package.json,bun.lock}` exits 0 under that root `bunfig.toml`; and `admin-factory-update/test/project-wrangler.fixtures.ts` already installs root `node_modules` before running its `assertWranglerVersion` probe and before `skills:scan`/`lint`, so neither `tool-installs` leaf breaks the other.)*
