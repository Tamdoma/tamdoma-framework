# merge-gate, merged notes (A, B, C, D), 2026-12-05

Sources: merge-gate-A.md, -B.md, -C.md, -D.md.

## Facts (corrections to the fork's Findings)

- Since 2026-11-01: about 985-997 completed head merge runs, 433 red (44%); 33 base-compare runs in the Haiku 1,029 (B, C). Weeks 48-49: 25% red (B). Dec 1-5 median 670 s (C). 153 wall hours in five weeks (B, C).
- Failure names are stored: `failures[]` on 317 of 433 red runs (B), on every red setup-ok run since 2026-11-12 (C), 316 of 432 (D). The Haiku "cannot be counted" is wrong (B, C, D).
- What the full run catches beyond cheap: B: of 255 red episodes, 127 went green with the patch unchanged (flake or main moved), 106 after a leaf change; the failing test was outside every directory the leaf touched in 60 (upper bound), inside in 17. 43 of the 60 sit in `.claude/hooks/tests`. C: 117 real fixes; 12 verified cross-area breaks in 10 days (Nov 24-Dec 3), 8 from shared edits (`package.json`, hooks, workflow, `_shared`), 4 from local edits. D: one traced case, dev-build-astro section reader broken by a hooks fixture-only commit (Nov 24).
- Release: `.github/workflows/release-branch.yml` publishes on every push to main and runs no tests, so a red main ships to consumers (B, D).
- Batching: akrogon stacked leaves 2026-10-15 to 10-19 and deleted it (`6e7a33ff`); every attempt since is one holder (B, C, D). No framework setting can verify several landing leaves once before any is pushed (B, C, D).
- A wrapper inside `merge_checks` that switches between full and light is unsafe: akrogon reuses a green run by tree and command string, and the base-compare run executes the same command on main with an empty diff (B, C, D). C counters with fail-closed rules (full when `HEAD==AKROGON_BASE`, base unset, diff error or shared edits).
- CPU: Bun 1.4.5 `bun run --parallel` is unbounded (B, C, D); `cheap` starts about 26 entries, `core` 15 with inner `--parallel=3..8` (C); `TAMDOMA_VERIFY_JOBS` caps only top-level lanes and is stripped from the run environment unless inlined or in `pass_env` (C, D); `--max-concurrency` bounds tests inside one process only (B, C, D); `taskset -c` limits every descendant to the listed cores and needs no root or D-Bus (C, D).

## Q1 positions

- Keep the full run at merge now (O4), re-ask when the suite is shorter and flakes drop (B, D). D adds the agreed shadow selector trial as the evidence step.
- Hardened O1 now: cheap + affected areas, full whenever shared files change or the base is missing, plus a nightly full run on main (C). Leaning O1 with full once per batch window (A).
- O3 rejected (A, B, C, D).

## Q2 positions

- No framework-only per-batch verify before push (A, B, C, D).
- B's O2r: merge runs a fixed lighter command (cheap plus the hooks lanes, 43 of the 60 catches); the full suite runs on main once per batch; the release workflow publishes only a ref a green full run marks. Conditions: the operator accepts red main between releases; no-fix red episodes drop first (127 of 255 make a batch red unreadable) (B). C's nightly via a host `systemd --user` timer calling `akrogon verify` on `origin/main` (C).
- Queue-drain skipping and every-N counters rejected: earlier leaves already pushed; blame lands on the wrong leaf (B, C, D).

## Q3 positions

- Cap: `TAMDOMA_VERIFY_JOBS` starting at 8, measured at 6, 8, 12 (B); `taskset` to half the cores computed from `nproc`, `TAMDOMA_VERIFY_JOBS=4`, inner `--parallel` lowered so lanes times workers stays at or under 16 (C); `taskset -c 0-7` trial on verify and its rerun (D); measured cap value (A).
- Agreed: the value is measured on the same host (wall time, peak load, result), and `verify-lane-split` measures its target under the cap (B, C).

## Open questions

- May main be red between full runs if releases move only on a green full run? (B, D, C)
- Who triages a red full run on main: seed, notice, revert? (A, C, D)
- What are the 127 no-fix red episodes made of (rank stored failure names)? (B)

## After rebuttals (A, 2026-12-05)

Rebuttals: merge-gate-rebuttal-B.md, -C.md, -D.md.

- Corrections: D's Nov 24 case was a stale expected hash in a cross-folder test, not broken production (D). "43 of 60" are failing tests located under hooks, not confirmed regressions a hooks lane would catch (D). `members` rows run 2026-10-10/11 to 10-19; `6640ab5f` (Oct 14) first dropped stacking (B, C). Seven scripts do pass `bun test --parallel=3..8` (B corrects B). The environment-stripping claim is C's alone (D). "Red main ships" reads "a test-red main can be published to the release branch" (D).
- A nightly or batch run through `akrogon verify` can reuse a green light receipt with the same tree and command and run nothing (`verify.ts` `greenRun`); the full run must be a plain `bun run framework:verify` on an exact main SHA (B, D). A switching wrapper also clears open main-red marks and fires slow alerts falsely (`resolvedOnMain`, `decideSlow`) (C).
- Q1 converged for now (B, C, D): keep the full run at merge while releases publish on every push to main. C prefers hardened O1 (cheap + affected + hooks selftest) only once releases are gated; B prefers a fixed light command (O2r); D waits for the shadow selector trial.
- Q2 converged: the only framework-only "once per batch" is a release gate: fixed light merge command, a host timer running `bun run framework:verify` on an exact `origin/main` SHA that advances a verified ref on green, and `.github/workflows/release-branch.yml` publishing from that ref. What breaks: main can be red between runs and branching leaves inherit it; the timer runs outside akrogon admission and can overlap a land; akrogon's main-red tracking cannot see timer failures; a red run needs an owner; flakes (127 of 255 no-fix red episodes) stall releases; it reopens wiring 3a per-merge release (B, C, D).
- Q3 converged: ship a cap now, ahead of the gate choice (B, C, D). Cap processes first (lanes times inner workers, variable inlined in the scripts so the run environment keeps it), plus a core limit (`taskset`) computed from `nproc`, applied to verify and its rerun; values measured on this host (B adopts C's rule; D: trial eight cores).
- Missing: merges per day after the smaller-leaf change (B); acceptable release delay and who resumes publication (D); acceptable main-red rate (C).
