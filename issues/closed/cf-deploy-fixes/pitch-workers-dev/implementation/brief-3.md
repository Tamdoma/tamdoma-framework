# Brief 3: script plus doc qualifications

## 1. Goal

Add plan D6 npm script and the three D7 one-sentence doc qualifications. Fully specified by the plan; runs in wave 2 beside the code brief on disjoint files.

## 2. Numbered acceptance criteria

- AC1: `package.json` contains exactly `"test:cf-pages-deploy": "bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts"`, placed next to the existing `test:cf-workers-deploy` line, valid JSON, no other `package.json` change.
- AC2: `subroutines/connectors/cf-custom-domain.md` gains one sentence: pitch targets ending in `.workers.dev` deploy with `workers_dev:true` and no custom-domain routes.
- AC3: `subroutines/connectors/wrangler-deploy.md` gains one qualifying clause: satellite and pitch custom-domain targets set `workers_dev:false` with a route; pitch workers.dev targets set `workers_dev:true` with no routes.
- AC4: `subroutines/phases/per-pitch.md` step 4 gains one qualifying clause: the custom-domain route applies only when the target is not workers.dev.
- AC5: The section 7 command is green. The new script's own green run is B's final verification after all waves land, not this brief's, because this worktree predates the code fix.

## 3. Read-first list

- `package.json` `test:cf-workers-deploy` line only (placement and quoting pattern to copy).
- `.claude/skills/dev-cf-pages-deploy/subroutines/connectors/cf-custom-domain.md` (full file, 3 lines).
- `.claude/skills/dev-cf-pages-deploy/subroutines/connectors/wrangler-deploy.md` (full file, 3 lines).
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-pitch.md` step 4 only (line 89).
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns only: `package.json`, the three doc files above. Four files, one line each.
- Landed prerequisites: none; plan wording is the complete input. Brief-2 runs in the same wave on disjoint files; no shared state.
- Needed content (copy): script string verbatim from AC1; doc sentences per AC2-AC4 keeping surrounding lines byte-identical.

## 5. Do-not, reasons and exceptions

- Do not edit code or tests: briefs 1 and 2 own them. Exception: none.
- Do not touch `SKILL.md`, `kit/quickref.md`, or `validation/pitch-preflight.md`: plan D7 keeps them unchanged (`target_host` wording still covers workers.dev, halt list unchanged). Reason: minimal diff; the skill-contract test pins SKILL.md strings. Exception: none.
- Do not reword beyond the qualifying sentence or clause per file: surrounding prose stays byte-identical. Reason: review noise. Exception: none.
- Do not run the new npm script as acceptance here: this worktree predates the fix so its tests are red by design. Reason: wrong signal at this stage; B runs it green after all waves. Exception: none.
- Do not change scope or any interface on conflict: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from B authorizing the change.
- Restated: no code or tests, no other docs, one-line-per-file additions only, no script run as acceptance; mismatches return to B and only a revised brief authorizes deviation.

## 6. Ordered steps

1. Read the section 3 paths (file AC1-AC4).
2. Add the script line to `package.json` and validate with `bun -e 'JSON.parse(require("fs").readFileSync("package.json","utf8"))'` or equivalent (AC1).
3. Append the qualifying sentence or clause to each of the three docs (AC2, AC3, AC4).
4. Confirm with `git diff --stat` that exactly four files changed, one line each.
5. Install dependencies in the worktree if needed, then run the section 7 command (AC5).
6. Commit only the four owned files.

Advisory size: 4 files, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold, the diff stat shows four one-line files, the section 7 command is green, and only the four files are committed. Paste the diff stat and the section 7 result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
