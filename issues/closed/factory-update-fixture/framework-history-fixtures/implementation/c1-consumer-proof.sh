#!/bin/bash
# c1-consumer proof for framework-history-fixtures criterion 1.
# Materializes the leaf head's release tree as a consumer-shaped checkout
# (one parentless commit, history unrelated to the framework's, marker
# present, devDependencies.wrangler ^4.125.0, real node_modules), then runs
# bun run test:factory-update and bun run test:factory-update-proofs twice:
# once with no framework objects, once with them fetched as tamdomasource.
set -u
WT=/home/ivan/.akrogon/worktrees/framework/framework-history-fixtures
S=$(mktemp -d /tmp/fhf-c1cons-XXXXXX)
echo "scratch: $S"
LEAF_SHA=$(git -C "$WT" rev-parse HEAD)
echo "leaf head: $LEAF_SHA"
git clone -q --shared --no-checkout "$WT" "$S/fw" || { echo "FAIL: clone"; exit 1; }
RELEASE=$(WT="$WT" REPO="$S/fw" LEAF_SHA="$LEAF_SHA" bun -e 'const { buildReleaseCommit } = await import(process.env.WT + "/.claude/skills/admin-factory-update/scripts/release-build.ts"); console.log(buildReleaseCommit({ repoDir: process.env.REPO, ref: process.env.LEAF_SHA, previousRef: null }));') || { echo "FAIL: buildReleaseCommit errored"; exit 1; }
echo "release commit: $RELEASE"
mkdir -p "$S/consumer"
git -C "$S/fw" archive "$RELEASE" | tar -x -C "$S/consumer" || { echo "FAIL: archive extract"; exit 1; }
cd "$S/consumer" || exit 1
git init -qb main .
git config user.email fixtures@example.com
git config user.name "Fixture Runner"
git config commit.gpgsign false
echo "$RELEASE" > .claude/installed-release
git add -A
git commit -qm consumer-release-tree
echo "consumer committed (parentless): $(git rev-list --count HEAD) commit(s), parent count $(git cat-file -p HEAD | grep -c '^parent' || true)"
bun -e 'const fs = await import("node:fs"); const pkg = JSON.parse(fs.readFileSync("package.json", "utf8")); pkg.devDependencies = Object.assign({}, pkg.devDependencies, { wrangler: "^4.125.0" }); fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");' || { echo "FAIL: package.json edit"; exit 1; }
bun install 2>&1 | tail -1
if [ ! -d node_modules/wrangler ]; then echo "FAIL: real node_modules missing wrangler"; exit 1; fi
echo "ok: real node_modules directory with wrangler installed"
echo "--- shape 1: no framework objects ---"
S1=0
bun run test:factory-update 2>&1 | tee "$S/suite1.log"; S1=${PIPESTATUS[0]}
echo "test:factory-update unfetched exit: $S1"
SKIPLINES=$(grep -c "^SKIP framework-history: folder absent$" "$S/suite1.log" || true)
echo "folder SKIP lines (exact): $SKIPLINES"
P1=0
bun run test:factory-update-proofs > "$S/proofs1.log" 2>&1; P1=$?
tail -2 "$S/proofs1.log"
echo "test:factory-update-proofs unfetched exit: $P1"
echo "--- shape 2: framework objects fetched as tamdomasource ---"
git remote add tamdomasource https://github.com/Tamdoma/tamdoma-framework.git
git config "url.$WT.insteadOf" https://github.com/Tamdoma/tamdoma-framework.git
git fetch -q tamdomasource && echo "fetched tamdomasource (objects present)"
git cat-file -t 4884e34cb76ed56c8a84560a7ba3d958ba8fdd50 2>&1 | sed 's/^/PRE_CHANGE_READER now resolves as: /'
S2=0
bun run test:factory-update 2>&1 | tee "$S/suite2.log"; S2=${PIPESTATUS[0]}
echo "test:factory-update fetched exit: $S2"
SKIPLINES2=$(grep -c "^SKIP framework-history: folder absent$" "$S/suite2.log" || true)
echo "folder SKIP lines (exact): $SKIPLINES2"
P2=0
bun run test:factory-update-proofs > "$S/proofs2.log" 2>&1; P2=$?
tail -2 "$S/proofs2.log"
echo "test:factory-update-proofs fetched exit: $P2"
fail=0
[ "$S1" = "0" ] || { echo "FAIL: unfetched test:factory-update exit $S1"; fail=1; }
[ "$S2" = "0" ] || { echo "FAIL: fetched test:factory-update exit $S2"; fail=1; }
[ "$P1" = "0" ] || { echo "FAIL: unfetched test:factory-update-proofs exit $P1"; fail=1; }
[ "$P2" = "0" ] || { echo "FAIL: fetched test:factory-update-proofs exit $P2"; fail=1; }
[ "$SKIPLINES" = "1" ] || { echo "FAIL: unfetched SKIP line count $SKIPLINES != 1"; fail=1; }
[ "$SKIPLINES2" = "1" ] || { echo "FAIL: fetched SKIP line count $SKIPLINES2 != 1"; fail=1; }
rm -rf "$S"
if [ "$fail" = "0" ]; then echo "c1-consumer-ok"; else echo "c1-consumer-FAIL"; fi
exit "$fail"
