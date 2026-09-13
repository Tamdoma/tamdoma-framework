# Checksums stale after post-generation edits

## Case

objective-coverage-line (2026-09-13): worker 1 regenerated `checksums.json` as its last step. During review, slot B fixed a test fixture (`posttool-skill.test.ts` needed `Coverage: complete` in the normal-completion log/return pair) and committed — leaving the committed checksums stale for that file.

## Evidence

`bun .claude/hooks/scripts/generate-checksums.ts` after the review edit rewrote `checksums.json` (one hash changed); committed separately as `916c9bf99`.

## Learning

Checksum regeneration must be the last write to the hook tree, not just the last worker step. Any post-generation edit — including reviewer test fixes — invalidates the committed checksums. Re-run `generate-checksums.ts` before the final commit whenever the hook tree changed after the last generation.
