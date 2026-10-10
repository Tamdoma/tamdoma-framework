#!/bin/bash
set -u
OTHER_PID=3693113
WORKTREE=/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast
LOG=/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/declared-surfaces-contrast/checkfix-A-M3M4-evidence/leaf-framework-verify-rerun.log
RESULT=/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/declared-surfaces-contrast/checkfix-A-M3M4-evidence/leaf-result.json
echo "[$(date -Iseconds)] Waiting for PID $OTHER_PID (csp verify)..." | tee -a "$LOG.wait"
if kill -0 $OTHER_PID 2>/dev/null; then
  tail --pid=$OTHER_PID -f /dev/null
  echo "[$(date -Iseconds)] Other verify finished." | tee -a "$LOG.wait"
else
  echo "[$(date -Iseconds)] Other PID already gone." | tee -a "$LOG.wait"
fi
sleep 60
echo "[$(date -Iseconds)] Starting leaf framework:verify on $(git -C "$WORKTREE" rev-parse HEAD)" | tee -a "$LOG.wait"
cd "$WORKTREE"
HEAD=$(git rev-parse HEAD)
START=$(date +%s)
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify' >"$LOG" 2>&1
EXIT=$?
END=$(date +%s)
DUR=$((END-START))
echo "[$(date -Iseconds)] Leaf framework:verify exit $EXIT in ${DUR}s" | tee -a "$LOG.wait"
printf '{"command":"bun run framework:verify","exit_code":%d,"log":"%s","head":"%s","duration_s":%d}\n' "$EXIT" "$LOG" "$HEAD" "$DUR" > "$RESULT"
echo "EXIT:$EXIT"
