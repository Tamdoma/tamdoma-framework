# Brief 2: positional-skill SKILL.md sweep

## 1. Goal

Rewrite the 22 positional-kind SKILL.md files: delete both `!` lines, add `argument-kind: positional`, and reference `$ARGUMENTS` in body text (plan D3, N5).

## 2. Numbered acceptance criteria

1. Each of the 22 files contains zero lines starting with `!`.
2. Each file's frontmatter contains `argument-kind: positional`.
3. Each file's body references `$ARGUMENTS`: arg-consuming skills at their input/validation step; no-arg skills with a sentence stating the command takes no arguments and `$ARGUMENTS` is empty.
4. `admin-factory-update` loses its `[ -z "$ARGUMENTS" ] ||` guards along with the `!` lines.
5. After this unit, `grep -rn 'ARGUMENTS#/' .claude/skills/` returns only `.claude/skills/_template/SKILL.md` (handled by brief-3) — i.e. zero in the 22 files.
6. No other content changes beyond the `!`-line deletion, the frontmatter line, and the `$ARGUMENTS` body reference.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/argument-kind/argument-kind-frontmatter/plan.md` (D3, N1, N5)
- `.claude/skills/admin-activate-workspace/SKILL.md` — name-arg skill; `!` lines at :22,:25; input section ~:60.
- `.claude/skills/admin-factory-update/SKILL.md` — guarded `!` lines at :12,:15; no-arg.
- `.claude/skills/admin-satellite-approve/SKILL.md` — `network_id` positional input at :32.
- `.claude/skills/_shared/test-fork-probe/SKILL.md` — registered positional skill; args supply `<name>`; NO `!` lines today, needs only the frontmatter line.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

The 22 files:

- `.claude/skills/admin-activate-partner/SKILL.md` — partner `id` arg (may be absent → interview)
- `.claude/skills/admin-activate-workspace/SKILL.md` — workspace/package name arg
- `.claude/skills/admin-factory-update/SKILL.md` — no args (guarded `!` lines)
- `.claude/skills/admin-fetchmerge/SKILL.md` — no args
- `.claude/skills/admin-pre-update-check/SKILL.md` — `[upstream_ref]` / two SHAs / none
- `.claude/skills/admin-project-init/SKILL.md` — no args
- `.claude/skills/admin-project-status/SKILL.md` — no args
- `.claude/skills/admin-satellite-approve/SKILL.md` — `network_id`
- `.claude/skills/admin-satellite-decommission/SKILL.md` — `network_id` + `--confirm`
- `.claude/skills/admin-satellite-decommission-abort/SKILL.md` — `network_id`
- `.claude/skills/admin-satellite-decommission-stage2/SKILL.md` — no args
- `.claude/skills/admin-satellite-help/SKILL.md` — no args
- `.claude/skills/admin-satellite-mark-handoff/SKILL.md` — `network_id` + `site_id`
- `.claude/skills/admin-satellite-publish-cadence/SKILL.md` — no args
- `.claude/skills/admin-satellite-reject/SKILL.md` — `network_id` + `reason` + optional site ids
- `.claude/skills/admin-satellite-republish/SKILL.md` — `network_id` + `site_id` + `--confirm`
- `.claude/skills/admin-satellite-resume/SKILL.md` — `network_id` + `site_id` + optional flags
- `.claude/skills/admin-satellite-status/SKILL.md` — no args
- `.claude/skills/admin-schema-sync/SKILL.md` — `<pre_merge_sha> <post_merge_sha>`
- `.claude/skills/admin-select-blueprint/SKILL.md` — blueprint name arg
- `.claude/skills/admin-select-extensions/SKILL.md` — `add|remove <extension-id>`
- `.claude/skills/_shared/test-fork-probe/SKILL.md` — `<name>` arg; frontmatter line only, no `!` lines exist

Per file:

1. Delete both `!` lines (and collapse the leftover blank lines so the frontmatter `---` is followed by one blank line then `# <title>`).
2. Frontmatter: insert `argument-kind: positional` after `argument-hint:` when present, else after `allowed-tools:` when present, else as the last frontmatter line.
3. Body `$ARGUMENTS` reference (N5):
   - Arg-consuming skills: where the body describes its input, state the value arrives as `$ARGUMENTS` (e.g. admin-activate-workspace: "Validate `$ARGUMENTS` and resolve the target through ..."; satellite skills: "The command receives `network_id` (and flags) as `$ARGUMENTS`").
   - No-arg skills: one sentence, e.g. "This command takes no arguments; `$ARGUMENTS` is empty." Place it in the Input/Process intro.
   - test-fork-probe: frontmatter line only; its body already documents args.

## 5. Do-not, reasons and exceptions

- Do not touch the 58 handoff skills, `_template/SKILL.md`, or `_shared/libraries/` SKILL.md files — other units own them.
- Do not add `!` lines, guards, or shell — the design forecloses `|| true` and extra shell lines.
- Do not rewrite Input sections beyond the `$ARGUMENTS` reference — minimal diff.
- Do not edit hook code, tests, or docs — later units own them.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: only the 22 files, only the three changes, no new shell; conflicts come back as a mismatch.

## 6. Ordered steps

1. For each file: delete `!` lines, add frontmatter line, add/adjust the `$ARGUMENTS` body reference. A script may do steps 1-2; step 3 is per-file judgment.
2. Verify: `grep -c '^!'` = 0 for all 22; `grep -L 'argument-kind: positional'` over the 22 = empty; `grep -L 'ARGUMENTS'` over the 22 = empty; `grep -l 'ARGUMENTS#/'` over the 22 = empty.
3. `git diff --stat` sanity.
4. Delete any helper script.
5. Run the commands in section 7.

Advisory size: ~22 files, under 40 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/argument-kind-frontmatter
export AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All 22 files transformed, grep gates green, parity and contracts green, no helper scripts left.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
