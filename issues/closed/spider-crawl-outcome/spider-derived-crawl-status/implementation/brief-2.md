# Sub-brief 2: audit crawl C2 rewrite and spider README latest.json sentence

## 1. Goal

Implement plan decisions D8-D9 of the leaf `spider-derived-crawl-status`: the technical SEO audit crawl phase stops on the pull result's `ok: false` and states no crawl rule of its own, and the seo-spider README's `latest.json` sentence says the last complete crawl.

## 2. Numbered acceptance criteria

1. Step C2 of `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` stops when the C1 pull result has `ok: false`, reporting the result's `crawl.failure_reason` and manifest path, instead of proceeding. It keeps its existing artifact existence confirmation (`seo/<site-slug>/latest.json` exists, `seo/<site-slug>/crawls/<timestamp>/manifest.json` exists, raw export files under `raw/`) and the existing failure-honesty sentence. It states no crawl rule of its own: no mention of `Status Code` or `internal_all` anywhere in the C2 section — the derived-outcome rule lives in the pull result, not the phase doc.
2. C2 keeps naming `manifest.json`, and the doc keeps `bun run integration pagespeed collect` in C3 after it, `--config technical-audit-v1` in C1, and the `extract-schema-values` step — the existing subroutine contract tests must stay green.
3. `integrations/seo-spider/README.md` line ~103: the sentence `latest.json … <- points to the last spider crawl pulled or reused, if any` changes to say the last *complete* spider crawl pulled or reused, if any.

The planned test is already committed on the leaf branch (commit `0359b5794f`, present in your worktree) and is yours only to run, never to write or edit. A test that is wrong or stays red once your edit is correct is a mismatch you return, never a test fix.

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — the whole file (small); note C1's command, C2, C2a, C3, C4
- `integrations/tests/seo-spider-subroutines.test.ts` — the new case "the crawl phase C2 stops on the pull result ok false and states no crawl rule of its own" plus the existing doc-contract cases that constrain wording
- `integrations/seo-spider/README.md` — the `latest.json` line in the directory-tree block around line 103
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing

## 4. Change list and needed interfaces

Files you own and may edit (nothing else):

- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — rewrite step C2 per criterion 1
- `integrations/seo-spider/README.md` — one-line sentence fix per criterion 3

For context, the pull result shape your C2 text references (do not edit these files):

```
{ ok: false, action: 'pull', site: { url, slug }, crawl: { path, manifestPath, runId, failure_reason, … } }
```

Chunks that must land first: none — you are wave 1, created at commit `0359b5794f` (`git worktree add --detach` at the leaf HEAD). The `crawl.failure_reason` field you name is shipped by a parallel unit in the same wave; your doc text is correct regardless of land order because both land before review.

Your worktree: `/home/ivan/.akrogon/worktrees/framework/spider-derived-crawl-status-u2` — work only there.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file: tests are locked after planning; a wrong or red planned test is a mismatch returned with evidence. Exception: none.
- Do not state any crawl outcome rule in C2 (no `Status Code`, no `internal_all`, no row counting): the design says C2 states no crawl rule of its own — success is derived at the producer boundary. Exception: none.
- Do not touch C1's command line, C2a, C3, or C4 beyond what criterion 1 needs. Exception: none.
- Do not edit any other file, including `SKILL.md` — its "Pretending crawl success" row already matches this intent. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 0359b5794f` and make the unit's single returned commit once.
- Run commands unattended: write no command that waits on a human, no poll or sleep loop. Re-express a harness denial inside the same grant; when nothing answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>` with the id from the `run` line.

## 6. Ordered steps

1. Read the new C2 contract test in `integrations/tests/seo-spider-subroutines.test.ts` and the existing doc-contract cases constraining C2 (`whole-skill-crawl runs pagespeed collect…`, `the audit crawl step selects the approved technical-audit-v1 profile`, `the audit crawl runs extract-schema-values…`).
2. Rewrite C2 in `whole-skill-crawl.md`: first a stop rule on the pull result's `ok: false` reporting `crawl.failure_reason` and the manifest path; then the existing artifact existence confirmation and failure-honesty sentence, adjusted so nothing duplicates the producer's outcome rule.
3. Fix the `latest.json` sentence in `integrations/seo-spider/README.md`.
4. Run the targeted test (section 7) until green, confirming no existing case broke.
5. Commit your changes as one commit on the detached HEAD in your worktree, with a message naming the leaf slug.

Advisory size: 2 files, under 16 turns. Clearly beyond it: return a mismatch with evidence.

## 7. Commands

```
bun test --isolate integrations/tests/seo-spider-subroutines.test.ts
```

## 8. Done-when, evidence and report

Done when: `bun test --isolate integrations/tests/seo-spider-subroutines.test.ts` passes in your worktree, you have one commit containing exactly the two doc edits, and you return the commit ID.

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; paste at most a short excerpt.

End the report with these fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
