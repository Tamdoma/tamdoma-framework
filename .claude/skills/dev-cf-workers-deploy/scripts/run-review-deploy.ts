#!/usr/bin/env bun

import { runReviewDeploy } from "./deploy-core";

await runReviewDeploy(process.argv[2] ?? "");
