#!/usr/bin/env bun

import { existsSync, readdirSync } from "fs";
import { join } from "path";

type VerificationFailure = {
  readonly label: string;
  readonly detail: string;
};

const skillRoot = join(".claude", "skills", "write-satellite-publish-cadence");
const allowedPartitions = new Set(["phases", "prep", "mapping", "validation", "finalize", "analytics"]);
const requiredSubroutines = [
  "phases/per-network",
  "phases/per-site",
  "phases/dry-run",
  "prep/load-network-config",
  "prep/load-ledger",
  "prep/load-persona-state",
  "prep/load-site-pages",
  "prep/load-drip-history",
  "prep/load-approved-pools",
  "mapping/suggest-new-article",
  "mapping/suggest-refresh-without-rewrite",
  "mapping/suggest-internal-linking",
  "mapping/suggest-outbound-authority-linking",
  "mapping/suggest-dilutor-refresh",
  "validation/preflight",
  "validation/post-suggest",
  "finalize/atomic-write-per-site",
  "finalize/append-log",
  "analytics/summarize-run"
] as const;
const forbiddenSubroutines = [
  "finalize/update-ledger",
  "mapping/suggest-voice-drift",
  "mapping/suggest-interlinking",
  "prep/build-calendar-grid",
  "prep/load-interlink-history",
  "phases/replay"
] as const;
const fail = (label: string, detail: string): VerificationFailure => ({ label, detail });

const listMarkdownSubroutines = (): string[] => {
  const subroutineRoot = join(skillRoot, "subroutines");
  return readdirSync(subroutineRoot, { withFileTypes: true }).flatMap((partition) => {
    if (!partition.isDirectory()) return [];
    const partitionPath = join(subroutineRoot, partition.name);
    return readdirSync(partitionPath, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => `${partition.name}/${entry.name.replace(/\.md$/, "")}`);
  }).sort((left, right) => left.localeCompare(right));
};

const main = (): void => {
  const failures: VerificationFailure[] = [];
  const skillMdPath = join(skillRoot, "SKILL.md");
  if (!existsSync(skillMdPath)) failures.push(fail("missing-skill-md", skillMdPath));
  if (!existsSync(join(skillRoot, "scripts", ".gitkeep"))) failures.push(fail("missing-scripts-gitkeep", "scripts/.gitkeep"));
  if (!existsSync(join(skillRoot, "kit", "quickref.md"))) failures.push(fail("missing-quickref", "kit/quickref.md"));

  const diskSubroutines = listMarkdownSubroutines();
  for (const required of requiredSubroutines) {
    if (!diskSubroutines.includes(required)) failures.push(fail("missing-subroutine", required));
  }
  for (const candidate of diskSubroutines) {
    const partition = candidate.split("/")[0];
    if (!allowedPartitions.has(partition)) failures.push(fail("unrecognized-partition", candidate));
  }
  for (const forbidden of forbiddenSubroutines) {
    if (diskSubroutines.includes(forbidden)) failures.push(fail("forbidden-subroutine-present", forbidden));
  }

  if (failures.length > 0) {
    console.error(JSON.stringify({ status: "fail", failures }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify({ status: "pass", subroutines: diskSubroutines.length }, null, 2));
};

main();

