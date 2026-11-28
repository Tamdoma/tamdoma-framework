# Brief 3: write-review-copy docs for the satellite scope and seal

Worktree: `/home/ivan/.akrogon/worktrees/framework/copy-review-record-u3` (created at commit `0447cca344` — edit there, commit there).

## 1. Goal

Implement plan decision D7 of the copy-review-record leaf: the three write-review-copy doc updates for satellite `--units` and the seal command. Docs only, no code.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` Process instructs passing `--units` to the record command when the handoff sets `inputs.unit_ids` (ids `<site>/<slug>`), and Exit passes `--units` to the check command under the same condition and adds the seal as the last step after the check:

```bash
bun .claude/skills/write-review-copy/scripts/seal-copy-review.ts <network_root> <log_path stem>.before.json <log_path> <phase_handoff_path>
```

with one or two plain sentences on what the seal does (writes the copy-review record of what the review read; prints a no-record line and exits clean when the network has no record) and that a refusal exits non-zero and writes nothing.
2. `.claude/skills/write-review-copy/SKILL.md` `inputs.optional.unit_ids` description covers both routes: website — unit ids of the pages the review may edit; satellite — `<site>/<slug>` ids of the pages the review may edit; omitted means the whole lane/pages dir in either case. The least-change edit that achieves this.
3. `.claude/skills/write-review-copy/kit/quickref.md` satellite compare sentence names the scoped comparison: bodies outside the review scope are compared byte-wise (`body_changed_outside_scope`), inside the existing compare list sentence, least-change.
4. No other doc or file changes; no code file changes.

## 3. Read-first list

- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` (44 lines) — the Exit section holds the check command; Process step 1-3 the edit flow.
- `.claude/skills/write-review-copy/SKILL.md` — the `inputs` frontmatter block at top, Step 3/Step 6 record/check commands in Process.
- `.claude/skills/write-review-copy/kit/quickref.md` — the `check-review-edit.ts check` compare sentence (~L25).
- The leaf plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-batch-state/review-after-rewrite/copy-review-record/plan.md` decisions D5/D6 for the exact `--units` semantics (read-only reference).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`.

## 4. Change list and needed interfaces

Owned paths: exactly the three files in criterion 1-3. No shared test resource, no consumed worker output. Binding facts:

- The satellite `--units` ids are `<site>/<slug>`; resolution validates against `<site>/04-content` files and `weave-manifest.json`. `--units` is passed at record AND at check when the handoff sets `inputs.unit_ids`; omitted means the whole lane.
- The seal command's positional arguments are `<network_root> <before.json> <log_path> <handoff_path>`; the before record is `<log_path stem>.before.json` and the handoff path is the session's own handoff (`phase_handoff_path` input).
- The seal writes entries into `<network_root>/00-network/copy-review.json` for the pages in scope, refuses (non-zero, nothing written) when the check fails, the log is not DONE/complete, a page's evidence fails, or the scope differs from the handoff; with no record file it prints the no-record line and exits 0.

## 5. Do-not, reasons and exceptions

- Do not edit any `.ts` or `.json` file — this is the docs unit; code belongs to other units. Exception: none.
- Do not rewrite these docs beyond the named insertions — least-change edits only; the files teach other lanes and contract rules that must not drift. Exception: none.
- Do not write or edit tests. Exception: none.
- Return a mismatch with evidence instead of changing scope or inventing behavior not in section 4. Exception: a revised brief from A.
- Never run any `git stash` subcommand — every worktree shares one stash. To set work aside: commit as WIP and, before returning, `git reset --soft 0447cca344` and make the unit's single returned commit.

## 6. Ordered steps

1. Read the files in section 3.
2. Edit `lanes/satellite.md`: add the `--units` guidance to Process (near the record flow) and rework Exit: check with `--units` when `inputs.unit_ids` is set, then the seal command as the last step, plus the two plain sentences.
3. Edit `SKILL.md`: extend the `unit_ids` description for the satellite route.
4. Edit `kit/quickref.md`: extend the satellite compare sentence.
5. Commit one commit in your worktree, message starting `docs(copy-review-record): satellite units and the seal in write-review-copy docs`.

Advisory size: 3 small files, under 12 turns.

## 7. Commands

No test command is named for this unit (docs only) — run none. A runs the full proofs.

## 8. Done-when, evidence and report

The three files carry the contract above verbatim in substance, no other file changed, one commit exists in your worktree, and you return the commit id plus this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
