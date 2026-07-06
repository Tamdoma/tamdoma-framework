# Position

Codex's implementation position is that this issue should be executed as a small lifecycle-module change plus a deliberately wide but mechanical skill-text update. The current implementation brief is still scaffold prose, but the planning synthesis is specific enough to drive execution: add `resolve <slug>` as a read-only CLI verb, preserve explicit `phase issue` and `phase series` behavior, and update the lifecycle skills so bare-slug callers use the resolver instead of guessing topology.

The code should be authored in the payload origin first, at `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts`, then synced into `issues/.scripts/lifecycle.ts` through the existing payload sync lane; the two lifecycle files are byte-identical today, and `.claude/workflow/scripts/pull-init-issues-payload.ts` already delegates to the global `sync-payload.ts` script. `.claude/workflow/scripts/pull-init-issues-payload.ts`

The resolver should reuse existing lifecycle primitives instead of creating a parallel model: `resolveControlRoot` for authority, `markerSlugToLeaf` for marker input normalization, `discoverSeriesStates` for series enumeration, and `readIssuePhase` / `readSeriesLeafPhase` for final output. `issues/.scripts/lifecycle.ts`

The implementation should keep the planning synthesis' house-style error decision: use plain `Error` messages that are lifecycle-authored and specific, but do not add a new error class or a resolver-only CLI catch/print lane. The live `runCli` branch currently throws plain `Error` for usage problems and has no custom presentation layer. `issues/.scripts/lifecycle.ts`

# Recommended Direction

1. Add a pure candidate collection path near the existing phase readers.

   Recommended shape:
   - Normalize marker-form input once when it matches `^\d{2}[ps]-`, keeping both `inputSlug` and `lookupSlug`.
   - Resolve the control root with the same pattern used by phase readers.
   - Probe `issues/open/<lookupSlug>/state.yaml` with `fs.existsSync` for the standalone candidate.
   - Iterate `discoverSeriesStates(controlRoot, controlConfig)` and collect every series whose `leaves` map contains `lookupSlug`.
   - For one candidate, delegate to the explicit reader and return the existing JSON shape verbatim.
   - For zero candidates, throw one plain `Error` naming the input slug, the normalized lookup slug when different, and the two searched surfaces.
   - For multiple candidates, throw one plain `Error` enumerating explicit retry forms.

   This keeps identity and output behavior in one place: series leaves still report `"target":"series"` because `readSeriesLeafPhase` owns that shape today. `issues/.scripts/lifecycle.ts`

2. Guard both explicit phase readers.

   `readIssuePhase` and `readSeriesLeafPhase` currently read their state files directly, so a wrong explicit topology can still surface raw ENOENT after `resolve` exists. Add a narrow `fs.existsSync` check before each `fs.readFileSync`, with a single-sentence plain `Error` that names the expected state path. Do not guard malformed YAML or missing leaf entries beyond the existing parser and `current === undefined` behavior. `issues/.scripts/lifecycle.ts`

3. Add a strict `resolve <slug>` CLI branch beside `phase`.

   The branch should reject missing or extra args with `Usage: lifecycle.ts resolve <slug>`, then log `JSON.stringify(resolveSlug(execRoot, slug))`. Keep `phase issue` and `phase series` unchanged so all existing explicit callers and tests retain their shape. `issues/.scripts/lifecycle.ts`

4. Extend the embedded self-test fixture, not live issue data.

   The current self-test already builds temporary fixture repos and asserts phase-reader shapes, so the new resolver tests should stay inside that fixture lane. The docs explicitly keep mutable `issues/open/**` out of framework verification and treat the lifecycle module's `--self-test` lane as fixture-only and verification-safe. `.claude/docs/framework-overview.md`

5. Update the ten skill texts after the lifecycle command is real.

   Replace the bare-slug fresh-read mandate in merge-issue, check-issue, implement-issue, consult-issue, and explain-issue across both `C:/Users/ijura/.claude/skills/` and `C:/Users/ijura/.codex/skills/`. The current skill texts still instruct callers to use `phase issue <slug>` or `phase series <series> <leaf>` for fresh phase derivation, which is the exact topology guess this issue is removing.

# Risks

- The implementation brief has not yet been synthesized into an execution-grade checklist. Codex can still form this position from the planning synthesis, but implementation synthesis should expand the scaffold before `implement-issue` runs.
- Ambiguity handling can be accidentally under-tested if only one collision shape is covered. Keep both standalone-plus-leaf and leaf-in-two-series fixtures because they exercise different candidate sources.
- Marker-form not-found messaging is easy to flatten. Preserve both names in the error when input was `03s-example` and lookup used `example`, so the operator can see what was normalized.
- Do not accidentally catch `discoverSeriesStates` parse failures. A malformed series `state.yaml` is a setup error, not a not-found result.
- The skill-text diff is broad and outside the repo tree. Verification needs targeted reads after editing so one mirror does not keep teaching the old crash-prone command.

# Simpler Alternative

The only simpler implementation worth considering is to add existence guards to `readIssuePhase` and `readSeriesLeafPhase` and stop there. That would remove the raw ENOENT symptom, but it would leave every slug-only caller guessing topology and then recovering manually. I do not recommend it because it fails the main outcome sought in the planning decision.

# Checklist

- [ ] Edit `C:/Users/ijura/.claude/skills/init-issues/payload/issues/.scripts/lifecycle.ts` first.
- [ ] Add `resolveSlug` or an equivalently narrow helper near the existing phase-read helpers.
- [ ] Normalize marker-form input once and search only the plain leaf slug.
- [ ] Collect standalone and series candidates without parsing unrelated issue directories as series beyond the existing `discoverSeriesStates` behavior.
- [ ] Delegate single candidates to `readIssuePhase` or `readSeriesLeafPhase`.
- [ ] Add missing-state existence guards to both explicit phase readers.
- [ ] Add `runCli` dispatch for `resolve <slug>` with strict arity.
- [ ] Add self-test assertions for standalone hit, plain leaf hit, marker leaf hit, not-found, marker not-found, standalone-plus-leaf ambiguity, leaf-in-two-series ambiguity, bad `resolve` arity, and unchanged explicit phase shapes.
- [ ] Run the payload lifecycle self-test.
- [ ] Sync the payload into this repo and verify payload/local lifecycle hashes match.
- [ ] Run the repo lifecycle self-test.
- [ ] Update all ten listed skill files in both global mirrors.
- [ ] Verify every edited skill now names `resolve <slug>` for slug-only phase reads while retaining explicit forms for known topology.
- [ ] Verify each Claude/Codex skill mirror pair differs only by role wording after the edit.

## Rebuttal Addendum

Claude's implementation position strengthens the execution plan without changing the core design. I agree with the payload-origin-first sequence, the `resolveSlug` placement beside the phase readers, delegation back to `readIssuePhase` / `readSeriesLeafPhase`, and the decision not to refactor reader signatures just to save one extra `resolveControlRoot` pass. That tradeoff fits the existing command-line lifecycle module: `resolveControlRoot` is already the authority boundary, and the resolver is human-frequency CLI plumbing, not a hot loop. `issues/.scripts/lifecycle.ts`

I would adopt Claude's three concrete additions into synthesis:

- Add the inert-module help-line update when adding the `resolve` branch. The existing fallback string enumerates available verbs, so leaving out `resolve` would create a small but real discoverability drift. `issues/.scripts/lifecycle.ts`
- Put resolver self-tests in a fresh fixture repo instead of appending them to the long mutated fixture already used by earlier assertions. Claude is right that `createFixtureRepo` already contains the standalone-plus-leaf ambiguity case for `sample`, while `folder` gives the clean series-leaf case; using a fresh resolver fixture keeps those cases legible and less order-sensitive. `issues/.scripts/lifecycle.ts`
- Do not call `assertSeriesMatchesPhysical` during slug resolution. The phase reader does not do that today, and lookup should be based on canonical series state, not blocked by unrelated physical-artifact drift. `issues/.scripts/lifecycle.ts`

The one wording correction I want synthesis to preserve is that the implementation scaffold still says "typed errors" in the inherited requested change, while planning resolved that into plain `Error` messages with lifecycle-authored single-sentence text and no new error class. Claude's position follows the resolved design; the synthesized implementation plan should rewrite that inherited wording so implement-issue does not accidentally re-open a settled fork.

I also prefer keeping the normalization return shape boring and explicit: carry both `inputSlug` and `lookupSlug` through candidate collection, with `lookupSlug` always populated. Whether that is a tiny helper or inline local constants is not important; the invariant is that marker form is normalized once, only the plain leaf slug is searched, and marker-form not-found text names both forms. `markerSlugToLeaf` and `artifactMarkerSlug` already show the marker vocabulary the implementation should reuse. `issues/.scripts/lifecycle.ts`

Net: Claude's position is compatible with Codex's, and its fixture/help-line details should be merged. I do not see a remaining implementation fork that needs operator choice before synthesis.

## Addendum Log

- 2026-07-06: Scaffold created during consult-issue import.
- 2026-07-06: Codex independent implementation position written from the implementation scaffold, synthesized planning brief, and live lifecycle/payload surfaces.
- 2026-07-06: Codex implementation rebuttal written against Claude's independent implementation position; accepted the fresh resolver fixture, inert help-line, and no-physical-audit refinements.
