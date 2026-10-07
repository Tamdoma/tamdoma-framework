#!/usr/bin/env bash
# Generates meta-batch-slot skills from the batch-slot-pool constant.
# Each slot renders the worker named in its handoff via inject-context --render.
# Usage: make-batch-slots.sh
set -eu
repo=$(git rev-parse --show-toplevel)
cd "$repo"
pool=.claude/skills/_shared/constants/batch-slot-pool.json
total=$(jq '[.groups[].members | length] | add' "$pool")
jq -r '.groups[] | .name as $g | .model as $m | .effort as $e | .members[] | [$g, $m, $e, .] | @tsv' "$pool" |
while IFS=$'\t' read -r group model effort member; do
  i=${member##meta-batch-slot-}
  dir=".claude/skills/$member"
  mkdir -p "$dir"
  cat > "$dir/SKILL.md" <<EOF
---
name: $member
description: Pooled batch slot $i of $total ($group group). Renders the worker named in the handoff via inject-context --render.
context: fork
agent: general-purpose
background: true
model: $model
effort: $effort
allowed-tools: [Read, Write, Bash, WebSearch, WebFetch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
---

# Meta Batch Slot $i

!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 1\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 2\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 3\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 4\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 5\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 6\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 7\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 8\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 9\`
!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render $member "\$ARGUMENTS" --page 10\`
EOF
done
