# Plan: gate-input-scope

Slot A plan.synthesis, 2026-11-18. Source of truth: brief.md + design.md in this
folder. Standing design: `/home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md`.
Repro evidence: `readiness.yaml` proofs (folder write voids a passed run) and
chart `issues/chart/completion-false-stops/forks/repair-shape.md`.

## Read-first paths

- `.claude/hooks/infrastructure/verification-gates.ts` — `gateInputs` (~line 500),
  `resolveGateApplicability`, `resolveGateArg`, executor loop.
- `.claude/hooks/infrastructure/residue-triage.ts` — `gateInputRevision`,
  `gateInputsCurrent`, `runArtifactsCurrent`, `buildCurrent`, `gateRunCurrent`.
- `.claude/hooks/posttool/skill-completion.ts` — `consumeVerificationGates`
  (~line 1011), `unrunDetail` assembly (~line 430), `formatCompletionNotice`
  (~line 176).
- `.claude/hooks/infrastructure/subroutine-registry.ts` —
  `loadDeclaredArgTypes` (skill + subroutine frontmatter input/output types).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` —
  `consumeGateRunSideEffects` (unknown-problem location `unknown:${skill}:${gateId}:${phase}`).
- `.claude/skills/*/verification-gates.json` — 8 files; gate args and existing
  `artifacts` / `generated_artifacts` keys.
- `.claude/hooks/infrastructure/subroutine-registry.ts` `declaredOutputShape`
  and `docs/reference-index.md` → `.claude/hooks/AREA.md` (gate contract doc line).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/`
  — seed network (config, providers, persona, sitemap) + `recordings/s1-display-copy`
  home-display.json files, with scrubbed domains.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt`
  (writes `<manifest_dir>/unit-outcomes.json`), `isUnitDispatch`.
- `learnings/LESSONS.md` — checked; no active lesson governs this leaf
  (2026-10-18 outcome-store idempotency line is about `artifact_revision`
  staleness, not gate inputs).
- Tests read-first: `.claude/hooks/tests/completion-result-notice.test.ts`
  (fixture style, `expectBlocked`), `.claude/hooks/tests/gate-runs-outside-hooks.test.ts`
  (t4c stale pin, F1 analytics reproduction), `.claude/hooks/tests/gate-route-binding-live-list.test.ts`
  (config census precedent).

## Decisions

- **D1 — Directory-ness is judged by `fs.statSync` at gate-run time** (design D).
  `type: path` declarations do not split file from directory, so nothing at
  config parse decides; the executor stats each resolved path.
- **D2 — `gateInputs` drops directory-resolving bound paths.** Args whose
  resolved value exists and `statSync.isDirectory()` are not recorded as
  `run.inputs`. File args, missing paths (`revision: null`, unchanged
  semantics), `evidence.path`, declared `gate.artifacts`, the gate script, the
  skill's `verification-gates.json` and the attempt window stay bound exactly
  as today.
- **D3 — A declared `gate.artifacts` entry resolving to an existing directory
  is a file-level config refusal.** Checked inside `resolveGateApplicability`
  over every blocking enabled gate's `artifacts`, resolved through a
  `GateArgBinding` built from the skill dir (scalar `${site_id}` substitution
  works; `${dist_root}` inside artifacts is unsupported — consume callers have
  no `opened_at` — and any entry a placeholder leaves unresolvable is skipped
  by the directory check so the existing arg-binding errors still fire at run
  time). Error form mirrors `GATE_BINDING_CONFLICT`:
  `GATE_ARTIFACT_NOT_FILE: gate "<id>" declares artifact "<entry>" that resolves to a directory`.
  Executor returns `{ran, error}`; consume records the pending finding, so
  close/admission block as today.
- **D4 — The directory walk in `gateInputRevision` is deleted; `generated_artifacts`
  and `excludes` are deleted with it.** `gateInputRevision` becomes: missing →
  `null`, file → sha256, directory → `null`. No other caller remains
  (grep: only `verification-gates.ts` reads `generated_artifacts`; `excludes`
  fed only the walk). `GateInput.excludes` stays in the type for stored-record
  compatibility but is no longer populated. The two `generated_artifacts` keys
  are removed from `arch-create-analytics-config` and `dev-build-astro`
  `verification-gates.json`. Consequence (design D/E): a stored run whose
  input was a directory tree-hash now re-reads `null ≠ hash` → stale, and the
  notice names the rerun (answers check-E L4).
- **D5 — A bound run that is not current is reported with the changed paths.**
  `residue-triage.ts` gains `gateInputDrift` (per stored input path → changed
  | missing | added-file, directories reported `was directory`), `runArtifactsDrift`
  (declared path → changed | missing), `buildDrift` (`build <root>`), and
  `gateRunDrift(run)` concatenating them in artifacts → inputs → build order.
  In `consumeVerificationGates`, when no current run exists for an
  attempt-bound gate and a same-attempt run exists whose outcome is `passed`
  or absent (not `failed`), the gate joins the unrun set with detail
  `stale: changed <paths>; unrun: <recoveryCommand>` (keeping `unrun:` on the
  command preserves `gate-input-sources.test.ts`'s `evidence.split('unrun: ')`
  runner-extraction); a gate with no bound run or only a failed bound run
  keeps detail `unrun: <recoveryCommand>` (unrun as today). `buildTriageProblems`
  unrun evidence reads `gate <id> has a stale run: <detail>` when the detail
  opens `stale:` (one branch on the detail prefix), else `has no run record`
  as today. Triage problem `location`/`evidence_revision` stay
  `unknown:${skill}:${gateId}:${phase}` so `consumeGateRunSideEffects` keeps
  matching. `unrunDetail` prints `verification gates unrun: <ids>; <details>`
  unchanged — the stale clause rides inside the per-gate detail, so the
  notice still opens `unrun` but names the drift.
- **D6 — `formatCompletionNotice` prints detail verbatim.** The
  `/\s*\b(?:complete|passed)\b/gi` replacement is deleted; no word is removed.
- **D7 — Every gate that can pass a directory argument declares `artifacts`.**
  Check rule (criterion 6's one right answer, static over the real configs):
  an arg template is *directory-shaped* when it contains a `${key}` placeholder
  declared `type: path` in that skill's `loadDeclaredArgTypes` and its literal
  tail does not end in a file extension (regex `\.[A-Za-z0-9]+$` on the last
  `/`-segment after the final placeholder). Bare `${key}` args qualify;
  `${dir}/file.ext` args do not. Every such gate carries an `artifacts` key;
  `[]` where no deliverable file is statically nameable. Concrete outcome:
  - `write-satellite-content`
    - `home-display-complete`: `["${network_root}/${site_id}/04-content/home-display.json"]`
    - `chrome-copy-complete`: `[]` (per-affected-site chrome.json set not statically nameable)
    - `editorial-direction-complete`: `[]` (same reason)
  - `design-satellite-homepage` `homepage-directions-valid`: `[]` (its read set
    is dynamic per-site sitemaps reached only through the root)
  - `arch-create-analytics-config`
    - `analytics-apply-output`: `["${deliverable_dir}/outputs.json", "${deliverable_dir}/analytics-apply-branch.json"]`
    - `offer-import-verify`: `["${deliverable_dir}/analytics-apply-branch.json", "${deliverable_dir}/gtm-export-before.json", "${deliverable_dir}/gtm-container-import.json", "${deliverable_dir}/gtm-export-after.json", "${deliverable_dir}/gtm-import-preview.png"]`
      (the verdict's statically named reads; its own output `offer-import-verify.json`
      stays excluded as the gate writes it)
  - `arch-create-wireframe` `prep-evidence`, `section-traceability`: `[]`
  - `design-create-design-system` `token-contrast` (targeted route only): `[]`
  - `dev-build-astro` all 18 gates: `[]` (17; `architecture-compliance` keeps
    its existing `["${project_path}/.render-coverage-report.json"]`)
  - `dev-build-emdash` gates with a directory-shaped arg (all except
    `emdash-seed`, `${project_path}/seed/seed.json` + `/block-registry.ts`
    tails): `[]`
  - `dev-create-pitch` all 3 gates: `[]`
- **D8 — Brief/design disagreement resolved toward the design:** brief item 2
  lists `home-display-complete` and `arch-create-analytics-config` under
  "includes"; the locked design says "every gate passing a directory argument
  carries an explicit `artifacts` key, `[]` meaning none needed". Design wins;
  the `[]` entries above satisfy both. Note for review.
- **D9 — `resolveGateApplicability` keeps its `{ok:false, gateId, detail}`
  shape for the new refusal** so executor and consume share the verdict; the
  executor exits before launching (existing file-error path), the consume
  records one `checker` finding via `failGate`.

## Interfaces touched

- `gateInputs(gate, skillDir, binding, window)` — signature drops `generated`;
  resolved directory paths skipped.
- `resolveGateApplicability` — adds the artifacts-directory refusal (needs a
  `GateArgBinding`; already has skillDir + handoff).
- `GateApplicability.generatedArtifacts` field — deleted.
- `residue-triage.ts` — new exported drift readers `gateInputDrift`,
  `runArtifactsDrift`, `buildDrift`, `gateRunDrift`; `gateInputRevision` loses
  the walk; `gateInputsCurrent` unchanged signature; `buildTriageProblems`
  unrun evidence gains one `stale:`-prefix branch.
- `consumeVerificationGates` return shape unchanged (`{produced, failedGate, unrun}`);
  `unrun[].detail` may carry the `stale: changed …; unrun: <cmd>` clause.
- `advance-phase.ts:685` calls `gateInputsCurrent` — signature and semantics
  unchanged (stale inputs still make a run non-current); no edit needed there.
- `formatCompletionNotice` — one deleted line.

## Units and waves

- **U1 — gate-input-scope change** (the whole product diff):
  - `.claude/hooks/infrastructure/verification-gates.ts`
  - `.claude/hooks/infrastructure/residue-triage.ts`
  - `.claude/hooks/posttool/skill-completion.ts`
  - `.claude/skills/{write-satellite-content,design-satellite-homepage,arch-create-analytics-config,arch-create-wireframe,design-create-design-system,dev-build-astro,dev-build-emdash,dev-create-pitch}/verification-gates.json`
  - `.claude/hooks/AREA.md` (gate paragraph update: directory args unbound,
    stale-run reporting)
  - Shared test resource: none (fixture roots are per-test temp dirs).
  - One unit: the code change, config edits and doc line are one mechanism;
    splitting file-vs-config buys no parallelism and mixes ownership of the
    artifacts key with the code that reads it.
- **Wave plan:** serial-solo. W1 holds only U1. Tests below are A's
  plan.synthesis output, committed before U1 lands.

## Docs touched

- `.claude/hooks/AREA.md` line 32 (consume/GATE_UNRUN sentence — gains
  stale-report + directory wording). No agent doc, no other doc names the
  mechanism (grep `generated_artifacts`, `gateInputs`, `GATE_UNRUN`,
  `formatCompletionNotice` over docs/ and .claude/{README,guides,AREA.md}).

## Done-criteria → observation mapping

| # | Criterion | Boundary | Before | After | Product failure it catches | Command | Size | Rerun trigger |
|---|-----------|----------|--------|-------|----------------------------|---------|------|---------------|
| 1 | display-copy completes after unit-outcomes + sibling writes | real `check-home-display.ts` gate + in-process `executeVerificationGates` + `completeDispatch` on a seeded fixture network under a temp project root | GATE_UNRUN (tree hash voided by `00-network/unit-outcomes.json` write) | `passed` | completion writes under a dir arg voiding a pass | `bun test ./.claude/hooks/tests/gate-input-scope.test.ts -t 'c1'` | seconds | touched consume/executor/binding paths |
| 2 | edited `home-display.json` blocks, notice names gate + path | same fixture; edit between gate and `completeDispatch` | blocked, `home-display-` stripped, no path | blocked GATE_UNRUN, detail names gate id + `…/home-display.json` | stale pass silently completing + word-stripping hiding the gate | `bun test ./.claude/hooks/tests/gate-input-scope.test.ts -t 'c2'` | seconds | drift/consume/notice paths |
| 3 | missing / failed / wrong-attempt runs still block | existing t4/t4b/t5 in gate-runs-outside-hooks.test.ts (no new test) | blocks unrun/failed | same | pass-by-default regression | `bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` | minutes | consume run-selection change |
| 4 | analytics `outputs.json` drift still blocks + reruns | existing F1 in gate-runs-outside-hooks.test.ts; binding now via declared artifacts | expires and re-fails | same | a gate silently passing on stale deliverable | `bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts -t 'F1'` | minutes | artifacts binding change |
| 5 | directory artifact refused naming the gate | `executeVerificationGates`/`consumeVerificationGates` on fixture skill declaring a dir artifact | gate runs fine (dir artifact tree-hashed) | `{ok:false}` refusal naming gate id; finding in consume | dir declared artifact resurrecting the folder-hash bug | `bun test ./.claude/hooks/tests/gate-input-scope.test.ts -t 'c5'` | seconds | applicability/artifact resolution change |
| 6 | directory-arg gates carry `artifacts`; removing one fails naming gate | new scan `gate-input-scope.test.ts c6` over every repo `verification-gates.json` | ~35 gates lack the key → red | green; deleting a key fails naming the gate | a gate silently losing its deliverable binding | `bun test ./.claude/hooks/tests/gate-input-scope.test.ts -t 'c6'` | seconds | config or check-rule change |
| 7 | blocked notice prints full `home-display-complete`; log-facts instruction keeps "complete" | `formatCompletionNotice` unit assertions | `home-display-` truncated; "complete" stripped | full id + verbatim repair text | operator reads a gate id that names nothing real | `bun test ./.claude/hooks/tests/gate-input-scope.test.ts -t 'c7'` | seconds | formatter change |

No criterion is a model choice; all are mechanical. Criterion 3's "reports
which binding changed" naming for build drift has no independent live
reproducer in-repo (no in-flight `${dist_root}` run fixture exists) — the
drift reader covers it and the c2/t4c path-naming assertions cover the
mechanism's observable half; recorded as a real limitation.

## Condition → decision trace (skill rule)

- C1: D2 (dir args must not bind) — case: c1 asserts the recorded run's inputs
  contain no directory path and completion passes after both writes.
  D5 — c1 asserts no stale/unrun report. D7 — c1 needs
  `home-display-complete`'s declared artifact bound or the criterion's edit
  arm breaks: c1's fixture writes the real `home-display.json` and D2/c2
  assert it binds.
- C2: D5 — case: c2 asserts detail names gate + the changed path. D6 — case:
  c2/c7 assert the full id prints.
- C3: D5 could mis-report — trace: unrun/missing keeps `recoveryCommand`
  detail (census of `unrun.push` sites); wrong-attempt fails the attempt
  triple before currency is read; failed stale stays unrun. Existing t4/t4b/t5
  pin all three.
- C4: D7 — case: F1 (existing) exercises declared-artifact drift end-to-end;
  scan c6 proves the key present.
- C5: D3 — case: c5 fixture skill; traced reachable at both consume and
  executor because both call `resolveGateApplicability`.
- C6: D7 — case: c6 scan reads real configs + real declarations, no copied
  gate list (standing-design line).
- C7: D6 — case: c7 unit tests on the formatter; the `expectBlocked` rewrite
  in completion-result-notice.test.ts pins the property (outcome token
  `blocked` + code + names file/field/log), not deleted words.
- D4 (stored dir inputs read stale): covered by t4c-style drift naming —
  `gateInputDrift` reports `was directory`; c2's detail-path assertion pins
  the notice arm.

## Tests this pass adds (red-first)

New file `.claude/hooks/tests/gate-input-scope.test.ts`:
- c1 — fixture network (symlinked real `write-satellite-content`, copied
  homepage-chain seed + recorded `home-display.json` for site-1/site-2,
  trimmed network config); seeded dispatch + gate run; `evaluateAttempt`
  writes `00-network/unit-outcomes.json` inside `completeDispatch`; sibling
  write to site-2's `home-display.json`; asserts `passed`. Base: GATE_UNRUN.
- c2-block — same fixture; edit site-1 `home-display.json` post-run;
  asserts blocked GATE_UNRUN. Base: blocked (green).
- c2-report — same fixture; asserts blocked detail contains
  `home-display-complete` and the changed `home-display.json` path. Base:
  no path, id stripped → red.
- c5 — fixture skill `test-dir-artifact` declaring a directory artifact;
  `executeVerificationGates` errors naming `test-dir-artifact` +
  `consumeVerificationGates` produces its finding. Base: red.
- c6 — scans every `.claude/skills/*/verification-gates.json`: every gate
  with a directory-shaped arg (D7 rule via `loadDeclaredArgTypes`) declares
  `artifacts`. Base: red (lists missing gates).
- c7 — `formatCompletionNotice` keeps `home-display-complete` in detail and
  keeps `complete` in a log-facts repair instruction. Base: red.
Edits to existing files:
- `.claude/hooks/tests/completion-result-notice.test.ts` — `expectBlocked`
  rewritten to the property: contains `blocked:` + code + file/field/log,
  does not match the passed form `/Skill \S+ passed/`; word-presence
  assertions deleted (K3b / signpost 4a). `Test-Change` trailer on the commit.
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — t4c gains
  `toContain('stale')` + `toContain('out/artifact.md')` on failure_evidence
  (pin the changed-path report). `Test-Change` trailer.
- Other `unrun` literal pins audit (checked, no rewrite needed):
  `phase-advance-*.test.ts`, `residue-verdicts.test.ts`,
  `subagent-stop-completion.test.ts` all pin missing-gate `unrun:` text,
  which survives; `gate-input-sources.test.ts` parses `evidence.split('unrun: ')`
  to extract the rerun command — stale details keep `unrun: <cmd>` for it;
  `residue-gate-runner.test.ts` pins `unrun:` in unknown evidence for a
  missing gate, unchanged.

No new proof machinery: `bun test`, `executeVerificationGates`,
`completeDispatch`, `createTempProjectRoot` and the checked-in
`homepage-chain` fixture all exist at `AKROGON_BASE`.

## Red outputs recorded at plan time

All run under `akrogon run-check` in the worktree at `AKROGON_BASE`
(`0c067142e`); logs in `implementation/`.

- `bun test .claude/hooks/tests/gate-input-scope.test.ts` — **1 pass, 7 fail**.
  - c1 fail: `completion must pass once directory args stop binding` —
    observed `blocked: GATE_UNRUN — verification gates unrun: home-display-; run recheck-completion.ts …`
    after `unit-outcomes.json` + the sibling write (the reproduced defect,
    including the truncated gate id).
  - c2-block **pass**: a post-gate edit to the bound `home-display.json`
    blocks (kept protection; the stale run voids).
  - c2-report fail: notice shows `unrun: home-display-; run recheck…`,
    no changed path, no `stale` clause.
  - c5 fail ×2: `executeVerificationGates` error `Received: null` (the
    directory artifact is tree-hashed, no refusal) and consume produced
    `Expected 1 / Received 0` findings.
  - c6 fail: lists **47 gates** lacking `artifacts` (the exact set in D7).
  - c7 fail ×2: `unrun: home-display-; …` and `set coverage to "" or
    "residue: …"` — the word-strip defect verbatim.
- `bun test .claude/hooks/tests/completion-result-notice.test.ts` —
  **17 pass** under the rewritten `expectBlocked` (property assertion holds
  at base; the deleted word-presence checks were the format-pin).
- `bun test .claude/hooks/tests/gate-runs-outside-hooks.test.ts` —
  **22 pass, 1 fail**: t4c fails at the new `stale`/`out/artifact.md`
  assertions (`Received: "verification gates unrun: gate-a; run …"`),
  proving kept protections t4/t4b/t5/t6/F1 (criteria 3+4) green at base.

Deliberate-break demonstrations the implementer must run after U1 lands
(criteria green first): remove one `artifacts` key → c6 fails naming that
gate; restore the folder-hash in `gateInputRevision` → c1 fails; restore
`formatCompletionNotice` stripping → c7/c2-report fail.

- Deliberate break demonstrated: with `runArtifactsCurrent` and
  `gateInputsCurrent` both stubbed current, c2-block goes **red** —
  `Received: "Skill write-satellite-content passed"` — the completion
  silently passes on a changed bound artifact (check
  `c-c2block-break`, log `check-c-c2block-break-1795031310746-1219931.log`).
  With only one arm stubbed the case stays green: artifact binding and the
  dir-tree input each block independently at base.

## Fixture notes for the implementer

- `canonicalSubroutineMarkdownFiles` requires a **real** skill directory
  (`entry.isDirectory()` fails on symlinks), so the c1/c2 fixture copies
  `write-satellite-content` into the temp root and symlinks every other
  `.claude/` entry; `_`-prefixed dirs stay out of skill/subroutine scans.
- Gate scripts import sibling skills, `_shared/libraries`,
  `hooks/infrastructure` and `workspaces/**` — all resolved by the
  copy-skill/link-rest layout.
- Handoff path fields (`inputs`, `outputs.deliverable_dir`, `work.items[].path`,
  log-facts unit outputs) must be **repo-relative** like the real
  `displayCopyHandoff`; absolute paths get mangled by
  `resolveRepoRelativePath` and deliverable verification then blocks on an
  unrelated `output.deliverable_dir` miss.
- `evaluateAttempt` inside `completeDispatch` writes
  `<network_root>/00-network/unit-outcomes.json` before
  `consumeVerificationGates` — the self-voiding write that makes c1 red
  today.
- `run.artifacts` (problemRecordContext) already binds the deliverable file
  at base; the new `gate.artifacts` declaration makes the same binding
  explicit and gives stale reports their changed-path names.

## Operator blockers

None. `akrogon status` reports `env_names: []`; no credential, grant or
physical-operator step needed — all stages are local fixture runs.
