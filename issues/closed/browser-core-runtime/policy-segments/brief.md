# Brief: policy-segments

## What
`browser-policy.ts` classifies each shell segment by its command word plus the resolved adapter path, so a Bash command that runs the in-repo `browser-core.mjs` is allowed by path and a raw Chrome launch or fetch is blocked by segment. The raw-browser-core Bash violation is dropped. The static skill-text scan stays. The personal-browser exception stays for explicit operator requests only, and `mcp__claude-in-chrome__*` stays WARN.

## Why
Allow and block patterns matched the same script text, so one command could be both approved and blocked (GitHub Tamdoma/tamdoma-framework#13). Path resolution is possible once the adapter runs from the checkout.

## Done-criteria
1. `classifyBrowserCommand` (`browser-policy.ts:193`) evaluates segments from `splitShellSegments` (:130-159) independently: command word first, then for `node` segments the resolved adapter path equals `<checkout>/.claude/browser-core/scripts/browser-core.mjs`; heredoc bodies are not scanned as commands.
2. The raw-browser-core Bash violation is removed; classifier fixtures (`tests/fixtures/browser-policy/classifier-cases.json`) cover: allowed adapter call, adapter call from a foreign path (blocked), chained `allowed && chrome --remote-debugging-port` (blocked on the second segment), (B) the same after a newline and after a single `&` (`shellSeparatorLength` :123-126 recognizes neither today), heredoc containing chrome text (allowed), an executable command after a heredoc terminator (classified).
3. `classifyBrowserSkillName` and the static skill-text scan are unchanged; `classifyBrowserToolName` (:234-237) keeps WARN for `mcp__claude-in-chrome__*`.
4. `browser-default.md:66-69,119-128` names the exception as explicit operator request only and routes routine authenticated browsing to the dedicated profile (owner dedicated-profile).
5. `bun run hooks:parity && bun run hooks:typecheck` pass with the spawned-process fixture.
