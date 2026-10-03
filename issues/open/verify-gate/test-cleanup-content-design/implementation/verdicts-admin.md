# W3-U7 verdicts: admin-factory-update + zero-test folder census

Unit: W3-U7. Owned scripts: test:factory-update, test:schema-version-bumps. Owned folder: .claude/skills/admin-factory-update/**. Census scope: all admin-* except admin-emdash-fleet/admin-satellite-*, all meta-*, _template, _principles, _fixtures, arch-* except arch-discover-providers/arch-define-entity/arch-create-analytics-config/arch-create-wireframe (U3), write-* except write-network-link-plan/write-satellite-content (U2) — minus every folder whose name contains "satellite" (owned by test-cleanup-satellite per its plan D1: arch-differentiate-satellite-anatomy, arch-plan-satellite-network, write-satellite-batch, write-satellite-publish-cadence).

## Baseline (D12)

At worktree base 197933008 (merge-base 23fe38631):

- `bun run test:factory-update` -> exit 0, "all 46 fixture files passed", 141 scenario -ok lines (log /tmp/akrogon-1000/test-cleanup-content-6b50e6b6c35e/factory-update-tests/2026-10-03T11-25-03.333Z.log)
- `bun run test:schema-version-bumps` -> exit 0, unbumped_paths [], confirmation_required false
- `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity` -> 17 pass 0 fail
- `bun run contracts:verify` -> exit 0 ("contracts: ok"; pre-existing malformed-output warnings in test-audit-backlink-portfolio, not owned)

## Runner aggregation (D7)

- test/run-fixtures.ts: already I2 collect-all. It globs *.fixtures.ts, spawns each, tees every file's output, prints "FAIL <file>" per failed file, and exits 1 only after all files ran. It does not stop at first failure; no conversion, no criterion-3 test.
- Within a .fixtures.ts file a thrown scenario aborts that file only; the runner still runs every remaining file. That matches the live contract (per-file granularity).
- scripts/schema-producer-gate.ts: single analysis, not a case runner; exits 1 with SchemaVersionBumpRequired when unbumped_paths is non-empty. No fail-fast to convert.
- test/replay-consumer.ts: manual replay harness (package.json replay:factory-update, not chain-wired); it collects every refusal case into a table and records all failures before exiting. Already collect-all.

## Census: no-test-files rows (D10)

Grep: `git ls-files '.claude/skills/<folder>' | grep -iE 'test|verify|fixture'` -> zero matches unless noted.

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| Z-admin-activate-partner | .claude/skills/admin-activate-partner | no-test-files | none | grep empty |  | n/a | |
| Z-admin-activate-workspace | .claude/skills/admin-activate-workspace | no-test-files | none | grep empty |  | n/a | |
| Z-admin-apply-framework-update | .claude/skills/admin-apply-framework-update | no-test-files | none | grep empty |  | n/a | |
| Z-admin-create-resume-state | .claude/skills/admin-create-resume-state | no-test-files | none | only kit/fixtures/*.md prompt examples |  | n/a | data files, no check |
| Z-admin-design-mini-blueprint | .claude/skills/admin-design-mini-blueprint | no-test-files | none | grep empty |  | n/a | |
| Z-admin-fetchmerge | .claude/skills/admin-fetchmerge | no-test-files | none | grep empty |  | n/a | |
| Z-admin-project-init | .claude/skills/admin-project-init | no-test-files | none | grep empty |  | n/a | |
| Z-admin-project-status | .claude/skills/admin-project-status | no-test-files | none | grep empty |  | n/a | |
| Z-admin-schema-sync | .claude/skills/admin-schema-sync | no-test-files | none | grep empty |  | n/a | |
| Z-admin-select-blueprint | .claude/skills/admin-select-blueprint | no-test-files | none | grep empty |  | n/a | |
| Z-admin-select-extensions | .claude/skills/admin-select-extensions | no-test-files | none | grep empty |  | n/a | |
| Z-meta-batch-slot-1..10 | .claude/skills/meta-batch-slot-{1..10} | no-test-files | none | grep empty x10 |  | n/a | one row per plan note convention |
| Z-meta-create-blueprint | .claude/skills/meta-create-blueprint | no-test-files | none | grep empty |  | n/a | |
| Z-meta-create-extension | .claude/skills/meta-create-extension | no-test-files | none | grep empty |  | n/a | |
| Z-meta-create-skill | .claude/skills/meta-create-skill | no-test-files | none | grep empty |  | n/a | |
| Z-meta-update-skill-subroutines | .claude/skills/meta-update-skill-subroutines | no-test-files | none | grep empty |  | n/a | |
| Z-_template | .claude/skills/_template | no-test-files | none | grep empty |  | n/a | |
| Z-_principles | .claude/skills/_principles | no-test-files | none | only principles-test.md (a principles doc, not a check) |  | n/a | |
| Z-_fixtures | .claude/skills/_fixtures | no-test-files | none | series-import/* seed data; no importer or check |  | n/a | dormant fixture data |
| Z-arch-create-ia | .claude/skills/arch-create-ia | no-test-files | none | grep empty |  | n/a | |
| Z-arch-design-landing-wireframe | .claude/skills/arch-design-landing-wireframe | no-test-files | none | grep empty |  | n/a | |
| Z-arch-discover-page-schema | .claude/skills/arch-discover-page-schema | no-test-files | none | fixtures/* JSON consumed by other folders' tests (e.g. arch-plan-satellite-network/test/schema-mapper.test.ts); no test files in folder |  | n/a | shared fixture data |
| Z-arch-template-build-batch | .claude/skills/arch-template-build-batch | no-test-files | none | grep empty |  | n/a | |
| Z-write-batch | .claude/skills/write-batch | no-test-files | none | grep empty |  | n/a | |
| Z-write-content | .claude/skills/write-content | no-test-files | none | grep empty |  | n/a | |
| Z-write-draft-landing-copy | .claude/skills/write-draft-landing-copy | no-test-files | none | grep empty |  | n/a | |
| Z-write-draft-pitch-copy | .claude/skills/write-draft-pitch-copy | no-test-files | none | grep empty |  | n/a | |

Satellite-named folders (arch-differentiate-satellite-anatomy, arch-plan-satellite-network, write-satellite-batch, write-satellite-publish-cadence) hold real test files but belong to test-cleanup-satellite (its plan D1: .claude/skills/*satellite*/**); no rows here, no edits.

## Verdict table (D4)

All rows judged against: would a real guarantee break (required behavior, security, spend, data) and would this catch it? Fixture inputs are synthetic repos built by test/fixture-harness.ts; expected answers (exit codes, removed/preserved paths, marker sha, commit counts, inventory equality) are hand-written, never derived from run-factory-update.ts internals.

### Test-file-level rows

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| R1 run-fixtures collect-all | test/run-fixtures.ts | keep | required-behavior | globs all 46 fixture files, prints FAIL per file, exits 1 after all ran |  | n/a | already I2 (D7) |
| R2 run-with-genesis entry | test/run-with-genesis.ts | keep | required-behavior | sole entry exercising runUpdateWithGenesis; markerless-* adoption proofs depend on it |  | n/a | test-only runner, unreachable from production path |
| R3 replay-consumer harness | test/replay-consumer.ts | keep | required-behavior | only end-to-end proof on a real consumer checkout; refusal replays + adoption report; run via replay:factory-update |  | n/a | manual script, not chain-wired; consumer = operator |
| R4 fixture-harness | test/fixture-harness.ts | keep | required-behavior | build/assert library every scenario uses (setupPair, ownedFiles, inventory asserts) |  | n/a | harness, not a check |
| R5 release-publisher | test/release-publisher.ts | keep | required-behavior | publishes release trees for synthetic chains |  | n/a | harness |
| R6 root-registry | test/root-registry.ts | keep | required-behavior | hermetic npm registry for lock/install fixtures |  | n/a | harness |
| R7 schema-producer-gate live run | scripts/schema-producer-gate.ts | keep | required-behavior | merge gate: flags schema changes without version bump; consumer = framework:verify:core chain step | test/schema-gate.fixtures.ts (new) | I4-SB2 | live-diff check had no proof the analysis flags anything; fixture supplies it |

### check-mode.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| CM1 check-clean | test/check-mode.fixtures.ts | keep | required-behavior | --check prints write:/local-edit: plan lines, exit 0, zero commits |  | n/a | exact vocabulary: SKILL.md:26 documents write:/local-edit:/shared: as the operator preview contract (D6) |
| CM2 check-paused-merge | test/check-mode.fixtures.ts | keep | data | --check during paused merge reports MERGE_HEAD and aborts nothing |  | n/a | merge state untouched |

### check-output.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| CO1 check-lines | test/check-output.fixtures.ts | keep | required-behavior | planned write/remove/local-edit/shared lines all present |  | n/a | SKILL.md:26 contract (D6) |
| CO2 clash-both-modes | test/check-output.fixtures.ts | keep | required-behavior | refusal exit 1 identical under --check and real run |  | n/a | refusal parity between modes |

### clashes.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| CL1-CL6 clash-{file-over-dir,dir-over-file}-{tracked,untracked,ignored} | test/clashes.fixtures.ts | keep | data | exit 1 refusal names clashing path; tree, index, marker bytes unchanged x6 shapes |  | n/a | silent overwrite would corrupt consumer files |

### collisions.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| C1 untracked-file | test/collisions.fixtures.ts | keep | data | incoming path colliding with untracked consumer file refused |  | n/a | |
| C2 ignored-file | test/collisions.fixtures.ts | keep | data | collision with ignored consumer file refused |  | n/a | |
| C3 untracked-dir-over-file | test/collisions.fixtures.ts | keep | data | untracked dir over incoming file refused |  | n/a | |
| C4 incoming-dir-over-file | test/collisions.fixtures.ts | keep | data | incoming dir over consumer file refused |  | n/a | |
| C5 prefix-sibling | test/collisions.fixtures.ts | keep | required-behavior | prefix-sibling names (a vs a-b) do not collide |  | n/a | guards over-broad prefix matching |

### consumer-path.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| CP1 differs | test/consumer-path.fixtures.ts | keep | security | release adding a path the consumer already tracks (differing bytes) refuses before equality test |  | n/a | takeover attempt blocked |
| CP2 identical | test/consumer-path.fixtures.ts | keep | security | same refusal even when consumer bytes are identical |  | n/a | no adoption of unclaimed paths |
| CP3 two-release | test/consumer-path.fixtures.ts | keep | data | consumer path neither adopted by adding release nor removed by dropping release |  | n/a | |

### genesis.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| G1 production-genesis | test/genesis.fixtures.ts | keep | security | production RELEASE_GENESIS unreachable from synthetic chain -> run refuses |  | n/a | provenance anchored to fixed genesis |
| G2 env-ignored | test/genesis.fixtures.ts | keep | security | env vars cannot override the genesis |  | n/a | |
| G3 genesis-entry | test/genesis.fixtures.ts | keep | required-behavior | run-with-genesis reaches the same provenance walk |  | n/a | |
| G4 genesis-constant | test/genesis.fixtures.ts | keep | required-behavior | genesis constant shape validated |  | n/a | |

### install.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| I1 lock-change | test/install.fixtures.ts | keep | required-behavior | bun.lock change triggers real bun install post-checkout |  | n/a | |
| I2 overwrite-lock | test/install.fixtures.ts | keep | required-behavior | install after --overwrite lock change |  | n/a | |
| I3 install-failure | test/install.fixtures.ts | keep | data | forced bun install failure exits non-zero, marker not advanced |  | n/a | recovery path |

### lifecycle-*.fixtures.ts (excluding retired, merged below)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| LC1 clean | test/lifecycle-clean.fixtures.ts | keep | required-behavior | clean replace applies update and rewrites marker |  | n/a | core happy path |
| LC2 edits | test/lifecycle-edits.fixtures.ts | keep | required-behavior | committed local edit stops exit 2; --overwrite records the list in commit body |  | n/a | exit-2 contract + SEED_LINE (SKILL.md:5) |
| LC3 first-adoption-clean | test/lifecycle-first-adoption.fixtures.ts | keep | required-behavior | markerless first adoption completes clean |  | n/a | |
| LC4 first-adoption-diverged | test/lifecycle-first-adoption.fixtures.ts | keep | data | diverged file whose consumer blob shipped in the old release adopted safely |  | n/a | provenance match required |
| LC5 noop | test/lifecycle-noop.fixtures.ts | keep | required-behavior | marker == release -> zero commits, tree unchanged |  | n/a | |

### lifecycle-retired.fixtures.ts (file removed; rows merged)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| LR1 retired-removed | test/lifecycle-retired.fixtures.ts | merge-or-replace | required-behavior | top-level retired file removed | retirement.fixtures.ts A (retired-removed: same removal + sibling survival) | I4-SB1 | subset of retirement A |
| LR2 retired-deleted | test/lifecycle-retired.fixtures.ts | merge-or-replace | required-behavior | consumer-deleted retired path is a no-op | retirement.fixtures.ts C (retired-deleted: same + --check never names path) | I4-SB1 | subset of retirement C |
| LR3 nested-deleted | test/lifecycle-retired.fixtures.ts | merge-or-replace | required-behavior | retired file under .claude dir removed | retirement.fixtures.ts A (dir-scoped removal) | I4-SB1 | subset of retirement A |

### literal-paths.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| LP1 literal-paths | test/literal-paths.fixtures.ts | keep | data | glob-magic incoming names (fw[1].txt, a*.md) never match consumer files via wildcard pathspec |  | n/a | path escaping |

### marker-atomicity.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| MA1 install-fail-marker | test/marker-atomicity.fixtures.ts | keep | data | install failure with prior marker: marker not advanced |  | n/a | |
| MA2 install-fail-markerless | test/marker-atomicity.fixtures.ts | keep | data | install failure markerless: no marker written |  | n/a | |
| MA3 stage-fail-marker | test/marker-atomicity.fixtures.ts | keep | data | marker staging failure: marker not advanced |  | n/a | |
| MA4 stage-fail-markerless | test/marker-atomicity.fixtures.ts | keep | data | marker staging failure markerless |  | n/a | |
| MA5 commit-fail-marker | test/marker-atomicity.fixtures.ts | keep | data | rejecting pre-commit: marker unchanged, staged checkout left for recovery |  | n/a | |
| MA6 commit-fail-markerless | test/marker-atomicity.fixtures.ts | keep | data | rejecting pre-commit on adoption: no marker |  | n/a | |
| MA7 clean-update | test/marker-atomicity.fixtures.ts | keep | required-behavior | success control: marker committed atomically |  | n/a | |
| MA8 markerless-adoption | test/marker-atomicity.fixtures.ts | keep | required-behavior | success control: marker committed on adoption |  | n/a | distinct from MF2 (blob equality vs marker staging) |

### markerless-*.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| MF1 adopted-then-retired | test/markerless-adopted-then-retired.fixtures.ts | keep | data | adopted path retired by later release; consumer sibling survives |  | n/a | |
| MF2 markerless-adoption | test/markerless-adoption.fixtures.ts | keep | required-behavior | provenance-verified adoption installs incoming, writes marker, leaves issues/ |  | n/a | |
| MF3 consumer-authored | test/markerless-consumer-authored.fixtures.ts | keep | security | consumer-committed bytes at an incoming path refuse unmatched-overlap; --overwrite cannot clear a refusal |  | n/a | |
| MF4 crlf-commit | test/markerless-crlf.fixtures.ts | keep | security | committed CRLF bytes match no shipped tuple -> refusal |  | n/a | byte-exact provenance |
| MF5 crlf-dirty | test/markerless-crlf.fixtures.ts | keep | data | dirty CRLF worktree state untouched by refusal |  | n/a | |
| MF6 execbit | test/markerless-execbit.fixtures.ts | keep | security | mode change (100755) matches no shipped tuple -> refusal |  | n/a | mode is part of provenance |
| MF7 failed-adoption | test/markerless-failed-adoption.fixtures.ts | keep | data | install failure mid-adoption exits 1, recovery restores inventory |  | n/a | |
| MF8 first-parent | test/markerless-first-parent.fixtures.ts | keep | required-behavior | provenance walks first-parent release snapshots, not main |  | n/a | |
| MF9 main-only | test/markerless-main-only.fixtures.ts | keep | security | bytes on main but never released match nothing -> refusal |  | n/a | release history is the only trust basis |
| MF10 pre-adoption-untouched | test/markerless-pre-adoption-untouched.fixtures.ts | keep | data | adoption retires nothing; legacy path invisible to later update |  | n/a | |
| MF11 shallow-deepen | test/markerless-shallow.fixtures.ts | keep | required-behavior | depth-1 clone adopts after unshallow |  | n/a | |
| MF12 shallow-bogus | test/markerless-shallow.fixtures.ts | keep | required-behavior | bogus genesis stops exit 1, tree and marker untouched |  | n/a | |
| MF13 two-paths | test/markerless-two-paths.fixtures.ts | keep | required-behavior | provenance matches per-path, one blob at two paths both adopt |  | n/a | |

### ownership-files.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| OW1 ownership-survive | test/ownership-files.fixtures.ts | keep | data | consumer files inside owned dirs survive, never enter owned set |  | n/a | file-level ownership |
| OW2 ownership-check | test/ownership-files.fixtures.ts | keep | data | --check lists framework writes only, never names consumer paths |  | n/a | write: line contract (SKILL.md:26) |

### protected-paths.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| PP1 protected-paths | test/protected-paths.fixtures.ts | keep | security | committed and dirty .spec/ and issues/ paths survive byte-identical, absent from --check, never block |  | n/a | consumer private state |

### recovery.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RC1 recovery | test/recovery.fixtures.ts | keep | data | printed recovery pipeline restores worktree+index after install failure; dirty consumer file keeps bytes |  | n/a | |

### refusals.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RF1 dirty-marker | test/refusals.fixtures.ts | keep | data | dirty marker -> exit 1, tree unchanged |  | n/a | |
| RF2 nonempty-index | test/refusals.fixtures.ts | keep | data | staged changes -> exit 1 |  | n/a | |
| RF3 dirty-owned | test/refusals.fixtures.ts | keep | data | uncommitted owned-path edit -> exit 1 |  | n/a | local work preserved |
| RF4 paused-merge | test/refusals.fixtures.ts | keep | data | MERGE_HEAD != release -> exit 1, MERGE_HEAD untouched |  | n/a | |
| RF5 cherry-pick | test/refusals.fixtures.ts | keep | data | in-progress cherry-pick -> exit 1 |  | n/a | |
| RF6 rebase | test/refusals.fixtures.ts | keep | data | in-progress rebase -> exit 1 |  | n/a | |
| RF7 bad-remote | test/refusals.fixtures.ts | keep | security | tamdomasource at wrong URL -> exit 1 |  | n/a | pull-only trust anchor |
| RF8 incoming-spec | test/refusals.fixtures.ts | keep | security | incoming tree carrying .spec -> exit 1 |  | n/a | reserved path injection |
| RF9 incoming-issues | test/refusals.fixtures.ts | keep | security | incoming tree carrying issues -> exit 1 |  | n/a | |

### reserved-marker.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RM1 incoming-marker | test/reserved-marker.fixtures.ts | keep | security | release tree carrying the marker refused |  | n/a | marker forgery blocked |
| RM2 installed-marker | test/reserved-marker.fixtures.ts | keep | security | installed tree carrying the marker refused |  | n/a | |
| RM3 installed-spec | test/reserved-marker.fixtures.ts | keep | security | installed tree carrying .spec refused |  | n/a | |
| RM4 installed-issues | test/reserved-marker.fixtures.ts | keep | security | installed tree carrying issues refused |  | n/a | |

### retirement.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RT1 retired-removed | test/retirement.fixtures.ts | keep | data | retired file removed; consumer sibling in same dir survives byte-identical |  | n/a | survivor for LR1/LR3 |
| RT2 retired-overwritten | test/retirement.fixtures.ts | keep | data | consumer-edited retired file stops exit 2; --overwrite removes, commit body lists it |  | n/a | |
| RT3 retired-deleted | test/retirement.fixtures.ts | keep | required-behavior | already-absent path: run is a no-op and --check never names it |  | n/a | survivor for LR2 |

### root-check.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RC1 check-block-replaced-adopted | test/root-check.fixtures.ts | keep | required-behavior | --check prints shared: outcome lines per root-file policy |  | n/a | shared: vocabulary = SKILL.md:26 (D6) |
| RC2 check-block-removed-seed-skipped | test/root-check.fixtures.ts | keep | required-behavior | removed-block and seed-skipped outcomes printed |  | n/a | |
| RC3 check-exit2-lock-rebuilt | test/root-check.fixtures.ts | keep | required-behavior | shared exit-2 stop prints package.json key lines, --check still exits 0 |  | n/a | |
| RC4 check-exit1-refusal | test/root-check.fixtures.ts | keep | required-behavior | shared refusal prints refusal: lines and exits 1 before preview |  | n/a | |

### root-claude.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RCL1 sections-survive | test/root-claude.fixtures.ts | keep | data | consumer CLAUDE.md sections survive block replace byte-identical |  | n/a | |
| RCL2 consumer-block | test/root-claude.fixtures.ts | keep | data | consumer text inside block refuses naming move-outside fix |  | n/a | |
| RCL3 emptied-block | test/root-claude.fixtures.ts | keep | data | emptied block treated as consumer content -> refusal |  | n/a | |
| RCL4 missing-end | test/root-claude.fixtures.ts | keep | required-behavior | missing end marker -> exit 1 refusal |  | n/a | |
| RCL5 duplicate-begin | test/root-claude.fixtures.ts | keep | required-behavior | duplicated begin marker -> refusal |  | n/a | |
| RCL6 drop-keeps-text | test/root-claude.fixtures.ts | keep | data | dropped CLAUDE.md strips block, keeps consumer text |  | n/a | |
| RCL7 drop-removes-file | test/root-claude.fixtures.ts | keep | required-behavior | pure-block CLAUDE.md removed with the drop |  | n/a | |

### root-gitignore.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RG1 adoption | test/root-gitignore.fixtures.ts | keep | required-behavior | block adopted onto unmarked .gitignore |  | n/a | |
| RG2 markerless-adoption | test/root-gitignore.fixtures.ts | keep | required-behavior | markerless run adopts block |  | n/a | |
| RG3 block-replace | test/root-gitignore.fixtures.ts | keep | required-behavior | marked block replaced byte-exact |  | n/a | |
| RG4 block-edit | test/root-gitignore.fixtures.ts | keep | data | consumer edit inside block stops exit 2, --overwrite records |  | n/a | |
| RG5 single-marker | test/root-gitignore.fixtures.ts | keep | required-behavior | unmarked file with single marker refuses |  | n/a | |
| RG6 malformed-head | test/root-gitignore.fixtures.ts | keep | required-behavior | malformed marker block in HEAD refuses |  | n/a | |

### root-lock.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RL1 registry-smoke | test/root-lock.fixtures.ts | merge-or-replace | none | dead-registry failure signal is caught by every lock scenario; smoke adds no product guarantee | lock-kept (first registry consumer in file) | I4-SB3 | scenario block removed |
| RL2 lock-kept | test/root-lock.fixtures.ts | keep | data | consumer lock kept byte-exact on script-only release; dead-registry proves no install ran |  | n/a | |
| RL3 lock-incoming | test/root-lock.fixtures.ts | keep | required-behavior | incoming lock bytes taken |  | n/a | |
| RL4 lock-rebuilt | test/root-lock.fixtures.ts | keep | data | rebuilt lock accepted by frozen install |  | n/a | |
| RL5 lock-missing-dep | test/root-lock.fixtures.ts | keep | security | manifest naming a dep absent from registry refuses |  | n/a | |
| RL6 lock-file-spec | test/root-lock.fixtures.ts | keep | security | file:/link:/workspace:/git dep specs refused |  | n/a | local path exfil vector |
| RL7 lock-engines | test/root-lock.fixtures.ts | keep | required-behavior | engines.bun range check applied |  | n/a | |
| RL8 engines-no-lock | test/root-lock.fixtures.ts | keep | required-behavior | engines check works with no lock |  | n/a | |
| RL9 adding-divergent | test/root-lock.fixtures.ts | keep | data | divergent dep addition stops exit 2 |  | n/a | |
| RL10 adding-anchor | test/root-lock.fixtures.ts | keep | required-behavior | anchored dep added without stop |  | n/a | |

### root-markerless.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RM1 shared-mix | test/root-markerless.fixtures.ts | keep | data | 3-releases-behind markerless consumer: block replace, script take, consumer script+dep stay |  | n/a | |
| RM2 block-refused | test/root-markerless.fixtures.ts | keep | security | never-shipped block refuses exit 1 |  | n/a | |
| RM3 key-refused | test/root-markerless.fixtures.ts | keep | security | never-shipped package key refuses |  | n/a | |
| RM4 verbatim | test/root-markerless.fixtures.ts | keep | required-behavior | byte-exact shared root handling markerless |  | n/a | |

### root-meta.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RME1 gitignore | test/root-meta.fixtures.ts | keep | required-behavior | live repo .gitignore marker wrap matches shipped contract, six check-ignore probes hold |  | n/a | live-tree invariant |
| RME2 project-init | test/root-meta.fixtures.ts | keep | required-behavior | admin-project-init Step 2 names print-framework-block.ts |  | n/a | doc-code contract |
| RME3 print-block | test/root-meta.fixtures.ts | keep | required-behavior | print-framework-block emits the exact block |  | n/a | consumer: admin-project-init prepends output verbatim (SKILL.md:53, D6) |
| RME4 print-blockless | test/root-meta.fixtures.ts | keep | required-behavior | blockless run handled |  | n/a | same consumer |

### root-package-conflict.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| PC1 both-changed | test/root-package-conflict.fixtures.ts | keep | data | both-changed script key stops exit 2; --overwrite records key |  | n/a | |
| PC2 newly-claimed | test/root-package-conflict.fixtures.ts | keep | security | release claiming a consumer-owned key refuses |  | n/a | |

### root-package-fields.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| PF1 fields-preserved | test/root-package-fields.fixtures.ts | keep | data | consumer package.json fields survive field-changing release |  | n/a | |
| PF2 fields-refused | test/root-package-fields.fixtures.ts | keep | required-behavior | consumer-set type/engines conflict refuses |  | n/a | |
| PF3 fields-equal | test/root-package-fields.fixtures.ts | keep | required-behavior | equal fields pass |  | n/a | |
| PF4 fields-missing | test/root-package-fields.fixtures.ts | keep | required-behavior | incoming missing required fields refuses |  | n/a | |
| PF5 package-drop | test/root-package-fields.fixtures.ts | keep | data | release dropping package.json refuses |  | n/a | |
| PF6 lock-drop | test/root-package-fields.fixtures.ts | keep | data | release dropping bun.lock refuses |  | n/a | |

### root-package-keep.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| PK1 package-keep | test/root-package-keep.fixtures.ts | keep | data | consumer script + dep survive framework script change |  | n/a | |
| PK2 group-move | test/root-package-keep.fixtures.ts | keep | required-behavior | dep group move applied once |  | n/a | |
| PK3 group-move-stop | test/root-package-keep.fixtures.ts | keep | data | divergent group move stops exit 2 |  | n/a | |

### root-seed.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RS1 seed-kept | test/root-seed.fixtures.ts | keep | data | consumer .mcp.json + README.md survive byte-identical |  | n/a | |
| RS2 seed-created | test/root-seed.fixtures.ts | keep | required-behavior | absent seed created |  | n/a | |
| RS3 seed-drop-kept | test/root-seed.fixtures.ts | keep | data | dropped seed file stays |  | n/a | |

### root-worktree.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| RW1 seed-on-disk | test/root-worktree.fixtures.ts | keep | data | untracked .mcp.json left byte-identical and unstaged |  | n/a | |
| RW2 seed-on-disk-overwrite | test/root-worktree.fixtures.ts | keep | data | same under --overwrite |  | n/a | |
| RW3 symlink-plain | test/root-worktree.fixtures.ts | keep | security | symlink over tracked .gitignore refuses |  | n/a | symlink substitution |
| RW4 symlink-overwrite | test/root-worktree.fixtures.ts | keep | security | same under --overwrite |  | n/a | |
| RW5 dirty-claude-plain | test/root-worktree.fixtures.ts | keep | data | uncommitted edit outside block refuses |  | n/a | |
| RW6 dirty-claude-overwrite | test/root-worktree.fixtures.ts | keep | data | same under --overwrite |  | n/a | |

### scale.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| SC1 scale-install | test/scale.fixtures.ts | keep | required-behavior | 5,000-file release (>450KB NUL path list) installs without E2BIG |  | n/a | real failure mode (commit-body E2BIG history) |
| SC2 scale-edit-stop | test/scale.fixtures.ts | keep | required-behavior | consumer edit in bulk tree stops exit 2 |  | n/a | |

### transition-*.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| TF1 old-delta | test/transition-five.fixtures.ts | keep | required-behavior | five-skill consumer: old updater delta applies |  | n/a | real historical chain fe45d4f07 |
| TF2 old-forward-blocked | test/transition-five.fixtures.ts | keep | required-behavior | old updater cannot forward across the transition |  | n/a | |
| TF3 adopted | test/transition-five.fixtures.ts | keep | required-behavior | new runner completes adoption from old state |  | n/a | |
| TF4 forward | test/transition-five.fixtures.ts | keep | required-behavior | forward update completes through new runner |  | n/a | |
| TF5 transition-five | test/transition-five.fixtures.ts | keep | required-behavior | full five-skill chain end-to-end |  | n/a | |
| TS1 old-halted | test/transition-single.fixtures.ts | keep | required-behavior | single-skill old updater halts after merge (5234db466) |  | n/a | |
| TS2 abort-adopt | test/transition-single.fixtures.ts | keep | required-behavior | new runner completes through abort exception |  | n/a | |
| TS3 transition-single | test/transition-single.fixtures.ts | keep | required-behavior | single-skill chain end-to-end |  | n/a | |

### untouched.fixtures.ts

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| U1 untouched | test/untouched.fixtures.ts | keep | data | unstaged consumer edits, untracked and ignored files survive byte-identical |  | n/a | |

### schema-gate.fixtures.ts (new; proof for R7)

| id | file | verdict | guarantee | evidence | survivor | seeded-break | notes |
|---|---|---|---|---|---|---|---|
| SG1 clean | test/schema-gate.fixtures.ts | keep | required-behavior | no schema diff -> exit 0 |  | n/a | |
| SG2 unbumped-worktree | test/schema-gate.fixtures.ts | keep | required-behavior | uncommitted schema edit without bump -> exit 1 names path |  | n/a | seeded in fixture |
| SG3 unbumped-staged | test/schema-gate.fixtures.ts | keep | required-behavior | staged edit without bump flagged |  | n/a | |
| SG4 unbumped-committed | test/schema-gate.fixtures.ts | keep | required-behavior | branch-committed edit without bump flagged |  | n/a | |
| SG5 bumped-worktree | test/schema-gate.fixtures.ts | keep | required-behavior | same edit with bump -> exit 0 |  | n/a | |
| SG6 added | test/schema-gate.fixtures.ts | keep | required-behavior | untracked new schema reported added, not flagged |  | n/a | |
| SG7 deleted | test/schema-gate.fixtures.ts | keep | required-behavior | deleted schema reported, not flagged |  | n/a | |
| SG8 renamed-unbumped | test/schema-gate.fixtures.ts | keep | required-behavior | rename + body edit without bump flagged under new path |  | n/a | |
| SG9 missing-version | test/schema-gate.fixtures.ts | keep | required-behavior | schema without top-level version -> SchemaVersionError exit 1 |  | n/a | |

## Seeded-break records (I4)

### I4-SB1 (rows LR1-LR3, retirement merge)

- check: retired-path removal (retirement.fixtures.ts vs lifecycle-retired.fixtures.ts)
- guard: an owned path absent from incoming is removed; a removal bug must be caught by the survivor
- break: delete `operations.push({ kind: "remove", path: p })` (line 346) in scripts/run-factory-update.ts
- red-cmd: `bun test/retirement.fixtures.ts`
- red-output: `error: retired file still present` (line 47); lifecycle-retired.fixtures.ts fails identically at line 35 — same signal, subset confirmed
- green-cmd: `bun test/retirement.fixtures.ts`
- green-output: `retired-removed-ok / retired-overwritten-ok / retired-deleted-ok`

### I4-SB2 (row R7, schema-gate analysis proof)

- check: unbumped-path flag in analyze-schema-versions.ts
- guard: a schema byte change with unchanged top-level version must be flagged; a bumped change must pass
- break: change `change.preVersion === change.postVersion` to `!==` (line 217)
- red-cmd: `bun test/schema-gate.fixtures.ts`
- red-output: `schema-gate-unbumped-worktree: expected exit 1, got 0` (fixture stops there; with the inversion the bumped case is flagged instead — both directions broken)
- green-cmd: `bun test/schema-gate.fixtures.ts`
- green-output: 9 schema-gate-*-ok lines, exit 0

### I4-SB3 (row RL1, registry-smoke merge)

- check: hermetic registry serving packuments/tarballs (test/root-registry.ts)
- guard: a dead registry must be caught by the lock scenarios that consume it
- break: worker fetch returns 404 for every packument (Response.json(m) -> 404)
- red-cmd: `bun test/root-lock.fixtures.ts`
- red-output: `error: left-pad@1.0.0 failed to resolve` at genRegistryManifest — registry-smoke died first only because it ran first; lock-kept (the survivor) fails identically without it
- green-cmd: `bun test/root-lock.fixtures.ts`
- green-output: 9 lock-*-ok lines, exit 0

## Old->new proof mapping

| removed | surviving proof |
|---|---|
| lifecycle-retired.retired-removed-ok | retirement.retired-removed-ok (adds sibling-survival) |
| lifecycle-retired.retired-deleted-ok | retirement.retired-deleted-ok (adds --check silence) |
| lifecycle-retired.nested-deleted-ok | retirement.retired-removed-ok (dir-scoped removal) |
| root-lock.registry-smoke-ok | root-lock.lock-kept-ok et al. (registry consumers) |

## Additions

- test/schema-gate.fixtures.ts: 9 scenarios proving schema-producer-gate flags unbumped schema changes in worktree/index/commits and passes legitimate ones. Picked up automatically by run-fixtures.ts glob.

## package.json

Both owned script lines unchanged (test:factory-update, test:schema-version-bumps). No I3 proposals.
