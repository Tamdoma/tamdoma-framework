# Banned-Word Paragraph Scan

## Purpose

Catch banned tokens in the session-written body and fix them by rewriting. Detection is a script; the session is the rewriter. There is no reroll model call.

## Procedure

1. The token list is the brief's `banned_tokens`, the union of the site's banned tokens and the universal voice-ban phrases.
2. Assembly scans every session-body paragraph case-insensitively; verify repeats the scan on the published page. Each hit is a `paragraphs` finding `banned_token: <token>` naming the paragraph.
3. Rewrite the flagged paragraph so the token is gone — different wording, same facts, no banned phrase drifting back in — and rerun assembly until no token findings remain.
4. A flagged paragraph that cannot be rewritten without inventing facts is a genuinely unfixable finding; record it per the repair subroutine's refusal rule and continue.

## Output

Clean paragraphs; findings and rewrite attempts are visible in the assembly loop.
