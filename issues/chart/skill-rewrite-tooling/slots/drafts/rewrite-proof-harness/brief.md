# Brief: rewrite-proof-harness

## What
A command that proves a skill rewrite between two commits changed only what it may: `bun .claude/workflow/scripts/rewrite-proof.ts --base <rev> --head <rev> --register <path>`. Exit 0 pass, 1 finding, 2 bad input. It checks the path filter, header hashes, the subcommand lock, register rows, a reader snapshot and a findings compare, and it reports sizes. It also ships the register format, a builder for the script-found rows, and the reader exports the snapshot needs.

It consumes the exported slug reader from `render-ready-loud` and the exported cross-skill call list from `lane-orphan-check`.

## Why
Rewrite leaves (skill-model-rewrite chart) may only touch skill prose. Without one command that checks this at a named base and head, each leaf would prove it by hand and silent breaks would get through.

## Done-criteria
0. Inputs: `--base` must be an ancestor of `--head`, else exit 2. The diff is `base..head` (C). The path filter runs first. When it fails, no snapshot or test runs (C).
1. Path filter: the command fails when the diff touches anything other than modified `.md` files listed as owned in the register, or adds, deletes or renames any file.
2. Header hash: it fails when the frontmatter block (delimiter `/^---\n([\s\S]*?)\n---/` on git blob bytes) of any changed file differs, or a block appears where none was.
3. Subcommand lock: it fails when the ordered list of `!` command lines in a file differs between base and head (any byte, order or count), or when any route-named subroutine file changes. Line numbers may change. (B,C)
4. Register rows: it fails when a row's count or hash, computed from git at base and at head, differs, or when the register file itself differs between base and head.
5. Reader snapshot: it runs each reader named by register rows at base and at head and fails on any output difference. Readers are a closed list of ids with fixed signatures: `render-ready-slugs`, `cross-skill-calls`, `connector-doc-ops` (`pack-registry.ts:311`, exported by this leaf). Any other id is exit 2. (C)
6. Findings compare: it fails on any finding present at head and absent at base, from `scan-skill-shape.ts --json` (report-only included), `contracts-verify.ts` (report-only warnings included) and the test commands the register names. A missing command, a compile error or a nonzero exit it cannot parse is a finding, never an empty list. (B,C)
7. Sizes: it reports whole and eligible characters per skill and per file, LF from git blobs. Eligible excludes frontmatter, inject lines and route-named files. Size never changes the exit code.
8. `bun .claude/workflow/scripts/rewrite-register.ts build <skill>` writes the script-found rows (inject lines, route-named files, render-ready table, cross-skill calls) for one skill in the register format, and lists the skill's own test command when the skill has a `test/` folder (C). The harness refuses a register that does not match the format (exit 2).
9. `bun .claude/workflow/scripts/rewrite-register.ts probe --register <path> --row <id>` removes the row's located text in a scratch worktree, runs the register's test commands and the scanner, and prints which findings appear. This is the remove-and-run step that sorts rows at list time (protected text 3a). (C)
