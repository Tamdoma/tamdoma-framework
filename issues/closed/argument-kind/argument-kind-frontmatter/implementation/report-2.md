# Report 2: positional-skill SKILL.md sweep

All 22 files transformed, grep gates green, parity and contracts green, no helper scripts left.

Changed files and reasons:
- 22 positional SKILL.md files: deleted both `!` lines (collapsed so frontmatter close is followed by one blank line then # title), added `argument-kind: positional` frontmatter, added one `$ARGUMENTS` body reference per D3/N5. No other text changed.
- Frontmatter placement: after `argument-hint` for 3 (admin-factory-update, admin-pre-update-check, admin-schema-sync); after `allowed-tools` for 14 (admin-activate-partner, admin-activate-workspace, 11 satellite skills with allowed-tools, test-fork-probe); as last frontmatter line for 5 without either (admin-fetchmerge, admin-project-init, admin-project-status, admin-select-blueprint, admin-select-extensions).
- Arg-consuming (14): admin-activate-partner (Input bullet supplied as `$ARGUMENTS`), admin-activate-workspace (Process step 1 Validate `$ARGUMENTS`), admin-pre-update-check (Invocation intro receives arguments as `$ARGUMENTS`), admin-satellite-approve/abort (receives network_id as `$ARGUMENTS`), admin-satellite-decommission (network_id and --confirm), admin-satellite-mark-handoff (network_id and site_id), admin-satellite-reject (network_id, reason, optional site ids), admin-satellite-republish (network_id, site_id, --confirm), admin-satellite-resume (network_id, site_id, optional flags), admin-schema-sync (bare call `$ARGUMENTS` empty), admin-select-blueprint (Use `$ARGUMENTS` as selection), admin-select-extensions (request arrives as `$ARGUMENTS`), test-fork-probe (forks single-name body word).
- No-arg (8): admin-factory-update, admin-fetchmerge, admin-project-init, admin-project-status, admin-satellite-decommission-stage2, admin-satellite-help, admin-satellite-publish-cadence, admin-satellite-status - each gained one sentence: This command takes no arguments; `$ARGUMENTS` is empty. Placed under Process/Steps intro, or title intro for project-init/help, or Input for satellite-status.
- admin-factory-update guarded `[ -z "$ARGUMENTS" ] ||` lines deleted with the `!` lines per criterion 4.
- List: admin-activate-partner, admin-activate-workspace, admin-factory-update, admin-fetchmerge, admin-pre-update-check, admin-project-init, admin-project-status, admin-satellite-approve, admin-satellite-decommission, admin-satellite-decommission-abort, admin-satellite-decommission-stage2, admin-satellite-help, admin-satellite-mark-handoff, admin-satellite-publish-cadence, admin-satellite-reject, admin-satellite-republish, admin-satellite-resume, admin-satellite-status, admin-schema-sync, admin-select-blueprint, admin-select-extensions, _shared/test-fork-probe.
- git diff --stat for the 22: 61 insertions, 131 deletions. Per-file 9 lines except test-fork-probe 3. Added lines are only frontmatter plus one body reference.
- No helper file written; steps 1-2 and body edits ran as inline python via bash. git status shows no untracked files.

Tests run:
- grep -c ^! over 22: all 0. PASS.
- grep -L argument-kind positional over 22: empty. PASS.
- grep -L ARGUMENTS over 22: empty. PASS.
- grep -l ARGUMENTS#/ over 22: empty. PASS.
- grep -rn ARGUMENTS#/ .claude/skills/ --include=SKILL.md: only .claude/skills/_template/SKILL.md:137. PASS for criterion 5 SKILL.md scope.
- export AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65; bun run hooks:parity && bun run contracts:verify: parity 13 pass 0 fail; contracts ok (pre-existing test-audit-backlink-portfolio warns). PASS.

Known limitations:
- Brief section 4 said test-fork-probe needs frontmatter line only, but its body had no uppercase ARGUMENTS so grep -L and criterion 3 would fail. Applied minimal one-word body fix (args to `$ARGUMENTS`) to satisfy acceptance criteria. Flagged as brief inconsistency.
- grep -rn ARGUMENTS#/ over .claude/skills/ returns 2 hits: _template/SKILL.md (brief-3) plus _shared/scripts/replay-injection.sh:18. The .sh hit is intentional per D11 (no change) and out of SKILL.md scope. Criterion 5 holds for SKILL.md files.
- contracts:verify warns on test-audit-backlink-portfolio subroutines are pre-existing and unrelated.

Unverified criteria:
- None. All 6 criteria verified for the 22 files.
