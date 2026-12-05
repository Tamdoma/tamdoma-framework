# Final-shape check: merge-gate (slot C)

## 1. Failures as written

- **`merge_covers: [cheap]` omission:** `verify.ts` `verifyCommands` drops `checks.cheap` from merge scope when named in `merge_covers`. Omitting `cheap` ("or relies on `merge_covers`") means `cheap` never runs at merge. **Fix:** Run `framework:verify:cheap` explicitly as stage 1 (or clear `merge_covers: []`).
- **CPU cap breaks `run-verify-stages.ts` & `release-build.ts`:** `lanePlanFor` requires exact `bun run <script>` whose body starts with `bun run --parallel|sequential`; `dropScoreboardRefs` strips `test:stop-census` from `framework:verify:cheap`'s tokens. Wrapping `cheap`/`core` inline breaks both. **Fix:** Put `taskset` and default `TAMDOMA_VERIFY_JOBS` on outer entrypoints (`framework:verify*`, `framework:rerun`, `run-verify-stages.ts`), leaving `cheap`/`core` plain `bun run --parallel ...`.
- **Wrong lock check:** `land.ts` holds `~/.akrogon/.lock` only during brief claim/move steps, not during `verify`; `admission.ts` tracks live lands in `~/.akrogon/runs/*.yaml` (`land: true`, `state: 'live'`). **Fix:** Check active `akrogon-land-*.service` or `~/.akrogon/runs/*.yaml` for `repo: framework`.
- **Raw `bun test` vs custom runners & `framework:rerun`:** Many tests are custom scripts/Playwright, `hooks:selftest` needs its checkout guard + 4 ignores, and `rerun-named-failures.ts` only maps scripts under `framework:verify`. **Fix:** Select owning `package.json` verify scripts (including `hooks:selftest`) or extend `rerun-named-failures.ts`.
- **L4 shadow week:** A second `merge_checks` entry runs in parallel (`verify.ts` `runOnce` `Promise.allSettled`), doubling load and gating land on shadow reds. **Fix:** Log the selector's dry-run choice inside `framework:verify` and compare against failures.

## 2. Switching rule vs akrogon

**Yes, all three still break** under one switching `merge_checks.verify` command:
- **`greenRun`:** A base that landed green in light mode matches `greenRun` during `taken8Trigger` (`verify.ts` `verify`), making `knownRed` skip base-compare and fail (`greenBase === undefined` is false) on non-selected tests.
- **`resolvedOnMain`:** Any later green light merge clears open `main-red` units for skipped tests.
- **`decideSlow`:** Full fallbacks after 5+ light runs trip bogus `merge-slow` alerts.

**Fix without akrogon changes:** Use a **strictly fixed non-switching `merge_checks.verify`** (e.g. `cheap` + `hooks:selftest`, keeping all full/shared runs external), or explicitly accept these three quirks.

## 3. Missing for leaf writers

- File->script mapping for custom runners, full shared-wiring list (add `bun.lock`, `.claude/workflow/`, `biome.json`), and `framework:rerun` coverage.
- Timer unit owner/path, detached `origin/main` worktree + `bun install --frozen-lockfile`, backoff when land is live, and red-seed deduplication.
- Remote **branch** `refs/heads/verified-main` (not tag, for `release-branch.yml` `on: push: branches`), bootstrap SHA, fast-forward push, host push auth.

## 4. Verdict

**Agree with named changes:** apply the five fixes in (1), specify (3) in L1–L4 briefs, and explicitly choose fixed `merge_checks.verify` vs accepting the three quirks in (2).
