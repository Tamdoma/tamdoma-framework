# Brief: info-gathering-business-writes

## What
Agents may write `.spec/shared/business/` only while the selected workspace's blueprint resolves the current phase, by name, to `info-gathering`. Every other phase denies. So do these states:
- non-blueprint (`mode: single`) state
- missing or unparseable workspace state
- invalid selection
- a resolved state without a current phase (A,B)

One exception: during resolved `project-init`, Write may create a missing business file whose content is empty or whitespace-only. Edit, overwrite and populated new files stay denied there. (A)

Within info-gathering:
- Write and Edit are allowed anywhere under the business root except `from-client/`.
- Literal `cp` may read explicit source files under `from-client/` and write explicit destinations elsewhere in the business root. (A,B)
- `mkdir -p` may create directories outside `from-client/`, and also during project-init. (A,B)
- Every other Bash write into the business root is denied in every phase: redirection, `tee`, `mv`, `rm`, recursive copy, globs, compound commands and command substitution.
- `from-client/` is never written, deleted or renamed by agents.

Both adapters share one real-path rule. They resolve existing targets and the existing parent of new targets, and reject symlinked sources, targets and parent components, including aliases that stay inside the business root. Explicit reads from ordinary `from-client/` files stay allowed. Business-root prefix lookalikes are rejected. Phase permission never bypasses path protection. (A,B)

This leaf is blocked by `strategy-output-relocation`, `media-manifest-relocation` and `team-data-relocation`. It needs their output: none of the strategy distill, the media resolver or the team CSV parser writes into the business root. Without that, the new denial would break them.

## Why
Report #109: in consumer Stopsol during `info-gathering`, the operator asked the agent to move supplied client material into the structured business files. The `user-phase-write` rule blocked every Write and Edit, and the operator had to hand-edit the root sentinel. The operator wants this to work during info-gathering with no grant and no magic words.

Today the rule is also inverted. It allows writes in system and skill phases and when phase state is unavailable (`validate-orchestrator-work.ts:115-127`). A live probe on 2026-10-01 also showed that Bash `cp` into the business root passes during info-gathering. This leaf intentionally stops Direct-mode (`mode: single`) agent business writes. Business reads and basic project initialization are unchanged (`business-data-discovery.md:48,52`, `admin-project-init/SKILL.md:19-22,54-56`). (A,B)

## Done-criteria
1. Unit tests prove the Write/Edit matrix for business paths:
   - allowed during `info-gathering`
   - denied under `from-client/` during `info-gathering`
   - denied in another user phase, a system phase other than project-init, a skill phase, `mode: single`, missing state, unparseable state, invalid selection and no current phase
   - during `project-init`: empty-content Write to a missing path is allowed, while populated new files, overwrites and Edit are denied
   - The phase is matched by name, not index.
2. Unit tests prove the Bash matrix for business paths:
   - Allowed during info-gathering: literal `cp` from `from-client/` to `media/photos/`, after which the original is byte-identical, and `mkdir -p` outside `from-client/`.
   - Denied: any write into `from-client/`, plus `cp -r`/`-R`/`-a`, globs, `mv`, `rm`, `>`/`>>`, `tee`, `;`/`&&`/`|` and command substitution.
   - Every Bash write into the business root is denied outside info-gathering, except `mkdir -p` during project-init.
   - `cp` into a directory is judged by each resulting destination file.
3. Unit tests for both adapters cover symlink aliases inside the business root, into `from-client/` and outside the root, relative paths and the `.spec/shared/business-x/` prefix lookalike. (A,B)
4. Process tests under `.claude/hooks/tests/` use temp project roots and real PreToolUse stdin JSON. They invoke `.claude/hooks/index.ts` for Write and Edit, and the registered Bash entry `.claude/hooks/pretool/pretool-bash-astro-init.ts` for `cp`. They assert allow during info-gathering and deny in a later phase, including the block code and message. They also run during resolved `project-init`:
   - The Write/Edit entry accepts an empty or whitespace-only Write to a missing business path. It denies populated new files, existing targets, Edit, and `from-client/` targets.
   - The Bash entry accepts `mkdir -p` outside `from-client/` and denies `cp`. (A,B)
5. Old allow assertions in `.claude/hooks/tests/user-phase-gate.test.ts:194-218` are updated case by case. `bun run hooks:selftest` and `bun run hooks:parity` pass.
