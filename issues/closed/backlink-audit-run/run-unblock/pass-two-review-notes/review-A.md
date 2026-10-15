# Review A: pass-two-review-notes (check.review)

Base: `5870a83d1` — reviewed head: `9f418552f` (7 commits + 2 trailer commits).

## Verification evidence

- `bun .claude/skills/test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts` → `analysis completion verification passed` (exit 0) at b955ef6dc; unchanged inputs since (later commits touch only ownership maps + empty trailers).
- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` → `validation fixture verification passed`.
- `bun run test:backlink-promotion-smoke` → `promotion smoke passed`.
- `akrogon run-check` exits (timings.jsonl): `test_changed` 0 (14:19:55), `selftest` 0 (3732 pass, 13:42:41), `cheap` 0 on head 9f418552f after the `test-changed-ownership.json` fix in 9f418552f (earlier reds traced to the missing map entry — leaf-caused, repaired in-branch; the lint diagnostics are pre-existing warnings also visible on the base run `base-c6068613-….log` which exited 0).
- Banned-token scan green: `grep` for Pass2Verdict/Pass2Finding/structured_output/temperature/max_tokens/VALIDATION_BLOCKED/PASS_2_*/REQUIRED_HALT/pass2_proof/`"blocked"` over the five contracted surfaces returns nothing.
- Recording inspected: all six artifacts exist, `report_sha256` fields match `sha256sum` of the 01-clean reports (6469948c…), notes carry real located concerns — a genuine agent-authored session (session `a175ed35-e079-45b7-a107-49fc89a8ae25`).
- D7 verified independently: `anti_failures` over the deleted 10–13 fixture reports returns `[]` for all four, so deletion (not rename) was correct.
- Docs describing changed behavior read against the diff: anti-ai-smell.md, source-citation-check.md, whole-skill-analysis.md, SKILL.md rows, blueprint Analysis→Review + promotion contract, promote-deliverable.md — all consistent with D1–D5 and with each other (result file names, shapes, note names, sha binding, gate call, exclusions).

## Fix

- **F1 — `capture-analysis-validation.ts` silently never records the parent transcript.** The script builds the claude projects dir as `CONSUMER.split('/').join('-')`, producing `-home-ivan-…-framework-.temp-…` (literal `.` kept), but the real dir is `-home-ivan-…-framework--temp-proof-34b-consumer-pass-two-review` (both `/` and `.` map to `-`). The `if (fs.existsSync(parentTranscript))` guard then silently skips the copy, so the committed recording under `kit/fixtures/recordings/pass-two-review-notes/` lacks `transcript-parent.jsonl` — the transcript that exists on disk at `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer-pass-two-review/a175ed35-e079-45b7-a107-49fc89a8ae25.jsonl` — and every recapture repeats the same silent omission. Realistic source: the documented recapture command `bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts` (meta.json `command`). Consequence today: the live-session evidence chain the standing design requires is incomplete in the committed recording — the session.json session_id can't be verified against the transcript from the recording alone — and the script's own stated intent (copy the parent transcript) never executes. Repair: fix the dir encoding (encode `.` to `-`, matching `~/.claude/projects` naming), copy the existing session transcript into the recording, and keep the copy unconditional-or-loud.

## Nits

- **N1** — `verifyArtifacts` accepts `report_sha256` anywhere in the note (`note.includes`), weaker than the checker's leading-frontmatter regex. Recording-time guard only; promote if a recapture ever binds a body line instead of frontmatter.
- **N2** — `meta.json` uses `captured_at`/`revision` while the plan's interface line names `date`; sibling recordings use `captured_at`. Naming divergence between conventions; promote only if a consumer reads `date`.

## Test-Change trailers

Only B's slot lists them per the skill; noted here that all changed test-matched paths are cited across `b955ef6dc` and `0271ca0ce`.

## AREA.md

None in the diff.

## Verdict

`fix` — F1 is a real bug in new code with a concrete consequence; all five done-criteria are proven green and all checks pass.
