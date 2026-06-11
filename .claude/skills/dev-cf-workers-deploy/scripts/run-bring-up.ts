#!/usr/bin/env bun

import { runBringUp } from "./deploy-core";

await runBringUp(process.argv[2] ?? "");
