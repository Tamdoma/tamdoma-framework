# Plan: verify-pin-unlock

## Decisions

- D1 — On-demand list location and format: `.claude/hooks/tests/verify-on-demand.txt`, one repo-relative file path per line, `#` comment lines and blank lines ignored. File paths only, never script names (leaf-review B U1). The file is committed in this leaf seeded with the one entry migrated out of the hardcoded `allowedOrphans` set: `.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts`.
- D2 — The on-demand list replaces the hardcoded `allowedOrphans` set in the `framework:verify closure preserves` test and additionally feeds the missingNames excuse: a base-verify script absent from the current verify closure is excused when its script definition still exists in `package.json` and every repo file target extracted from its current body is on the on-demand list. Extraction and the existing deletion excuse share one helper (D3).
- D3 — One extraction helper `scriptFileTargets(body)` serves both excuses (`runsOnlyDeletedFiles` and the new on-demand excuse). Rule: regex-scan the whole body for `(?<![\w$])(?:\./)?(?:\.claude|integrations)/[\w.\-/]+` matches (leading `./` stripped), deduplicated. Validated against the real bodies: `test:renderer-expectations` yields exactly `.claude/skills/dev-render-satellite/test/record-expectations.ts`; `test:e2e:emdash-kit` (`sh -c` playwright body) yields its spec and its `playwright.config.ts`; runner scripts (`test:schema-version-bumps`, `hooks:selftest`) yield their runner file. A whitespace-token rewrite was probed and rejected: shell quoting inside `sh -c` bodies (`'out=$(mktemp ...'`) mangles tokens, while the regex scans inside quotes cleanly. The `(?<![\w$])` lookbehind stops matches inside `$out`-style concatenations. Generic non-repo paths (`./t/...`) are intentionally not matched: no verify script runs files outside `.claude/` or `integrations/`, and conservative under-matching only ever denies an excuse (a red asking for investigation), never grants a wrong one. Existence is `tree.isFile(t) || tree.isDirectory(t)`. `targets.length === 0` means no excuse (unchanged semantics: `bun run other-script` is never excused). The existing unit test `a dropped base script is excused only when every file it runs is deleted` uses generic `./t/` paths the regex does not match; its fixture bodies are rewritten to `.claude/t/` paths (same expectations, same shape — this is the unit case tracking the implementation, and the commit's Test-Change line covers it), plus one new case: a `sh -c` playwright-shaped body is excused only when both its spec and config are deleted.
- D4 — Pin narrowing rule applied per case: membership/placement/order pins assert only for scripts still present in the verify closure; absence is owned by `missingNames` (a wrongly dropped script still fails there, proven by criterion 2). Per case:
  - `test:schema-version-bumps is reached exactly once` — assert only while `test:schema-version-bumps` is in the current `framework:verify` closure.
  - `test:meta-content-coverage is a direct core member` — same gate; placement assertions unchanged while present.
  - `audit-satellite-network halves and sb-hero-first-paint are direct core members` — gate per member on closure presence.
  - `emdash-kit unit and e2e stay in one lane in order` — same-lane and order assertions only when both members are present in rest lanes; the `test:emdash-kit` body-shape tail (no `bun install`, unit command present) asserts only while `test:emdash-kit` exists in `current.scripts` (otherwise `script()` throws).
  - `every dev-build-emdash test file is run by exactly one script` — drop the `> 30` floor entirely (design verbatim); guard the `readdirSync` so a deleted directory reads as zero files (vacuous pass; coverage of survivors unchanged).
  - `wiring checks run under test:wiring-checks in cheap and hooks core, not hooks:selftest` — drop the hard three-file equality list; assert the expansion of `test:wiring-checks` contains `.claude/hooks/tests/verify-aliases.test.ts`, cheap and hooks-core membership as today, and `hooks:selftest` does not cover `verify-aliases.test.ts`. `blueprint-resolution.test.ts` and `validate-handoff-schema.test.ts` membership becomes unpinned (deletable by audit leaves).
  - `framework:verify attributes the registered Formspark browser spec` — assert only while the spec file exists in the tree.
  - `the rest lanes are four sequential core members` — no deletion failure mode found beyond one edge: guard the `restB` lookup so a deleted `framework:verify:rest-b` does not crash the `.not.toContain` assertion. Exact-four and disjointness stay (deletion-tolerant: members may leave lanes freely; whole-lane deletion is the collapse leaf's scope, which replaces this file).
  - `the verify lane namespace is exactly the pinned script names` — narrowed to subset direction: actual `framework:verify*` names must be a subset of the pinned list. Deletion of a lane passes; adding a new verify-namespace script still fails. Note for review below.
- D5 — New case `the on-demand list holds file paths that exist in the tree`: every entry satisfies `tree.isFile(entry)`; failures name the offending entries. This is the criterion-5 check. A directory entry also fails (`isFile` false), so entries are file paths only.
- D6 — Staged-runner cases, the spine-file pin, the shared-libraries pin, traversal/isolation/conflict-detector unit cases, guard-wrap pin: unchanged. Not in the design's narrow list (design wins over the brief's broader wording; note for review below).
- D7 — Scratch harness for criterion proofs (fixture preparation, not proof machinery; the proving invocation is `bun run test:wiring-checks` itself): `rsync -a --exclude=node_modules --exclude=.git <worktree>/ <scratch>/`, symlink `node_modules`, `git init -q -b main && git add -A && git commit` (base = pristine copy), plant edits with `sed -i` or `rm`-then-write or python json rewrite that unlinks first (never an in-place overwrite — irrelevant for rsync copies but keeps the procedure safe), run with `AKROGON_BASE=HEAD` so base/worktree compare is real. Measured cost: copy ~1 s, git add+commit ~3 s, wiring run ~2 s. Rebuild the scratch per scenario (cheap) or reset with `git checkout -- .` plus removal of untracked planted files. Scratch path: `/home/ivan/.akrogon/scratch-verify-pin-unlock` (same btrfs filesystem as the worktree; `/tmp` is tmpfs and hardlink copies fail cross-device). Delete the scratch when the leaf's proofs are recorded.
- D8 — The product of this leaf is the test file itself, so there is no separate test commit: the done-criteria proofs are the recorded scratch runs, red at planning (below) and green at implementation (report.md). The single commit editing `verify-aliases.test.ts` carries the `Test-Change: .claude/hooks/tests/verify-aliases.test.ts <source and reason>` trailer the trailer rule demands for a modified test file.

## Read-first paths

- `.claude/hooks/tests/verify-aliases.test.ts` — the file being narrowed (1261 lines).
- `.claude/hooks/scripts/run-verify-stages.ts` — staged runner, unchanged; read to understand what criterion 4's existing test spawns.
- `package.json` — `framework:verify*`, `test:wiring-checks`, `hooks:selftest`, `test:renderer-expectations`, `test:e2e:emdash-kit` script lines.
- `issues/chart/lean-tests/slots/leaf-review-B.md` U1–U3 — the entry-type and case-list corrections this plan applies.
- `.claude/hooks/AREA.md` — area doc for hooks tests.

## Interfaces

- `AKROGON_BASE` env (already consumed by the test file; scratch runs set it to `HEAD`).
- `bun test` file arguments with `./` prefix (lesson 2026-09-13: bare paths are name filters).
- Consumers of the list (no interface change here): `renderer-sweep-trigger` adds the `record-expectations.ts` entry; audit leaves add runner files or delete lines.

## Waves

Serial-solo: one unit, one wave. Implement-issue's rule applies — A implements the plan itself with no workers.

### U1 (the only unit)

Owns: `.claude/hooks/tests/verify-aliases.test.ts`, `.claude/hooks/tests/verify-on-demand.txt` (new).

1. Create `.claude/hooks/tests/verify-on-demand.txt` with a short header comment and the one migrated entry (D1).
2. In `verify-aliases.test.ts`: add `scriptFileTargets` (D3), rework `runsOnlyDeletedFiles` onto it, add the on-demand list reader + entry validation, extend the `framework:verify closure preserves` test (list replaces `allowedOrphans`; `missingNames` excuse per D2), narrow the pin cases per D4, add the list-validation case per D5. Rewrite the `./t/` fixture paths in `a dropped base script is excused only when every file it runs is deleted` to `.claude/t/` and extend the test's TreeAccess entries to match, adding the new `sh -c` case (D3).
3. Keep every unit case not named above byte-identical in behavior — verify by running the file green on the unmodified tree before committing (the leaf's own end check).
4. No `package.json` line changes (design exclusion). No other file.

Docs: no agent or human doc is affected — the file is internal test wiring with no doc page naming the pin semantics (checked `.claude/hooks/AREA.md`, docs/reference-index.md). One line in the report if this turns out wrong.

## Verification per done-criterion

All sizes: seconds. No paid runs, no credentials, no env values needed. Rerun trigger for every scratch proof: any edit to `verify-aliases.test.ts` or `verify-on-demand.txt` after the proof was recorded — rerun the affected scenario.

Scratch build steps per scenario (D7), then the proof command `cd <scratch> && AKROGON_BASE=HEAD bun run test:wiring-checks` via `akrogon run-check`.

### Criterion 1 — script leaves verify, file on the on-demand list, exit 0

Plant: `package.json` `framework:verify:rest-d` loses the ` test:renderer-expectations` token (script definition stays); `.claude/hooks/tests/verify-on-demand.txt` created in the scratch holding both the migrated cf-pages entry and `.claude/skills/dev-render-satellite/test/record-expectations.ts`. Verify plant: `grep -c '"test:renderer-expectations"' package.json` is 1 (the definition line), `grep -c 'test:renderer-expectations' package.json` is 1.
Observation: exit 0. Before/after: before — missingNames names the script although its file is listed; after — excused. Product failure caught: audit leaves blocked by a false red.
Proof command: the scenario run, exit 0. Size: seconds.
Red at planning (recorded): `check c1-red: 1 implementation/check-c1-red-1796393032030-697949.log` — exit 1, `missingNames: ["test:renderer-expectations"]` despite the list entry. Condition checked: the excuse must fire exactly when every extracted target is on the list; the same-scenario red/green pair is the case.

### Criterion 2 — script leaves verify, file not listed, exit 1 naming the script (deliberate break)

Plant: same token removal as criterion 1, but the scratch list holds only the cf-pages entry.
Observation: exit 1 and the output names `test:renderer-expectations` (the missingNames diff).
This behavior exists today unmodified (it is the refusal being preserved, not new behavior, so there is no missing-behavior red). Planning-time confirmation recorded: `check c2-red-full: 1 implementation/check-c2-red-full-1796393091959-703995.log` — exit 1, `missingNames: ["test:renderer-expectations"]`. Implementation proof: same plant against the narrowed file must still exit 1 naming the script — the equivalence guard that narrowing did not excuse unlisted files. Condition checked: a partial listing must not excuse — the plant's contrast with criterion 1 (same script, only the list entry differs) is the case.

### Criterion 3 — file deleted with its script line, exit 0 (two scratch copies)

Plant A: delete `.claude/hooks/tests/blueprint-resolution.test.ts`; remove ` ./.claude/hooks/tests/blueprint-resolution.test.ts` from the `test:wiring-checks` arguments and ` --path-ignore-patterns=.claude/hooks/tests/blueprint-resolution.test.ts` from `hooks:selftest` in the scratch `package.json` (grep verifies zero remaining occurrences).
Red at planning (recorded): `check c3a-red: 1 implementation/check-c3a-red-1796393107917-705182.log` — exit 1, the hardcoded `wiringFiles` equality fails on the missing third entry.
Proof: exit 0 after narrowing.

Plant B: delete the `test:e2e:emdash-kit` script definition (python json rewrite that unlinks package.json first) and its token in `framework:verify:rest-a`; delete `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` and `.claude/skills/dev-build-astro/test/emdash-kit/playwright.config.ts` (the script's whole harness — the config is referenced by the script body and exists only for it).
Red at planning (recorded): `check c3b-red2: 1 implementation/check-c3b-red2-1796394240898-1180523.log` — exit 1, two failures: `missingNames: ["test:e2e:emdash-kit"]` (sh -c body not covered by today's extraction) and `lanes holding test:e2e:emdash-kit` `[]` vs `["framework:verify:rest-a"]` (lane-order pin).
Proof: exit 0 after narrowing. Conditions checked: (a) the deletion excuse must cover `sh -c` bodies — plant B is the case; (b) the lane-order pin must not fire for absent members — same plant; (c) the coverage side must not orphan the deleted spec — the green exit itself is the case (orphan exclusion of deleted files is pre-existing behavior, control-run-verified).

Control evidence (both plants): pristine scratch copy exits 0 today — recorded at planning in terminal output (`371 pass`, 2.0 s); the implementer re-records a pristine control green beside the first scenario as baseline.

### Criterion 4 — staged runner stops before the second stage (preservation record)

Already proven by the existing case `verify-aliases > a red cheap stage stops the staged verify run before core starts`, which spawns the real `.claude/hooks/scripts/run-verify-stages.ts` against a scratch fixture root with a red cheap lane and asserts non-zero exit, `verify-stage core not_run`, `core did not run: cheap failed`, and that the core script never ran. No new test needed (plan rule: a criterion an existing test already proves gets none).
Proof command: `cd <worktree> && AKROGON_BASE=HEAD bun test ./.claude/hooks/tests/verify-aliases.test.ts` (seconds); the report quotes the `(pass)` line for the case. Must run green both before and after the edit — before-run evidence: `check wiring-baseline: 0 implementation/check-wiring-baseline-1796392823625-683992.log` (371 pass).

### Criterion 5 — on-demand list holds file paths only (deliberate break)

Plant: scratch list contains the cf-pages entry plus `.claude/skills/dev-render-satellite/test/no-such-file.ts`.
Red at planning (recorded): `check c5-red2: 0 implementation/check-c5-red2-1796393187002-712838.log` — exit 0 with a nonexistent path on the list: the validation does not exist, so a bogus entry passes. This passing-when-it-should-fail run is the missing-behavior demonstration.
Proof after implementation: same plant exits 1 and the output names `no-such-file.ts`. Condition checked: every entry must exist as a file — the bogus entry is the case; the cf-pages entry beside it proves one bad entry among good ones is still caught.

## Implementation-end verification

Beyond the criterion proofs: `cd <worktree> && AKROGON_BASE=HEAD bun run test:wiring-checks` green on the real leaf worktree after the edit (the file must still pass on a tree with no deletions). The configured `cheap` check covers this at merge.

## Implementation notes

- 2026-12-04: D2 refined during implementation — the on-demand excuse also applies inside the composition-alias branch of `missingNames` (an unreached member step of a composition alias is excused the same way as a direct step). Reason: audit leaves drop custom-runner lines, and runner scripts sit inside composition aliases (e.g. `test:audit-satellite-network`); without it the excuse would not cover the design's stated consumer. Same scope, same semantics: extracted targets of the step's current body must all be listed.
- 2026-12-04: the new sh-case unit fixture in `a dropped base script is excused only when every file it runs is deleted` uses per-case trees instead of one shared tree. Reason: the shared tree made `.claude/t/playwright.config.ts` never exist, so the spec-deleted case could not distinguish the all-targets rule (first run failed exactly there); per-case trees express each existence state directly. No existing expectation changed.

## Notes for review

- N1 — Brief-vs-design: the brief's wording covers all cases that "pin single named files or a file count"; the design's narrow list omits the spine-file pin (`hooks:selftest leaves the spine file`) and the shared-libraries count pin. Design wins per the leaf rule; both stay unchanged. The spine file is a kept spine no leaf deletes, and the libraries pin is in no audit leaf's deletion path per the leaf lists.
- N2 — The verify-lane-namespace pin narrowed to subset direction (D4) blocks additions of `framework:verify*` scripts by leaves that cannot edit this file. `renderer-sweep-trigger` adds one gate script whose name is open in its own plan; if that plan chooses a `framework:verify*` name it cannot pass this pin without editing this file. Exposure is short: `verify-root-collapse` replaces the file. Alternative (dropping the namespace pin entirely) rejected as losing the proliferation guard for no named need.
- N3 — Criterion 2 has no red-before in the missing-behavior sense: the refusal exists today. Its proof is the same-plant contrast against criterion 1 after the edit.
- N4 — Plant B deletes `playwright.config.ts` beside the spec because the script body names it; the criterion's "its file" is the spec, and the config deletion is harness cleanup the audit leaf would do anyway. Both extracted targets must be gone for the deletion excuse (all-targets rule) — do not weaken the rule to any-target.
- N5 — During planning, a concurrent merge run of another leaf saturated the host and one scratch run exceeded a 60 s tool timeout before finishing green-free; a 90 s foreground retry finished in 2.8 s. The runs are seconds on an idle host; use tool timeouts of 120 s+ for implementation proof runs. The run-check wrapper note: `bash -c 'cd <scratch> && AKROGON_BASE=HEAD bun run test:wiring-checks'` works and propagates exit status when the bun command is the final statement; do not append `echo` after it (a trailing echo masks the exit code — observed in `check-c5-red2`'s first capture) and do not pipe through `tail` inside the wrapper (truncates the kept log — observed in `check-c2-red`).

## Red-evidence index (planning-time, all under implementation/)

- `check-wiring-baseline` exit 0 — pristine worktree wiring green (control).
- pristine scratch control exit 0 — terminal output, 371 pass / 2.0 s.
- `check-c1-red` exit 1 — criterion-1 plant red today (missingNames names the script despite list).
- `check-c2-red-full` exit 1 — criterion-2 plant red today, output names `test:renderer-expectations` (desired end state, preservation).
- `check-c3a-red` exit 1 — criterion-3 plant A red today (hardcoded wiringFiles list).
- `check-c3b-red2` exit 1 — criterion-3 plant B red today (missingNames + lane-order pin).
- `check-c5-red2` exit 0 — criterion-5 bogus entry passes today (validation absent).
