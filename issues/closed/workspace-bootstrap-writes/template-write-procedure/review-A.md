# Review A: template-write-procedure

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: d10b911a7bcee196ce6be42decf08133579ebea9
Diff: 1 file changed, 16 insertions(+), 4 deletions(-) — `.claude/skills/admin-project-init/SKILL.md` only.

Debate off (`debate: 'no'`); no positions/rebuttals expected or present.

## Verification evidence

- Criterion 1: `grep -n 'byte-for-byte\|cp ' .claude/skills/admin-project-init/SKILL.md` — exit 1, no matches. No shell-copy instruction remains.
- Criterion 2: Step 2 bullets now read "Read `.claude/workflow/.spec-template/<file>` and Write the identical content to `/.spec/<file>`" per file, plus "Never use a shell command to create these files; Read and Write only." New "Step 3: Verify Written Files" runs `cmp <destination> <template>` for all three files and halts on any difference.
- Criterion 3: Dry run in `/tmp/tmp.wetWVkJS6o` — populated `.claude/workflow/.spec-template/`, wrote the three destinations, `cmp` exit 0 for config.md, state.md, and .gitkeep.
- Criterion 4: `bun run skills:scan` — exit 0 (compliant=79, failures=0).
- Blocking check `test_changed`: `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 bun run hooks:parity` exit 0 (13 pass); `bun run contracts:verify` exit 0 (pre-existing warnings only).
- Hook-lane claim verified: `classify-spec-bash-mutation.ts` `MUTATION_COMMANDS` is `['tee','cp','mv']`; `cmp` produces no mutation targets, so the Step 3 `cmp` commands pass `classifySpecBashMutation` (ALLOW).

## Plan conformance

- D1: three bullets rewritten as Read-then-Write; "If present, preserve it" and never-overwrite kept. Done.
- D2: Step 3 added with per-file `cmp` and halt-on-difference. Done.
- D3: no `byte-for-byte` or `cp ` in new wording. Done.
- D4: `.gitkeep` annotated "(an empty file)". Done.
- D5: only `admin-project-init/SKILL.md` touched; no hook or other skill edits. Done.
- D6: dry run executed per checklist item 4. Done.
- "Integration Use" updated Steps 0-2 → Steps 0-3, consistent with the new step.

## Findings

### Nits

- N1: `implementation/report.md` is absent; the brief's section 8 report fields were not filed. Not material — all four criteria were verified independently above.
- N2: Step 3 runs `cmp` on all three files unconditionally, including files that were present-on-entry and preserved. A legitimately diverged pre-existing `/.spec/` file would halt the run even though this run wrote nothing wrong. Arguably desirable drift detection; the plan did not require scoping the check to written files. Not a defect.
- N3: Frontmatter description still says "copies /.spec/config.md … from the spec template". Descriptive prose, not a shell instruction; criterion 1's grep is clean. Cosmetic only.

### Fixes

None.

## Verdict

ready

## Merge evidence (slot A)

- Rebase: `git fetch origin && git rebase origin/main` — branch already contained origin/main (786aead6e), no conflicts. Head: d10b911a7.
- `bun run hooks:parity` — exit 0 (13 pass).
- `bun run contracts:verify` — exit 0 (pre-existing warnings only).
- `test_changed` with `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394` — exit 0.
- `bun run hooks:selftest` — exit 0 (1316 pass, 0 fail).
- No advisory checks configured.

## Merge evidence round 2 (after non-fast-forward)

- First push rejected non-fast-forward; remote had advanced to 1865e8bd3 (`posttool-skill` leaf).
- Rebased onto origin/main 1865e8bd3 cleanly; new head 680c5f2b7. `AKROGON_BASE` refreshed to 1865e8bd3a710f20a6ecdc0a2d3cce3b2ccf5507.
- `bun run hooks:parity` — exit 0. `bun run contracts:verify` — exit 0. `test_changed` — exit 0. `bun run hooks:selftest` — exit 0 (1316 pass).
- Push: `1865e8bd3..680c5f2b7 HEAD -> main` — fast-forward success.
