# Leaf review, slot B

Checked at HEAD on 2026-11-23. Paths are under `.claude/`. Disagreements only.

## All leaves

- L0, `sources` are split per leaf. `shapes.md` `### state.yaml` says "every leaf beneath that owner carries its exact identity in sources", and the owner is an issue or an epic. Under issue `step-outcome`, `admission-reads-phase` lists only #859. Fix: every leaf of an owning issue lists each report that issue owns, or name each report's owner.

## halt-record

- H1, DC5's grep misses the hook's own name for this case. `hooks/posttool/skill-completion.ts:965` emits code `killed-run-no-log` with "treating the run as killed". The pattern `"killed run"` has a space. Fix: rename that code and message in this leaf, and grep `killed.run`.
- H2, DC5's proof names tests ("accept the new prefix in their existing tests") and its grep clause cannot hold: the four readers must keep the old prefix for dead-session records, so they stay in the list. Fix: state the result per reader. A `NO_LOG` record replays through `recheck-completion.ts` and counts in `isKilledRecord` as a killed record does today.
- H3, missing design line. The completion failure code is a closed union (`skill-completion.ts:188`), and a halt code is free text. Fix: add `Open for the plan:` for how the halt code travels, as a field beside the code or a widened type.

## admission-reads-phase

- A1, DC3's proof ("an existing test, or one fixture call") names no result. Fix: one `recheck-completion.ts` call for a non-current phase prints "phase <x> is not current (<y>)".
- A2, DC1 names a test count ("one test"). Fix: drop it.

## shell-stall-notice

- S1, false at HEAD. The notice does not fire "for `child-not-terminal`". It fires only when `rejudge !== null` (`hooks/posttool/subagentstop-skill.ts:142`), and `rejudge` is computed only when every condition is `child-not-terminal` (`:114-118`). Extending the `every` predicate queues nothing for a shell. Fix: the design names a separate branch for conditions holding `shell-running`, outside the `rejudge` gate, with its own line text. Today's text says "suspended on background children".
- S2, missing consumer. The recorded p10 stop is a normal wait: `hooks/tests/fork-terminal-stop.test.ts:513` says the stop after the shell clears completes. The notice now fires on every such wait. Fix: `Open for the plan:` what happens to a queued notice when the stop later completes, and a criterion that the full p10 replay ends with no pending notice.
- S3, unneeded proof. DC2's "no kill call" proves the absence of code that does not exist, and the p10 test already shows `suspended` (`:513-528`). Fix: drop DC2.

## phase-close-commit

- C1, unchecked reuse. `commitStepOutputs` takes a frozen file list as "the only candidacy source" and turns changed paths under unproven roots into holds (`hooks/infrastructure/step-commit.ts` `StepCommitArgs`). That is the opposite of a root sweep. Fix: replace "commit helper reuse" with `Open for the plan:` naming who lists changed paths under a root, and what `index`, `total` and `commitKey` a close commit carries.
- C2, the `completed` path is not buildable as written. All three sites call `deleteBlueprintPhaseRecords` only when `advancement.to !== 'completed'` (`posttool-core.ts:496`, `workflow/scripts/advance-phase.ts:1197`, `hook-state-checkpoint.ts:617`), and the function needs a `nextPhaseName`. Fix: `Open for the plan:` whether the last slot's records are deleted at `completed`, and what stands in for the next phase.
- C3, DC1 depends on an open question. It needs an `actor: system` phase to end clean, while the design leaves open that a system phase with no declared root sweeps nothing. Fix: DC1 says the system phase declares its root through the manifest's `output_dir`.

## gate-approval-one-rule

- G1, DC4 cannot be proven as written. The printed command holds caps placeholders, and `<usd>` run "as printed" is a shell redirect. Fix: the helper prints the runnable command alone on one line and names the caps flags in a separate sentence. DC4 runs that line.
- G2, the generic helper hardcodes `network_id`. The blueprint already declares `bindings: [network_id]` (`workspaces/seo/blueprints/satellite-network-v2.md:10`). Fix: print the binding values in declared order.
- G3, DC5 proves nothing. `hooks:typecheck` passes today, and bun drops types at run time. `tsconfig.hooks.json` includes only `hooks/` and `workflow/`, so the two skill scripts are checked only through imports. Fix: one `// @ts-expect-error` approve call with no proof in an existing test, and a runtime refusal of an approve with no proof.
- G4, `resolveGateTransition` is private. Callers use `resolveCheckpointGate({ action: 'approve' })`. Fix: the brief names the proof on that call.
- G5, the fixtures' stamp has no method. `stampCheckpointPrompt` is private (`hooks/userprompt/userprompt-controls.ts:269`). Fix: fixtures get the stamp by running the UserPromptSubmit hook.

## path-segment-check

- X1, the `.env` rule refuses files the build writes and commits. This corrects my own P7, which the Taken adopted.
  - `skills/dev-build-astro/kit/README.md:220-224` lists `.env.production`, `.env.development` and `.env.example` as committed. Line 237 says they hold no secrets.
  - Today a nested one passes. I ran `website/.env.production` on 2026-11-23 and got null.
  - Under "a segment starting `.env`", every changed-file handoff of an Astro site is refused on these files. That is #836 with new names. DC2 requires `website/.env.production` refused.
  - Fix: refuse a segment equal to `.env`, `.envrc` or `.env.local`, or matching `.env.<x>.local`. This matches `.gitignore:12-14` and the kit table. Move `.env.production` and `.env.example` to DC1's pass list. This goes against the fork's Taken, so A must amend it.
- X2, the leading-slash case has no fixture method. `path-security.test.ts` holds no workspace case, and `activeWorkspace()` caches its answer (`hooks/infrastructure/paths.ts` `cachedWorkspace`). Fix: `Open for the plan:` how the test sets the active workspace.
