# operation-capability: A view (before reading B)

HEAD 09f8b8047, 2026-10-06.

## Facts
- Guarded mode allows only READ_ONLY_COMMANDS (cat, ls, head, tail, wc, stat, file, diff, grep, rg, jq, echo, printf, test, [, true) and bun/node whose first argument resolves under .claude/ (classify-spec-bash-mutation.ts:63-65,903-915,963-969). Command substitution blocks (:929).
- So `bun run integration lens upload` fails (first arg "run"), blepsis fails (not bun/node), sed -n and paste fail (not in the list), and review-state.ts is a library, so agents write inline scripts, which fail.
- The guard judges which command word wrote, which is form. The function it protects is that skill outputs land at the right paths with valid content. Write/Edit path decisions and literal-target schema checks (decideTarget, :2563-2569) run regardless of guarded mode.
- Block message names pretool-bash-astro-init.ts because the hook hosts several checks (:160-165).

## Options
- O1 narrow rules: add sed without -i, paste, sort/uniq/cut/tr without output operands, trust `bun run <package.json script>` by resolving the script to framework code, treat blepsis --output as a destination checked by decideSpecPath. Each new prescribed command needs another rule.
- O2 owned entry points: every write the framework prescribes into an output tree goes through `bun .claude/...` (Lens CLI, review-state CLI, a blepsis evidence wrapper). The read-only list still grows for every text tool.
- O3 (recommended): drop the command allow-list. Keep the function checks: path/schema decisions on every literal write target, business gate, and completion checks that declared outputs exist and validate. Undeclared files in an output tree are a finding at completion, not a block. Contradicts the 2026-09-18 O2 choice, which the operator made to "not trip deterministic errors"; HEAD shows the allow-list trips on the framework's own commands.

## Block message
Name the classifier and its code (classify-spec-bash-mutation, spec-bash-write) in the emitted script field.
