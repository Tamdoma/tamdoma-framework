# Brief-2: research subroutine ban docs (unit U2)

## 1. Goal

Implement plan D5 and D8: the research subroutine states the pool-smell rules by file reference, and the freeze-step docs record the new halt code. Serves AC3.

## 2. Numbered acceptance criteria

1. `search-pools-citations.md` gains a ban-obedience section that: names the ban-file path `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`, states the three rule kinds (banned tokens, phrase patterns, phrase-repetition threshold) as read-live-from-that-file, and adds a self-check step (re-read own values against the file before writing observations; drop or replace violations). The file contains zero literal ban values.
2. `build-pools-file.md` documents `POOL_SMELL_FAILED` in both the build and `--check` sections: detail format `<pools-relative path>: <field>: <rule>`, exit 1, writes nothing, remedy is cleaner sourced entries plus rebuild (never hand edits).
3. No file outside the two owned markdown files changes.

## 3. Read-first list

- `issues/open/satellite-network-simplify/satellite-foundation/pool-smell-freeze/plan.md` (D3, D5, D8)
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` (pattern to copy: existing halt-code documentation style)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Owns (no other unit touches these): `search-pools-citations.md`, `build-pools-file.md`. Chunks that must land first: none. Shared resources: none. No code interfaces; the halt detail format comes from plan D3 (`<pools-relative path>: <field>: <rule>`, e.g. `pools/slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-5-...`).

## 5. Do-not, reasons and exceptions

- Do not write any literal banned token, phrase pattern, or threshold value into either file. Reason: the ban file is the single source of truth; literals drift (criterion 3). Exception: none.
- Do not change code, schemas, SKILL.md files, or the ban file. Reason: outside unit ownership; SKILL.md verified claim-free. Exception: none.
- Do not verify with a repo-wide grep for ban literals. Reason: the grep self-matches its own guard (learnings 2026-09-27); scope every absence check to the two owned files only. Exception: none.
- On any conflict between this brief and the plan or live docs, return a mismatch with evidence instead of changing scope; the only exception is a revised brief from B authorizing that change.
- Restated: no literals because single source; no code because ownership; no wide grep because self-match; mismatch back because scope changes need B.

## 6. Ordered steps

1. `search-pools-citations.md` (criterion 1): add the ban-obedience section; verify by reading the file and by a scoped check that no literal from the live ban file appears in it (compare against live file content, scoped to this one path). Advisory size: about 2 files, under 8 turns.
2. `build-pools-file.md` (criterion 2): document `POOL_SMELL_FAILED` in build and `--check` sections following the existing style.
3. Run section-7 commands; commit only the two owned files.

## 7. Commands

Run `bun install` once in the worktree first. Then:

```bash
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted scoped-verification output and the section-7 commands green. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
