# Merged notes: test-scope (verify-red-tests), 2026-11-20

Blind notes: the map returns map-A.md, map-B.md, map-D.md answered these two questions independently (C dropped). Tags cite only lines each slot wrote.

## Facts

- Neither test is red on main today: driver-failure-mode 5/5, internal-gate-function 21/21 (B F1 F2, D M1). No stored per-test failure exists; verify-runs.jsonl holds exit codes only (B F3, D M2).
- #747: `expectNoNewEntries` diffs whole-checkout `git status --porcelain --ignored` per case; B reproduced the failure by creating an unrelated file mid-case (B F1) (A,B,D).
- The suite entry `hooks:selftest` runs under `run-with-checkout-guard.ts`, whose `diffCheckouts` already catches tracked, untracked, ignored and .spec leaks at suite exit (B D1). Merge verify runs in its own verify worktree (D X5).
- The same per-case whole-checkout snapshot sits in `recorder-proof-isolation.test.ts` (verbatim copy) and `capture-failure-mode.test.ts` (D M6).
- #751: the drift lane fails on any byte change of the gate file; the replay lane never reads gate text (A,B,D). #734 (landed) checks recordings against what they were recorded with; `declared-surfaces.test.ts`, `csp-spine.test.ts`, `finished-site-review.test.ts`, `backlink-audit-spine.test.ts` compare against the recorded pin and report nothing (D F1). Bun prints an expect message only on failure (LESSONS 2026-10-30, D F1).

## Q1 #747: what the clean-tree check observes

- 1a remove the per-case checkout snapshots in the three files; keep every assertion on owned scratch, retained state, receipts, failure evidence, links and locks; rely on the suite checkout guard (B D1). Cost: a standalone run of one file loses the incidental checkout sweep (B).
- 1b read status of the private repo the driver ran in (A) or of the linked trees, moving the two effort-guard cases into the linked repo (D F2 O1). Cost: more setup; residual flake from concurrent edits under `.claude/` (D); repeats the suite check (B).
- 1c retry, serialize or filter known writers: keeps the false check (A,B,D reject).
- Scope: the class of three files (D F3); B and A named the seeded file; fixing one file moves the flake to its sibling (D).

## Q2 #751: what the drift lane does on a mismatch

- 2a warn and pass (lead agent, B D2): keeps a cheap visible signal of changed inputs. Cost: a passing-log warning nobody reads (D F1, A pitfall).
- 2b remove the live-hash comparison; keep gate-file existence and the `metaErrors` hash-format check; `gate_text_sha256` stays as captured-input identity; staleness derivable by `git diff <meta.source_revision> HEAD -- <meta.gate_file>` (D F1 O2, A 2b).
- 2c keep the red (A,B,D reject; signposts 5a).

## Pitfalls

- A quiet-tree pass proves nothing (D P1): the #747 done-criterion runs an unrelated writer during a case and the fixed file passes, while a planted leak still fails the suite guard (B L1, D L2).
- Never refresh a digest by hand (B D3); recordings are not hand-patched, so metas keep `gate_text_sha256` (D P4).
- An old green replay cannot prove a worker ran new gate prose (B D3): the leaf that changes gate prose owes its re-record under signposts 5a.

## Differences

- Q1: B 1a; D 1b; A 1b (private repo).
- Q2: B 2a; D 2b; A undecided between 2a and 2b.
