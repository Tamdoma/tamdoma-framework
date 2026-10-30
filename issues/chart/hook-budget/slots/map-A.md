# Opening map, slot A

HEAD 4561e7959c, 2026-10-29. Evidence tier: better-than-training (inspected repo source and git history, 2026-10-29) unless noted.

## Per report on HEAD

| # | Still on HEAD | Evidence |
|---|---|---|
| 434 | unknown cause | no fork transcript; skills hold no cleanup command (report's grep) |
| 471 | yes, also in 1.13.0 | `renderers/1.12.0,1.12.1,1.13.0/render.js` literal `<span class="menu-label">Menu</span>` |
| 472 | likely | renderer injects `section[data-section][style] > .bg-surface-card`; package contract silent (report); not re-read |
| 473 | likely | design-prep migrates nav_routes to section roots; no contact reachability rule (report) |
| 474 | source unknown | no "formspark" text in write-satellite-*, design-satellite-homepage; writer must get it from contact-form.json or brief |
| 475 | yes | `chrome-copy-instruction.md:28` exempts labels under 4 words |
| 476 | yes | `hook-state-tracking.ts` `reconcileDeniedDispatchesInState` → `denialKindsForTranscript` per admission |
| 477 | yes | `assemble-page.ts:246` `normalizeLabel` keeps "the"; PART_LABELS stored with "the" |
| 478 | yes | `generate-sitemap.ts:216` `titleize` splits only on `-` |
| 479 | yes | admission: transcript scanned twice, 10 MB state parsed, registry rebuilt, network root hashed |
| 480 | yes | `satellite-network-v2.md:104` photo-gate before homepage-design; 1.12+ requires package |
| 481 | likely | single 1920 px WebP per photo (report); satellite has 640w/1024w derivatives (#417/#423) |
| 482 | yes | `static-http.mjs` has no content-encoding |
| 483 | yes | file-name keyed checks; composition-coverage (1369 lines) and architecture checks 16/18 (544 lines) check the same composition→page link |
| 484 | yes | `verify-nav-closure.js` has no `action` branch |
| 485 | yes | `verify-script-execution.js` has no consent step |
| 486 | yes | `handoff-schema.ts:61-65` records every refusal as contract-input hard-break |
| 487 | yes | no production code resolves `content-weaver:` markers; `schema-mapper.ts:269` passes them verbatim; renderer emits verbatim; no gate |
| 488 | yes | `skill-completion.ts:335` runs 18 blocking gates (900 s of timeouts) inside 8 s hooks |
| 489 | yes | `render-sites.ts:598` gates only on folder presence |
| 490 | yes | `measure-text-contrast.ts:159` walks `parentElement` |
| 491 | yes | `site-capture.ts:134` rejects `""` |
| 492 | yes | `residue-triage.ts:443` `bindingsCurrent` voids acceptance when build changes |
| 493 | yes | `advance-phase.ts:449` `checkManifestRule` needs generation records; test-verify writes none |
| 494 | likely | spawned git without cwd (report) |
| 495 | maybe fixed | `8f093c9246` changed capture settle; flaky log still shows a red at 01:07Z, after that commit's time; not proven either way |

## System view: loops that keep producing these reports

L1. Fixed budget, growing work (476, 479, 488; earlier 337, 467). Hooks have fixed 8 s, block-on-failure budgets. Work inside them grows with session length (transcript rescans, twice), state size (10-21 MB `.hook-state.json`, never pruned), network size (baseline hashing) and gate count (18 blocking gates, 900 s of timeouts). Each earlier fix added another scan. hook-state-tracking.ts had 48 commits in October. Removal: hooks do bounded bookkeeping only. Gate runs and transcript reconciliation move to the explicit close command that already exists (`recheck-completion.ts` replays completion; `advance-phase.ts` closes).

L2. False checker → accepted residue → voided acceptance → blocked phase (483, 484, 485, 490, 491 feed 492, 493, 486). Checkers re-derive a fact with their own rule instead of reading the producer's record: file names instead of composition `page`; href only instead of the nav spec's action; first load instead of the config's consent mode; DOM ancestors instead of painted pixels; `""` rejected though the kit writes it. Each false finding gets accepted by the operator. The acceptance is bound to the build, and a later prescribed rebuild voids it. Removal: one rule shared by writer and checker; delete duplicate checks (architecture checks 16/18 vs composition-coverage; script-execution vs consent-lifecycle); stop re-judging a closed phase's accepted residue.

L3. Rule written twice, drifts (477 part labels vs normalizer; 487 contract says the writer resolves slots, no code does; 478 titleize vs real slugs; 491 producer `""` vs reader). Removal: one function owns each rule and both sides import it.

L4. Frozen copies never receive fixes (471, 472, 489, 480). 37 frozen renderer versions, 34 MB, 764 files, 301 renderer-area commits in October. A renderer defect needs a new frozen version; legacy paths (homepage-design, pre-1.12 pooled chrome) stay live beside the package path, so checks for the old path fire on new sites (489) and phase order built for the old path strands new sites (480). Removal: delete legacy checks for sites on the package path; drop or move the standalone photo-gate phase since homepage-design already runs a photo-gate detour.

L5. Sameness is checked by exemption lists (475 under-4-word exemption; 474 a repeated sentence; 471 renderer-fixed label). Each fingerprint is found by a human reviewer per network. Removal: one network-level repeat check over all visible chrome strings, short ones included, instead of per-rule exemptions.

L6. Tests coupled to process-global state and wall clock under parallel merge load (494 cwd, 495 settle timing). Each flaky red costs a fix round (four leaves on 2026-10-28/29). Removal: tests pass `cwd`; settle tests use event order, not elapsed time.

L7. Measurement differs from delivery (482 uncompressed, unloaded machine; 481 single derivative found only at phase 36 of 48). Removal: the gate serves what the edge serves; derivatives come from the existing satellite derivative code.

## Material forks (A picks)

F1. Where do completion gates run? (a) out of hooks: the hook records the dispatch as finished-unverified and the close command runs the gates (recheck-completion already does this). (b) raise hook timeouts. (c) worker-reported gate results trusted. Pick (a): removes the budget class; (b) re-invites the loop at the next growth; (c) moves the sensor into the actor it checks.

F2. Admission transcript reconciliation: (a) delete from admission, reconcile only at close/recheck; (b) tail-only bounded read; (c) cache by byte offset in state. Pick (a) if no admission decision needs it; else (c). Open: what admission decision reads denial kinds.

F3. Hook state growth: prune retired records at write vs leave. Pick prune, needs a retention rule.

F4. Closed-phase acceptance: (a) a phase close with acceptance retires the problem; (b) re-bind on rebuild; (c) keep. Pick (a): closing is the disposition; later phases have their own checkers.

F5. Pretool refusal as hard-break (486): (a) refusals that ran nothing record nothing; (b) clear on assigned skill success. Pick (a): the refusal already blocked; recording it double-counts.

F6. render-verify close (493): (a) remove `parallelizable` from a test-verify phase that owns no manifest; (b) teach the rule about repairs. Pick (a) if the blueprint flag is the only reason; verify.

F7. Duplicate website checks: delete architecture checks 16/18 in favour of one composition-coverage reading the composition `page`; fold script-execution into consent-lifecycle (load after grant). Pick delete/fold.

F8. Satellite JSON-LD slots (487): (a) resolve at render from page body by a shared resolver plus gate on any leftover `$ref`; (b) writer step resolves into schema.json. Pick (a)-style single owner; open which phase owns.

F9. Renderer fixes (471, 472): new renderer version vs package owns menu/wrapper markup. Pick: package owns the markup (removes renderer-fixed fingerprint); needs a new renderer version either way.

F10. Photo-gate order (480): remove standalone phase vs reorder. Pick remove if homepage-design detour covers every case.

F11. #434: record only again vs per-fork scratch. Pick record only unless a cause is found.

## Pitfalls

- Moving gates out of hooks must keep "no close without gates": advance-phase must refuse a close until gates ran (done-criterion).
- Deleting a duplicate check must keep every finding the kept check covers (diff findings on the recorded fixture sites).
- Frozen renderers: a fix in a new version leaves built sites unfixed; state it.
- 495 may already be fixed; prove red first before a leaf.

## Proposed split (charts, in order)

1. hook-budget: 476, 479, 488.
2. residue-close: 486, 492, 493.
3. website-checkers: 483, 484, 485, 490, 491.
4. test-reliability: 494, 495.
5. satellite-pipeline: 480, 489, 487, 477, 478, 473, 434.
6. satellite-sameness: 471, 472, 474, 475.
7. website-page-weight: 481, 482.

No cross-chart dependency orders work; 2's voided-acceptance load drops when 1 and 3 land, but each outcome is checkable alone.
