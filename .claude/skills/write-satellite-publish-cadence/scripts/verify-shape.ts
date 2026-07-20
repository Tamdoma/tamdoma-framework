#!/usr/bin/env bun

import { existsSync, readFileSync, readdirSync } from "fs";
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
  "prep/load-page-inventory",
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
const validationChecks = [
  "schema conformance",
  "persona provenance",
  "no sibling targets",
  "no self-targets",
  "no self-replacements",
  "banned-domain exclusions",
  "cap conformance"
] as const;

const readText = (path: string): string => readFileSync(path, "utf8");
const fail = (label: string, detail: string): VerificationFailure => ({ label, detail });

const wordCount = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

const frontmatterDescription = (skillMd: string): string => {
  const match = skillMd.match(/^description:\s*(.+)$/m);
  if (match === null) throw new Error("description frontmatter missing");
  return match[1].trim();
};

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

  const skillMd = existsSync(skillMdPath) ? readText(skillMdPath) : "";
  if (skillMd !== "") {
    const descriptionWords = wordCount(frontmatterDescription(skillMd));
    if (descriptionWords < 40 || descriptionWords > 80) failures.push(fail("description-word-count", `${descriptionWords}`));
    for (const check of validationChecks) {
      if (!skillMd.includes(check)) failures.push(fail("missing-validation-check", check));
    }
  }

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

