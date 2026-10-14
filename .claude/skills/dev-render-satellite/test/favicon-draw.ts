#!/usr/bin/env bun
/**
 * One-shot favicon draw helper for favicon-marks.test.ts. Reads a record's
 * draw input JSON ({shape, accent, letter, recipe}) from argv[2] and prints the
 * sha256 of drawFaviconPng(input). Spawned per case so environment variables
 * (FONTCONFIG_FILE) can be pinned per process.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { drawFaviconPng } from "../../../shared/favicon-marks/draw";

const input = JSON.parse(readFileSync(process.argv[2] as string, "utf8")) as {
	shape: string;
	accent: string;
	letter: string;
	recipe: unknown;
};
const png = await drawFaviconPng(input as never);
process.stdout.write(createHash("sha256").update(png).digest("hex") + "\n");
