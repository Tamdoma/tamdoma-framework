# Brief 5: phase-input-map entries, content-weave resolver, wrapper test pins

## 1. Goal

List the dossier in both phase inputs and resolve `providers_path` from the content-weave handoff. Plan decision D9.

## 2. Numbered acceptance criteria

1. `phase-input-map.json` `per-site-schema-discovery` and `per-site-content-weave` each list the literal `00-network/providers.json` (content-weave keeps its existing five entries plus this sixth; schema-discovery keeps its two plus this third).
2. `ContentWeaveHandoffInputs` gains `providers_path: string`; `buildContentWeaveHandoffInputs` / `resolveContentWeaveHandoffInputs` take `(networkId, siteId, siteRoot)` like the sibling resolvers and return `providers_path: join(networkArtifactRoot(networkId), "00-network/providers.json")` alongside the two unchanged ban-list paths. The `content-weave-handoff-inputs` CLI command prints all three keys.
3. `orchestrator-wrapper.test.ts` pins updated mechanically: the content-weave map test expects the six-entry list; the handoff test asserts `providers_path` is absolute with suffix `00-network/providers.json`. No other test in that file changes behavior.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (:37-45 interface, :100-166 resolvers, :240-258 CLI dispatch)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` (`networkArtifactRoot`)
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` (:1-60 setup, :366-412 content-weave tests)
- This skill folder's `ponytail.md` (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- Open the reference index only on a gap in this list.

## 4. Change list and needed interfaces

- Map JSON: two array appends per criterion 1.
- `orchestrator-wrapper.ts`: interface field + builder/resolver signature and return per criterion 2. Import `networkArtifactRoot` from `../lib/network-paths` (already imports `networkConfigPath`, `networkLedgerPath`, `siteArtifactRoot` from there).
- `orchestrator-wrapper.test.ts`: pin updates per criterion 3 only.
- No `phaseInputPaths` rule change (parallel provider-dossier leaf owns the `00-network/` rule).

## 5. Do-not, reasons and exceptions

- Do not add a `00-network/` rule to `phaseInputPaths`; reason: parallel leaf owns it, rebase aligns; exception: none.
- Do not touch `runbook.md` (row 10 already assigns resolver output wholesale); reason: no stale line; exception: none.
- Do not touch skills, fixtures, or other tests; reason: split ownership; exception: none.
- Do not change scope on surprise; return a mismatch with evidence instead; exception: a revised brief from B authorizing the change.
- Restated: no resolution rule, no runbook edit, skills and other tests stay, and any scope surprise is a mismatch return, unless B revises this brief.

## 6. Ordered steps

1. Edit the map (criterion 1).
2. Edit the resolver (criterion 2); verify the CLI prints three keys via the existing test's spawn pattern.
3. Update the test pins (criterion 3); run `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` from the worktree root and paste green.
4. Run section 7 command.

Advisory size: about 3 files and under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root only:

```bash
export AKROGON_BASE=92c08936e48657d5876b21bd13b4aef49ac3ebe9; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted targeted-test output and pasted section-7 output. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
