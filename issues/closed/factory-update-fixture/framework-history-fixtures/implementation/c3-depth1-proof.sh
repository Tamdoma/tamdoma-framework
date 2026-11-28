#!/bin/bash
# c3-depth1 proof for framework-history-fixtures criterion 3: in a --depth 1
# clone of the leaf head, every moved fixture whose pinned commit is absent
# reports SKIP naming that commit, and none reports FAIL.
set -u
WT=/home/ivan/.akrogon/worktrees/framework/framework-history-fixtures
S=$(mktemp -d /tmp/fhf-c3-XXXXXX)
echo "scratch: $S"
git clone -q --depth 1 --branch framework-history-fixtures "file://$WT" "$S/d1" || { echo "FAIL: depth-1 clone"; exit 1; }
cd "$S/d1" || exit 1
echo "clone head: $(git rev-parse HEAD) ($(git rev-list --count HEAD) commit)"
git cat-file -e 4884e34cb76ed56c8a84560a7ba3d958ba8fdd50^{commit} 2>/dev/null && echo "UNEXPECTED: PRE_CHANGE_READER present" || echo "ok: PRE_CHANGE_READER absent in the depth-1 clone"
bun install --frozen-lockfile --backend=copyfile 2>&1 | tail -1
R=0
bun run test:factory-update 2>&1 | tee "$S/suite.log"; R=${PIPESTATUS[0]}
echo "test:factory-update exit: $R"
fail=0
skips=$(grep -c "^SKIP framework-history/" "$S/suite.log" || true)
echo "SKIP framework-history lines: $skips"
[ "$skips" = "7" ] || { echo "FAIL: expected 7 SKIP lines"; fail=1; }
check() {
  local fixture="$1" sha="$2"
  local line
  line=$(grep "^SKIP framework-history/$fixture\.fixtures\.ts" "$S/suite.log" || true)
  if [ -z "$line" ]; then
    echo "FAIL: no SKIP line for $fixture"
    fail=1
    return
  fi
  case "$line" in
    *"$sha"*) echo "ok: $line" ;;
    *) echo "FAIL: SKIP line for $fixture does not name $sha: $line"; fail=1 ;;
  esac
}
check history-read-count 4884e34cb76ed56c8a84560a7ba3d958ba8fdd50
check history-read-parity 4884e34cb76ed56c8a84560a7ba3d958ba8fdd50
check project-wrangler 5234db4668636cd438d31e14199d17a2cd65e601
check transition-single 5234db4668636cd438d31e14199d17a2cd65e601
check wrangler-removed 9646c4ba8899e8a835f230d962b3fe9d0ac4b6dc
check bun-pin-drop 16d679d841006c0f235cd8fa9ad7a153f105e2e9
check transition-five fe45d4f0798d447d30f6fa5098c018f02c595d56
if grep -q "^FAIL framework-history/" "$S/suite.log"; then
  echo "FAIL: a moved fixture reported FAIL"
  grep "^FAIL framework-history/" "$S/suite.log"
  fail=1
else
  echo "ok: no FAIL among moved fixtures"
fi
[ "$R" = "0" ] || { echo "FAIL: suite exit $R"; fail=1; }
grep "^[0-9]* passed, [0-9]* skipped, [0-9]* failed" "$S/suite.log" | tail -1 | sed 's/^/summary: /'
rm -rf "$S"
if [ "$fail" = "0" ]; then echo "c3-depth1-ok"; else echo "c3-depth1-FAIL"; fi
exit "$fail"
