#!/usr/bin/env bun

import { runGoLive } from "./deploy-core";

await runGoLive(process.argv[2] ?? "");
