# Fork pages-wrangler, merged notes

A merged slots/pages-wrangler-{B,C,D}.md with A's own view, 2026-11-12.

## Q1. Where pages gets wrangler

- Root exact devDependency `wrangler`, reaching consumers through the updater's existing merge and lock, resolved as `<repo root>/node_modules/.bin/wrangler` (A,B,C,D). The root comes from the shared `repoRoot()` in `_shared/libraries/repo-paths`, so no handoff input changes (C). Path building, the existence check and the version probe become one small shared function taking a root and returning plain data, used by both lanes; each lane maps it to its own halt codes; runner bodies stay separate (B,C,D; A). `run-satellite-update-replay.ts` `stageLive` uses it with the consumer copy's root (B,C,D). `recording-capture.ts` keeps `--wrangler-bin` (B,C,D).
- Rejected: PATH plus a documented global install, #590 itself (A,B,C,D); `bunx wrangler@<v>`, second provisioning outside the lock (B,C,D); skill-local node_modules, no install path in consumers (C); copying the workers lines without sharing, three places that know how to find wrangler (B,C); merging the full runners, 89 of 105/162 lines differ by lane (D).
- Evidence: 4.54.0 installed with `--ignore-scripts` runs `--version` with an empty env and PATH=/usr/bin, and `wrangler deploy --dry-run` on an assets-only config exits 0; Bun blocked 3 postinstalls (esbuild, workerd, sharp) without harm; 179 MB, 0.6 s warm (D, C). Cloudflare: install locally per project (B,C).
- Cost: 179 MB in every consumer's node_modules, also for consumers that never deploy a network (D); pages tests fake wrangler on PATH and must move the fake to the fixture root's `node_modules/.bin` (C,D).
- Pitfalls: project-local wrangler still needs a supported node (A,B,C,D); the proof runs with a PATH holding node and no wrangler (C); workers lane in the blast radius, `test:cf-workers-deploy` must pass with identical messages (C); a consumer already declaring its own root wrangler hits the updater's refusal, probe the consumers' manifests before handoff (D).
- Not asked: full list of pages entry paths that assert before the first wrangler call (C).

## Q2. Version

- Keep 4.54.0 for pages; workers keeps 4.143.1 in each site's own project (A,B,C,D). Reason: nine recorded real replies are keyed to 4.54.0, no needs row covers a pages Cloudflare token, the two versions never share a node_modules (C corrected its map: workers `project_root: "."` appears only in git-helper tests). Cost: two versions to bump someday (C,D).
- Rejected: 4.143.1 now, needs a recapture and a token, Node >= 22 (B,C,D); floating range, trips `recording-pin-stale` (C); down to 4.54.0 for workers (B,C).
- Not asked: who bumps wrangler and on what trigger (C); who owns a later unification, deploy-lane (D).

## Q3. Record, check, missing binary

- `data/wrangler-version.txt` stays the record of the tested version; root `package.json` carries the same exact version so the install delivers it; the existing preflight assert runs the installed binary and compares with the file before any mutation (C,D; A). Reason: the recording tooling (`recording-replay.ts`, `cases.json` `pin_file`, `stageLive`, `PAGES_PIN`) keys on the file and fails `recording-pin-stale` on drift; a consumer's root `package.json` is a merged file (D).
- Root `package.json` as the one record, retire the text file, adapt the recording helpers once (B). Rejected by C,D: re-keys shared recording tooling and drags the workers pin files in.
- D adds one framework test running the real binary against the file; C prefers no new standing check (signposts 4a) and the leaf's own proof.
- Missing binary: `WRANGLER_NOT_INSTALLED` on an existence check before spawn, naming the path and `bun install --frozen-lockfile`; `WRANGLER_VERSION_MISMATCH` only when wrangler ran and printed another version or exited non-zero, with stderr (A,B,C,D). Same blocking condition, new name; B,D would list it under N4, C would show it to the operator without treating it as a change to what blocks.
- Pitfall: the new code must be registered wherever pages halt codes are listed (halt-codes.ts, SKILL.md, preflight subroutine) (C).

## Where slots differ

- Q3 record: text file (A,C,D) vs package.json (B); extra standing test (D) vs none (C).
- Halt rename under N4 (B,D) or not (C).
