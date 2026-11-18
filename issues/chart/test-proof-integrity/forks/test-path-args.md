# Test path args (#669)

## Question

1. Where does the bare `bun test .claude/...` form still hide a skipped file?
   - 1a (recommended) Repair the existing coverage check in `verify-aliases.test.ts` so a hidden-directory bun-test arg without `./` is refused, naming script and arg; correct the live instruction lines under `.claude/`; leave recorded text as recorded.
   - 1b Close as fixed by Bun's exit 1. Cost: a mixed command still skips the hidden file with exit 0, and the coverage check counts it covered.

### Carries

Signposts 2a, 3a, 6a.

## Findings

- measured (A, 2026-11-18, Bun 1.4.4) · `bun test .claude/hooks/tests/secret-field-registry.test.ts` exits 1 with the `./` hint (A,B,C,D,E); `bun test .hidden/a.test.ts vis/v.test.ts` ran 1 file and exited 0 (A; D, E probes the same).
- better-than-training · `verify-aliases.test.ts` `normalizeTestArg` strips a leading `./`, then counts the arg covered when the file exists (E R7; A read it at 08e322db25) · the existing check judges the wrong evidence.
- better-than-training · 0 bare forms in `package.json`; 12 lines under `.claude/` (C,D); 7 in `issues/open/built-link-orphans/built-link-orphans/plan.md` (B,C), owned by that leaf.

## Taken

A's pick under full autopilot, not operator words: 1a. Decided by signpost 2a (repair a gate that is the only owner of a real property: every listed test file runs) and 6a (the mixed form reproduces at head).

Binding decisions: the coverage check in `verify-aliases.test.ts` refuses a bun-test arg under a dot-directory without `./`, naming script and arg; proof uses a fixture manifest for the broken case, since `package.json` has none today (D). Live instruction lines under `.claude/` with the bare form are corrected; recording text stays; `dev-cf-pages-deploy/kit/quickref.md` belongs to `client-skill-verify` (B); the `built-link-orphans` plan is that leaf's (recorded only).

Rejected: 1b close.

Correction 2026-11-18 (A under autopilot, leaf review): the criterion names `dev-cf-pages-deploy/kit/quickref.md` as exempt instead of adding a blocked-by (B, E). Recording means files in `recording/` folders and recording `meta.json` fields (D).

## Charting observations

- bun test with a bare dot-directory path in a mixed command skips it and exits 0 (leaf bun-test-path-args): command `bun test .hidden/a.test.ts vis/v.test.ts (scratch tree)`; identity door A local shell (t1xr); target scratch directory; version bun 1.4.4; date 2026-11-18; result 1 file ran, exit 0; alone, bun test .claude/x.test.ts exits 1 with the ./ hint; cleanup scratch tree deleted; limits Bun 1.4.4 only.
