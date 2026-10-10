#!/bin/bash
set -u
BASE=41e7a1ce7cc01d944fa2140e161702a3141c4be1
LOG=/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/declared-surfaces-contrast/checkfix-A-M3M4-evidence/base-framework-verify.log
RESULT=/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/declared-surfaces-contrast/checkfix-A-M3M4-evidence/base-result.json
base_worktree=$(mktemp -d)
echo "[$(date -Iseconds)] BASE_WORKTREE:$base_worktree" | tee "$LOG.header"
git worktree add --detach "$base_worktree" "$BASE" >>"$LOG.header" 2>&1
cd "$base_worktree"
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' >>"$LOG.header" 2>&1
echo "[$(date -Iseconds)] Starting base framework:verify on $BASE" | tee -a "$LOG.header"
START=$(date +%s)
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run framework:verify' >"$LOG" 2>&1
EXIT=$?
END=$(date +%s)
DUR=$((END-START))
echo "[$(date -Iseconds)] Base framework:verify exit $EXIT in ${DUR}s" | tee -a "$LOG.header"
printf '{"command":"bun run framework:verify","exit_code":%d,"log":"%s","head":"%s","duration_s":%d}\n' "$EXIT" "$LOG" "$BASE" "$DUR" > "$RESULT"
git worktree remove --force "$base_worktree" >>"$LOG.header" 2>&1
echo "[$(date -Iseconds)] Removed $base_worktree" | tee -a "$LOG.header"
echo "EXIT:$EXIT"
