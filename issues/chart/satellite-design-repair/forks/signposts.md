# Signposts copy: satellite-design-repair

Verbatim copy of the session's signposts; the original is issues/chart/emdash-suite-truth/forks/signposts.md (chart emdash-suite-truth).

# Signposts: emdash-suite-truth

Original, held in this chart (door session opened 2026-12-01T07:43:22Z, door t1xr). Charts this session: emdash-suite-truth (#941-#947), small-contract-fixes (#949 #952), satellite-design-repair (#950 #951). Missed angles from slots/signposts-B.md and slots/signposts-C.md, tagged.

## Question

1. How does a test file get into verify? 1a one directory-level script per skill test directory, placed in a verify lane, and the hand-listed subset scripts that copy that directory deleted (recommended, B) · 1b keep hand lists and add a reachability guard with an allowlist (C) · 1c add the missing scripts to a lane only. Steers: chart 1 lane work, where charts 2 and 3 put new tests, whether a guard is ever built.
2. How far does the lane fix reach? 2a the EmDash test directory these reports name; the other unreached files (about 38 outside dev-build-emdash, B and C counts) are recorded only (recommended) · 2b every unreached test file in the repo. Steers: chart 1 size.
3. Verify cost limit (B)? 3a new suites go in `framework:verify:core`, never `cheap`, placed after a measured runtime (recommended) · 3b no limit · 3c slow suites stay out of verify. Steers: chart 1 lane choice, every later leaf's proof command.
4. When a test and the product disagree, which is truth? 4a the current product contract (kit block-map, label catalogs, schema) unless evidence shows real client data regressed; tests read that source instead of hand-copied arrays; input fixtures follow the producer's shape (recommended, B M6) · 4b the old tests. Steers: every red found in chart 1.
5. Fix shape? 5a fix at the owning boundary and remove the second copy: success is derived from the result, a missing required input halts with a typed error where it enters, a script finds what it needs from its own inputs, and the outcome check is fixed before any preflight step is added (recommended, B M3/M4, C M3) · 5b patch the wrong copy (doc, schema, extra flag). Steers: #941-#947, #949, #950, #951, #952.
6. Stale intake (C M1)? 6a reproduce every report on main first; a report already fixed is closed with commit and run evidence; a red found on main that blocks the chart's outcome joins that chart (recommended) · 6b chart every report as filed. Steers: chart 1 scope, closes.
7. Live limit? 7a no live outside changes; proofs use local runs, recorded output and read-only calls; read-only reads of local consumer checkouts allowed (recommended, B) · 7b allow live consumer runs. Steers: needs sheet, grants.
8. Chart order? 8a emdash-suite-truth, small-contract-fixes, satellite-design-repair (recommended) · 8b small-contract-fixes first (C). Steers: order only.

## Taken

A's picks under Full autopilot (operator door message 2026-12-01: "Full autopilot mode, even the signposts"), not operator words. Operator values applied where silent: systems thinking, remove redundancy, no code stacked on code, function over form, reduce complexity.

- 1a. The hand lists are the inflow of the unrun-test stock: every new file starts unreached, and `emdash-base-red` (2026-10-27) shows the drift returning after a one-off repair. A directory script reaches new files by construction and deletes copies; a guard keeps the copy and adds an allowlist, which is a second copy. Rejected 1b (code guarding a copy), 1c (drift returns). Dissent: C picked 1b.
- 2a. The handed reports name the EmDash directory; the other files sit in different areas with their own owners. Rejected 2b (unhanded scope). Recorded only: about 38 unreached files outside dev-build-emdash (`.claude/workflow/scripts`, `.claude/skills/_shared`, dev-cf-pages-deploy, dev-cf-workers-deploy), B and C walks.
- 3a. A slow verify gets skipped, which reopens the loop. Consultants: B 3a; C wanted a slow tier, compatible with core-only placement.
- 4a. Consultants: B 4a; C called it settled by evidence (most named reds already fixed on main by `666e0afe8f` and `28a0a570b4`).
- 5a. Consultants: B 5a, C 5a.
- 6a. C's HEAD runs show #943 #944 #946 #947 and parts of #942/#945 already fixed; A's full run of `test:emdash-conversion` on 01b06a57e2 shows other reds (end-offer, import, spine at script-execution) that block putting the suite in verify. Consultants: C 6a; B not asked.
- 7a. Consultants: B 7a, C 7a.
- 8a. Red on main lowers trust in every later leaf's proof, and chart 1 closes several reports at once. #949 fails before any live change and has a one-key workaround. Dissent: C picked 8b.

Account: the session closes the EmDash unrun-test loop structurally and fixes defects at their owning boundary, and gives up repo-wide lane coverage, a guard, and live consumer runs.

## Needs

- N1 pending (conditional, chart small-contract-fixes, #952): seo-spider VPS access from the framework checkout — the SSH host and user env names named in the integration's settings plus `SEO_SPIDER_SSH_KEY_PATH` — for one read-only doctor run, needed only if the chart adds a remote doctor step. Purpose: Take operation proof of that remote command. Destination: framework `.env` (names only, values by the operator). Done: `akrogon status <leaf>` shows no Missing line for them. If it stays pending, the chart fixes the outcome check only (5a) and cuts the doctor step.
