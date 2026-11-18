# Sub-brief U3 — satellite site type widened to schema-complete fields

## 1. Goal

Plan decision D4 (brief criterion 2): `satelliteConfigFixture`'s `sites` override must accept the schema-complete site objects its callers pass, with no cast anywhere. The fix lands at the type in `satellite-ledger.ts` plus a data fix for one literal missing required fields.

## 2. Acceptance criteria

1. `SatelliteNetworkConfig['sites'][number]` in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` gains the optional fields callers pass: `working_title?: string`, `persona_angle?: string`, `target_keywords?: string[]`. Only named optional fields — no index signature (`[k: string]: unknown` accepts garbage and is the over-widened fix the design rejects).
2. `.claude/hooks/tests/orchestrator-wrapper.test.ts` line ~93 literal `sites: [{ site_id: 'site-1', target_city: 'Phoenix, AZ' }]` gains the schema-required `site_type` and `domain` fields (data fix at the literal; pick a minimal valid pair like `site_type: 'info_or_blog'`, `domain: { mode: 'new', preferred_name: 'x.example' }` matching the file's own fixture at line ~31).
3. `satelliteConfigFixture` in `.claude/hooks/tests/harness/satellite-config-fixture.ts` stays `sites?: SatelliteNetworkConfig['sites']` and needs no code change; edit it only if the widened type still leaves an error in the file itself.
4. No new `as` casts, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error` anywhere in the diff.
5. After the worktree's U1 tsconfig lands, `npx tsc --noEmit -p tsconfig.hooks.json` reports zero errors in the owned files below AND zero errors at `satellite-config-gate.test.ts:81`, `test-satellite-network-paths.ts:39`, `orchestrator-wrapper.test.ts:33,93` (these caller errors resolve via the type change, even though other units own those files).

## 3. Read-first list

`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`SatelliteNetworkConfig` ~line 112, `SiteDomainConfig` ~line 100), `.claude/hooks/tests/harness/satellite-config-fixture.ts`, `.claude/hooks/tests/orchestrator-wrapper.test.ts` (lines ~27–95), `satellite-network-config.example.json` beside the ledger, `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `satellite-ledger.ts` (one type block), `orchestrator-wrapper.test.ts` (one literal), `satellite-config-fixture.ts` (only if needed). Prerequisite: U1 (needs the new tsconfig to verify). No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not write a hand-rolled `SatelliteSite` type: the design forbids a second copy of the schema; named optional fields on the existing element are the fix.
- Do not add an index signature to the sites element.
- Do not edit the OTHER files' other errors (e.g. `manual-gate-entry`, `resolve-gate` errors belong to other units; `satellite-config-gate.test.ts`'s caller error fixes via YOUR type, not via editing that file).
- Do not run `git stash`; WIP commit then `git reset --soft <creation commit>` into one commit before returning.
- Do not run `akrogon verify`/`akrogon phase`.
- Restated: widen the real type at source, fix one data literal; every other error is a mismatch.

## 6. Ordered steps

1. Read the ledger type and the three caller sites; confirm which optional fields each passes (at least `working_title`, `persona_angle`, `target_keywords`; add `client_target_url` only if a caller needs it — it already exists).
2. Edit the sites element type.
3. Fix the line-93 literal.
4. Run section-7 commands.
5. Commit with a `Test-Change: .claude/hooks/tests/orchestrator-wrapper.test.ts` trailer naming the literal data fix and that no existing expectation changed.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `akrogon run-check --name u3-tsc-owned -- npx tsc --noEmit -p tsconfig.hooks.json` — must report 0 errors in owned files and the four caller positions named in criterion 5 (whole-program run; errors elsewhere are other units').
- `akrogon run-check --name u3-satellite-tests -- bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts ./.claude/hooks/tests/satellite-config-gate.test.ts`

The bun run must exit 0. If `tsconfig.hooks.json` still lacks the new options (U1 not landed), run `bun test` only and note it.

## 8. Done-when, evidence and report

Criteria 1–4 hold; both commands cited; one commit with the `Test-Change:` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
