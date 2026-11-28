# Implementation report: area-facts-follow-the-place

Slot A, implement, 2026-11-24. Mode: delegated (config `implement: subagents`, wave 1 holds U1 and U2).

## Refreshes

- 2026-11-24: base 6efc2e8d47 -> 571f7de572 (origin/main), head 151be859ce -> 1b73df42e2. No conflict. No main commit touched the leaf's paths.

## Paid runs (U3)

Grant: readiness.yaml `grants[0]`, `by: standing` (2026-11-23), principal this seat on this host, account the operator's Claude login (claude CLI), operations `capture-local.ts --case local|sab` wrapped in `akrogon run-check --name cvs-rec-<case>`, bounds none, stop line: no consumer repo write, no recording hand-patched, a failed case stops the leaf. Each launch below matches operation, target and identity exactly.

Budget: `capture-local.ts` takes no session or minute parameter, so none is passed. Sizing from `issues/timings.jsonl`: capture-local-3 1,776,002 ms and capture-local-4 1,550,676 ms (local, green). SAB has no history (estimate 15 min). Runs go in the background with the seat waiting on exit, since the foreground tool limit is 10 minutes.

Launch head: 5e5c2d6b7e, tree clean.

### Local capture

- `akrogon run-check --name cvs-rec-local -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local` on 5e5c2d6b7e: `check cvs-rec-local: 0 .../check-cvs-rec-local-1795552409472-1957803.log`. Wall 16m56s. Session costs (USD): s1 1.94, s2 0.44, s3 0.90, s4 0.89, s5 0.50, s6 0.87, s7 0.50, total 6.06. Absence check: case dir absent, evidence root absent, 0 trust entries.
- Recording committed as a239ee66e0 (138 paths, one `Test-Change:` trailer each). `meta.json` `source_revision` is 5e5c2d6b7e, the launch head.

### Replay after the local capture (free)

`check post-local-cvs: 1` (188 pass, 3 fail) and `check post-local-laf: 1` (4 pass, 1 fail) on a239ee66e0. No product defect. Three wrong expectations, each corrected in its own commit with a trailer citing the real output (plan R1):
1. af6c7adc39 `replay.ts` `SHELL_ASSIGN` refused the valid S4 command `S=...; P='[...]'; printf ... "$P"` (assignment after `;`). Two of the three client-voice-spine reds.
2. 7e773b260c `client-voice-spine.test.ts` late-place case wanted `Larkspur Glen` on every area-using unit. Under the brief's office rule, an office service page covers only `facts/local.md` scope places, so only the landing requests it. The recorded request does exactly that.
3. b2946d7bf5 `local-area-facts.test.ts` wanted the whole `summit.yaml` text in one tool result. The S6 reviewer read it through `cat -n | grep -v` dropping team lines. The case now matches the spec's 70-line `area_facts` block, which is in the result.
After them: `check post-local-cvs-3: 0` (allocation block 12 pass) and `check post-local-laf-2: 0` (5 pass).

### SAB capture

- `akrogon run-check --name cvs-rec-sab -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case sab` on b2946d7bf5 (changes since the local launch were test files only, read by no session): `check cvs-rec-sab: 0 .../check-cvs-rec-sab-1795553184980-2078407.log`. Wall 10m11s. Costs: s1 2.01, s2 0.75, total 2.75 USD. Absence check clean.
- Recording committed (32 paths, one trailer each). `meta.json` `source_revision` b2946d7bf5. After both captures: `check final-cvs: 0` (191 pass), `check final-laf: 0` (5 pass).
- Grant total: about 8.81 USD, two launches, both green.

## Refreshes (continued)

- 2026-11-24 after the captures: base 571f7de572 -> 8333709851, head d4c1a16e64 -> af1d6cdc90. No conflict. The recordings' `source_revision` values name the pre-rebase launch heads (5e5c2d6b7e local, b2946d7bf5 SAB). Their trees match the rebased commits on every leaf path.
- Main's skill changes in that range cannot reach the recordings, so no fresh paid run. `write-batch/SKILL.md` changes only replies that end in `APPROVED_TEXT_CONFLICT` lines, and S5 printed none. `write-content` and `write-draft-landing-copy` `targeted/apply-change.md` were read by no session. The other files belong to design and lens skills that no session reads.

## Changed files and reasons

- `.claude/skills/write-content/scripts/allocate-area-facts.ts`: D1 to D12 (U1, worker commit 1a621484b7, lane 42d66518de).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: Step 5b point 2 rules from the page brief, `service_entries`, the third argument, the Step 7 `SERVICE_ENTRY` line (U1).
- `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/**`, `local/sab-inputs/**`, `local/rebuild/**`, `local/README.md`, `scripts/capture-local.ts`: D14 to D17 (U2, worker commit 854c73695d, lane 38300057c7).
- `local/sab-inputs/meta-mapping.md`: H1 column (A, 5e5c2d6b7e). A free dry run of `carry-wireframe-briefs.ts` on the rebuilt SAB inputs exited 1 with `H1_MISSING` (`check dry-carry-sab-2: 1`), which would have stopped the paid SAB prep at Step 5c. Green after: `check dry-carry-sab-3: 0`.
- `local/recording/**`, `local/sab-recording/**`: the two captures.
- `replay.ts`, `client-voice-spine.test.ts`, `local-area-facts.test.ts`: the three cited expectation corrections above.

## Worker returns

- U1: as briefed, 17/17 on the allocator test. Note: for D10 it skips a held folder place before applying the cap, so a multi-place unit still fills its quota when one place is taken. Both orders pass the tests, and this one fits D10's intent.
- U2: two mismatches, both kept as is.
  - M1: the SAB county pages get no page brief. `wireframe-scripts.ts:84` `hasRouteFacts` writes a brief for services, locks, disclosures or office, but not for `area`. Step 5b's SAB rule reads the IA and `service_areas`, not the brief, and a null brief means no services, so allocation is right (union-county 4 rows, morris-county 7, both their own county). That script belongs to a prerequisite leaf (page-briefs-name-their-area) and is outside this leaf. Recorded as a limitation.
  - M2: the local service stem keeps `local-context` beside `local-area`, because the locked `recording-driver-inputs.test.ts:306-315` needs `local-context`.

## Proofs on the final head af1d6cdc90

| Criterion | Command | Result |
|---|---|---|
| C1 | `bun test ./.claude/hooks/tests/area-facts-allocation.test.ts` | `check end-af: 0`, 17 pass (red first at planning: 9 pass, 8 fail) |
| C1 sibling | `bun test ./.claude/hooks/tests/ia-spine.test.ts` | `check end-ia-spine: 0`, 187 pass, wall 33 s |
| C2 | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` | `check end-cvs: 0`, 191 pass, wall 362 s |
| C2 consumer | `bun test ./.claude/hooks/tests/local-area-facts.test.ts` | `check end-laf: 0`, 5 pass |
| other | website-writer-context, wireframe.test.ts, recording-driver-inputs | `check end-wwc: 0`, 41 pass |
| other | `bun run hooks:typecheck` | `check end-typecheck: 0` |

## Criterion 3 (for the reviewing seat)

- S4 request (`local/recording/04-s4-prep/transcript-child.jsonl`, the one Bash call piping into the allocator): the three office service pages get the six `facts/local.md` places whose location is summit, and the landing gets all seven `geo-areas.md` rows, `Larkspur Glen` included. `service_entries` is `{}`. The child's run log says why: "no `facts/local.md` entry has a service as its subject". Its AREA FACTS section quotes the allocator stdout verbatim (6 lines). The child's final reply summarizes and does not repeat the block.
- S4 specs: each service page holds 2 research rows, the landing 5 plus a Quillmere Hollow folder row. No id on two specs.
- SAB S2: requests follow the SAB rule (each county page its own county, the service page both), with `service_entries: {}`. Its log paraphrases the script output instead of quoting it. Criterion 3 reads S4 only, so this is noted, not judged here.
- Unproven: whether an empty `service_entries` is the right call on these facts. Only the read judges it.

## Known limitations

- M1 above: SAB `geo_area` pages carry no page brief until `hasRouteFacts` counts `area` (prerequisite leaf's script).
- N2 from the plan: an area-using unit with no landing role, no `area` and no `office` now covers no place.
- Neither recording exercises a non-empty `service_entries`. Only the allocator test covers the service rule.

## Unverified criteria

None. Criterion 3 is the reviewing seat's read.

## Final head

- c0475f1514 adds the README S4 row update (doc only, no proof reads it) on top of af1d6cdc90.
- `akrogon verify` on af1d6cdc90: `verify cheap: 0 .../check-cheap-1795553731167-2500333.log`, green, 22 s. On c0475f1514: `verify cheap: 0 .../check-cheap-1795553771054-2514093.log`, green.
- Base 8333709851, committed head c0475f1514. No `merge_checks` run.
- Docs: `extract-unit-specs.md` Step 5b and Step 7, the allocator header, `local/README.md` (inputs, Rebuild, SAB, S4 row). `kit/contracts.md` is not affected.
- d3ed4ccae5: trailer-only empty commit naming the 31 files U2 added (the phase move refused without them). Same tree as c0475f1514.
