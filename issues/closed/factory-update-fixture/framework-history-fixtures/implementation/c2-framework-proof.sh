#!/bin/bash
# c2-framework proof for framework-history-fixtures criterion 2: the worktree
# suite runs each of the seven moved fixtures from test/framework-history/
# and each reports PASS.
set -u
cd /home/ivan/.akrogon/worktrees/framework/framework-history-fixtures || exit 1
S=$(mktemp -d /tmp/fhf-c2-XXXXXX)
echo "leaf head: $(git rev-parse HEAD)"
R=0
bun run test:factory-update 2>&1 | tee "$S/suite.log"; R=${PIPESTATUS[0]}
echo "test:factory-update exit: $R"
fail=0
passcount=0
for f in project-wrangler wrangler-removed bun-pin-drop transition-single transition-five history-read-count history-read-parity; do
  if grep -q "^PASS framework-history/$f\.fixtures\.ts$" "$S/suite.log"; then
    passcount=$((passcount + 1))
  else
    echo "FAIL: no PASS line for framework-history/$f.fixtures.ts"
    grep "framework-history/$f" "$S/suite.log" | head -2
    fail=1
  fi
done
echo "PASS lines for moved fixtures: $passcount/7"
if grep -q "^FAIL framework-history/" "$S/suite.log"; then
  echo "FAIL: a moved fixture reported FAIL"
  grep "^FAIL framework-history/" "$S/suite.log"
  fail=1
fi
[ "$R" = "0" ] || { echo "FAIL: suite exit $R"; fail=1; }
grep "^[0-9]* passed, [0-9]* skipped, [0-9]* failed" "$S/suite.log" | tail -1 | sed 's/^/summary: /'
rm -rf "$S"
if [ "$fail" = "0" ]; then echo "c2-framework-ok"; else echo "c2-framework-FAIL"; fi
exit "$fail"
