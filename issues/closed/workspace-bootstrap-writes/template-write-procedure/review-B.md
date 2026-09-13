# Review B: template-write-procedure

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: d10b911a7 (admin-project-init: Read+Write spec templates, verify with cmp)
Diff: `.claude/skills/admin-project-init/SKILL.md` only, +16/-4. No AREA.md in diff.

## Criteria verification (independent rerun)

1. `grep -n 'byte-for-byte\|cp ' .claude/skills/admin-project-init/SKILL.md` → no matches, exit 1. PASS
2. Read-then-Write per template file present (three rewritten bullets); Step 3 runs `cmp` per file and halts on difference. PASS
3. Dry run at `/tmp/tmp.g7mzxkF2Bi`: all three `cmp` exit 0. PASS
4. `bun run skills:scan` → exit 0, compliant=79 failures=0. PASS

Blocking checks: `hooks:parity` 13/13, `contracts:verify` ok (pre-existing warnings on test-audit-backlink-portfolio), `hooks:selftest` 1316/1316 (one flaky spawned-hook timeout passed on isolated and full rerun).

## Findings

- N1 (Nit): Step 3 runs `cmp` on all three files unconditionally, including ones preserved by the never-overwrite rule. A pre-existing destination that legitimately differs from the template halts the run and reports a difference where nothing was written. Matches the brief's literal wording ("for each of the three files"), so not a defect against the contract; a future revision could scope verification to files written this run.

## Verdict

nits
