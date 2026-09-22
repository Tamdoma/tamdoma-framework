# Brief 4: wrapper rule, hooks test, AREA row

## 1. Goal

Add the `00-network/` input rule to the satellite orchestrator wrapper with its test, plus the AREA.md skill row. Plan D8.

## 2. Numbered acceptance criteria

1. `orchestrator-wrapper.ts` exports pure `resolvePhaseInputPath(networkId: string, siteRoot: string, input: string): string` mapping `satellite-network-config.json` to `networkConfigPath(networkId)`, `ledger.json` to `networkLedgerPath(networkId)`, inputs starting with `00-network/` to `join(networkArtifactRoot(networkId), input)`, and everything else to `join(siteRoot, input)`; `phaseInputPaths` delegates to it per entry with no behavior change for existing entries.
2. A test asserts `resolvePhaseInputPath` maps `00-network/providers.json` from two different site roots to the same absolute path under the network artifact root, and that a plain relative entry still resolves under its own site root.
3. `.claude/skills/AREA.md` gains one Key-files bullet naming `arch-discover-providers`; file stays at most 40 lines with exactly the four existing second-level sections.
4. `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` passes.

## 3. Read-first list

- `W/.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (copy the `phaseInputPaths` branch shape)
- `W/.claude/workspaces/seo/satellite-network/lib/network-paths.ts` (`networkArtifactRoot` signature)
- `W/.claude/hooks/tests/orchestrator-wrapper.test.ts` (copy an existing `test(...)` block shape)
- `W/.claude/skills/AREA.md`
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

`W` = `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/provider-dossier`.

## 4. Change list and needed interfaces

Edit exactly: `W/.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (import `networkArtifactRoot`, add exported `resolvePhaseInputPath`, delegate `phaseInputPaths`), `W/.claude/hooks/tests/orchestrator-wrapper.test.ts` (append one test, no fixture changes), `W/.claude/skills/AREA.md` (one bullet).

Signature: `export function resolvePhaseInputPath(networkId: string, siteRoot: string, input: string): string`. Prefix check is `input.startsWith('00-network/')`. Test uses two site roots from `siteArtifactRoot(networkId, 'site-1' | 'site-2')` and expects both results equal to `join(networkArtifactRoot(networkId), '00-network/providers.json')`.

## 5. Do-not, reasons and exceptions

- Do not touch the skill dir, blueprint, runbook, map, or enumeration test. Reason: other briefs own them. Exception: none.
- Do not add a `.claude/` rule or any other prefix branch (sibling leaf owns it), do not change existing mapping behavior, do not alter AREA.md sections. Reason: prefix-disjoint rebase and the 40-line cap. Exception: a revised brief from B; anything else returns as mismatch with evidence.
- Do not change test fixtures or harness helpers. Reason: minimal diff. Exception: none.
- Do not write under the worktree `issues/` tree. Reason: the implement gate rejects it. Exception: none.
- Restated: three files, one helper + one test + one bullet; wider wrapper changes need B's revised brief; no `issues/` writes.

## 6. Ordered steps

1. Wrapper: add import, helper, delegation (criterion 1).
2. Hooks test: append the two-site-roots test; run `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` green (criteria 2, 4).
3. AREA.md: add the bullet; verify line count and sections (criterion 3).
4. Run the section 7 command.

Advisory size: about 3 files, under 16 turns. Work clearly beyond returns a mismatch with evidence.

## 7. Commands

Run from `W` only:

```bash
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Unit check: `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` from `W` (note `./`).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted test output plus the section 7 result. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
