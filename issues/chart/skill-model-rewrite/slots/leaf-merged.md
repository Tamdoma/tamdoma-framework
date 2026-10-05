# Merged: K10 with K6 leaf shape, pilot and order

Sources: `leaf-A.md`, `leaf-B.md`, `leaf-C.md`. Main `852bf22ef`. Tags show which slots hold each point.

## 0. Correction to the request
The request's Carries said 3+3 runs for arch-create-ia only. That was wrong (B F4). Conservation-proof keeps 3+3 runs for the named high-risk set with scripted judges (write-content, write-batch, write-satellite-content, write-satellite-batch, dev-build-astro, test-audit-technical-seo with test-meta-tag-batch, and the other named Sonnet skills) plus arch-create-ia through the new IA checker. Five no-judge skills are audit-only. Fixed in `forks/leaf-shape.md`.

## 1. Facts

- N1 83-84 real skills in scope. 10 parents with 12 batch workers, same list in all three (A,B,C). The worker context is built from the parent's frontmatter, kit, libraries and selected subroutines, not the parent's SKILL.md body (`context-build.ts:157-164,215-237`) (B,C).
- N2 Sizes (C): 50 skills under 20K, 17 at 20-60K, 9 at 60-150K, 8 above 150K. Largest: dev-build-astro 656K, write-content 418K, test-audit-backlink-portfolio 333K.
- N3 Shared: about 1.0M in `_shared` and 16K in `_principles` (8 files). Most `_shared` files are used by one skill. `common-boilerplate.md` by 25-26 skills, `impeccable-design-contract` 381K by 3 (A,C).
- N4 Subcommand lock size (B,C). Route-named subroutine files are 304 files and about 1.41M characters, 27% of the corpus. B read the amendment as freezing their content. C read it as freezing path and name only. The amendment text says "stay byte for byte and in place", which reads as content. This decides how much is left to rewrite.
- N5 The prototype patch still applies at `852bf22ef` (C, `git apply --check`). It touches 14 of IA's 15 route-target files (B). It will stop applying after the K4 fixes.
- N6 Lane sentences exist in five skills: admin-satellite-decommission, its `-abort` and `-stage2`, admin-satellite-status, meta-create-skill (C).
- N7 akrogon merges by rebase and fast-forward, so one commit per row survives (C). Every test change at merge needs a `Test-Change:` trailer (C, `akrogon/skills/merge-issue/SKILL.md:37`). `max_active: 12` (C). The destination's blocking checks are `hooks:parity`, `contracts:verify`, `hooks:selftest`, not `framework:verify` (C).
- N8 No leaf may own a path under `issues/`. The register, scan rows and acceptance records need a home in the code tree (B F3, C M3).

## 2. Agreed

- G1 Tooling is several leaves in one issue, one per mechanism with its own proof rule, parallel unless a real need orders them (A,B,C).
- G2 The tooling set: render-ready fix, lane fix, checker harness (header hash, register check, reader snapshot, findings compare), IA checker, vacuous-test repairs, size fixture, design-create-components verifier, and a run harness with permission-safe launch, caps and source-revision argument (B,C, A missed the run harness). B splits the vacuous-test repairs into three leaves (mutation, emitter, slice).
- G3 The harness needs the render-ready export. Pilot gates: render-ready fix, harness, IA checker, run harness (A,B,C).
- G4 Pilot redone from scratch on the post-fix base. The old patch is evidence only (A,B,C).
- G5 Pilot accepted by script, no operator: harness green, audit at zero losses by a non-rewriter, 3+3 runs pass with no new failure type, sizes reported, accepted revision merged (A,B,C).
- G6 No rewrite leaf outside the pilot starts before the pilot is accepted (A,B,C).
- G7 A file is owned by exactly one leaf. Shared files with several users get their own leaves. File overlap is not a dependency (A,B,C).
- G8 Authoring files get an ordinary no-loss leaf. The taught-style leaf is blocked by pilot acceptance and K5, has its own proof (a fresh skill from the template is scanned), and blocks no rewrite leaf (A,B,C). C: it lands before the last wave so new skills are not written in the old style.
- G9 Rewrite done-criteria are observable results: checker exits 0 between named base and head, diff touches only owned markdown, zero-loss audit by a non-rewriter, sizes recorded. No test file names or counts (A,B,C).
- G10 First rewrite leaf starts after fork-context-size `context-acceptance` merges (A,B,C).

## 3. Disagreements for the operator

- D1 Subcommand lock (N4). (C) path, name and order only. (B) whole content frozen. Operator meant? This changes the size of the work by 27%.
- D2 Unit of a rewrite leaf. (A) one family (parent plus workers plus shared files only it uses), else one skill. (B) one skill directory, workers separate from parents, because the parent body is not injected and the interface is frozen. (C) units up to about 200K: families whole, small same-prefix skills grouped, big skills split by folder. Reason for 200K: the 175K pilot still left 4 losses after two audits.
- D3 Where K4 fixes and the register are built. (A,C) a prep leaf per unit (scan, fix commits, register) and a rewrite leaf blocked by it. The prep merge is the base commit, and "scan 2-3 ahead by another agent" becomes plain parallel work. (B) local fixes inside the skill leaf before its base. Only rows spanning several owners get a separate fix leaf.
- D4 Order after the pilot. (A) no order beyond real prerequisites. (B) a frontier with two rewrite lanes. (C) waves: pilot alone, then three different kinds (a family, a small-skill group, a `_shared` folder), then the rest up to 12 active, largest and most pinned last as risk order.
- D5 Pilot acceptance extra. (C) measure the auditor on the old patch: it reads it blind, its findings are scored against the 50 known losses, and a low score stops the rollout. Also record cost and every place a leaf had to guess, and fold them into the leaf template. (A,B) not addressed.
- D6 Handoff timing. (C) hand off the tooling issue now from its own small chart, since K5, K7 and K11 do not affect it. (B) finish K5, K7, K11 and the Fog first, then hand off everything. (A) not addressed.
- D7 Cost. Leaves: A about 190, B 120-126, C about 95. Tokens: A and C 40-80M, B 6-15M. Wall time: B 2-6 weeks with two lanes, C 1-2 weeks at 12 active. All say: re-estimate from the pilot.

## 4. Points raised by one slot

- B F1 Two bases: the lifecycle uses the branch base, rewrite proofs use the post-fix base.
- B D4 A shared-file rewrite re-checks every affected route. Consumers that are unfinished rebase.
- B D5 The taught-style leaf must cover the five templates meta-create-skill selects (`SKILL.md:36-42`) and its own skill-template, not only `_template`.
- C M2 The test command per skill is still Fog. It must close before handoff. The harness runs it.
- C M5 The run harness's permission-safe launch proof is still owed before handoff.
- A M1 Whether akrogon supports a different seat per phase inside one leaf. Unchecked.
