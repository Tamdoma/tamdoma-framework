# Banned-Word System Prompt

## Purpose

Convert handoff-provided banned-token files into a deterministic system-prompt fragment.

## Procedure

1. Read `banned_token_path`.
2. Read `universal_voice_bans_path`.
3. If either path is missing or unreadable, halt with `BANNED_WORD_LIST_NOT_FOUND`.
4. Union and sort tokens.
5. Emit the fragment used by the provider call.

## Output

Return the sorted token list and system-prompt fragment.
