# Bash grammar

## Question
Q6 · Is the Bash guard a bounded literal-shell grammar that fails closed on anything it cannot resolve, or must it guarantee no indirect write can reach a skill output path?

### Carries
- Lock: every existing ALLOW case in the classifier fixtures stays allowed.
- Lock: the hook receives only the command string today (`pretool-bash-astro-init.ts:154`); the working directory must be supplied at the hook boundary.

## Findings
- (both) `classify-spec-bash-mutation.ts:62` recognizes only `tee, cp, mv`; grouping breaks `simpleCommand`; no `cd` tracking.
- (B) The seed's `cd … && cat > not-found.md` example contains `.spec` in its text, so the early return at 873 is not that bypass: the relative target normalizes to null (`validate-spec-path.ts:394-405`) and `resolveMutationPath:833-836` allows it. The early return separately bypasses commands whose cwd is already inside the spec tree. Both need coverage.
- (B) The unresolved backstop requires a recognized mutation (889-896), so unfamiliar syntax defeats it. Define the supported grammar, track literal `cd` per command list, restore cwd on subshell exit, do not strip parentheses, recognize in-place editors, and require Write/Edit where schema-bound content cannot be reconstructed (841-853).
- (B) Universal prevention of indirect writes (arbitrary programs, interpreters) is a different mechanism and scope.
- (A) Keep a cheap first-line signal; extend it to a `cd` into the spec tree and a spec-tree cwd.
- (B) Negative controls to extend: `write-lane-reachability.test.ts:872-950` (sed without -i, quoted examples, read-only spec paths).
- Research: better-than-training · inspected files above, 2026-09-18 · the classifier is a literal parser with an allow-by-default backstop · reframed the question from three patches to a stated guarantee.

## Taken
2026-09-18 operator: `6 - elid, I don't understand. I need the simplest most elegant solution that won't trip deterministic errors as much`. Not taken; question reshaped into allow-list vs block-list vs after-the-fact detection.
2026-09-18 operator: `6-02` (O2). Allow-list: a Bash command that touches a skill output folder, or runs from a cwd inside one, passes only when every segment is a recognized read-only command or a trusted framework runner resolved by path; everything else blocks with the message to use Write or a Skill. Commands that do not touch those folders are untouched. Foreclosed: growing the mutation block-list (O1), after-the-fact detection (O3).
