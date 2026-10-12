# Brief: host-reminder-delivery

## What
Fork context delivery stops counting a host-only reminder as a second prompt. A sidechain user entry whose whole text is exactly one `<system-reminder>…</system-reminder>` block is skipped both when counting prompt candidates and when deciding which entry is first. Every other refusal stays: two real prompts, malformed lines before the prompt, corrupt fingerprints and missing pages. `isMeta` alone still never disqualifies an entry, because the real skill prompt is `isMeta: true` too.

## Why
#225: when another agent is active, the host adds a sidechain user entry holding only an "Other agents active…" `<system-reminder>`. `isPromptCandidate` counts it (`context-delivery.ts:75-82`), so `firstPrompt` returns `prompt-ambiguous (more than one candidate prompt)` (`:122`). Completion then records failure evidence, skips gates and progression, and no checkpoint gate arms. This is the cause of #223's backlink-preflight stall.

## Done-criteria
1. (A,B) A fork transcript whose first sidechain user entry is the skill-injected prompt and whose second, before the first assistant entry, is the recorded Claude Code 2.1.274 host reminder entry, text verbatim, gets the same delivery verdict as the same transcript without the reminder entry. On the base commit it gets `prompt-ambiguous (more than one candidate prompt)`.
2. When the host reminder entry comes before the skill prompt, the verdict is also the same as without it; the reminder is not treated as the first entry.
3. A transcript with two real prompt entries before the first assistant entry is still refused as `prompt-ambiguous`, including when a host reminder entry sits between them.
4. A user entry holding a `<system-reminder>` block plus any other text, or more than one block, is still a prompt candidate.
5. With the reminder entry present, a transcript with corrupt fingerprints or missing pages still gets the same refusal it gets without the reminder.
6. A completed forked checkpoint-phase dispatch whose transcript holds the host reminder entry arms its checkpoint gate and records no context-delivery failure evidence.
