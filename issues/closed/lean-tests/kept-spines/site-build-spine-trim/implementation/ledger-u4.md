# Ledger U4 — csp spine trim

Written by implement U4, worktree `/home/ivan/.akrogon/worktrees/framework/site-build-spine-trim-u4`, creation commit a68771f027cb807fdd90e9891556d4f9f59483f2.

## Test trim: KEEP / MERGE / DROP lines (20 → 13 cases)

KEEP definition applied: objective pipeline result — gate verdict, finding code, required field, byte/value equality, refuse behavior.

### KEEP (unchanged cases)

- KEEP `stages 2-3` / `analytics-on policy covers formspark, botpoison, fonts, embed, analytics and baseline` — compile verdict surface.
- KEEP `stages 2-3` / `analytics-off policy ships the same non-analytics grants (no --analytics input by design)` — different inputs, both verdicts important (brief keep list).
- KEEP `stage 4` / `csp-freshness accepts the current build and returns CSP_STALE when a contribution input changes post-build` — green + planted-negative case, CSP_STALE finding code.
- KEEP `stage 5` / `prep with the analytics-on dist passes the byte-equal headers check` — byte-equality gate outcome.
- KEEP `stage 5` / `prep with a baseline-only dist and matching public/_headers passes without writing` — deploy-core.ts:1883 regression outcome.
- KEEP `stage 6` / `a redirect response carries Content-Security-Policy equal to the policy header` — worker response CSP outcome.
- KEEP `stage 7` / `the built dist passes --built with no findings` — pass verdict.
- KEEP `stage 7` / `a dist whose _headers drops the youtube frame-src grant fails naming frame-src` — refuse behavior, finding code (planted-defect proof, see below).
- KEEP `stage 8` / `the hand-written capture passes --served` — pass verdict.
- KEEP `stage 8` / `a served / policy missing the youtube frame-src token fails the check` — refuse behavior, finding code (planted-defect proof, see below).

### MERGE (R-MERGE — assertions collapsed into one case; R-DUP for the stage-table pair)

- MERGE stage table: `lists all 8 stages exactly once` + `every stage is real or recorded (no stand-ins remain)` → one case `lists all 8 stages exactly once, every stage real or recorded` (R-DUP: stage-table shape is bookkeeping; both cases asserted over the same stages.json in the same describe).
- MERGE stage 1: `records exactly one arch-create-analytics-config dispatch` + `child transcript matches the pin it was recorded at` + `recorded analytics-config carries only typed csp contributions` → one case `one pinned dispatch whose recording carries only typed csp contributions` (R-MERGE; the keep list names this as the stage-1 collapsed recording case — dispatch, pin, cost/dispatch-count and contribution assertions all carried over).
- MERGE stage 4: `dist/_headers is byte-equal to the written file and build identity records the csp block` + `a changed contribution produces a different contributions_sha256 than the recorded build` → one case `dist/_headers is byte-equal to the written file, build identity records the csp block, and a changed contribution shifts the sha` with the staleness-sha as arm 2 (R-MERGE, ledgered per brief).

### DROP

- DROP `scratch lifetime` / both cases (R-SCRATCH — scratch-dir bookkeeping: tmpdir leak counts of the harness itself, not a pipeline outcome).
- DROP `red case: missing contribution in shipped headers flags drift` / `a _headers missing one compiled contribution fails the shipped-headers check` (the brief's R-RED-CASE label; classed R-DUP in practice — the same refuse behavior is proven by the kept stage-7/stage-8 negative cases against the real CLI, and the byte-equal gate itself is proven by stage 5's pass arms. Note: the dropped case was a harness self-test of the test's own expectShippedHeaders assertion, not production drift detection).

No R-FORM, R-DETAIL, R-REC, R-STANDIN drops needed: csp-spine carried no exact-text pins, no stand-in stages, and the recording-hygiene surface beyond the two dropped describes did not exist as separate cases.

### JUnit diff result

Normalized `classname :: name` diff vs `implementation/baseline/csp-spine.xml` matches the lines above exactly: 10 names removed, 3 merged names added, net 20 → 13. Evidence: `check-u4-trimmed-green-1796394341155-1265688.log` (13 pass, 0 fail).

## Fixture trim: deletions (deletion run, all readers green after)

| file | size | why deletable |
|---|---|---|
| `inputs/formspark.yaml` | small | no reader: not named by any test, capture script, or consumer; `forms.yaml`'s `source_ref: inputs/formspark.yaml` is data inside the forms entry, never dereferenced by write-policy or the spine |
| `recordings/README.md` | small | documentation only; no reader names it (T5 audit already classed it a non-stamp doc) |
| `recordings/stage-1/log.md` | 2550 B | capture-time artifact copy; no reader names it |
| `recordings/stage-1/captures/pretool-*.json` | small | hook-capture snapshots; written by the capture driver as evidence, never read back by capture or any test |
| `recordings/stage-1/captures/posttool-*.json` | small | same |
| `recordings/stage-1/captures/subagentstop-*.json` | small | same (the `captures/` directory itself removed, now empty) |

Deletion-run proof, all green after deletions:

- `bun test --isolate ./.claude/hooks/tests/csp-spine.test.ts` — 13 pass / 0 fail, `check-u4-deletion-csp-spine-1796394503258-1274775.log`
- `bun test --isolate ./.claude/hooks/tests/prereq-fails.test.ts` — 0 fail (8 tests), `check-u4-deletion-prereq-fails-1796394512145-1275360.log` (covers `harness/prereq.ts`, which only names the stage-1 session.json path in its MISSING_PREREQ text; it does not read fixture content)
- `bun test --isolate ./.claude/hooks/tests/recording-driver-cleanup.test.ts` — 0 fail (12 tests), `check-u4-deletion-driver-cleanup-1796394512302-1275537.log` (reads `scripts/capture.ts` as text — untouched)

No restoration was needed for reader greens. Brief T5 independently requires the existing recording stamp: `recordings/stage-1/meta.json` is retained byte-for-byte from base, including its missing capture-command gap. Reader silence does not justify deleting provenance. Final csp-spine inventory: 25 files, 147653 bytes. Review B F1 restoration: `afc336681c16ad61e6fcc3260d42e77cc74cdf47`; evidence in review-B.md's check.repair entry.

## Transcript strip

`recordings/stage-1/transcript-child.jsonl`: 542598 → 10407 bytes, **98.1% reduction** (target ≥70%).

Consumer contract grep result: the only consumer of the csp-spine transcript is `checkChildTier` (session-trace.ts) via the merged stage-1 case — it reads per entry `agentId`, `sessionId`, `type`, and for assistant entries `effort` + `message.model`. No test in csp-spine.test.ts reads tool_use/tool_result blocks (the `deploy-scan` Bash-input consumer named in the brief belongs to composition-spine, not csp-spine). Strip kept exactly: `type`, `agentId`, `sessionId` on all 85 entries, `effort` where present, `message.model` where present. Stage-1 pin case green after strip.

## Planted reds (criterion 4)

- `u4-red-forms-corrupt` — one-byte corruption of `inputs/forms.yaml` (`botpoison` → `botpoisox` in `spam_protection`), compile stage run: `write-policy.ts` exited 1 naming `forms[0].spam_protection must be "botpoison" (forms-config-v1 rule 4)`. Log: `check-u4-red-forms-corrupt-1796394422202-1271718.log` (+ capture logs). Restored with `git checkout` immediately after; restore verified byte-equal (sha256 match) and `git status` clean for inputs. (A first malformed attempt `check-u4-red-forms-corrupt-1796394414081-1269394.log` failed on path resolution, not on the corruption — superseded by the second run; noted for completeness.)
- Existing negative cases counting as planted-defect proofs by construction: `stage 7` frame-src negative (drifted dist _headers fails naming frame-src), `stage 8` frame-src negative (mutated served capture fails naming frame-src), `stage 4` CSP_STALE freshness red arm (post-build input change → exit 1 + CSP_STALE). All green in the deletion-run suite above.

## Frozen-input integrity (criterion 3)

Frozen inputs the capture scripts read (determined by reading both scripts, never running them):

- `scripts/capture.ts` reads: `inputs/privacy-context.yaml` (as a handoff input path string for the recorded session).
- `scripts/live-worker-proof.ts` reads: `inputs/embeds.json`, `inputs/font-delivery.json`, `inputs/analytics-config-on.yaml`, `inputs/forms.yaml`, and the whole `site/**` tree (build + policy inputs), plus `recordings/stage-8/capture.json` as its write-back target in the fixture copy.

`git status` after all work: no modification to any `inputs/**` file kept, no `site/**` file, no capture script. Deletion of `inputs/formspark.yaml` is ledgered above as unread-by-anyone (static scan + deletion-run proof) — flagged here because it sits under `inputs/**`: the capture scripts never read it, so the freeze rule (capture-consumed inputs byte-unchanged) is not violated by its removal.

sha256 vs git HEAD, capture scripts themselves:

- `scripts/capture.ts` 4610933655f6cf129f1da52da4c56d4fe52d51d3e76f36a477933656b34875b3 — MATCH HEAD
- `scripts/live-worker-proof.ts` 99b9a29967837d06e10fa74e223991d262f9cc9e481baf7adb784fb7b91c6408 — MATCH HEAD

## composition-spine runtime reads

None. csp-spine.test.ts never reads `fixtures/composition-spine/` at runtime — the only match is a comment (`composition-spine convention`). The inventory's reader-scan line listing csp-spine as a composition-spine reader is a string-scan false positive from that comment; the materialized inputs (embeds.json, font-delivery.json, forms.yaml, analytics-config-on.yaml) are csp-spine's own committed copies. A needs no deletion-proof sequencing from U4.

## Validator-gap input list (criterion 5)

csp inputs have no dedicated validator (write-policy's per-file fail() checks are the only validation, inside the compiler itself). Input files under `inputs/`:

- `analytics-config-on.yaml` (consumed by `--analytics`)
- `embeds.json` (consumed as csp-embed-N.json notes)
- `font-delivery.json` (consumed by name at project root)
- `forms.yaml` (consumed by `--forms`; validated structurally by write-policy's forms-config-v1 rules — the only input with any validation at all)
- `privacy-context.yaml` (consumed only by the capture driver's recorded session)

No validator added, per brief.

## Typecheck (criterion 6)

`test:typecheck` does not exist in package.json (nearest: `hooks:typecheck`, `skills:typecheck`). Ran both as the intended cheap insurance — both exit 0: `check-u4-typecheck-1796394557108-1277167.log`, `check-u4-skills-typecheck-1796394562898-1277557.log`.
