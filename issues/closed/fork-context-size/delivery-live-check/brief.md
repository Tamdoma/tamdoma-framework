# Brief: delivery-live-check

## What
When a forked handoff skill finishes, the completion path reads the child's first user prompt from its transcript and checks the ten page fingerprint lines. A run whose context did not arrive whole is recorded as failed with a reason word, and its gates and progression are skipped. A page line that fails before any fork starts is reported with its real error text, and any claimed batch slot is released.

Consumes from paged-injection: the fingerprint line format and the page constants it exports.

## Why
Paging can still fail on a host where shell execution is disabled, `bashOutputMaxChars` is below 28,000, or a host change persists output. Without a check the worker runs on partial context and nobody sees it (#122). Rebuilding the context at completion gives false failures because helpers edit `.spec` files during runs (31a).

## Done-criteria
1. A forked run whose child prompt holds ten fingerprint lines in order 1..10, all with the same sha256 and length, and whose joined page bodies match that length and hash, completes exactly as today.
2. The detection is written against the documented host shapes: the disabled-shell replacement from the Claude Code skills docs and the `<persisted-output>` marker seen in #122 (INTAKE). When the host starts no fork, the reason comes from the Skill failure record through criterion 5 (C). context-acceptance later records real runs of both settings and fixes this detection in its branch if the real shape differs. (A,C)
3. The host's disabled-shell output (the documented `[shell command execution disabled by policy]` replacement, or a literal unexpanded page line) gives `shell-disabled` naming `disableSkillShellExecution` (B). A persisted-output marker gives `persisted` naming `bashOutputMaxChars` below 28,000 or a host change. Pages whose fingerprints differ from each other give `pages-differ`. A missing page, wrong order or body mismatch under equal fingerprints gives `incomplete` (C).
4. On any of those failures, completion gates and phase progression are skipped, the orchestrator reports the reason, and nothing retries. A missing, ambiguous or unreadable transcript, or an error thrown inside the check, is a failure, never a pass, including through the SubagentStop catch (C), and the check finishes inside the hook timeout.
5. When a page line fails before the fork starts, including a host refusal from a settings deny rule (C), the Skill failure record keeps the actual error text, names the allow rule or workspace trust only when that text shows it, and a claimed batch slot is released. This holds for both PostToolUseFailure branches.
6. The live-check stage runs in the spine (`bun run hooks:selftest`) on hand-written inputs. (B)
