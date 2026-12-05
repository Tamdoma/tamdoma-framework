# Sub-brief 3: skill declaration + doc normalization (U3)

Worktree: /home/ivan/.akrogon/worktrees/framework/research-worker-commands-u3
Commit at creation: 358b5e0cedab4ccf29f36332bbb1bd6788fd4eb4

## 1. Goal

Write the `worker_contract` declaration into `.claude/skills/arch-discover-providers/SKILL.md` and normalize every command line in the skill's text into a form the command rule accepts. Design binding decisions 1 (declaration content) and 7 (skill text). Plan decisions D3, D8, D9.

## 2. Numbered acceptance criteria

1. The declaration in SKILL.md frontmatter, exactly this key shape (the locked spelling):

```yaml
worker_contract:
  commands:
    - bun .claude/skills/arch-discover-providers/scripts/build-pools.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/build-providers.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/topic-facts.ts <args>
    - bun .claude/skills/arch-discover-providers/scripts/probe-source.ts <args>
    - bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <args>
    - blepsis launch --headed
    - blepsis list_tabs
    - blepsis navigate <text> <url>
    - blepsis snapshot <text>
    - blepsis html <text>
    - blepsis click <text> <text>
    - blepsis stop <text>
    - blepsis quit
  write_keys: [output_path]
```

This list is the floor the lane-level extraction test needs — see criterion 2 before finalizing: if the skill text operationally requires another blepsis op for the Maps read (design: "the other blepsis ops its Maps read runs"), the entry is added in the same fixed-words-plus-slots shape and you report what and why. `open_tab`, `upload_file`, `screenshot` with a file, and every render op are NEVER declared (design decision 1, verbatim). `eval` is declared ONLY if your measurement (criterion 3) shows Chrome refuses a `file:` navigation from the batch tab; otherwise it is absent and the text never instructs it.

2. Extraction conformance: every command line in `.claude/skills/arch-discover-providers/SKILL.md`, `subroutines/**` and `kit/quickref.md` — extraction semantics: fenced `bash`/`sh` blocks and inline backtick spans, lines starting `bun ` or `blepsis `, backslash-newline continuations joined — matches a declared entry with `<placeholder>`-shaped segments replaceable by one plain word. You verify this statically in your worktree: write a small throwaway verification script under `$TMPDIR` (NOT in the repo) that reproduces the extraction and slot-matching, or run the lane test file's `extractSkillCommands` logic against your edited docs and check each line against your declaration by hand if the list is short. Every extracted command must match. Documented forms that cannot match are rewritten in the docs so conformance is honest — you change the docs, never invent grammar. Known violators to fix (verified at planning):
   - `subroutines/finalize/build-pools-file.md` — the remedy text runs `predeploy-dilutor-swap.ts <network_id> <url>` with no `bun` prefix and no script path; the real script is `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (there is NO such script under arch-discover-providers — the doc is stale). Rewrite the remedy invocation as `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <url>` (check the exact current wording first; `build-pools.ts` line ~321 already prints the correct form).
   - `subroutines/finalize/build-providers-file.md` line ~9 — design decision 7 verbatim: the file "drops `mktemp` and writes the ranking object under `output_path`". Rewrite the scratch-file instruction accordingly (the object goes to `<output_path>/operator-ranking.json` or the path the skill already uses for the default — read the surrounding text and the quickref's `operator_ranking` default mention; keep the doc internally consistent).
   - Bracket-notation optional segments inside command blocks (e.g. `[--ownership <ownership_path>] [--pages plan]` written inline in a command) — the bracket chars refuse at the lexer. Rewrite those blocks so the documented command lines carry no literal `[`/`]` (list variants as separate lines or prose the optionality outside the command line). Grep the whole skill tree for them.
   - Any `sed`, `mktemp`, `cat`, `cp`, `rm` or other non-declared command the docs tell the WORKER to run through Bash — the design's rule is every command in the skill text is written in a form item 2 accepts; the honest resolutions are: drop the step into a script (NOT yours — that is a mismatch to A), rewrite as a declared invocation, or reword the prose so the worker is never instructed to run it (e.g. the object-write becomes a Write-tool step, which is not a Bash command). Reword-by-Write-tool is the preferred resolution for file writes since the worker holds the Write tool scoped to `output_path`.
3. The eval measurement (design decision 1's condition, verbatim): measure whether Chrome refuses a `file:` navigation from the batch tab. Procedure: `cd` to a `$TMPDIR` scratch dir, `blepsis launch` (headless default), `blepsis list_tabs`, navigate the tab to a `file:///tmp/...` URL you create, observe whether the navigation succeeds or Chrome/blepsis refuses it, then `blepsis quit`. Record the exact commands and output in your report. If navigation is refused → `eval` is added to the declaration (the design's condition met); if navigation succeeds → `eval` stays undeclared and you grep the skill text for any instruction to use `blepsis eval` — the design says the skill text then "reads the panel another way" (snapshot/html), so any eval instruction in the docs is rewritten to snapshot/html. `blepsis` is installed at `/home/ivan/.local/bin/blepsis`.
4. Static declaration-shape conformance (lane criterion-5 test): entries are fixed words plus typed slots only; `<args>` appears trailing-only and only on script entries; `<text>` never appears in the URL position of `blepsis navigate`. Your declaration satisfies this by construction — do not deviate.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/SKILL.md` (frontmatter target), `subroutines/discovery/*.md`, `subroutines/finalize/*.md`, `kit/quickref.md` — the text you normalize.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — the blepsis op reference.
- `.claude/hooks/tests/worker-command-scope.test.ts` — the extraction logic (`extractSkillCommands`, `replacePlaceholders`) the lane will run; read it so your static verification reproduces it exactly.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` line ~321 — the correct predeploy-dilutor-swap invocation form.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — confirm it exists and what arguments it takes (network_id + url).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own:

- `.claude/skills/arch-discover-providers/SKILL.md` — the frontmatter declaration plus any command-line normalization in the body.
- `.claude/skills/arch-discover-providers/subroutines/discovery/*.md`, `subroutines/finalize/*.md` — normalization.
- `.claude/skills/arch-discover-providers/kit/quickref.md` — normalization.

Owned paths: exactly those. Chunks that must land first: none (wave 1). Shared test resource: none. You never touch `.claude/hooks/`, scripts, or tests. A sibling worker (U1) temporarily edits the real SKILL.md in ITS OWN worktree for verification and reverts it — your worktree is unaffected; there is no coordination to do.

## 5. Do-not, reasons and exceptions

- You write and edit NO test and no script. A documented step that can only be honest as a script change is a mismatch returned to A with evidence. Reason: tests and scripts are other units' surfaces; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.
- Never run any `git stash` subcommand — worktrees share one stash. To set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Never weaken a documented behavior to make conformance easy: when a step is operationally required, the resolution is a declaration entry (within the design's grammar) or an honest rewrite, never silently dropping the instruction. `eval` may only be declared under the measurement outcome in criterion 3.
- Run commands unattended: no prompts, no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- No process stopping by command-line pattern. For the blepsis measurement: only `blepsis quit` the browser YOUR measurement launched, exactly as the skill's own ownership rule states.
- These exclusions exist because: tests are the leaf's contract, worktrees share state, conformance must never hollow out the skill, and no human answers your commands. The only exceptions are the ones named beside each rule.

## 6. Ordered steps

Advisory size: about 8 files and under 40 turns.

1. Read the skill tree end to end. Enumerate every command line per the extraction semantics and list them.
2. Run the eval measurement (criterion 3) and record output.
3. Write the declaration into SKILL.md frontmatter (keep valid YAML, placed with the other keys; the lane parser reads `worker_contract` as a nested map).
4. Normalize every violating documented command line; rewrite the two known violators and whatever your enumeration finds.
5. Static verification: reproduce the extraction (throwaway script under `$TMPDIR` or careful manual matching for a short list) and confirm every extracted line matches a declared entry after placeholder replacement. Iterate until clean; paste the final extracted list and the match result in your report.
6. Commit exactly your owned files as ONE commit. No test files are yours, so no Test-Change trailers.

## 7. Commands

- The blepsis measurement commands of criterion 3, run inside a `$TMPDIR` scratch dir.
- Your throwaway extraction verification under `$TMPDIR`.
- No repo test commands are yours: the lane-level extraction test cannot run green in your worktree (the hook engine is U1's, landing in parallel). That is expected and not a mismatch. If you want a smoke check that the SKILL.md frontmatter stays parseable: `bun -e 'const fs=require("fs");const yaml=require("js-yaml");const c=fs.readFileSync(".claude/skills/arch-discover-providers/SKILL.md","utf8");const m=c.match(/^---\n([\s\S]*?)\n---/);console.log(JSON.stringify(yaml.load(m[1]).worker_contract,null,2))'` — expect your declaration printed.
- Before any repo command, install dependencies if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — if `git rev-parse` fails, run the flock path relative to the leaf worktree `/home/ivan/.akrogon/worktrees/framework/research-worker-commands` instead.

## 8. Done-when, evidence and report

Acceptance: the declaration is in place with the exact shape, the eval measurement is recorded with its outcome and the declaration matches that outcome, every extracted documented command matches a declared entry in your static verification, and one commit holds exactly the doc files.

Report back with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results — the measurement and the static verification with output pasted>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Include in the report: the eval measurement commands and output verbatim, the final extracted command list with match results, and any declaration entries you added beyond the floor with the operational reason.
