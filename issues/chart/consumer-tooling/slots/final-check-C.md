# Slot C — Focused Final-Shape Check: `consumer-tooling`

Date: 2026-11-24 | Slot: C | HEAD: `cd021adb3d`

---

## `list-mode` (#799)

- **Item 1 `[changed: provenance, C yields]` — Tighten one clause ("unknown keys stay refused" misstates HEAD):**
  - *Evidence:* `integrations/seo-spider/shared.ts` (`parseRunProvenance`).
  - *Finding:* At HEAD, `parseRunProvenance` does **not** refuse unknown keys — it validates its 9 explicit fields (`requiredString`, `nullableString`, `export_tier`) and constructs a new object with only those keys, silently dropping extra keys. Writing "unknown keys stay refused" implies an existing check that is absent, and adding a strict unknown-key refusal would break forward compatibility if a newer run adds a provenance field.
  - *Fix:* State that `parseRunProvenance` validates the new optional list field explicitly (absent or `null` → `null`, non-empty string → string, other types throw) and returns only the known fields (as at HEAD). The rest of item 1 holds.
- **Operator step `[changed: B L3]` — Holds.**
  - *Evidence:* `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (exit-2 stop prints `plan.localEdits` before any write; `--overwrite` applies cleanly after inspection).

---

## `tool-install` (#803 deploy half)

- **Item 1 `[changed: install on failed too, B; C dissents]` — Standing dissent:** Reinstalling on `probe.status === 'failed'` turns persistent binary/OS/sandbox errors into a 179 MB wipe-and-redownload loop on every rerun (whereas wipe-on-failure in the installer already leaves failed installs as `missing`). With item 2's `package.json` guard in place, `deploy-core.test.ts`'s `wrangler-failed` test (`TAMDOMA_WRANGLER_ROOT` without `package.json`) does not break.
- **Item 2 `[new: C's guard]` — Holds.**
  - *Evidence:* `.claude/skills/dev-cf-pages-deploy/test/` grep for `package.json` confirms none of the existing `TAMDOMA_WRANGLER_ROOT` halt fixtures (`wrangler-missing`, `wrangler-wrong-version`, `wrangler-containing-version`, `wrangler-failed`) create a `package.json`. If `package.json` is present in a real checkout while `bun.lock` is missing, `bun install --frozen-lockfile --cwd <root>` fails fast without network.
- **Item 5 `[B; C dissents]` — Standing dissent:** Without a lock around `rmSync(node_modules)` + `bun install`, two hand-started concurrent deploys (or `shutdown-core` alongside a deploy) can delete `node_modules` out from under a live `wrangler` process.
- **Proof `[changed: B T4]` — Holds on deletion; tighten rationale wording:**
  - *Evidence:* `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (`preflight halts WRANGLER_NOT_INSTALLED naming the project-local path`, `preflight halts WRANGLER_VERSION_MISMATCH on a wrong local version`, `the named install command installs the real 4.54.0 pin from another directory`) and `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (`assertWranglerVersion`).
  - *Finding:* Deleting `deploy-core.test.ts`'s standalone real-install test holds under signpost 5a because rewritten `admin-factory-update/test/project-wrangler.fixtures.ts` C4 proves installing the real 4.54.0 pin from the shipped manifest and lock through the live preflight path. However, "its command no longer exists" slightly overstates `wrangler-runner.ts`: keeping the `bun install --frozen-lockfile --cwd <root>` hint in the halt text preserves those two existing `deploy-core.test.ts` halt assertions and still gives an operator the manual retry command when offline.

---

## `root-install` (#803 build half)

- **Item 1 `[new: B R2]` — Holds.**
  - *Evidence:* `.claude/settings.json` (`hooks.PreToolUse` `Write` and `Edit` → `.claude/hooks/index.ts`), `.claude/hooks/index.ts` (top-level `.catch()` already fails closed with `pretool-write-error`), and grep of `.claude/hooks/tests/` for `onFailure` (no test asserts `Write`/`Edit` omit `onFailure`). Adding `onFailure: "block"` closes the import-time crash gap before `.catch()` runs, matches signpost 4a (hard safety), and leaves `Bash` open for `bun install`.
- **Item 2 `[new]` — Holds.**
  - *Evidence:* `.claude/docs/commands.md` (`Update Commands` → `/admin-factory-update`) and `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (both `--check` and `"Already at <incoming>, nothing to do."` exit before `needsInstall`/`runInstall`).
