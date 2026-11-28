#!/bin/bash
# c1-release-tree proof for framework-history-fixtures criterion 1.
# Builds a release with the real buildReleaseCommit from the leaf head in a
# scratch --shared clone and scans its tree: no framework-history path, none
# of the seven fixture filenames anywhere, the runner and synthetic fixtures
# still shipped.
set -u
WT=/home/ivan/.akrogon/worktrees/framework/framework-history-fixtures
S=$(mktemp -d /tmp/fhf-c1tree-XXXXXX)
echo "scratch: $S"
LEAF_SHA=$(git -C "$WT" rev-parse HEAD)
echo "leaf head: $LEAF_SHA"
git clone -q --shared --no-checkout "$WT" "$S/fw" || { echo "FAIL: clone"; exit 1; }
RELEASE=$(WT="$WT" REPO="$S/fw" LEAF_SHA="$LEAF_SHA" bun -e 'const { buildReleaseCommit } = await import(process.env.WT + "/.claude/skills/admin-factory-update/scripts/release-build.ts"); console.log(buildReleaseCommit({ repoDir: process.env.REPO, ref: process.env.LEAF_SHA, previousRef: null }));') || { echo "FAIL: buildReleaseCommit errored"; exit 1; }
echo "release commit: $RELEASE"
git -C "$S/fw" ls-tree -r --name-only "$RELEASE" > "$S/tree.txt" || { echo "FAIL: ls-tree"; exit 1; }
wc -l < "$S/tree.txt" | sed 's/^/tree paths: /'
fail=0
if grep -q "framework-history" "$S/tree.txt"; then
  echo "FAIL: release ships framework-history paths:"
  grep "framework-history" "$S/tree.txt" | head -5
  fail=1
else
  echo "ok: no framework-history path in the release tree"
fi
for f in project-wrangler.fixtures.ts wrangler-removed.fixtures.ts bun-pin-drop.fixtures.ts transition-single.fixtures.ts transition-five.fixtures.ts history-read-count.fixtures.ts history-read-parity.fixtures.ts; do
  if grep -q "/$f$" "$S/tree.txt" || grep -q "^$f$" "$S/tree.txt"; then
    echo "FAIL: release still ships $f (plain match)"
    fail=1
  fi
done
echo "ok: none of the seven fixture filenames anywhere in the release tree"
for need in ".claude/skills/admin-factory-update/test/run-fixtures.ts" ".claude/skills/admin-factory-update/test/install.fixtures.ts" ".claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts"; do
  if grep -q "^$need$" "$S/tree.txt"; then
    echo "ok: ships $need"
  else
    echo "FAIL: release missing $need"
    fail=1
  fi
done
rm -rf "$S"
if [ "$fail" = "0" ]; then echo "c1-release-tree-ok"; else echo "c1-release-tree-FAIL"; fi
exit "$fail"
