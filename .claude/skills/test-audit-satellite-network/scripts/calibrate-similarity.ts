#!/usr/bin/env bun

// Purpose: calibration report for the advisory near-similarity metric
// (satellite-review plan D18, design Q11 "11a"). Reads an operator-labelled
// pairs file of normalized tag sequences and reports false-positive and
// false-negative rates per candidate (method plus shingle size). It sets no
// threshold: report_cut is a fixed reporting cut included in the output, and
// nothing here writes config or blocks a pair.
// Halt codes: usage and file errors exit 1 with a message on stderr.
// Fixtures: run-fixtures calibration arithmetic case.

import { readFileSync } from "node:fs";
import {
  nearSimilarity,
  type SimilarityMethod,
} from "./network-near-similarity";

declare const Bun: { argv: string[] };
declare const process: {
  exit: (code?: number) => never;
  stdout: { write: (chunk: string) => void };
  stderr: { write: (chunk: string) => void };
};

export interface LabelledPair {
  left: string[];
  right: string[];
  label: "similar" | "different";
}

export interface CalibrationCandidate {
  method: SimilarityMethod;
  shingle_size: number;
  false_positive_rate: number;
  false_negative_rate: number;
}

// Candidates the operator compares. Shingle size 1 measures raw tag overlap;
// larger sizes measure ordered runs. The stored payload width is among them.
export const CANDIDATES: Array<{
  method: SimilarityMethod;
  shingle_size: number;
}> = [
  { method: "jaccard", shingle_size: 1 },
  { method: "jaccard", shingle_size: 2 },
  { method: "jaccard", shingle_size: 3 },
  { method: "containment", shingle_size: 1 },
  { method: "containment", shingle_size: 2 },
  { method: "containment", shingle_size: 3 },
];

// Fixed reporting cut: a pair scoring strictly above this reads as "similar"
// for rate reporting only. No decision threshold is set anywhere.
export const REPORT_CUT = 0.5;

const round6 = (value: number): number => Number(value.toFixed(6));

export function calibrateCandidates(
  pairs: LabelledPair[],
): CalibrationCandidate[] {
  const different = pairs.filter((pair) => pair.label === "different");
  const similar = pairs.filter((pair) => pair.label === "similar");
  return CANDIDATES.map((candidate) => {
    const score = (pair: LabelledPair): number =>
      nearSimilarity(
        pair.left,
        pair.right,
        candidate.method,
        candidate.shingle_size,
      );
    const falsePositives = different.filter(
      (pair) => score(pair) > REPORT_CUT,
    ).length;
    const falseNegatives = similar.filter(
      (pair) => score(pair) <= REPORT_CUT,
    ).length;
    return {
      method: candidate.method,
      shingle_size: candidate.shingle_size,
      false_positive_rate:
        different.length === 0 ? 0 : round6(falsePositives / different.length),
      false_negative_rate:
        similar.length === 0 ? 0 : round6(falseNegatives / similar.length),
    };
  });
}

function readPairs(filePath: string): LabelledPair[] {
  const parsed = JSON.parse(readFileSync(filePath, "utf8")) as {
    pairs?: unknown;
  };
  if (!Array.isArray(parsed.pairs))
    throw new Error("pairs file needs a pairs array");
  return parsed.pairs.map((entry, index) => {
    const pair = entry as Partial<LabelledPair>;
    if (
      !Array.isArray(pair.left) ||
      !Array.isArray(pair.right) ||
      (pair.label !== "similar" && pair.label !== "different")
    ) {
      throw new Error(
        "pairs[" +
          index +
          "] needs left[], right[] and label similar|different",
      );
    }
    return pair as LabelledPair;
  });
}

if (import.meta.main) {
  const pairsPath = Bun.argv[2];
  if (pairsPath === undefined) {
    process.stderr.write("usage: bun calibrate-similarity.ts <pairs_file>\n");
    process.exit(1);
  }
  try {
    const pairs = readPairs(pairsPath);
    process.stdout.write(
      JSON.stringify(
        {
          report_cut: REPORT_CUT,
          pairs: pairs.length,
          candidates: calibrateCandidates(pairs),
        },
        null,
        2,
      ) + "\n",
    );
  } catch (error) {
    process.stderr.write(
      (error instanceof Error ? error.message : String(error)) + "\n",
    );
    process.exit(1);
  }
}
