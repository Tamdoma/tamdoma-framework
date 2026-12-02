# Review A: accept-covered-edits

Base: `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`. Reviewed head: `0e4790223c4d78bdb1a40e464cde9b2822bd6a54`. Initial blind review, slot A, 2026-12-01.

## Verification evidence

- Diff read whole: `git diff 15ff5c808d..0e4790223c` — 10 files, 617 insertions, no file outside the plan's surfaces.
- Implementation proof citations read in `implementation/report.md` against plan.md's named commands: all four criterion fixture files run green on the committed head post-refresh through the exact commands plan.md names; deliberate break present (dropped accept filter, red, reverted); regression fixtures green; `akrogon verify` green on the head. No proof-command corrections to judge. No test file changed since planning beyond the planned test commit; the post-refresh proofs are the current runs, so nothing is stale.
- Independent reproduction probe for F1 (this review, not the leaf's proof): `check review-probe-omit-rule: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/update-covered-edits/accept-covered-edits/implementation/check-review-probe-omit-rule-1796139129603-2173471.log` — output quoted below.
- Plan-vs-implementation trace: D1-D7 all implemented as pinned; the exclusivity exit, no-marker exit, validation order and texts, dedupe, gate, guidance text and body builder match the plan byte for byte where pinned.
- Docs: the three edited files say what the design requires; no other doc in the repo repeats a now-false claim about the stop route (grep over `.claude/docs`, `.claude/README.md`, `docs/reference-index.md`).

## Fix

### F1 — the omit rule keys on the wrong list: fully-accepted edits with a shared-root stop still print the variable

Realistic source: the consumer's agent running `/admin-factory-update` — the exact audience the design's route-text correction (final-shape check B G6) is written for. Reachable shape: a consumer with covered edits on owned paths (accepts them all through the variable) plus one shared-root stop such as an in-block `.gitignore` edit, rerun without `--overwrite`.

Consequence today: the exit-2 output lists only `.gitignore` — no local edit is listed — yet prints the full guidance naming `FRAMEWORK_UPDATE_ACCEPT` and instructing the agent to write an accept file it already wrote. Verified live in the probe cited above:

```text
exit=2
.gitignore
The release may already cover some of these edits: … and rerun with FRAMEWORK_UPDATE_ACCEPT=<file>. Run /seed-issue with the diff, then rerun with --overwrite
```

Criterion hit: brief done-criterion 4 — "the exit-2 stop text … omits the variable when only shared-root stops are listed" — and design correction 3 — "the exit-2 stop text names the variable only when local edits are listed". Here only shared-root stops are listed and the variable is printed. The guidance condition is `plan.localEdits.length > 0` (`run-factory-update.ts`), but `plan.localEdits` is the unfiltered plan list: fully accepting every edit empties `remainingEdits` without touching `plan.localEdits`, so the condition survives the acceptance. The correct key is the listed list, `remainingEdits.length > 0` (identical in every no-acceptance shape, diverging exactly here). The plan's decision-condition trace missed this shape (it reasoned only over acceptance-free mixed stops), and no fixture case covers it: criterion 4's proof needs the fully-accepted-plus-shared-stop case added on the same runner, red before the repair and green after.

## Nits

- N1 — The guidance prints two rerun instructions back to back ("rerun with FRAMEWORK_UPDATE_ACCEPT=<file>" then the verbatim seed line "rerun with --overwrite") without saying the mixed covered/uncovered rerun carries both. An agent reading literally could run `--overwrite` without the variable and silently lose the accepted edits' reasons in the commit body. Deferred: SKILL.md `## Flags` (which the new generation installs) does say "combines with --overwrite", the accept-file sentence is fresh context in the same output, and no consumer agent behavior is observed; a confusion risk in instruction text without an observed misread stays a Nit. Promoting evidence: a real consumer run where the overwrite rerun dropped the variable.
- N2 — `.claude/docs/architecture.md:40` still says fixes travel through `/seed-issue` as the only route. Not strictly false (uncovered edits still do) and the line describes the no-editing invariant rather than update routes, but it now understates the mechanism. Deferred because the sentence is about the invariant, not a route enumeration; the leaf's named doc surfaces are all correct. Promoting evidence: a reader misled by it in practice.
- N3 — A reason containing newlines passes validation and lands across lines in the commit body under `Took the release for covered local edits:`, breaking the one-line-per-entry shape. No consumer parses that section today and the record stays human-readable; cosmetic. Promoting evidence: any tool that starts parsing the section line-wise.

## Other judgments

- Criterion 6 (model choice): reading confirmed as recorded in plan.md. Function checks hold: blank and whitespace-only reasons refuse (tested), the commit-body record exists with shape `<path>: <reason>` per accepted path (tested), the accept file is the record input. The choice itself — what an agent accepts on a real consumer — is unproven by design; I read the stop text and SKILL.md against forks/update-local-edits.md: the stop output names the variable, both commits, the accept-only-covered rule, the reason requirement, the outside-the-repo location and the seed route for the rest, matching what the fork's corrections require; SKILL.md `## Stopped runs` points at the output without repeating it. No fact contradicts the record.
- Deliberate-break evidence matches the brief's named break exactly (dropping the accept filter turns `accept-full-run`/`accept-partial-stop` red); run, reverted, cited.
- Report completeness: wall times recorded; the land-wait events recorded with the correct lifecycle reading; no paid sessions, no grants, no credentials — consistent with `readiness.yaml`.
- `Test-Change:` trailers: the test commit `f4bb13ae98` carries trailers for the two changed existing test files with accurate cited sources; the new fixture files are additions covered by the same commit's message (slot B owns the formal trailer listing; noted here for completeness).
- No `AREA.md` in the diff. No lesson lines touched. No doc page describing the changed behavior outside the three edited files.

## Verdict

`fix` — one Fix (F1) blocking on done-criterion 4 with live reproduction evidence; three Nits recorded.
