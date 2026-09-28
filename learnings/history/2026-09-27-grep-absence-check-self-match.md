# Grep-absence acceptance checks self-match on the guard test

## Case

content-batch (2026-09-27). Plan AC9 made
`git grep -n -i -E "anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER" -- .claude/skills/write-satellite-content`
the deletion proof. The migration wrote a negative test asserting the lane
scripts contain none of those literals — and the test file lives under the
same skill directory, so the acceptance grep matched its own guard twice.

## Evidence

First review run returned two hits, both inside
`test/content-batch-negative.test.ts` (`delete env.ANTHROPIC_API_KEY` and the
`not.toMatch` regex literal). The repair built the literals by concatenation
(`'ANTHROP' + 'IC_API_KEY'`), restoring the grep's meaning.

## Learning

A "grep returns no match" criterion must account for the test that guards
it. Either scope the grep to exclude `test/`, or have the guard construct
the literals so no literal appears. Otherwise the check that proves absence
is permanently red on the evidence of its own enforcement.
