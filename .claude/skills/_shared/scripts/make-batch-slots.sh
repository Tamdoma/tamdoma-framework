#!/usr/bin/env bash
# Generates meta-batch-slot skills from the batch-slot-pool constant.
# Each slot renders the worker named in its handoff via inject-context --render.
# Usage: make-batch-slots.sh
set -eu
repo=$(git rev-parse --show-toplevel)
cd "$repo"
size=$(jq -r '.size' .claude/skills/_shared/constants/batch-slot-pool.json)
for i in $(seq 1 "$size"); do
  dir=".claude/skills/meta-batch-slot-$i"
  mkdir -p "$dir"
  cat > "$dir/SKILL.md" <<EOF
---
name: meta-batch-slot-$i
description: Pooled batch slot $i of $size. Renders the worker named in the handoff via inject-context --render.
context: fork
agent: general-purpose
background: true
model: claude-opus-5-5
effort: medium
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
output-type: log
---

# Meta Batch Slot $i

!\`bun "\$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-$i "\$ARGUMENTS"\`
EOF
done
