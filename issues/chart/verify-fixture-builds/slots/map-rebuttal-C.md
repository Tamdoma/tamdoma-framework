# Map rebuttal (slot C — disagreements, corrections & missing items only)

**Tiers:** `T1` direct code/command check · `T2` git/ledger/log data.

## Wrong, mis-attributed, or missing lines

- **K1 line 10 ("Cost share (one log): emdash 49%, hooks:selftest 40% of summed test seconds (B)") — wrong share:**
  - *Evidence `[T2]`:* Summing every `(pass|fail) ... [Nms|Ns]` line across all lanes in `issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-verify-1796503828136-2717368.log` gives **`6,798.6 s` total**: `test:emdash-conversion` is **`2,016.1 s` (`29.7%`)**, `hooks:selftest` is **`1,654.7 s` (`24.3%`)**, and the other **`46.0%` (`3,127.8 s`)** sits in `rest-c` (`10.5%`), `core-lane-a` (`9.0%`), `core-lane-b` (`7.3%`), `meta-content-coverage` (`4.3%`), `rest-a` (`4.2%`), `audit-satellite-network:unit` (`4.1%`), and `rest-d`/`rest-b`/other (`6.6%`). `49%/40%` drops nested-pipe lanes (`group | script | (pass)`), understating the other 46% of test time V3 skips.
  - *Fix:* Replace `49% / 40%` with `29.7% / 24.3%` and note the remaining `46.0%` across the other core/rest lanes.

- **K2 line 21 ("C: emdash skips on about 85% with per-library inputs") — overstated (self-correction):**
  - *Evidence `[T2]`:* Over the last 150 merged leaves (`issues/merge-attempts.jsonl`, `git diff --name-only built_on tested_top`, excluding `issues/`/`learnings/`) using emdash's 10 actual `_shared/libraries/*` (`atomic-write`, `browser-owner`, `cf-transport`, `csp`, `image-slot-coverage`, `page-map`, `render-paragraph-coverage`, `repo-paths`, `secret-env`, `tree-hash`): whole `package.json` + whole `_shared` skips **`78/150` (`52.0%`)**; per-library `_shared` + `bun.lock`/`bunfig`/`tsconfig`/`RVS` + `package.json` deps/emdash-script diff skips **`114/150` (`76.0%`)** (`121/150` = `80.7%` excluding non-dep `package.json` diffs). `85%` came from raw first-parent commits, not merged leaves.
  - *Fix:* Change C's number from `about 85%` to **`76%` (`114/150` merged leaves vs `52%` under whole `package.json` + whole `_shared`)**.

- **K4 line 30 ("D: a would-hit red before retry blocks promotion too") — blocks promotion mathematically:**
  - *Evidence `[T2]`:* In `issues/verify-runs.jsonl` since 12-01, **`43 of 78` (`55.1%`)** merge verifies triggered `rerun` (`slots/plan-final-shape.md` `## After the final check` #2). Requiring zero pre-retry flakes on would-hit lanes across 30+ runs blocks promotion even for a 100% complete input list (skipping unchanged lanes removes those flakes).
  - *Fix:* Gate promotion on post-rerun reds only; report pre-retry would-hit flakes separately and verify their titles match known flakes.

- **K6 lines 40–41 ("Base-compare remover: red deletes records (B) vs HEAD = AKROGON_BASE detection (C,D)" / "resolvedOnMain: with the red-deletes rule, a red key has no record (B)") — B's rule alone has two holes:**
  - *Evidence `[T1]`:* In `/home/ivan/Work/infra/akrogon/src/verify.ts:1341-1357`: (1) when a candidate edits lane `L` (`K_head != K_base`) and fails on a defect also present on `base`, deleting `K_head` leaves `K_base` intact, so the base compare still hits `K_base`, returns `exit 0`, fails `knownRedReceipt`, and blames the leaf (and deleting *all* keys of lane `L` on any candidate red wipes unrelated valid keys); (2) when `recorded = redRun(...)` already exists (`verify.ts:1342`), `verify.ts` skips head and jumps straight to base compare (`line 1354`), never running any head red-delete hook. Same hole breaks `resolvedOnMain` if `K_base` is never forced fresh.
  - *Fix:* Require **both** together: `HEAD === AKROGON_BASE` forces fresh execution on base compare, and a red first leg deletes that exact failing key (`K_base` on base compare, `K_head` on head).

- **V2 lines 47 & 49 ("The cost is not copy/install/convert: write-profile's 61 tests take 0.8 s each (B)... Shareable: tests in one file... via `beforeAll`") — confounded conclusion & misses cross-file `fill-local` + `createFixtureRoot`:**
  - *Evidence `[T1/T2]`:* `dev-build-emdash/test/write-profile.test.ts` (61 cases, `46.2 s`) only tests `write-profile.ts` and never runs `fill-local.ts`. In `dev-build-emdash/test/crawl-compare.test.ts:74-98` (`setupFilledProject()`), `helpers/content-fixture.ts:51-87`, and `helpers/offer-hub.ts:74-96`, fixture setup runs `copyFixture` → `write-profile.ts` (`bun install --backend=copyfile`) → `build-seed.ts` → **`fill-local.ts` (which boots `startLocalEmDash` `astro dev` just to seed `.wrangler/state`)** across **13 separate test files**. Limiting sharing to single-file `beforeAll` leaves all cross-file `fill-local` dev-boots and all 8 `emdash-kit` `createFixtureRoot` installs (`274.3 s + 52.9 s`) duplicated.
  - *Fix:* Note that `write-profile.test.ts` excludes `fill-local`'s `astro dev` boot; keep cross-file `$TMPDIR` pre-filled snapshots and `createFixtureRoot` install caching alongside intra-file `beforeAll` when measuring post-trim.

- **Missing — standalone (non-akrogon) runs:**
  - *Evidence `[T1]`:* Akrogon's `startRunGuard` (`akrogon/src/scope.ts:104-111`) deletes `$TMPDIR` only for akrogon runs, and dirty developer checkouts lack `AKROGON_RUN`. `map-merged.md` does not specify behavior outside akrogon.
  - *Fix:* Require V3 to write only when `AKROGON_RUN` is set and `git status --porcelain` is empty (off or read-only by default outside akrogon), and require V2 to clean its own per-process temp cache dir on exit when run standalone.

## Where slots differ (updates / misstatements only)

- **#2 (Base-compare remover):** Not an either/or — `HEAD === AKROGON_BASE` bypass is mandatory for soundness (`verify.ts:1341-1357`), paired with exact-key deletion on red.
- **#4 (Writer trust):** Misstates C as ignoring same-UID writes. `akrogon/src/run-check.ts:57-60,83-103` already runs candidate `bun test` as UID `ivan` with full write access to `$HOME` and `issues/verify-runs.jsonl` `[T1]`. Guard against **accidental** pollution (`run-verify-stages.ts` writes only when `AKROGON_RUN` is set, tree clean, first-leg `exit 0`, to a dedicated cache dir no test touches); do not stay log-only over a same-UID adversary model that akrogon itself does not enforce.
- **#5 (Enforced view probe):** Checked live: `/usr/sbin/bwrap` works (`bwrap --ro-bind / / true` exits `0` `[T1]`). Updated position: a one-off `bwrap` audit probe during the shadow window is fine to expose undeclared reads early (provided detached-worktree `.git` pointer and headless Chrome bindings stay trivial), while production verify stays manifest + static import guard + shadow/audit.
- **#7 (V2 leaf count):** Clarified: C agrees with **one V2 leaf** if post-trim measurement leaves a small combined scope (split into two only if both `createFixtureRoot` installs and `dev-build-emdash` pre-filled snapshots survive as sizable independent targets).
