# Design: rewrite-proof-harness

## Binding decisions, verbatim

### Tooling scope (issues/chart/skill-rewrite-tooling/forks/tooling-scope.md)
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
Standing operator rule 2026-10-05: no personal operator approvals anywhere. Operator approval is standing.

### Protected text 3a (skill-model-rewrite forks/protected-text.md, Answer round 7)
- 3a: a full per-skill register built by script plus the K4 scan agent and checked by a second agent. Rows hold a locator (never a line number), expected count or hash at the base commit, reader file:line, reason. Enforcement on every rewrite: (1) each row's count or hash equal at base and head, (2) a reader snapshot that calls the readers' own functions at base and head, including the lane invocation list, and must match, (3) scanner and test findings compared as structured lists, where any new finding fails, report-only included. Remove-and-run is used only to sort rows at list time, with a named expected failure. The register is not edited during a rewrite. A row change needs a fix commit first.

### Protected text 1a and 5a (skill-model-rewrite forks/protected-text.md, Answer round 7)
- 1a: the whole frontmatter block of every markdown file in scope is byte-stable in rewrite commits, checked by one hash per file. Reason: one check closes the four silent frontmatter readers and needs no per-field trace. (The clause about opening nested `description:` prose later in a fix commit is corrected by the final-shape check below.)
- 5a: in rewrite commits no protected span leaves its file and no skill file is merged, split or renamed. A move is a fix commit with its readers and tests. Shared-text moves go to K7.

### K3 final-shape check, harness (forks/protected-text.md, both peers agree)
- Header hash (1a): use the readers' own delimiter `/^---\n([\s\S]*?)\n---/` (`.claude/skills/_shared/scripts/context-build.ts:70`) on git blob bytes. A file with no block at base has none at head (C).
- 1a correction: opening nested `description:` prose is not a fix commit. Fix commits hold only evidenced K4 rows. Opening it would be a later explicit scope decision under 1b, and size is reported, not a gate (B,C).
- Lane fix (2a): ... The register also holds each cross-skill call as a row (source, target, route), checked independently of the five-verb filter (B).
- Register rows (3a) store locators, the reader function and the command that runs it. Counts and hashes are computed from git at check time for the base and head commits, so K4 fixes after the scan never leave a stale value (C).
- Snapshot (3a) needs a code leaf first: narrow exports or root arguments for private readers (`render-ready-core.ts:24,56`, `hooks/infrastructure/pack-registry.ts:311`), a lane call list from the scanner, and a base checkout with working dependencies. It runs exactly the functions named by register rows (B,C).
- Findings compare (3a): identity is skill, kind, file and affected contract, with multiplicity. Line numbers, timing, sizes and context-page hashes are excluded. Fingerprint correctness is checked separately (B,C).

### Amended (operator 2026-10-05): subcommands are never touched (forks/protected-text.md)
Operator: "now we have the subcommands in those skills, am I correct? You need to count that in. That shouldn't be touched at all. Look at the current chart that's merging."
- A skill's subcommands are its routes. Two parts, both from fork-context-size: the `routes:` map in frontmatter (43 SKILL.md files, for example `.claude/skills/arch-create-ia/SKILL.md:157`) and the ten `!` inject lines that run `_shared/scripts/inject-context.ts <skill> "$ARGUMENTS" --page 1..10` (72 SKILL.md files, `arch-create-ia/SKILL.md:184-193`).
- Lock: in rewrite commits the `routes:` map, every `!` command line, their order and count, and every subroutine file a route names stay byte for byte and in place. 1a already covers the map. This adds the inject lines and route targets as a whole-class register rule.

### Leaf shape 1a and 3a (skill-model-rewrite forks/leaf-shape.md, Answer round 8)
- 1a: route-named subroutine files keep content, path and order in rewrite commits. Only K4 fix commits may change them, before a base. About 35% of skill text cannot change. Size reports two numbers: whole corpus and eligible text. Eligible text is the headline.
- 3a: each unit has a prep leaf (non-rewriter scan, K4 fix commits one per row, register in the code tree) and a rewrite leaf blocked by it. The prep merge is the rewrite base. A K4 row spanning several owners gets its own fix leaf owning every occurrence.

### Conservation proof 3a and the LF trap (skill-model-rewrite forks/conservation-proof.md)
- 3a: each skill's own markdown, shared files counted once as their own unit, JavaScript string length, route sizes recorded, moved text is no saving.
- Measurement trap (B F45): the working checkout has CRLF in some files, git HEAD has LF. Comparing a CRLF checkout to an LF rewrite counts removed carriage returns as savings. Measure LF on both sides, from git blobs.

Excluded: the IA output checker and the per-skill register contents (skill-model-rewrite prep leaves), the per-skill test command list (skill-model-rewrite Fog), the K4 scan agent and the second-agent register check (prep leaves), the audit loop (conservation-proof 4a, a model step).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- This is new behavior. Each check shows one deliberate break turning its test red. No mutation score.
- Tests go under `.claude/hooks/tests/` so the blocking `hooks:selftest` check runs them. A later rewrite leaf cannot change tests, so the guard must be in a check every merge runs.
- No vanity tests. Each negative case proves a done-criterion or names the rewrite mistake it catches.
- No model call, no outside call, no auth, no secrets. Chain and live-run rules do not apply.
- Tests build small temporary git repos with a fake skill tree. They call the real command, not internal helpers, because the command is the boundary rewrite leaves use. Criteria 0-6 and 9 each get one passing base/head pair and one break per check.
- Fingerprint correctness (copied above) has an existing owner: the context-page tests in blocking `hooks:selftest` (`context-pages.test.ts`, `context-delivery.test.ts`). The harness only leaves page hashes out of finding identity. (B,C)
- Who makes the harness mandatory: every skill-model-rewrite rewrite leaf names this command in its done-criteria (skill-model-rewrite slots/leaf-merged.md G9). That chart owns it, not this leaf. This leaf proves the command on test repos. (B)

## Leaf architecture

Owned (new): `.claude/workflow/scripts/rewrite-proof.ts`, `.claude/workflow/scripts/rewrite-register.ts`, a register schema next to them, the register home folder `.claude/workflow/rewrite-registers/` (named in the schema, holding no register until a prep leaf adds one), tests under `.claude/hooks/tests/`.
Owned (edit): `.claude/hooks/infrastructure/pack-registry.ts` to export `parseConnectorDocOps` (or a root-taking wrapper) for the snapshot. No behavior change.
Consumed: `standardPageSlugs(path)` from `render-ready-loud`, `crossSkillCalls(skill, root)` from `lane-orphan-check`, `scan-skill-shape.ts --json`.

Register: one YAML file per rewrite unit at `.claude/workflow/rewrite-registers/<unit>.yaml`. Fields: `unit`, `owned_paths` (list), `test_commands` (list of commands), `rows` (list of `{ id, kind: count|hash|reader, locator, reader: <file:function>, command, reason }`). No line numbers in locators. No stored expected values: values come from git at check time.

Checkouts (B,C): base and head each get their own detached worktree (`git worktree add --detach`), built the same way, so a test cannot fail at base only because of a missing ignored file. Dependencies: `bun install --frozen-lockfile` once in the base worktree, then the head worktree links that `node_modules`. This is valid only because the path filter has already passed, so package files and the lockfile are equal at base and head. Both worktrees are removed on exit, success or failure.

Finding adapters (B,C):
- `scan-skill-shape.ts --json`: identity skill, kind, file, contract message, with multiplicity.
- `contracts-verify.ts`: one finding per output finding line, report-only warnings included (`:1073-1076`). If its output cannot be parsed reliably, this leaf adds a `--json` flag.
- `bun test` commands: run with the JUnit reporter. Identity is test file and full test name, with multiplicity.
- Any other command: identity is the command and its exit code.
A command that fails at base is a pre-existing failure. Only findings new at head fail.

Subcommand detection: every line starting a `!` command in markdown, kept as an ordered list per file. Today these are all inject lines (C checked). Route-named files come from the `routes:` map in each SKILL.md frontmatter at base.

Protected spans may move inside their own file. Protected text 5a forbids only leaving the file. Register locators are text-based (count of a literal or hash of a delimited section), so a move inside the file keeps their values and the line numbers are never stored. (B)

Sizes: JavaScript string length on LF text from `git show <rev>:<path>`.

Not owned: any skill markdown, any register for a real skill, the IA checker.
