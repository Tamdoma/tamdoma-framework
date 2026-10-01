# Review A: info-gathering-business-writes

Base: `50a0f06451ff1bd911997083dea288ed24b83bce`
Reviewed head: `e9aac949fc9e6b13154d72f345c590e607632b59`
Mode: blind initial review (peer B not contacted; debate: no, no positions to read).

## Criterion verdicts

- C1 Write/Edit matrix: covered. `user-phase-gate.test.ts` (22 pass) proves allow
  in info-gathering, from-client denial, deployment-intake / seo-audit-call
  (verified actor: system) / information-architecture denials, single / missing /
  unreadable / invalid-selection / no-phase denials, the project-init blank rule,
  and name-not-index (second blueprint at index 2 plus extension-shifted index).
  `validate-orchestrator-work.test.ts` (2 pass) repeats the matrix on a
  mini-blueprint. Every denial asserts code `user-phase-write`
  (`extension-selection-invalid` for invalid selection), the named phase/reason,
  and the info-gathering window sentence.
- C2 Bash matrix: covered. `classify-spec-bash-mutation.test.ts` (21 pass, 426
  expects) proves literal `cp` allow with byte-identical fixture, `mkdir -p`
  allow (info + init), and denial of `cp -r/-R/-a`, globs, `mv` (source and
  dest), `rm`, redirection, `tee`, compounds and substitution, plus
  per-destination directory judgment and `cp` denial during project-init.
- C3 Symlink/lookalike both adapters: covered (AC7 Write/Edit, AC6 Bash:
  in-root, from-client, outside and outside-into-root aliases, `..` spellings,
  `business-x` lookalike, sources and targets).
- C4 Process wiring: covered. `business-write-process.test.ts` (6 pass) drives
  `.claude/hooks/index.ts` (Write/Edit) and `pretool-bash-astro-init.ts`
  (`cp`/`mkdir -p`) with temp roots and real PreToolUse JSON: allow in
  info-gathering, deny with code + named phase in information-architecture, and
  the full project-init accept/deny set.
- C5 Old assertions + gates: covered. `user-phase-gate.test.ts:194-218` allows
  replaced case by case; `declared-output-window.test.ts` consumers updated;
  selftest 2044 pass / parity 17 pass at the reviewed head (rerun by this seat).

## Exclusions and contracts

- No new hook registration, grant, prompt control, timer, or UserPromptSubmit
  handler; `settings.json` and `phase-actor.ts` untouched (read-only use).
- No change to user-phase-gate Skill dispatch (rule-logic tests untouched and
  green), workspace/phase transitions, non-business `.spec` paths (fall-through
  preserved, proven by `write-lane-reachability` + the "fall through" test), or
  business reads (read-allow tests on both adapters).
- `.claude/docs/validation.md:67` ("the user-phase shared-business denial ...
  evaluate first") stays accurate; no doc describes the old matrix, so no doc
  edit was needed. No AREA.md in the diff.
- Blocking deps verified ancestors of the worktree line at plan time; no
  producer writes the business root.
- `checksums.json` entries recomputed by this seat: all 9 touched files current.

## Live probe (this seat, real entries, temp root)

Write allow + `cp` allow in info-gathering (exit 0); `cp -r` blocked with
`[tamdoma][BLOCK][user-phase-write]` naming info-gathering; Write and `cp`
blocked naming `wireframing` after phase advance. Matches the plan's concrete
scenario.

## Findings

No Fixes.

- N1 Dead code left by the validator rewire. `validate-orchestrator-work.ts`
  keeps unused imports (`formatInvalidSelection`, `getCurrentPhaseActor`,
  `PhaseActorResult`, `PhaseActorResolution`, `businessDir`), an unreachable
  fallback branch at the end of `applyBusinessPathAccess`, and an unused
  `toolName` parameter on `validateWritePath`. Reproduction: grep the file;
  typecheck and all suites pass regardless. Deferred as cosmetic with no
  behavioral consequence. Promote to Fix if a lint gate such as `noUnusedLocals`
  is enabled and fails, or if the fallback becomes reachable.
- N2 Lone bare shell assignments mentioning business paths are over-blocked.
  `FOO=.spec/shared/business/x` as an entire Bash command parses to no command,
  hits the unparseable-segment business branch, and denies with `bash-write`,
  where pre-leaf spec handling allowed it. No covered flow breaks (selftest
  green); multi-segment scripts with assignments still parse to a real command
  and are unaffected. Deferred: fail-closed, no realistic agent command of this
  shape found. Promote to Fix with evidence of a real blocked agent command.
- N3 Ungated file-creating commands outside the closed scope. `touch`, `ln`,
  `install` and `sudo`-wrapped writes with business targets are not modeled by
  the classifier (pre-existing architecture; the brief/plan enumerate a closed
  list). Endorsed from the report as a possible follow-up leaf. Deferred: no
  done-criterion names them. Promote to Fix with evidence of a real producer or
  agent path using them against the business root.

## Verdict

`nits` — criteria proven, exclusions respected, checks green at the reviewed
head; findings are deferred Nits only.
