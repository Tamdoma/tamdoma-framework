#!/usr/bin/env bun
// Rendered-review prep (satellite-review design.md, "Review manifest"; plan D4/D5).
// Reads the ledger plus config, captures each affected site's dist through
// captureSite (the shared helper apply-review-repair reuses for recapture),
// then writes the review manifest, batch assignments and objective, and runs
// batch-lane.ts create with phase network-rendered-review and worker
// test-rendered-satellite-batch.
//
// Usage: bun .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts <network_id>
// Test seam: SATELLITE_REVIEW_CAPTURE_STUB=1 skips the browser launch and
// static server (captureSite writes deterministic stub captures). The real
// BROWSER_UNAVAILABLE path is untouched by the stub.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { dump } from "js-yaml";
import { networkArtifactRoot } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import { affectedSites } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import {
  readNetworkLedger,
  readSatelliteConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import {
  closeBrowser,
  type IsolatedBrowser,
  launchIsolatedBrowser,
} from "../../_shared/libraries/page-measure.mjs";
import { repoRoot } from "../../_shared/libraries/repo-paths/index";
import { siteReviewPath } from "../../_shared/libraries/satellite-review-records";
import { captureSite } from "../../_shared/libraries/satellite-site-capture";

const UNITS_PER_BATCH = 10;
const REVIEW_DIR = "08-review";
const BATCH_LANE = ".claude/skills/_shared/scripts/batch-lane.ts";
// batch-lane requires worker log paths under a .spec/ logs-family pattern.
const LOG_DIR = ".spec/testing/logs/test-rendered-satellite-batch";

class PrepHalt extends Error {
  constructor(code: string, detail: string) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "PrepHalt";
  }
}

const objectiveText = (networkId: string, sites: string[]): string =>
  [
    `# Rendered review: ${networkId}`,
    "",
    "Judge each assigned site against the injected rendered-satellite-review subroutine:",
    "P1 functional verdicts per captured page and P2 distinctness per shared page kind",
    "against the peer sites, then write site-review.json through the records module.",
    "",
    `Sites under review (${sites.length}): ${sites.join(", ")}`,
    "",
  ].join("\n");

const repoRooted = (absolutePath: string): string => {
  const root = repoRoot();
  if (!absolutePath.startsWith(root + path.sep)) {
    throw new PrepHalt("PATH_OUTSIDE_REPO", absolutePath);
  }
  return (
    "/" +
    absolutePath
      .slice(root.length + 1)
      .split(path.sep)
      .join("/")
  );
};

const FIT_REGROUP_CAP = 32;

// Runs batch-lane fit on the staged candidate assignments ahead of create,
// spawned with the same argv shape so refusals stay inspectable. A
// context-over-limit refusal names the batch to split: units in one batch
// share a group, so bisecting it keeps that invariant; rewrite the candidate
// file with renumbered ids and re-check. unit-over-limit, handoff-over-limit,
// line-over-page and every other failure remove the candidate and halt with
// stderr verbatim; 32 refusals without a clean fit is the hard cap.
export function fitRegroup(
  fitArgs: string[],
  batches: { batch_id: number; unit_ids: string[] }[],
  assignmentsPath: string,
): { batch_id: number; unit_ids: string[] }[] {
  let current = batches;
  for (let refusal = 1; ; refusal++) {
    const res = spawnSync(process.execPath, fitArgs, { encoding: "utf8" });
    if (res.status === 0) return current;
    const err = res.stderr ?? "";
    const m = /reason=context-over-limit\s.*batch=(\S+)/.exec(err);
    const batch = m === null ? undefined : current.find((b) => String(b.batch_id) === m[1]);
    if (m !== null && batch !== undefined && batch.unit_ids.length > 1 && refusal <= FIT_REGROUP_CAP) {
      const mid = Math.ceil(batch.unit_ids.length / 2);
      current = current.flatMap((b) =>
        b === batch
          ? [
              { batch_id: b.batch_id, unit_ids: b.unit_ids.slice(0, mid) },
              { batch_id: b.batch_id, unit_ids: b.unit_ids.slice(mid) },
            ]
          : [b],
      );
      current.forEach((b, i) => {
        b.batch_id = i + 1;
      });
      writeFileSync(assignmentsPath, dump({ batches: current }, { lineWidth: 160, noRefs: true }));
      continue;
    }
    rmSync(assignmentsPath, { force: true });
    process.stderr.write(err);
    if (m !== null && refusal > FIT_REGROUP_CAP) {
      throw new PrepHalt("BATCH_FIT_LOOP", "fit still refuses after " + String(FIT_REGROUP_CAP) + " regroups");
    }
    const why = m === null
      ? "fit refused: " + err.trim()
      : batch === undefined
        ? "context-over-limit names unknown batch " + m[1]
        : "batch " + m[1] + " cannot be split smaller";
    throw new PrepHalt("BATCH_FIT_REFUSED", why);
  }
}

export async function prepareRenderedReview(
  networkId: string,
): Promise<{ units: number; handoffs: string[] }> {
  const networkRoot = networkArtifactRoot(networkId);
  const [ledger, config] = await Promise.all([
    readNetworkLedger(networkId),
    readSatelliteConfig(networkId),
  ]);
  const siteIds = affectedSites(ledger, config);

  const planned = siteIds.map((siteId) => ({
    siteId,
    siteRoot: path.join(networkRoot, siteId),
  }));

  const stub = process.env.SATELLITE_REVIEW_CAPTURE_STUB === "1";
  const browser: IsolatedBrowser | null = stub
    ? null
    : await launchIsolatedBrowser();
  try {
    for (const { siteRoot } of planned) {
      await captureSite(siteRoot, browser);
    }
  } finally {
    if (browser !== null) await closeBrowser(browser);
  }

  const reviewDir = path.join(networkRoot, REVIEW_DIR);
  const manifestRel = `seo/satellite-network/${networkId}`;
  const units = planned.map(({ siteId, siteRoot }) => ({
    unit_id: siteId,
    unit_type: "site",
    path: `${siteId}/08-review/site-review.json`,
    spec_path: `${manifestRel}/${siteId}/08-review/capture/manifest.json`,
    ...(existsSync(siteReviewPath(siteRoot)) ? { review_only: true } : {}),
  }));

  const manifestPath = path.join(reviewDir, "review-manifest.yaml");
  await mkdir(reviewDir, { recursive: true });
  await writeFile(
    manifestPath,
    dump(
      {
        blueprint: "satellite-network-v2",
        output_dir: `/${manifestRel}`,
        units_per_batch: UNITS_PER_BATCH,
        units,
      },
      { lineWidth: 160, noRefs: true },
    ),
  );

  const assignmentsPath = path.join(reviewDir, "_batch-assignments.yaml");
  // The canonical assignments publish only once: candidates stage at the
  // sibling path, fit/regroup rewrites the candidate, and the file that passed
  // fit is renamed over the canonical path. A refusal removes the candidate and
  // leaves any previously published assignments untouched.
  const candidatePath = path.join(reviewDir, "_batch-assignments.candidate.yaml");
  let batches = Array.from(
    { length: Math.ceil(units.length / UNITS_PER_BATCH) },
    (_, index) => ({
      batch_id: index + 1,
      unit_ids: units
        .slice(index * UNITS_PER_BATCH, (index + 1) * UNITS_PER_BATCH)
        .map((unit) => unit.unit_id),
    }),
  );
  await writeFile(
    candidatePath,
    dump({ batches }, { lineWidth: 160, noRefs: true }),
  );

  const objectivePath = path.join(reviewDir, "review-objective.md");
  await writeFile(objectivePath, objectiveText(networkId, siteIds));

  batches = fitRegroup(
    [
      BATCH_LANE,
      "fit",
      repoRooted(manifestPath),
      repoRooted(candidatePath),
      "test-rendered-satellite-batch",
      "--objective",
      repoRooted(objectivePath),
      "--log-dir",
      LOG_DIR,
      "--phase",
      "network-rendered-review",
      "--id-prefix",
      "rendered-review",
      "--round",
      "1",
    ],
    batches,
    candidatePath,
  );
  renameSync(candidatePath, assignmentsPath);

  const handoffDir = path.join(reviewDir, "handoffs");
  const out = execFileSync(
    process.execPath,
    [
      BATCH_LANE,
      "create",
      repoRooted(manifestPath),
      repoRooted(assignmentsPath),
      repoRooted(handoffDir),
      "rendered-review",
      "1",
      repoRooted(objectivePath),
      LOG_DIR,
      "network-rendered-review",
      "test-rendered-satellite-batch",
    ],
    { encoding: "utf8" },
  );
  const handoffs = out
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split(" ")[0]);

  return { units: units.length, handoffs };
}

const main = async (): Promise<void> => {
  const [networkId] = process.argv.slice(2);
  if (!networkId) {
    process.stderr.write("usage: prepare-rendered-review.ts <network_id>\n");
    process.exit(2);
  }
  const { units, handoffs } = await prepareRenderedReview(networkId);
  process.stdout.write(`units=${units} handoffs=${handoffs.length}\n`);
  for (const handoff of handoffs) process.stdout.write(`${handoff}\n`);
};

if (import.meta.main) {
  main().catch((error) => {
    process.stderr.write(
      (error instanceof Error ? error.message : String(error)) + "\n",
    );
    process.exit(1);
  });
}
