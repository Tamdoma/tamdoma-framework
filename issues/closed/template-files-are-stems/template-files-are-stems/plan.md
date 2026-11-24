# Plan: template-files-are-stems

Pass: plan.synthesis, slot A. Repo: framework. Worktree: `/home/ivan/.akrogon/worktrees/framework/template-files-are-stems` on branch `template-files-are-stems` at base 9c9a9f63d7.

Scope: `.claude/skills/_shared/scripts/family-membership.ts` `check` learns the one-template-per-stem rule of `page-planner.md` Step 2b. When `<--compositions>/manifest.yaml` exists (writer-manifest mode only) and at least one unit carries a non-null `wireframe_path`, `check` resolves each template's members' stems through the shared wireframe reader and refuses splits. No skill prose changes; `check` output is byte-identical when the rule is not triggered.

## Read first

- `.claude/skills/_shared/scripts/family-membership.ts` — the file under change; `resolveFamilies`, `loadCompositions`, `check`, `AssignmentError`.
- `.claude/skills/_shared/libraries/wireframe/wireframe.ts` — `readWireframes(w)`, `joinRoute(set, route)`, `WireframeError` codes `ROUTE_STEM_MISSING`/`ROUTE_STEM_AMBIGUOUS`/`LAYOUT_INVALID`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` resolves `/.spec/...` via spec-root override and `/.temp/`-style repo markers via `repoRoot()`; absolute paths stay absolute.
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — Step 2b and "Write Manifest": manifest sits at `output_path` beside `custom/`+`templates/`; every `custom`/`template` unit carries `wireframe_path: <wireframes_path>/wireframes/<stem>.md`; landing units `null`; unsplit template `unit_id` is the lowercase type name, split is `unit_id: <stem>`, `path: templates/<stem>.json`.
- `.claude/hooks/tests/family-resolver.test.ts` — the suite the new cases extend (spawns the real CLI, tmp dirs via `mkdtempSync`+`cpSync`).
- `.claude/hooks/tests/fixtures/composition-spine/` — `happy/` (check inputs), `live/wireframes/` (a committed readable wireframe set: stems `service`, `about`, `secondary`), `recordings/design-compose-batch/artifacts/manifest.yaml` (real `wireframe_path` values).
- `.claude/hooks/tests/landing-composition.test.ts` — census-mode `check` invocations and the 4-file synthetic census shape.
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — in-process `resolveFamilies` consumer that must keep today's behaviour.

## Decisions

- D1 — Manifest discovery: writer-manifest mode only. `check` looks for `<compositions>/manifest.yaml`. Absent → today's behaviour exactly. Census mode never opens it (landing manifests carry all-null paths anyway). A manifest with zero non-null `wireframe_path` values (including a manifest without a `units` list) → today's behaviour exactly.
- D2 — Manifest gate (new `AssignmentError`s, producer `planner`, sorted into the same output array):
  - For each unit with non-null `wireframe_path`, the path must have the form `<root>/wireframes/<name>.md` (final segment `<name>.md` non-empty, its parent dir named `wireframes`, root non-empty). Otherwise `WIREFRAME_PATH_INVALID`, unit = the manifest `unit_id`, detail names the `wireframe_path` value.
  - Distinct `<root>`s across units → one `WIREFRAME_ROOTS_DISAGREE` error, unit = `manifest.yaml`, detail names both root values.
  - With one root, it is resolved with `resolveRepoPathField` (`/.spec/…` → spec root incl. `TAMDOMA_TEST_SPEC_ROOT`, `/.temp/…` → `repoRoot()`, else absolute). `readWireframes(root)` throwing → `WIREFRAME_PATH_INVALID`, unit = the declaring `unit_id`, detail names the `wireframe_path` plus the reader's message. Per-unit so duplicated unreadable declarations emit one error each.
  - If the gate produced errors, stem rules do not run; `check` unions gate errors with the ordinary assignment errors (families still resolved without wireframes), prints the sorted array, exit 1. This keeps the "AssignmentError[] JSON array" output contract for every refusal.
- D3 — Stem rules (run only when the gate passed, i.e. `ResolveInput` gains optional `stemGate: { set: Wireframes; manifestUnits: { unit_id; path }[] }`; `resolveFamilies` callers that don't pass it, e.g. `image-slot-assignment`, keep today's behaviour):
  - For each template `t` (sorted loop, skipping `EMPTY_FAMILY`): map `pages[]` → writer census unit → `unit.route`. `route === null` → `MEMBER_NO_STEM`, unit = member id, producer `composer`, detail names member and `null` route. `joinRoute(set, route)` throwing `WireframeError` → `MEMBER_NO_STEM`, unit = member id, detail names member, the route, and the reader message. Member absent from census → skipped (already `FAMILY_MEMBER_NO_WRITER_PAGE`).
  - `stems(t)` = distinct resolved stems. `|stems| > 1` → `FAMILY_SPLIT_STEMS`, unit = `t.key`, producer `composer`, detail names the template and all stems; no further stem checks for that template.
  - `|stems| == 1`: stem enters the cross-template uniqueness map. Uniqueness: a stem held by >1 template → one `STEM_IN_TWO_TEMPLATES` error, unit = the stem, producer `composer`, detail names the stem and both file names (`<key>.json`).
  - Key rule (owner-join, D6): a template file with no manifest unit whose `path` equals `templates/<key>.json` must satisfy `key === stem`; violation → `TEMPLATE_KEY_NOT_STEM`, unit = `t.key`, producer `composer`, detail names key and stem.
- D4 — New error codes: `WIREFRAME_PATH_INVALID`, `WIREFRAME_ROOTS_DISAGREE`, `MEMBER_NO_STEM`, `FAMILY_SPLIT_STEMS`, `TEMPLATE_KEY_NOT_STEM`, `STEM_IN_TWO_TEMPLATES`. Alphabetical order under the existing `unit`/`error` sort; no existing code's text changes.
- D5 — Wireframe fixture: committed set `.claude/hooks/tests/fixtures/composition-spine/wireframes/stem-set/` with two stems `service` (routes `/plumbing-repair/`, `/drain-cleaning/`, `/water-heaters/`, `/leak-detection/`, `/sewer-repair/` — happy's routes) and `service-location` (routes `/buffalo-ny/`, `/rochester-ny/`). Minimal valid shape per `readWireframes`: `wireframes/<stem>.md` with `## Sections` `1. hero`, `wireframes/briefs/<stem>.yaml` (matching `required_sections`, `routes`), `_section-source-map/<stem>.yaml`. Tests point `manifest.yaml` `wireframe_path` at `<set>/wireframes/<stem>.md` absolute paths.
- D6 — "Type naming Step 2b keeps" = the planner manifest's own record: a template file is claimed when a manifest unit's `path` is `templates/<key>.json`, and a claimed file's basename is by construction the naming Step 2b kept (unsplit: lowercase type name; split: stem). So the key rule reduces to: unclaimed files must be named their members' stem. `templateType` is not consulted — a fabricated field would pass under it, while the manifest claim cannot pass for `service-location-7.json` because no unit's path names it. Review note: manifest units whose `path` is edited to claim a renamed file legitimize that rename — that is the manifest's recorded naming authority, per Step 2b.
- D7 — `resolveFamilies` signature: `ResolveInput` gains `stemGate` (D3) and `manifestErrors` (D2's gate errors, appended into `errors` before sort) — keeps union+sort in one place. `check` builds the gate only in writer mode when `<compositions>/manifest.yaml` exists.
- D8 — Criterion proofs all run at the CLI boundary in `family-resolver.test.ts` with `mkdtempSync` hand-built dirs (design's locked choice; no recording is consumed).

## Open-for-the-plan answers (design)

- Type-named key form: lowercase `templateType` → `unit_id` → `templates/<unit_id>.json`; verified on `recordings/design-compose-batch/artifacts/manifest.yaml` (`unit_id: service`, `path: templates/service.json`, `templateType: SERVICE`). Resolved by D6 owner-join.
- Project root for `/.spec/...`: resolved through `resolveRepoPathField` — `repoRoot()` from cwd (callers run at project root) with `TAMDOMA_TEST_SPEC_ROOT` override for `.spec`; `/.temp/...` joins `repoRoot()`. Absolute paths (the committed recordings' form) resolve as themselves.
- Other tests passing a manifest-bearing `--compositions` dir: none. `family-membership-spine` stage 4 passes `…/artifacts/compositions` (manifest sits in `artifacts/`); `build-routes`, `family-artifact`, `family-secondary-conflicts`, `family-resolver` pass manifest-less dirs; `client-voice-spine` Gate 0 passes `finalize/output` (a `manifest.yaml` with `wireframe_path: null`) in census mode, which D1 excludes. `oversized/manifest.yaml`'s `wireframe_path` (`/.claude/...wireframe.md`, non-conforming form) is only read by `batch-lane.ts fit`, never by `check`.
- Input a test lacks: none — all inputs are hand-built.

## Brief/design conflict notes

None standing. Design wins where the brief's "type naming" is ambiguous — resolved as D6.

## File/criterion checklist

Single owned surface; one wave, one unit (serial-solo — A implements, no workers).

### Wave 1, unit U1 (A inline)

Owns: `.claude/skills/_shared/scripts/family-membership.ts`; `.claude/hooks/tests/family-resolver.test.ts`; new fixture dir `.claude/hooks/tests/fixtures/composition-spine/wireframes/stem-set/`; leaf `implementation/` artifacts.

Shared test resource: none (tmp dirs under `os.tmpdir()`).

Depends on: nothing.

Steps:
1. Commit 1 (tests first, red evidence below): fixture wireframe set + new cases in `family-resolver.test.ts`. File header comment update is product code — it lands with the implementation commit, not this one.
2. Commit 2: `family-membership.ts` — planner-manifest loader, gate (D2), `stemGate`/`manifestErrors` on `ResolveInput`, stem rules (D3), header comment documenting the manifest gate; no other behavior change.
3. Run the criterion commands and the existing family suites.

## Criterion proofs

Proof command for every criterion: `akrogon run-check --name <label> -- bun test --timeout=30000 .claude/hooks/tests/family-resolver.test.ts` (configured toolkit `bun:test`; one run covers all criteria; per-criterion filters listed for rerun granularity). Boundary: real `family-membership.ts` CLI in a spawned bun process on hand-built dirs. Size: seconds. Rerun trigger: any change to `family-membership.ts`, the wireframe library, or the fixture set. State before: pre-change file (all new rule cases fail). After: all green.

| # | Criterion | Test (proves) | Pre-change state |
|---|-----------|---------------|------------------|
| 1 | Manifest + wireframes + one file per stem passes with identical JSON | `stem gate: manifest + one file per stem prints the same output as the manifest-less dir` — builds dir A (templates `service.json` [service stem] + `service-location.json` [service-location stem], manifest claiming both, `wireframe_path`s into stem-set) and dir B (same, no manifest); `assert stdout` equal and `code === 0` | green today → shown red via temporary break R1 |
| 2 | Split family in two files fails naming both + stem; single `service-location-7.json` fails naming key + stem | `stem gate: buffalo split into two files fails STEM_IN_TWO_TEMPLATES naming both files and the stem`; `stem gate: one service-location-7.json fails TEMPLATE_KEY_NOT_STEM naming key and stem` | red (exit 0 today) |
| 3 | Members on two stems fails naming template + both stems | `stem gate: template spanning service and service-location fails FAMILY_SPLIT_STEMS` | red |
| 4 | Null route or route with no brief fails naming member + route | `stem gate: member route null fails MEMBER_NO_STEM`; `stem gate: member route with no stem brief fails MEMBER_NO_STEM` | red |
| 5 | Two roots / bad form / unreadable root fail naming the paths | `stem gate: two wireframe roots fails WIREFRAME_ROOTS_DISAGREE naming both`; `stem gate: wireframe_path not in wireframes/<name>.md form fails WIREFRAME_PATH_INVALID`; `stem gate: wireframe root with no wireframe set fails WIREFRAME_PATH_INVALID` | red |
| 6 | Census mode, missing manifest, all-null manifest unchanged | existing census tests (`landing-composition.test.ts` criterion 4; `family-membership-spine` stage 4 on the manifest-less dir) + new `stem gate: all-null wireframe_path manifest prints the manifest-less output` + `stem gate: census mode ignores manifest.yaml` (census dir + `custom/landing-page.json` + a malformed `manifest.yaml` that would throw if read → code 0, standard census output) | parity parts green today → shown red via R1; census case green (probes the D1 boundary) |

R1 temporary break for the pre-green parity tests (recorded, then discarded): make `check` emit a bogus `AssignmentError` whenever `<compositions>/manifest.yaml` exists. Criterion-1 and criterion-6 all-null tests go red (manifest dir now fails where manifest-less passes); criterion-6 census case also goes red if break placed before the census branch — placed after mode selection so only writer mode breaks.

## Condition checks (per done-criterion conditions)

- "every member resolves to one stem" — decision D3 per-member join; violation: loop reads only `pages[0]` or skips. Case: criterion-3 test (second member carries the different stem) fails under that break. Shown red below as part of the pre-change run (missing behavior).
- "no two files hold the same stem" — violation: uniqueness keyed on `t.key` instead of stem. Case: criterion-2 split test (`service.json` + `service-location-7.json` share `service-location`) — keys differ, stem equal. Same break class as above; test red pre-change.
- "key equals stem or kept naming" — violation: check reads `templateType` as the allowed naming. Case under break: `service-location-7.json` with `templateType: 'SERVICE-LOCATION-7'` passes under a `key === templateType` implementation — covered by test asserting `templateType: 'SERVICE-LOCATION'` fails (the committed fixture's field), plus asserting the passing type-named file is manifest-claimed (criterion 1).
- "manifest read only in writer mode, only when present and non-null" — violation: unconditional manifest open. Case: criterion-6 census + malformed manifest stays green.
- "roots must agree; path must have wireframes/<name>.md form; root must hold a readable set" — three refusals, three tests (criterion 5).
- Output contract: every refusal stays a sorted `AssignmentError[]` on stdout exit 1 (existing `parseErrors` shape asserts reused).

## Docs

Affected docs: none. The brief requires no skill prose change; `family-membership.ts`'s own header comment gains one paragraph describing the manifest gate (code-adjacent, same file).

## Credentials / grants

`akrogon status` reports `env_names: []`, no `Missing:` lines, `grants: []`. The leaf has no paid, live, or credentialed operation: all proofs are local `bun test` runs spawning the CLI. No count lines needed.

## Verification for implement end

- `akrogon run-check --name family-resolver -- bun test --timeout=30000 .claude/hooks/tests/family-resolver.test.ts`
- `akrogon run-check --name family-suites -- bun test --timeout=30000 .claude/hooks/tests/family-artifact.test.ts .claude/hooks/tests/family-secondary-conflicts.test.ts .claude/hooks/tests/family-membership-spine.test.ts .claude/hooks/tests/landing-composition.test.ts`
- `akrogon run-check --name build-routes -- bun test --timeout=60000 .claude/hooks/tests/build-routes.test.ts`
- `bun run framework:verify:cheap` via the configured `cheap` check is left to `akrogon verify` at merge; A may run it if a failure is suspected.

## Red-run log (planning)

- `check family-resolver-pre: 1 implementation/check-family-resolver-pre-1795349251856-3947664.log` — pre-change `bun test --timeout=30000 ./.claude/hooks/tests/family-resolver.test.ts`: all 9 new stem-rule cases fail `check exited 0` (the rule is absent, the Buffalo split passes today); the 2 parity tests and the census test pass, plus all 19 pre-existing tests.
- `check family-resolver-break2: 1 implementation/check-family-resolver-break2-1795349269871-3956429.log` — R1 break applied (writer-mode `check` emits `MANIFEST_SEEN` whenever `<compositions>/manifest.yaml` exists, gated `!censusMode`): `manifest + one file per stem` and `all-null manifest` both fail `exited 1 MANIFEST_SEEN`, census case stays green; the 9 rule cases stay red under any implementation shape. Break reverted immediately after; `git diff` on `family-membership.ts` is empty. (A first ungated variant also red on census, `check family-resolver-break: 1 implementation/check-family-resolver-break-1795349262912-3954837.log`, and was corrected to the mode gate.)

## Implementation notes

- 2026-11-22: Treat a shared-reader result with zero stems as an unreadable set in the manifest gate. Brief criterion 5 requires the refusal to name the declared path when the root holds no readable wireframe set.
