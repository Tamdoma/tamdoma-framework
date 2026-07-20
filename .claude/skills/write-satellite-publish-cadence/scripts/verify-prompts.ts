#!/usr/bin/env bun

import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";

type PromptTemplate = {
  readonly file: string;
  readonly subroutine: string;
};

const skillRoot = join(".claude", "skills", "write-satellite-publish-cadence");
const templates: readonly PromptTemplate[] = [
  { file: "new-article.md", subroutine: "mapping/suggest-new-article" },
  { file: "refresh-without-rewrite.md", subroutine: "mapping/suggest-refresh-without-rewrite" },
  { file: "internal-linking.md", subroutine: "mapping/suggest-internal-linking" },
  { file: "outbound-authority-linking.md", subroutine: "mapping/suggest-outbound-authority-linking" },
  { file: "dilutor-refresh.md", subroutine: "mapping/suggest-dilutor-refresh" }
];

const versionHeaderPattern = /^# version: \d+\.\d+\.\d+$/;
const failures: string[] = [];
const mappingDir = join(skillRoot, "subroutines", "mapping");
const mappingSubroutinePaths = readdirSync(mappingDir)
  .filter((file) => file.startsWith("suggest-") && file.endsWith(".md"))
  .map((file) => join(mappingDir, file));

const countOccurrences = (text: string, literal: string): number => {
  let count = 0;
  let start = 0;
  while (start < text.length) {
    const index = text.indexOf(literal, start);
    if (index === -1) return count;
    count += 1;
    start = index + literal.length;
  }
  return count;
};

for (const template of templates) {
  const templatePath = join(skillRoot, "kit", "prompt-templates", template.file);
  const [partition, name] = template.subroutine.split("/");
  const subroutinePath = join(skillRoot, "subroutines", partition, `${name}.md`);
  if (!existsSync(templatePath)) failures.push(`missing template: ${templatePath}`);
  if (!existsSync(subroutinePath)) failures.push(`missing subroutine: ${subroutinePath}`);
  if (existsSync(templatePath)) {
    const firstLine = readFileSync(templatePath, "utf8").split(/\r?\n/, 1)[0];
    if (!versionHeaderPattern.test(firstLine)) failures.push(`invalid version header: ${templatePath}`);
  }
  if (existsSync(subroutinePath)) {
    const reference = `kit/prompt-templates/${template.file}`;
    const referenceCounts = mappingSubroutinePaths.map((mappingSubroutinePath) => ({
      subroutinePath: mappingSubroutinePath,
      count: countOccurrences(readFileSync(mappingSubroutinePath, "utf8"), reference)
    }));
    const totalReferenceCount = referenceCounts.reduce((sum, entry) => sum + entry.count, 0);
    const referencingSubroutines = referenceCounts.filter((entry) => entry.count > 0);
    if (totalReferenceCount !== 1) {
      failures.push(`template reference count must be exactly one: ${reference}`);
    }
    if (referencingSubroutines.length === 1 && referencingSubroutines[0].subroutinePath !== subroutinePath) {
      failures.push(`template referenced by wrong subroutine: ${reference}`);
    }
  }
}

const names = templates.map((template) => template.file.replace(/\.md$/, ""));
const duplicate = names.find((name, index) => names.indexOf(name) !== index);
if (duplicate !== undefined) failures.push(`duplicate prompt template binding: ${duplicate}`);

if (failures.length > 0) {
  console.error(JSON.stringify({ status: "fail", failures }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ status: "pass", templates: templates.length }, null, 2));
