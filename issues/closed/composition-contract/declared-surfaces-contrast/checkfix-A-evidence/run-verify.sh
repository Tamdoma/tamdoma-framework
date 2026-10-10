#!/bin/bash
# Wait for other leaf's verify to finish, then run ours
set -u
OTHER_PID=2250185
WORKTREE=/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast
LOG=/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/declared-surfaces-contrast/checkfix-A-evidence/01-framework-verify.log
RESULT=/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/declared-surfaces-contrast/checkfix-A-evidence/result.json

echo "[$(date -Iseconds)] Waiting for PID $OTHER_PID (lens-review-hub-publish verify) to exit..." | tee -a "$LOG.wait"
if kill -0 $OTHER_PID 2>/dev/null; then
  tail --pid=$OTHER_PID -f /dev/null
  echo "[$(date -Iseconds)] Other verify finished (or PID gone)." | tee -a "$LOG.wait"
else
  echo "[$(date -Iseconds)] Other PID already gone." | tee -a "$LOG.wait"
fi
# Settle 60s, ensure no other framework:verify
sleep 60
if pgrep -af "framework:verify" | grep -v "run-verify.sh" | grep -qv "$$"; then
  echo "[$(date -Iseconds)] WARNING: another framework:verify still running:" | tee -a "$LOG.wait"
  pgrep -af "framework:verify" | tee -a "$LOG.wait"
fi
echo "[$(date -Iseconds)] Starting framework:verify on $(git -C "$WORKTREE" rev-parse HEAD)" | tee -a "$LOG.wait"
cd "$WORKTREE"
HEAD=$(git rev-parse HEAD)
BASE=$(akrogon config 2>/dev/null | grep AKROGON_BASE | awk '{print $2}')
START=$(date +%s)
# Exact merge_checks verify command
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify' >"$LOG" 2>&1
EXIT=$?
END=$(date +%s)
DUR=$((END-START))
echo "[$(date -Iseconds)] framework:verify exit $EXIT in ${DUR}s" | tee -a "$LOG.wait"
printf '{"command":"bun run framework:verify","exit_code":%d,"log":"%s","head":"%s","base":"%s","duration_s":%d}\n' "$EXIT" "$LOG" "$HEAD" "$BASE" "$DUR" > "$RESULT"
echo "EXIT:$EXIT"
