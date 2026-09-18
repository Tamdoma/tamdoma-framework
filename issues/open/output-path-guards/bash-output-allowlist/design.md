# Design: bash-output-allowlist

## Binding decisions, verbatim

### Bash grammar (issues/chart/output-path-guards/forks/bash-grammar.md)
Q6 · Is the Bash guard a bounded literal-shell grammar that fails closed on anything it cannot resolve, or must it guarantee no indirect write can reach a skill output path?
2026-09-18 operator: `6 - elid, I don't understand. I need the simplest most elegant solution that won't trip deterministic errors as much`. Not taken; question reshaped into allow-list vs block-list vs after-the-fact detection.
2026-09-18 operator: `6-02` (O2). Allow-list: a Bash command that touches a skill output folder, or runs from a cwd inside one, passes only when every segment is a recognized read-only command or a trusted framework runner resolved by path; everything else blocks with the message to use Write or a Skill. Commands that do not touch those folders are untouched. Foreclosed: growing the mutation block-list (O1), after-the-fact detection (O3).

Carried locks: every existing ALLOW case in the classifier fixtures stays allowed; the hook receives only the command string today (`pretool-bash-astro-init.ts:154`) and the working directory must be supplied at the hook boundary.

### Leaf review resolutions (issues/chart/output-path-guards/slots/leaf-merged.md)
- Read-only set limited to commands that cannot write through their own arguments; command substitution blocks in guarded commands (R10).
- No open-window exception for Bash writes into guarded trees; scripts write through the trusted-runner rule (R11).
- Replacement limited to the skill-output authorship decision; non-output path and schema enforcement and their BLOCK fixtures stay (R12).
- Held decision (R13): the two `tee … administration/logs/…` ALLOW fixtures conflict with O2, which the operator chose after the lock was carried. They move to the blocked list and their path-qualification purpose is kept with twins against a non-guarded orchestrator handoff path. The operator may overturn this at dispatch by naming tee as an accepted exception.

### Excluded here
Q5 and Q7 belong to content-quality-report-dir and impeccable-run-dir.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth or server path; the user-visible flow is the agent running Bash, exercised through hook payload tests in criteria 2 to 4; every blocked case is a mandatory negative test; no secrets; agent-owned, no `.env` key.

## Leaf architecture
- Owned: `.claude/hooks/validation/classify-spec-bash-mutation.ts` (guarded detection, allow-list decision, removal of the mutation scan that fed `decideSkillOutputPath`; keep segment splitting and the non-output decisions at 856-866), `.claude/hooks/pretool/pretool-bash-astro-init.ts:154` call site (pass `cwd`), the hook input type, fixture tests `write-lane-reachability.test.ts` and the classifier's own test file, `orchestrator.md`, `docs/architecture.md`.
- Interface: `classifySpecBashMutation(command: string, workspace: string | null, cwd: string)`; segments split on `;`, `&&`, `||`, `|`, newlines and grouping; a segment inside `(`…`)` or `{`…`}` is classified by its own command word after assignments and `env`/`command` prefixes; a `cd` segment whose target is inside a guarded tree marks the chain as guarded.
- Exclusions: no sandbox, no interpreter body analysis (a `python`/`bun -e` body is not parsed; it blocks when guarded unless it is a trusted runner by path), no change to Write/Edit guards, no schema validation of Bash-written content in guarded trees.
- Dependencies: none.
