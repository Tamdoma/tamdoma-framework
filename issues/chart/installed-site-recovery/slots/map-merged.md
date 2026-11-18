# Merged map: installed-site-recovery

A's merge of map-A, map-B, map-C, map-D, map-E (head `def6a2465a`, 2026-11-18). Tags name the slots whose own map says the point.

## Seeds at head

- #661 reproduces (A,B,C,D,E). New: `consumption-finalize` (`technical-seo-fix.md:119`) appends to a `.spec/shared/deliverables/` `promotion.yaml` and is refused the same way (B,C,D,E). `propose-map.md` runs `propose-map.ts` before the decisions file is authored, and `propose-map.ts` exits ENOENT (C).
- #675 reproduces. A scratch `emit-map.ts` run wiped foreign lines (B,E). The verifier also enforces whole-file ownership: `verify-redirect-continuity.ts:226,253-256` fails every rule the map did not emit and every non-301 rule (B,C,D,E). The inventory half is partly fixed: `04f69df1e5` added `--url-list` and `--prior-map` sources (D).
- #676 reproduces (A,B,C,D,E). Removing the four required inputs alone still leaves 18 `build-verify` gate bindings (B,C,E). `validate-producer-consumer-bindings.ts:536-538` carries three `EXCLUDED_WALK_GAPS` rows for `technical-seo-fix | redirect-rebuild` (C).
- #677 reproduces (A,B,C,D,E). `kit/README.md:556-563` holds manual repair steps the refusal does not name (D). `migrate-to-baseline.js` has no build-origin step and halts `PREFLIGHT_UNRECOGNIZED_SHAPE` on Glow's real config (C). The page-map half cannot be retrofitted: `pattern-page-map-writer.cjs` needs bindings only page assembly writes (B,C,E). `verify-page-map.js:81-85` and `verify-composition-coverage.js:112-115` fail `PAGE_MAP_MISSING` on such sites (C).
- #678 reproduces (A,B,C,D,E). `phase_reset` has readers and no writer (A,C,D,E). An earlier-phase dispatch is admitted ("Returning to phase", `validate-phase-sequence.ts:610-614`) but its completion cannot move the tuple (`posttool-core.ts:396-411`) (D).
- #680: the transition half reproduces (A,C,D,E), but B found `advance-phase.ts --from <phase>` with no flags already closes an ordinary phase whose failed record is excused by acceptance (`advance-phase.ts:228-231,873-895`; A confirmed, existing test `phase-advance-replays.test.ts` "close works after realign"). The file header (lines 3-5) and the runbooks say otherwise. C: `recheck-completion.ts` after acceptance still exits `LOG_RESIDUE`, because `skill-completion.ts:372-376` excuses only accepted gate findings, and `:340` skips gates whenever the log vetoes (C). B: the bare advance path excludes route-bound gates (`advance-phase.ts:655-672`), so it can close without running skipped gates (B).
- #684 reproduces (A,B,C,D,E). A record-less shared root is also the state an interrupted replace leaves, and `promotion-recheck.test.ts` pins that it stays refused ("bare shared root folder (no record) is never proof", "a record-less partial shared root stays refused") (C; A confirmed). `deriveSharedDeliverableRoots` drops the workspace, so origin is not derivable from the path (D's probe; A confirmed).
- Consumer checkouts have empty `website/` folders; C read `origin/main` blobs read-only (C,B,D).

## Mechanisms

- Write authority keyed on caller kind instead of the live window (#661) (A,B,C,D,E).
- Whole-file ownership of a shared consumer file, enforced by emitter and verifier together (#675) (A,B,C,D,E).
- Route reuse: a redirect rebuild inherits the full design-chain build (#676) (B,C,D,E). A treated it as missing evidence; A now agrees with the route reading.
- Build instrumentation installed only at setup, later made a gate input (#677) (A,B,C,D,E).
- Walk states with no supported exit (#678 #680 #684) (A,C,D,E). The intake's "fresh install" grouping does not hold for #661 #678 #680 (B,C,D,E).

## Systems

- Stocks: installed sites frozen at setup shape; required inputs and route-bound gates; parked walks; readers with no writer (`phase_reset`, `EXCLUDED_WALK_GAPS`) (A,C,D,E).
- Reinforcing: new gate or record lands at its creation point only, older sites fail, work moves outside the walk, state diverges further (A,B,C,D,E). Emitter and verifier justify each other's whole-file claim (E). Route reuse widens what every caller supplies (B,C,D,E).
- Balancing loops that under-correct: residue acceptance, recheck replaying the same refusal, re-entry from index 0 clearing extensions (B,C,D,E); the producer-consumer check muted by `EXCLUDED_WALK_GAPS` (C).
- Cuts named: `phase_reset` readers and docs (A,B,C,D,E); `build-verify` reuse in the extension (B,C,D,E); the three `EXCLUDED_WALK_GAPS` rows (C); the whole-file claim in both emitter and verifier (B,C,D,E); the `consumers:` append, which no code reads (D; A confirmed only `shared-promotion.ts` seeds and carries it).

## Options per question

### Q1 redirect file (#675)
- Marked region, foreign lines kept byte-exact, region placed above the first non-comment rule (A,B,C,D,E; placement A,C). Cloudflare: "If there are multiple redirects for the same source path, the top-most redirect is applied", "Static redirects should appear before dynamic redirects", limits 2,000 static and 100 dynamic, `#` lines are comments (A, developers.cloudflare.com/workers/static-assets/redirects/, read 2026-11-18).
- Verifier scopes map parity and 301-only to the region; whole-file checks keep the budget, duplicate sources, chains and loops (B,C,D,E).
- Differ: a foreign rule with the same source as a region rule. B and C let an identical one stand; D and E refuse naming both lines; B records a conflicting one for map review.
- Rejected: import foreign rules into the map (A,B,C,D,E); a second file (D,E); ingest 3xx crawl rows (C).

### Q2 redirect rebuild (#676)
- A `rebuild` route in `dev-build-astro` (build only, no gate bindings) used by `redirect-rebuild`; `redirect-continuity-verify` owns the redirect property (B,C,D,E; A joins).
- Differ: C also moves the four inputs into website-blueprint variants and deletes the three `EXCLUDED_WALK_GAPS` rows; D moves them to `post-build-gate.md`.
- Rejected: optional inputs with per-gate skips (B,C,D,E); dummy documents (B).

### Q3 older site on a full gated build (#677)
- Named recovery command that installs `build-origin.cjs` and its config hook; the refusal tells "record missing" apart from "stale" and names it (A,B,C). C puts the step in `migrate-to-baseline.js` and widens its preflight to real configs. B keeps it apart from the baseline migration.
- The build route installs build-origin itself at build time (D,E).
- Page-map gates: recorded skip when the site has no `.page-bindings.json` and no page-map writer installed, never a pass (B,C,D,E). C adds a `--require-map` flag for page assembly.
- D: after Q2, maybe nothing still runs a gated build on a pre-September site, and the leaf could shrink to a refusal string.

### Q4 walk exits (#678 #680)
- Rewind: one checked script under `withProgression`, same blueprint, keeps `selected_extension_ids` and bindings, fresh `phase_entered_at`, prunes dispatch records at and after the target, re-arms checkpoints, refuses with unfinished dispatches or across an active frame (A,B,C,D,E). Delete `phase_reset` readers, Step 0a and the dangling link (A,B,C,D,E).
- #680, differ: D and E make acceptance call the checked advance. B makes acceptance print the existing bare `advance-phase.ts --from`. C makes completion excuse accepted log residue, so `recheck-completion.ts` runs the skipped gates, promotion and commit, and acceptance prints that command.

### Q5 shared pack with no record (#684)
- Explicit checked recovery command that archives the record-less shared target and lets replay promote; refusal names it (B,C).
- Adopt inside promotion by writing the record (A,D,E). Breaks the pinned crash-state refusals and invents an origin the path cannot supply (C, A confirmed).

### Q6 main-session writes (#661)
- Honor a live window for a main caller only when the window's dispatch is a registry-inline skill (C,D).
- Drop the `agentId` condition for any caller (A,E). B rejects: a window matched by path can belong to a concurrent forked dispatch.
- Convert the producers to forked workers (B). C and D reject: `propose-map.md` drafts decisions with the operator.
- Manual phase plan: an orchestrator-owned or main-writable path the blueprint names (A,D); declared `outputs_written` writable by the system actor (C); a window opened from the walk tuple (E); a dispatched worker (B).
- `consumers:` append: a new consumer-record script (C), a scoped operation (B), delete it because nothing reads it (D).
- `propose-map`: C defaults an absent decisions file to empty; the phase text order is the other reading.

## Leaves (all slots: no `blocked-by`)

redirect region (#675), rebuild route (#676), build-origin recovery (#677), walk rewind (#678), accepted-residue close (#680), shared-pack recovery (#684), main-session writes (#661). B, C and E keep #678 and #680 apart; D joins them.

## Outside operations and key parts

No outside call (A,B,C,D,E). Existing runners named: `bun run test:redirect-continuity:fixtures`, `bun run test:page-map`, `bun run hooks:typecheck`, `bun run hooks:verify`, and the hook tests `validate-orchestrator-work`, `declared-output-window`, `shared-promotion`, `promotion-recheck`, `phase-advance-replays`, `validate-phase-sequence`, `verification-gates`, `residue-triage`, `check-residue-acceptance`, `producer-consumer-bindings`. `test:version-migration` fails at head on a stale fixture (built-output-gates Off route).
