#!/usr/bin/env bun

import { runPrep } from "./deploy-core";

await runPrep(process.argv[2] ?? "");
