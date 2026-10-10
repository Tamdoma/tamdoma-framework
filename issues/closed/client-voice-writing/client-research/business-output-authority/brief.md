# Brief: business-output-authority

## What
A skill may write a path in the shared business folder (`/.spec/shared/business/`) only when:
- that exact path is in the skill's own `produces` contract, and
- a live declared-output window covers it.

The window today holds only `outputs.log_path` and a `deliverable_dir` root (`declared-output-window.ts:22-27`). This leaf adds an exact list `outputs.business_paths[]` to the handoff and the window, so a route opens exactly the business paths it writes and never the business root. (B)

No phase name is hardcoded. A path declared only in a handoff grants nothing, so a research handoff can never overwrite `brand/voice.md`. The existing refusals (from-client paths, symlinks) are checked first. Bash writes are out of scope: `79465165d` removed Bash PreToolUse enforcement on purpose. The spec-path and write-lane validators accept a business-folder lane for the declaring skill.

voc-research-step consumes this rule to save `voc/research.md`, and local-area-facts consumes it to save `facts/local.md`.

## Why
Today a skill cannot write the business folder at all outside user phases (`business-write-gate.ts` `decideBusinessWrite` :267-311) (C). The new research step must save customer quotes beside the owner's files, without opening the folder to every skill or to handoff-declared paths.

## Done-criteria
1. Through the real PreToolUse hook, a Write by a skill to an exact business path in its `produces`, inside its live declared-output window, is allowed.
2. The same skill writing any other business path (for example `brand/voice.md`), or writing its own path outside a live window, is refused with a named code. A handoff that declares a business path for a skill whose `produces` lacks it is refused.
3. From-client and symlink refusals still fire before the new allowance. Bash writes are out of scope (`79465165d` removed Bash enforcement on purpose). User-phase writes in info-gathering and project-init behave as before.
4. A real dispatch whose handoff lists one business path opens a window holding exactly that path, a handoff listing two opens both, and neither opens `/.spec/shared/business/` as a root. (B)
5. `validate-spec-path.ts` (:354-355) and `validate-write-lane-reachability.ts` (:58-61) accept a declared business-folder `produces` entry, and still reject an undeclared one.
6. Spine stage 1 (research write gate) runs the real hook on both cases in `bun run hooks:selftest`. The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)
