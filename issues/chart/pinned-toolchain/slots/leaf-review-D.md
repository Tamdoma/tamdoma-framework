# Leaf review, chart pinned-toolchain, slot D
2026-11-12. Disagreements only. No Taken pick is reopened.
## updater-install

1. Criterion 4 and the binding "the next run installs because node_modules is absent" rest on a fact that is false. A failed frozen install leaves an empty `node_modules` directory behind. I stated this reason myself in the fork notes and it was wrong.
   - Evidence, primary, scratch run 2026-11-12, Bun 1.4.4: `bun install --frozen-lockfile` against an unreachable registry with an empty cache exited 1 ("ConnectionRefused downloading tarball") and `node_modules` existed, empty.
   - Effect: when the lock changed, the next run still installs, because `needsInstall` sees the staged `bun.lock` differ from HEAD. When the install ran only because `node_modules` was absent (same lock), the next run sees an existing empty `node_modules`, runs no install, and the update finishes with nothing installed. Criterion 4 is not reachable in that case as written.
   - Fix inside the owned surface: `runInstall` removes `node_modules` again when the install fails, before `failBoth`. Then "absent" is true and criterion 4 holds in both cases. The design sentence should name both mechanisms.
2. The design says "No live outside call". The fixtures that run the real root manifest through `runInstall` will now run `ffmpeg-static`'s install script, which downloads about 80 MB from GitHub when its cache is cold.
   - Evidence, primary, 2026-11-12: `~/.cache/ffmpeg-static-nodejs` exists on this machine, which is why my fresh installs took 0.5 s. Proof H1 (`transition-single.fixtures.ts`) installs the real manifest.
   - Ask: the design names this as a free outside read in the verify lane, or the plan keeps real-manifest installs out of standing tests. This is a plan question, but the sentence as written is not true.

## drop-bun-pin

3. Criterion 2 names a test file (`.claude/hooks/tests/bun-runtime-pin.test.ts`). The outcome is "the upstream stall repro still runs in `hooks:selftest` and passes on the running bun". The file path belongs in the design, where it already is.
4. Criterion 3 inherits finding 2: its update installs the real manifest with scripts on, so it needs GitHub for ffmpeg on a cold cache, not only the npm registry. The design says "the real npm registry (free, no identity)". Add the second host.

## project-wrangler

5. The halt-code homes in the design do not match the repo. `WRANGLER_VERSION_MISMATCH` is listed in `dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` and `dev-cf-pages-deploy/kit/quickref.md`. It is not in pages `SKILL.md` or `subroutines/validation/preflight.md`. `kit/quickref.md` is missing from the owned surfaces, so the new code could not be registered there.
   - Evidence, primary, `grep -n WRANGLER_VERSION_MISMATCH` over those four files, 2026-11-12.
6. `.claude/workflow/scripts/lib/satellite-live-wrangler.ts` is named under "Open for the plan" as a pages entry that spawns wrangler, but it is not in the owned surfaces. If the plan finds it must change, the leaf cannot touch it. Add it to the owned surfaces, or state that it only calls the pages runner (I saw no direct spawn in it, but read only its argument handling).
7. The interface `resolveWrangler(root)` has no environment input, while the two lanes differ today: pages `assertWranglerVersion` spawns with `env: { PATH }` only, and the workers one inherits the full environment. Criterion 5 asks for unchanged workers behavior. The design should say which environment the shared probe uses, or give it a parameter.
   - Evidence, primary, both `wrangler-runner.ts` files, `assertWranglerVersion`, read 2026-11-12.
