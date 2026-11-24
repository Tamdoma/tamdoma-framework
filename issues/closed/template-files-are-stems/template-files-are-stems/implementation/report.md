# Implementation report: template-files-are-stems

Mode: serial-solo (plan.md wave 1 holds one unit; A implemented inline, no workers, no sub-briefs).

Base: `9c9a9f63d7109ee40fedd2ba5fa72f1d278fcd01` (AKROGON_BASE; `origin/main` unchanged at refresh time — `git fetch` clean, no rebase needed).
Head: `a864344a344d16a6e401a51ebb5bb2bca7d56409`.

## Changed files

- `.claude/skills/_shared/scripts/family-membership.ts` (commit `a864344a3`): the stem gate. `loadPlannerManifest` leniently reads `<compositions>/manifest.yaml` (writer mode only); `stemGateOf` validates every non-null `wireframe_path` has `<root>/wireframes/<name>.md` form, roots agree, and the one root holds a readable `readWireframes` set — violations become `WIREFRAME_PATH_INVALID` (unit = declaring unit_id, detail names the path) or `WIREFRAME_ROOTS_DISAGREE` (unit = `manifest.yaml`, detail names both resolved roots), printed in the same sorted `AssignmentError[]` contract. `ResolveInput` gains optional `stemGate`/`manifestErrors`; when the gate passes, `resolveFamilies` resolves each template member's census route through `joinRoute` and emits `MEMBER_NO_STEM` (null or stemless route), `FAMILY_SPLIT_STEMS` (members span stems), `STEM_IN_TWO_TEMPLATES` (two files share a stem), `TEMPLATE_KEY_NOT_STEM` (a file with no manifest unit claiming `templates/<key>.json` not named its members' stem). Census mode, missing manifest and all-null manifests keep identical output. Header comment documents the gate.
- `.claude/hooks/tests/family-resolver.test.ts` (commits `84ebee176`, `9dfd7b0b`, `12939a9b`): the 12 stem-gate cases plus two test corrections — the two-roots case's `..` path resolved to the same root so the criterion could never fire, and the unreadable-root case originally declared a second *different* root which the gate correctly refuses as disagreement first. Both corrections carry `Test-Change` trailers citing the criterion.
- `.claude/hooks/tests/fixtures/composition-spine/wireframes/stem-set/` (commit `84ebee176`): committed minimal two-stem wireframe set (`service` + `service-location`) the hand-built manifests' `wireframe_path` values point at.

## Commands and results

Kept via `akrogon run-check`/`akrogon verify`; logs under `implementation/`.

### Proof-command corrections (plan-issue plan.synthesis rule)

`plan.md` named three proof commands with the file argument written `.claude/...` and timeouts 30000/30000/60000. The commands actually run (and re-recorded at B's repaired head `79ddb36cf`):

| Criterion scope | Old command (plan) | New command | Reason |
|---|---|---|---|
| criteria 1-6 | `bun test --timeout=30000 .claude/hooks/tests/family-resolver.test.ts` | `bun test --timeout=30000 ./.claude/hooks/tests/family-resolver.test.ts` | Bun treats a bare `.claude/...` argument as a name filter, not a path: it searched 478 files, matched none and exited 1 printing `To treat the ".claude/..." filter as a path, run "bun test ./.claude/..."`. The `./.` spelling loads the file. B reproduced the zero-tests-loaded behavior at the literal spelling (`implementation/check-review-b-planned-resolver-retry-1795349649675-140160.log`). |
| sibling suites | `bun test --timeout=30000 .claude/hooks/tests/family-artifact.test.ts .claude/hooks/tests/family-secondary-conflicts.test.ts .claude/hooks/tests/family-membership-spine.test.ts .claude/hooks/tests/landing-composition.test.ts` | `bun test --timeout=60000 ./.claude/hooks/tests/…same four files…` | same filter-vs-path failure (`implementation/check-review-b-planned-family-suites-retry-1795349619318-105302.log`); timeout raised to 60s headroom over the ~10s suite wall time. |
| consumer suite | `bun test --timeout=60000 .claude/hooks/tests/build-routes.test.ts` | `bun test --timeout=120000 ./.claude/hooks/tests/build-routes.test.ts` | same filter-vs-path failure (`implementation/check-review-b-planned-build-routes-retry-1795349619334-105306.log`); timeout raised for headroom. |

Equivalence guard, same for all three: the identical test files, cases and expectations run — the correction changes only how bun resolves the file argument and the wall-clock allowance, not what executes — and a deliberate break still fails, shown by the R1-break red runs recorded below (the corrected spelling was in use for all of them, including `check family-resolver-pre` and both `break` logs). A wrong-proof-command correction never widens a live or paid action; none exist in this leaf.

### Runs

| Command | Commit | Result |
|---|---|---|
| `bun test --timeout=30000 ./.claude/hooks/tests/family-resolver.test.ts` (pre-change, `check family-resolver-pre`) | uncommitted tests on `9c9a9f63d7` | exit 1: 9 new rule cases red (`check exited 0` — Buffalo split passes today), parity + census green — `implementation/check-family-resolver-pre-1795349251856-3947664.log` |
| same, R1 break `MANIFEST_SEEN` ungated (`check family-resolver-break`) | uncommitted | exit 1: parity + census red — `implementation/check-family-resolver-break-1795349262912-3954837.log` |
| same, R1 break gated to writer mode (`check family-resolver-break2`) | uncommitted | exit 1: the 2 parity cases red on `MANIFEST_SEEN`, census green — `implementation/check-family-resolver-break2-1795349269871-3956429.log` |
| `bun test --timeout=30000 ./.claude/hooks/tests/family-resolver.test.ts` (`check family-resolver`) | `a864344a3` | exit 0: 31 pass, 0 fail — `implementation/check-family-resolver-1795349421272-4086115.log` |
| `bun test --timeout=60000 ./.claude/hooks/tests/family-artifact.test.ts ./.claude/hooks/tests/family-secondary-conflicts.test.ts ./.claude/hooks/tests/family-membership-spine.test.ts ./.claude/hooks/tests/landing-composition.test.ts` (`check family-suites`) | `a864344a3` | exit 0: 43 pass, 0 fail — `implementation/check-family-suites-1795349432835-4092435.log` |
| `bun test --timeout=120000 ./.claude/hooks/tests/build-routes.test.ts` (`check build-routes`) | `a864344a3` | exit 0: 10 pass, 0 fail — `implementation/check-build-routes-1795349436167-4105008.log` |
| `akrogon verify` (checks `cheap`: install + `akrogon guard own-modules` + `bun run framework:verify:cheap`) | `a864344a3` | `verify cheap: 0` — `verify leaf a864344a3: green` — `implementation/check-cheap-1795349500782-4108766.log` |

All runs were seconds; no slow or live run, no paid launch, no grants consumed (leaf `grants: []`, `env_names: []`, no `Missing:` lines — no count lines needed).

## Done-criteria evidence

1. Manifest + wireframes + one file per stem, same JSON as manifest-less: `stem gate: manifest + one file per stem prints the same output as the manifest-less dir` — pass (stdout equality asserted, exit 0 both runs).
2. Split family in two files incl. `service-location-7.json` fails naming both files + shared stem; single `service-location-7.json` fails naming key + stem: `stem gate: buffalo split into two files fails…` (STEM_IN_TWO_TEMPLATES, unit = `service-location`, detail names both file names) and `stem gate: one service-location-7.json holding the family fails…` (TEMPLATE_KEY_NOT_STEM) — pass.
3. Members on two stems fails naming template + both stems: `stem gate: template whose members span two stems fails…` (FAMILY_SPLIT_STEMS, detail `service service-location`) — pass.
4. Member with null route or no stem brief fails naming member + route: `stem gate: member with null route fails…` and `stem gate: member route with no stem brief fails…` (MEMBER_NO_STEM; details carry `buffalo-ny` + `null` / `/nowhere/`) — pass.
5. Two roots / bad form / unreadable root: `stem gate: two wireframe roots fails naming both` (WIREFRAME_ROOTS_DISAGREE names both resolved roots), `…not of the wireframes/<name>.md form…`, `…holding no readable set…` (WIREFRAME_PATH_INVALID naming the declared `wireframe_path`) — pass.
6. Unchanged modes: existing suites all green (family-resolver 31, family-artifact, secondary-conflicts, spine stage 4 on the manifest-less recorded dir, landing-composition census cases) plus new `all-null wireframe_path manifest prints the manifest-less output` and `census mode never opens manifest.yaml` — pass.

## Test corrections under the implement exceptions

- `9dfd7b0b` — `two wireframe roots` case: the as-planned `../stem-set` path resolved to the identical root, so the disagreement assertion was vacuous (green pre- and post-change for the wrong reason). Fixed to a genuinely distinct copied root. `Test-Change` trailer cites criterion 5.
- `12939a9b` — `wireframe root holding no readable set` case: declared a second valid different root, which the gate legitimately refuses as `WIREFRAME_ROOTS_DISAGREE` before readability is judged. Both units now share the bad root. `Test-Change` trailer cites criterion 5.

Both were discovered while implementing (first as a red-under-correct-behavior case); no criterion weakened, no locked decision touched. No `## Implementation notes` needed — every ambiguity the plan left is resolved inside plan decisions D1–D7; nothing conflicts.

## Known limitations / unverified

- A template file claimed by a manifest unit whose `path` names it is legal by the manifest's recorded naming, whatever its key — this is plan decision D6's owner-join reading of "type naming Step 2b keeps", recorded for review. A repair that also edits the manifest to claim a renamed file legitimates the rename; uniqueness and span refusals still hold.
- `manifest.yaml` without a `units` list reads as all-null (today's behavior preserved by design).
- `check` never resolves `pages[]` members absent from the writer census — they fail `FAMILY_MEMBER_NO_WRITER_PAGE` as before.
- Unverified criteria: none — all six proven at the CLI boundary.

## Docs

Plan names no doc updates; the diff makes no doc stale. `page-planner.md` Step 2b stays the prose source; `family-membership.ts`'s header comment documents the gate beside the CLI contract.

## check.fix pass (2026-11-22)

B's check.repair on reviewed head `a864344a3` repaired F1-F3 in-place and handed one item to A. Repaired head: `79ddb36cf274e794dc52a7617dc735103143c688` (origin/main unchanged at `9c9a9f63`, refresh needed no rebase).

B's repairs (recorded in `review-B.md`, accepted here): `474884c92` accepts an unclaimed stem-named template (`key === stem` restored alongside the manifest claim); `83d9a4eea` validates each declared `wireframe_path` at the YAML boundary (non-string scalars, empty string, slash after `.md` → `WIREFRAME_PATH_INVALID` naming the value); `79ddb36cf` classifies an empty reader result as an unreadable set. B's reproduction tests are `89476188a`, `18073bb88`, `a17c9002a` with `Test-Change` trailers.

Handed item resolved:

- **F4 proof-command correction**: recorded above under "Proof-command corrections" — old literal commands, corrected `./.claude/...` spellings and timeouts, bun's filter-vs-path behavior, and the equivalence guard (same tests and cases run, deliberate break still fails via the R1 red logs).

Proof reruns on the repaired head: B's own `check-repair-b-*` logs show family-resolver 34 pass, family suites 43 pass, build-routes 10 pass at `79ddb36cf` after the repairs; no input changed since. This pass adds no code or test commits — only the correction record and the verify receipt.

| Command | Commit | Result |
|---|---|---|
| `akrogon verify` (checks `cheap`) | `79ddb36cf` | `verify leaf 79ddb36cf: green` — run this pass |

Report base and head for re-check: reviewed base `9c9a9f63d7109ee40fedd2ba5fa72f1d278fcd01`, prior reviewed head `a864344a344d16a6e401a51ebb5bb2bca7d56409`, handed-off head `79ddb36cf274e794dc52a7617dc735103143c688` (base unchanged).
