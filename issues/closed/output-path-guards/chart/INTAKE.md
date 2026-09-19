# Intake: output-path-guards

## Scope
Skill outputs land where the next reader looks and the orchestrator cannot write skill output paths through Bash. Grouping: seeds 28, 31 and 33 are three defects in path resolution and the spec-path guards; independent of each other.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#28
- GitHub: Tamdoma/tamdoma-framework#31
- GitHub: Tamdoma/tamdoma-framework#33
- Operator: 2026-09-18 "go" after verification report

## Source: Tamdoma/tamdoma-framework#28
# test-content-quality writes its reports outside the deliverable dir (leading slash stripped)

Source: Tamdoma/tamdoma-framework#28
URL: https://github.com/Tamdoma/tamdoma-framework/issues/28

Unverified intake.

## Observation
The content-quality gate resolved `outputs.log_path` correctly but wrote `report.md` and `report.json` to a path with the leading slash stripped, resolved relative to the repo root. With `deliverable_dir: /.spec/workspaces/website/deliverables/testing/content-quality/clinique-la-roya/`, the reports landed at:

```
<repo>/home/marko/code/clinique-la-roya/tamdoma-framework/.spec/workspaces/website/deliverables/testing/content-quality/clinique-la-roya/report.md
```

creating an untracked `home/` directory inside the repository. The intended deliverable dir stayed empty. The log's own fields show it: `report_json_path` and `report_md_path` both begin `home/marko/...` with no leading slash. Reproduced on three consecutive runs.

## Location
`.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`resolveReportDir` versus the log-path resolver), phase content-quality-check.

## Reproduction
Dispatch `test-content-quality` with a handoff whose `outputs.deliverable_dir` starts with `/.spec/`. Every run put the reports under the nested `home/` tree.

## Expected behavior
The report directory resolves the same way as the log path, so both land under `.spec/`, and no directory is created outside `.spec/`.

## Urgency
The checkpoint decision surface expects the reports in the deliverable dir, so the gate's output is not where the next reader looks, and each run pollutes the working tree. Workaround: read the reports from the nested path and delete the stray tree afterwards.

## Source: Tamdoma/tamdoma-framework#31
# Bash writes reach skill output paths via sed -i, subshells, and cd-relative paths

Source: Tamdoma/tamdoma-framework#31
URL: https://github.com/Tamdoma/tamdoma-framework/issues/31

Unverified intake.

## Observation

`classifySpecBashMutation` is the Bash-side counterpart to the `orchestrator-write` guard, but three shapes of Bash write reach a skill output path without being classified. All three were hit while hand-writing two pages into `deliverables/writing/` during a `local-business-website` run on 2026-09-18, and all three were then reproduced deliberately against the same deliverable directory.

**1. In-place editors are not recognized mutations.** `MUTATION_COMMANDS` is `['tee', 'cp', 'mv']`, plus `>`/`>>` redirection targets. `sed -i` is neither, so it is never resolved to a target:

```
sed -i 's/.../.../' .spec/workspaces/website/deliverables/writing/pages/<project>/manifest.yaml   # allowed
cp /tmp/probe.txt  .spec/workspaces/website/deliverables/writing/pages/<project>/_probe.md        # blocked
```

The same `sed -i` was used to rewrite 34 lines across five committed content deliverables. `perl -pi`, `ed`, `truncate` and `install` have the same shape.

**2. A subshell hides the command from the parser.** Identical `cp`, one wrapped:

```
( cp /tmp/probe.txt .spec/.../deliverables/writing/pages/<project>/_probe.md )   # allowed
cp   /tmp/probe.txt .spec/.../deliverables/writing/pages/<project>/_probe.md     # blocked
```

`commandSegments` hands the segment over with the leading `(` attached, `simpleCommand` fails to parse it, `commandTokens(segment, 'cp')` returns null, and `hasRecognizedMutation` is false, so the unresolved-mutation backstop does not fire either.

**3. A relative path after `cd` never matches the path signal.** `classifySpecBashMutation` returns `ALLOW` on its first line when `SPEC_PATH_SIGNAL` (`/\.spec[\\/]/`) does not match the command text. Once the shell has `cd`'d into the deliverable directory, no target in the command contains `.spec/`:

```
cd .spec/workspaces/website/deliverables/writing/pages/<project>/core-pages && cat > not-found.md <<'EOF'   # allowed
```

That command created a full page deliverable. The identical content through the `Write` tool was blocked seconds earlier with `[tamdoma][BLOCK][orchestrator-write] ... declared_output_window=none-matched`.

## Location

`.claude/hooks/validation/classify-spec-bash-mutation.ts`: `MUTATION_COMMANDS` (line 71), `SPEC_PATH_SIGNAL` early return in `classifySpecBashMutation` (line 972), `commandSegments` / `simpleCommand` handling of parenthesized segments, `hasRecognizedMutation` backstop.

## Reproduction

From the repo root of a workspace with an active blueprint, against any path under `.spec/workspaces/<ws>/deliverables/`:

1. `cp /tmp/x .spec/workspaces/<ws>/deliverables/<area>/probe.md` - blocked, as designed.
2. `sed -i 's/a/a/' .spec/workspaces/<ws>/deliverables/<area>/<existing-file>` - allowed.
3. `( cp /tmp/x .spec/workspaces/<ws>/deliverables/<area>/probe.md )` - allowed.
4. `cd .spec/workspaces/<ws>/deliverables/<area> && cat > probe.md <<'EOF' ... EOF` - allowed.

## Expected behavior

All four are the same act: the orchestrator writing to a skill output path outside a declared-output window. They should reach the same decision.

Suggested shape: resolve targets against the command's working directory rather than requiring `.spec/` to appear literally in the command text; treat a `cd` in the same command chain as changing that base; add in-place editors to the recognized mutation set; and strip grouping operators before `simpleCommand`, so an unparseable segment that still touches a guarded tree falls through to the existing `spec-bash-write-unresolved` backstop rather than to `ALLOW`.

## Urgency

The Write/Edit guard is the framework's main structural boundary between orchestrator and skill authorship, and the Bash lane around it is wide. The bypass is easy to hit without intending to: `cd` into a directory and write a file, which is ordinary shell usage. Every write that takes this path also skips the frontmatter schema validation in `validateSchemaMutation`.

## Source: Tamdoma/tamdoma-framework#33
# Impeccable audit artifacts have no writable path: qa lane rejects impeccable-audit.json/.md

Source: Tamdoma/tamdoma-framework#33
URL: https://github.com/Tamdoma/tamdoma-framework/issues/33

Unverified intake.

## Observation

`test-audit-design-impeccable` declares two required artifacts:

| `<run_root>/impeccable-audit.json` | Structured findings, waivers, and verdict |
| `<run_root>/impeccable-audit.md`   | Human-readable audit summary for checkpoint and review |

Neither can be written anywhere under `.spec/`, because `validate-spec-path.ts` models no path that accepts them.

The `qa` lane accepts exactly two shapes:

```
qa/<category>/<YYYY-MM-DD>-<task>.md      # workspace agent QA log
qa/<category>/<skill?>/.gitkeep           # placeholder
```

`impeccable-audit.md` matches neither: the filename is not `<date>-<task>`, and a nested date-directory under `qa/` is not modeled. `impeccable-audit.json` cannot be written under `.spec/` at all — the only `.json` paths the validator accepts anywhere are `orchestrator/handoffs/*.json`, `orchestrator/.hook-state.json`, `checksums.json`, and `browser-automation/runs/<id>/manifest.json`.

The declared-output window makes it a hard deadlock rather than a matter of picking a better `run_root`. The window authorizes writes only beneath the handoff's `run_root`, so:

- `<run_root>/impeccable-audit.md` passes the output window, fails the spec-path lane.
- `qa/design-system/2026-09-18-...-audit.md` passes the spec-path lane, falls outside the output window.

The intersection is empty. Observed on the `design-system-impeccable-audit` phase of a `local-business-website` run on 2026-09-18 with `run_root: /.spec/workspaces/website/qa/design-system/2026-09-18/`. The skill completed with `VALIDATION_OK` and, having nowhere legal to put them, embedded the full JSON body and the readable audit in its execution log, which is the one path both hooks accept. It reported the deadlock as a warning rather than silently dropping the artifacts.

No canonical `run_root` convention exists to follow. The key is documented only as "Current run root where audit artifacts are written", with no example and no pattern in the blueprint or the skill kit.

## Location

`.claude/hooks/validation/validate-spec-path.ts` qa-lane patterns (workspace lane ~line 159 and 167, root lane ~line 271 and 279) and the `.json` allowlist; `.claude/skills/test-audit-design-impeccable/SKILL.md` declared outputs table; `.claude/skills/test-audit-design-impeccable/kit/quickref.md`.

## Reproduction

Dispatch `test-audit-design-impeccable` with any `run_root` under the workspace `qa/` lane. The audit runs and reaches a verdict; both declared artifacts fail to write.

## Expected behavior

The declared artifacts land at a path both hooks accept. Either the qa lane models a per-run directory and permits these two filenames, or the skill's declared output paths change to shapes the validator already accepts.

## Urgency

The blueprint runs this gate four times (design-system, mockups, design-components, composition-maps), so it fails identically at each one. Two downstream skills read the missing file by name: `design-create-mockup/subroutines/validation/visual-validation.md` and `design-create-components/subroutines/validation/visual-validation.md` both list `impeccable-audit.json` as an input and carry a checklist line for it. The waiver flow in `.claude/docs/workspace-impeccable-exceptions.md` also describes waived findings remaining visible in `impeccable-audit.json`, which no consumer can read today.

Worth checking whether the other Impeccable-gate consumers are silently tolerating the absent file, since this run is the first to reach the gate.

## Agent findings
- 28: content-quality-core.ts:99-106 resolveReportDir splits the absolute content root on `/` and passes the segments to path.join, which drops the empty leading segment, yielding a repo-relative `home/...` path. Root cause confirmed.
- 31: classify-spec-bash-mutation.ts:61-62 MUTATION_COMMANDS is still tee, cp, mv; line 873 returns ALLOW when the spec-tree text signal is absent from the command; parenthesised segments unhandled.
- 33: validate-spec-path.ts:160,168,272,280 qa lane still accepts only dated task logs and .gitkeep; test-audit-design-impeccable SKILL.md:29-31,112 still writes impeccable-audit.json and .md under run_root.
