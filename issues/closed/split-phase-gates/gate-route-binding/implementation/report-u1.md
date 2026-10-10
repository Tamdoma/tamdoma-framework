# Report — sub-brief 1 (U1): gate file route binding + route map

Commit: 456a0f4f903cd66fd7260e6ddafb3d5bc28dc085
Branch state: detached HEAD on worktree gate-route-binding-u1, clean tree.

Prior-worker check: worktree was untouched (clean tree, no commits past base 286235e6e). All work below is new.

## Changed files and reasons

- .claude/skills/dev-build-astro/verification-gates.json — replaced "phases": ["development"] with "routes": ["default", "build-verify", "page-assembly-finalize"] on all 15 remaining entries; added "enabled": false to architecture-compliance, sitemap-shape, consent-lifecycle, schema-conformance; deleted the mockup-prefix entry; order and all other fields byte-stable (criteria 1-3).
- .claude/skills/dev-build-astro/SKILL.md — routes map: build-verify now [phases/build-verify, phases/post-build-gate] (criterion 4); Final Verification sentence updated to name post-build-gate on both page-assembly-finalize and build-verify after phases/build-verify (criterion 6).
- .claude/hooks/tests/verification-gates.test.ts — rewrote the phases-array test: parses SKILL.md frontmatter routes keys via js-yaml and asserts every gate carries a routes array whose members are SKILL.md route names, carries no phases/phase key, and mockup-prefix is absent (criterion 5); bound design_system_path: outputPath in the runDesignSystemGatePhase fixture inputs (criterion 7 — token-contrast argv treats it as a positional candidate; outputPath resolves to null in resolveTokensPath when no tokens.yaml sits under it, so the first-existing-file-wins behavior is preserved and the gate still passes vacuously).

## Tests run

- bun test ./.claude/hooks/tests/verification-gates.test.ts — 34 pass, 0 fail, 184 expect() calls.
- AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 bun run hooks:parity — exit 0, 23 pass, 0 fail.
- AKROGON_BASE=... bun run contracts:verify — exit 0, "contracts: ok" (pre-existing warnings about test-audit-backlink-portfolio outputs_written shape only).

## Deliberate-break evidence

Injected a SKILL.md-undeclared route into default-404:
sed 's/"routes": \["default", "build-verify", "page-assembly-finalize"\]/"routes": ["default", "build-verify", "bogus-route"]/1'
Result: (fail) dev-build-astro verification-gates.json binds gates to SKILL.md route names — 33 pass, 1 fail. Reverted the whole JSON and re-applied the edit script; 34 pass, 0 fail after revert.

## Known limitations

- contracts:verify emits pre-existing warnings for test-audit-backlink-portfolio outputs_written entries (unrelated to this unit).
- design_system_path binds to outputPath (directory); token-contrast resolves it to null unless outputPath/tokens.yaml exists, which is the intended smallest input per brief criterion 7.

## Unverified criteria

None. All six numbered criteria verified (criterion 7 confirmed green in this worktree where the hook still has the old silent-drop; the fixture edit is forward-compat for U3 as the brief states).
