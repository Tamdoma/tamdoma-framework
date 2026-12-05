# Rebuttal: lane-shape (slot C)

## 1. Misstatements in `lane-shape-merged.md`

- **`## Q1` stage boundary (`C: make the sequential stage a top-level stage ...`):** C posed top-level stage vs `--sequential` member of `:core` as an open question, not a pick. `run-verify-stages.ts` `lanePlanFor` runs only when `TAMDOMA_VERIFY_JOBS` is set, and a top-level stage runs *after* `:core` instead of overlapping fast parallel roots, adding wall time unless V3 expands one nested `--sequential` level inside `:core`.
- **`## Q1` wall-time criterion (`Criterion "lower wall time" stays ... (B P2, C, D)`):** Misstates B P2/D2 and risks an unpassable gate: `test:emdash-conversion` runs `--parallel=4` today, so serializing heavy emdash tests (`flaky 1a`) under V1 `CPUQuota=1600%` can raise wall time; record per-lane before/after instead of hard-gating lower total time.
- **`## Q1` light tests (`covers matches folder prefixes`):** `rerun-named-failures.ts` `covers` matches exact `./` file paths and folder prefixes in `package.json`; only runtime-computed lists hidden in wrapper scripts break it.
- **`## Q2` aggregate `hooks:selftest` (`four exclusions`):** `verify-collapse` replaces `verify-aliases.test.ts`, so those four exclusions change post-collapse.

## 2. Q2 pick change

**Yes — switch to B (no leaf owns the `hooks:selftest` split now):** splitting 27–40 pure files worth ~1% (~5s of 377s) of `hooks:selftest` time fails C's time-floor check, so keep `hooks:selftest` whole and revisit only if post-trim V3 per-file ledger data shows material savings.
