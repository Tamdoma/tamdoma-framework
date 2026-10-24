# Worker brief U3: runbook Rework section

Worktree: /home/ivan/.akrogon/worktrees/framework/rework-entry-phases-u3 (detached HEAD 85daff729)

## 1. Goal

Plan decision D6 / brief criterion 4: document the rework path in the satellite-network runbook so an operator at `network-human-gate` knows rework = blueprint entry, which entry fits which defect, and the RESUME-then-entry order for a stopped gate. No new machinery — this is doc-only.

## 2. Acceptance criteria

- `runbook.md` contains a `## Rework` section (insert it between `## Resume` and `## Cooldown Recovery`).
- The section names `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at <phase>` and `/admin-select-blueprint satellite-network-v2 --at <phase>` (which asks for the `network_id` binding), states that entry clears the checkpoint, and that the walk passes `network-human-gate` a second time.
- A defect → entry mapping: copy/body/claim defects → `content-review`; photo or placement defects, or bodies changed by a content-review rerun leaving `_content_hashes` stale → `network-photo-gate` (`--reply keep` re-validates existing placements and re-records hashes); render or section defects → `network-build`; audit or deploy-readiness evidence defects → `review-prep`.
- The section names the existing renderer upgrade input: `network-build` (and the photo gate) take `renderer_upgrade_path`, a JSON `{to_version, site_ids[]}` pin consumed by `run-sites.ts --upgrade <json>` — renderer fixes ride that, never a rebuild-only rerun.
- For `content-review` it states the handoff's `previous_phase_handoff_path` names the last writer batch handoff under `.spec/workspaces/seo/satellite-network/<id>/content-handoffs/round-<n>/content-<id>-r<n>-b<k>.json` — no fresh finalize dispatch needed.
- A stopped gate (operator answered `D`/`STOP`) needs `RESUME` first: `RESUME` clears the stopped gate, then the entry runs.
- `grep -n '^## Rework' .claude/workspaces/seo/satellite-network/runbook.md` prints a hit; `grep -c 'content-review\|network-photo-gate\|network-build\|review-prep' runbook.md` covers all four names; `grep -n 'RESUME\|--upgrade' runbook.md` hits inside the section.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/runbook.md` — file to edit; headings at lines 51 (`## Resume`) and 55 (`## Cooldown Recovery`).
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — phase names and the `network_id` binding.
- `.claude/skills/dev-render-satellite/subroutines/phases/run.md` — `renderer_upgrade_path` input wording.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

**Owns:** `.claude/workspaces/seo/satellite-network/runbook.md` only.

One `## Rework` section, placed between `## Resume` and `## Cooldown Recovery`, roughly 8-14 lines of prose plus a small defect→entry list or table. Match the runbook's terse voice — no new commands, no invented flags. Facts it must carry are exactly the acceptance criteria above; do not add behavior the code does not have.

No dependency on other units. You write no test; the doc checks above are the evidence.

## 5. Do-not

- Do not edit any other file — blueprint prose is U1's, photo-gate docs are U2's.
- Do not invent a `rework` command, gate back-edge, or refusal — the design forbids them; rework is entry plus docs.
- Do not claim `keep` accepts `--placements` (it is refused) or that entry requires the gate to be cleared by hand (entry clears it).
- Keep the section inside ~14 prose lines; the runbook style is terse.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read `runbook.md` and the blueprint phase names.
2. Insert the `## Rework` section (criteria 1-6).
3. Run the grep checks in section 7.
4. Commit only `runbook.md`, e.g. `docs(satellite-network): runbook rework section for gate entry`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `grep -n '^## Rework' .claude/workspaces/seo/satellite-network/runbook.md`
- `grep -n 'RESUME\|--upgrade\|previous_phase_handoff_path' .claude/workspaces/seo/satellite-network/runbook.md`
- `grep -c 'content-review' .claude/workspaces/seo/satellite-network/runbook.md`

(`bun install` is unnecessary — doc-only.)

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
