# Brief-2: SKILL.md Access gate section

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-access-gate-u2 (spawn cwd; commit only this chunk there).

## 1. Goal

Document the gate surface for agents. Plan step 8, decision D10 (quickref untouched).

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-cf-workers-deploy/SKILL.md` gains a short `## Access gate` section naming `scripts/libraries/access-gate.ts` (plan builders plus open/prove/close), `scripts/run-access-gate.ts` (`check` opens-proves-closes in one process, `close` recovers from the gate record without secrets), the record path `<dirname(project-config)>/access-gate.json`, the in-memory-only service-token credentials, and the six halt codes: `ACCESS_CREATE_FAILED`, `ACCESS_READBACK_MISMATCH`, `ACCESS_PROOF_FAILED`, `ACCESS_DELETE_UNPROVEN`, `ACCESS_GATE_ALREADY_OPEN`, `ACCESS_FREEZE_WORKERS_DEV_ENABLED`.
2. No new `deploy_action` value, no route change, no frontmatter change.
3. `bun run skills:scan` and `bun run sections:scan` pass.

## 3. Read-first list

- Leaf plan.md step 8 and D10
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (Invariants tail, where the section lands; match existing heading style)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: SKILL.md only (one section appended in the body, near the emdash Invariants). No prerequisites; wave 1 with brief-1. No consumed output, no shared test resource. Section budget: under 25 lines.

## 5. Do-not, reasons and exceptions

- Do not touch code, tests, package.json, or kit/quickref.md. Other units own code; quickref's halt list is stale at base and out of scope by D10. Exception: none, return a mismatch with evidence instead.
- Do not add a deploy action, route, or subroutine row. The design adds none. Exception: a revised brief from A.
- Restated: the diff stays one SKILL.md section because that is the only doc this leaf owns, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Section (AC1, AC2): append the section, matching heading style.
2. Targeted runs: `bun run skills:scan`, `bun run sections:scan`.
3. Run section 7, commit only this chunk.

Advisory size: about 1 file and under 6 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold and exactly SKILL.md is committed. Paste command results. No end-to-end artifact. Name limits and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
