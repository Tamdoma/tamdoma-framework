#!/usr/bin/env bash
# Live proof for criterion 2: real disposable forked worker stopped by its
# recorded task id; termination confirmed; no post-confirmation writes.
set -u
LANE=/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/excluded-worker-stop
SCRATCH=$(mktemp -d "${TMPDIR:-/tmp}/proof-c2-XXXXXX")
LOG="$SCRATCH/proof.log"
exec > >(tee "$LOG") 2>&1
echo "scratch=$SCRATCH"
echo "lane_head=$(git -C "$LANE" rev-parse HEAD)"
echo "date=$(date -u +%FT%TZ)"

export CLAUDE_PROJECT_DIR="$SCRATCH"
export TAMDOMA_TEST_SPEC_ROOT="$SCRATCH/.spec"
export TAMDOMA_TEST_MODE=true

SPEC="$SCRATCH/.spec"
WS=proof
mkdir -p "$SPEC/orchestrator" "$SPEC/workspaces/$WS/orchestrator" "$SPEC/workspaces/$WS/orchestrator/handoffs"
cp -r "$LANE/.claude/schemas" "$SCRATCH/.claude-schemas-tmp" 2>/dev/null || true
mkdir -p "$SCRATCH/.claude/schemas"
cp -r "$LANE/.claude/schemas/." "$SCRATCH/.claude/schemas/"
mkdir -p "$SCRATCH/.claude/skills/test-proof-worker"
cat > "$SCRATCH/.claude/skills/test-proof-worker/SKILL.md" <<'EOF'
---
name: test-proof-worker
description: "Live proof worker"
model: claude-opus-5-5
effort: medium
argument-kind: handoff
output-type: log
---
# test-proof-worker
EOF
MOCKUPS="$SPEC/workspaces/$WS/deliverables/design/mockups/site"
mkdir -p "$MOCKUPS"
echo '<html><body>c</body></html>' > "$MOCKUPS/c.html"
echo '<html><body>b</body></html>' > "$MOCKUPS/b.html"
printf 'variants:\n  - id: b\n    path: b.html\n  - id: c\n    path: c.html\n' > "$MOCKUPS/_variant-assignments.yaml"
cat > "$SPEC/config.md" <<'EOF'
---
mode: direct
started: null
---
# Project Configuration
EOF
echo -e '---\nworkspace: proof\n---' > "$SPEC/orchestrator/state.md"
cat > "$SPEC/workspaces/$WS/orchestrator/state.md" <<EOF
---
mode: blueprint
blueprint: local-business-website
phase: mockups
workflow_state: phase_active
selected_artifact_path: null
selected_artifact_hash: null
selection_log: []
---
# state
EOF
cat > "$SPEC/workspaces/$WS/orchestrator/handoffs/run-c.json" <<EOF
{
  "\$schema": "handoff-v1",
  "id": "proof-c2",
  "mode": "direct",
  "skill": "test-proof-worker",
  "inputs": {},
  "outputs": {
    "log_path": ".spec/workspaces/$WS/logs/testing/test-proof-worker/2026-10-08-proof.md",
    "deliverable_dir": ".spec/workspaces/$WS/deliverables/design/mockups/site"
  },
  "work": { "items": [{ "unit_id": "u-c", "output_path": ".spec/workspaces/$WS/deliverables/design/mockups/site/c.html" }] },
  "user_confirmation": { "proceed": true }
}
EOF

echo "=== 1. real dispatch through pretool-skill ==="
echo '{"tool_name":"Skill","tool_input":{"skill":"test-proof-worker","args":".spec/workspaces/proof/orchestrator/handoffs/run-c.json"}}' \
  | bun "$LANE/.claude/hooks/pretool/pretool-skill.ts"
echo "dispatch_exit=$?"
WINDOW_KEY=".spec/workspaces/$WS/orchestrator/handoffs/run-c.json"

echo "=== 2. bind recorded task id (fork receipt) ==="
bun -e '
const { bindDispatchAgent, resolveDispatchByTaskId } = require("'$LANE'/.claude/hooks/infrastructure/hook-state.ts");
bindDispatchAgent("'$WINDOW_KEY'", { agent_id: "agent-proof-1", task_id: "proof-task-1", session_id: "sess-proof" });
const d = resolveDispatchByTaskId("proof-task-1");
if (!d) { console.error("BIND FAILED"); process.exit(1); }
console.log("bound task_id=" + d.task_id + " agent_id=" + d.agent_id);
'

echo "=== 3. start disposable writer + in-flight Bash call ==="
TICK="$MOCKUPS/tick.log"
bash -c 'while true; do date +%s%N >> "'"$TICK"'"; sleep 4; done' &
WRITER_PID=$!
sleep 120 &
INFLIGHT_PID=$!
echo "writer_pid=$WRITER_PID inflight_pid=$INFLIGHT_PID"
while [ "$(wc -l < "$TICK" 2>/dev/null || echo 0)" -lt 3 ]; do sleep 1; done
echo "ticks_before_stop=$(wc -l < "$TICK")"
kill -0 "$INFLIGHT_PID" && echo "inflight alive at stop time: yes"

echo "=== 3b. select B while the worker runs (real select-mockup) ==="
bun "$LANE/.claude/workflow/scripts/select-mockup.ts" select b.html --words "take B" --variants-dir "$MOCKUPS"
echo "select_exit=$?"
grep -A3 retired_designs "$SPEC/workspaces/$WS/orchestrator/state.md" | head -n 5

echo "=== 4. stop CLI: expect awaiting-stop ==="
bun "$LANE/.claude/workflow/scripts/stop-excluded-worker.ts" proof-task-1
echo "stop1_exit=$?"

echo "=== 5. TaskStop effect + real taskstop hook ==="
kill "$WRITER_PID" "$INFLIGHT_PID" 2>/dev/null
sleep 1
kill -0 "$WRITER_PID" 2>/dev/null && echo "WRITER STILL ALIVE" || echo "writer dead"
kill -0 "$INFLIGHT_PID" 2>/dev/null && echo "INFLIGHT STILL ALIVE" || echo "inflight dead"
echo '{"tool_name":"TaskStop","tool_response":{"status":"killed","task_id":"proof-task-1","message":"Successfully stopped task"},"session_id":"sess-proof"}' \
  | bun "$LANE/.claude/hooks/posttool/posttool-taskstop-skill.ts"
echo "taskstop_hook_exit=$?"
bun -e '
const { resolveDispatchByTaskId } = require("'$LANE'/.claude/hooks/infrastructure/hook-state.ts");
const d = resolveDispatchByTaskId("proof-task-1");
console.log("completed_at=" + (d && d.completed_at));
console.log("failure_evidence=" + (d && d.failure_evidence));
if (!d || d.completed_at === undefined) process.exit(1);
'

echo "=== 6. stop CLI: confirm + record ==="
bun "$LANE/.claude/workflow/scripts/stop-excluded-worker.ts" proof-task-1 --still-ms 9000
echo "stop2_exit=$?"
TICKS_AT_CONFIRM=$(wc -l < "$TICK")
SHA_AT_CONFIRM=$(sha256sum "$TICK" | cut -d' ' -f1)
echo "ticks_at_confirm=$TICKS_AT_CONFIRM sha_at_confirm=$SHA_AT_CONFIRM"

echo "=== 7. post-confirmation watch ==="
sleep 12
TICKS_AFTER=$(wc -l < "$TICK")
SHA_AFTER=$(sha256sum "$TICK" | cut -d' ' -f1)
echo "ticks_after=$TICKS_AFTER sha_after=$SHA_AFTER"
kill -0 "$WRITER_PID" 2>/dev/null && echo "WRITER RESURRECTED" || echo "writer still dead"
[ "$TICKS_AT_CONFIRM" = "$TICKS_AFTER" ] && [ "$SHA_AT_CONFIRM" = "$SHA_AFTER" ] && echo "NO POST-CONFIRMATION WRITES" || echo "POST-CONFIRMATION WRITE DETECTED"

echo "=== 8. termination record ==="
cat "$SPEC/workspaces/$WS/orchestrator/.hook-state.json" | python3 -c "import json,sys; print(json.load(sys.stdin)['termination_records'])"

echo "SCRATCH=$SCRATCH"
