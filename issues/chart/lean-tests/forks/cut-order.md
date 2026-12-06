# Cut the slow tests first: stop proving and landing with tests that will be deleted

## Question

Operator, 2026-12-06, via watch t1xw, verbatim: "but why are we then still testing that which will be eliminated? What's the point of that?" The watch: the in-flight trims (hook-guard-trim-area, hook-lane-trim-area, satellite-chain-trim-area, n1-released-trim-area, verify-area-lanes, queued satellite-plan-trim-area and satellite-render-trim-area) still prove changes with, and land with, the build, boot and browser tests the cut-heavy leaves will delete. Those tests drive the slow proofs, the reds under load (n1-released and verify-area-lanes went red twice each) and the land waits. The order is backwards.

1. Order.
   - (a) The cut-heavy leaves go first. Their blockers on the trims are dropped, and in-flight trims skip any test cut-heavy deletes (no proof, no fix, no rerun of it).
   - (b) Retire or shrink the in-flight trims into the cut-heavy leaves.
   - (c) A's reading: first one small leaf, `heavy-out`, takes every build, boot and browser test file and runner out of the merge run at once, without deleting or editing any test: each such file goes into its lane's `--path-ignore-patterns` (or `verify-on-demand.txt`), and each such runner line becomes `true`. The list is made by a script from the latest land log plus a read of each file's calls (the cut-heavy nomination), and is committed. It lands within the hour, so every in-flight trim and every land stops paying for those tests at once. The trims then skip those files (no proof, no fix, no rerun). The cut-heavy leaves keep their order and delete the files later, with the fast replacements and plants, at no merge cost meanwhile.
2. Land reds from tests that will be deleted: can they be waived now?
   - (a) A's reading: after `heavy-out` lands they cannot occur. Until then, a red whose only failing titles are in heavy files is retried once by the watch and, if it is red again on the same titles, the leaf is landed with akrogon's `--known-red` for those titles (operator recovery), recorded in the leaf.
   - (b) No waiver; wait for `heavy-out`.

### Carries

- forks/scoped-verify.md Taken and corrections (cut-heavy leaves and their blocked-by). forks/seat-full-verify.md.
- issues/open/lean-tests/test-trim/: cut-heavy-*, the trim leaves above, verify-area-lanes (it rewrites package.json lane lines), verify-scoped-collapse.
- akrogon `verify --known-red` (merge-issue skill). Destination.
- Locks: contracts not edited after handoff (door notes, blocked-by and new leaves only).

## Findings

- B, C, D (slots/cut-order-B.md, -C.md, -D.md). `heavy-out` cannot leave every test file alone: `verify-aliases.test.ts` pins every dev-build-emdash file to `test:emdash-conversion` and refuses extra flags on that line, so its pin cases must change (B F1, C 1, D F3). Built on main now it collides with `verify-area-lanes`, which rewrites the same lines and is in merge (B F3, C 2, D F3). Built on `verify-area-lanes` it is small: drop the heavy chain token, list the files on demand, change the pin cases (B F2).
- Taking a whole file out also drops its fast cases until its cut leaf lands (B F6, C, D F4). D: keep any only-catcher of a P1-P11 row or risk area wired until its replacement exists.
- `--known-red` takes no titles. It passes only when the merge base is red on the same names, so a load flake on a green main cannot be waived, and land already runs that base check itself (B F4, C 3, D Q2).
- Not every red is a heavy test: `verify-area-lanes`' red was in `v2-close-order`, `site-nav-routes` and `fixture-weave-recorder-repair` (293 s), which the 10 s ceiling (K2) covers, not `heavy-out` (B F5, D F5).
- `satellite-plan-trim-area` and `satellite-render-trim-area` are unstarted, so they can run after the cuts instead of before (C, D).

## Taken

- Taken 2026-12-06 by A (semi-autopilot), carrying the operator's words above, after B, C, D.
  - Q1: (c) in B's form. `verify-area-lanes` lands first (it is in merge). Then one small leaf, `heavy-out`, blocked by it, takes every build, boot and browser test file and runner out of the merge run without deleting them: it lists them on `verify-on-demand.txt`, drops the heavy chain token from `framework:verify:core`, sets a dead script's own line to `true`, and changes the wiring test's pin cases (with a Test-Change trailer). The list comes from the cut-heavy nomination and is committed. A file that holds an only-catcher of a P1-P11 row or risk area (the lists in slots/scoped-verify-C.md and -D.md) stays wired until its cut leaf replaces it (D). The fast cases in other mixed files are out of the merge run until their cut leaf lands; that gap is accepted (B F6). The four cut-heavy leaves and `verify-scoped-collapse` are blocked by `heavy-out` (same lines). Running trims (`hook-guard-trim-area`, `hook-lane-trim-area`, `satellite-chain-trim-area`) do not judge, run, fix or rerun a file on the heavy-out list; they record it as left to its cut-heavy leaf (door note in each plan.md, the operator's words as authority). `satellite-plan-trim-area` and `satellite-render-trim-area` move after the cuts: they are blocked by `cut-heavy-hooks-shared` and `cut-heavy-satellite`, and those two no longer wait on them (C, D). Rejected: (a) collides on live test files (C); (b) throws away finished trim work (C, D); retiring `verify-area-lanes` (C) wastes a leaf that is landing.
  - Q2: (b). No waiver exists for a red on a green main. Land decides, as now. Reds from heavy tests stop once `heavy-out` lands, and the slow non-heavy reds go with K2.
- Correction 2026-12-06 by A (operator via watch t1xw: "stop something and make it go immediately."): `heavy-out` is no longer blocked by `verify-area-lanes`, so it starts now. It does every area outside emdash and satellite-network first. It takes the emdash and satellite-network heavy files out only after `verify-area-lanes` has landed, rebased onto it (B F3: both edit `test:emdash-conversion`, `test:satellite-network`, `framework:verify:core` and the wiring test's pin cases). It does not enter merge before `verify-area-lanes` has landed.
