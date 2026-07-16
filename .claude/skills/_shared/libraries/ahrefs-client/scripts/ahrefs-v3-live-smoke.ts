#!/usr/bin/env bun

// Operator invocation:
// bun .claude/skills/_shared/libraries/ahrefs-client/scripts/ahrefs-v3-live-smoke.ts --keyword "..." --country "..." --target "..." --date YYYY-MM-DD

import {
  AhrefsClient,
  AhrefsHalt,
  AhrefsHaltCode,
  AhrefsQuotaState,
  AhrefsResult,
  AhrefsRow,
  apiErrorBody,
  createAhrefsClient,
  deriveQuotaState,
  extractNamedRows,
  serpOverviewSelect,
} from "../index";

type SmokeInputs = {
  keyword: string;
  country: string;
  target: string;
  date: string;
};

type SmokeFailure = {
  endpoint: string;
  code: AhrefsHaltCode;
  status: number | null;
  body: string;
};

type ListProbe = {
  endpoint: string;
  responseKey: string;
  request: () => Promise<AhrefsResult<AhrefsRow>>;
};

class SmokeInputHalt extends Error {
  constructor(flag: string) {
    super(`AHREFS_SMOKE_INPUT: required flag ${flag}`);
    this.name = "SmokeInputHalt";
  }
}

class AhrefsSmokeHalt extends Error {
  readonly failures: SmokeFailure[];

  constructor(failures: SmokeFailure[]) {
    super(`AHREFS_SMOKE_FAILED: endpoints=${failures.map((failure) => failure.endpoint).join(",")}`);
    this.name = "AhrefsSmokeHalt";
    this.failures = failures;
  }
}

const requiredArg = (args: string[], flag: string): string => {
  const index = args.indexOf(flag);
  if (index === -1 || args[index + 1] === undefined || args[index + 1].trim() === "") throw new SmokeInputHalt(flag);
  return args[index + 1];
};

const parseInputs = (args: string[]): SmokeInputs => ({
  keyword: requiredArg(args, "--keyword"),
  country: requiredArg(args, "--country"),
  target: requiredArg(args, "--target"),
  date: requiredArg(args, "--date"),
});

const recordFailure = (endpoint: string, error: AhrefsHalt, failures: SmokeFailure[]): void => {
  if (error.code === "INVALID_API_KEY") throw error;
  const failure: SmokeFailure = {
    endpoint,
    code: error.code,
    status: error.status,
    body: error.body,
  };
  failures.push(failure);
  console.error(JSON.stringify({ event: "ahrefs_v3_smoke_failure", ...failure }));
};

const assertDocumentedLimits = (row: AhrefsRow): AhrefsQuotaState => {
  const expectedFields = [
    "units_limit_api_key",
    "units_usage_api_key",
    "units_limit_workspace",
    "units_usage_workspace",
  ] as const;
  const missingFields = expectedFields.filter((field) => !Object.hasOwn(row, field));
  if (missingFields.length > 0) {
    throw new AhrefsHalt(
      "API_ERROR",
      null,
      apiErrorBody("/subscription-info/limits-and-usage", `missing documented fields: ${missingFields.join(", ")}`, JSON.stringify(row)),
    );
  }
  const quota = deriveQuotaState(row);
  if (quota.kind === "invalid") {
    throw new AhrefsHalt("API_ERROR", null, apiErrorBody("/subscription-info/limits-and-usage", quota.reason, JSON.stringify(row)));
  }
  return quota;
};

const runLimitsProbe = async (client: AhrefsClient, failures: SmokeFailure[]): Promise<void> => {
  const endpoint = "/subscription-info/limits-and-usage";
  try {
    const result = await client.limitsAndUsage();
    const quota = assertDocumentedLimits(result.rows[0]);
    console.log(JSON.stringify({
      event: "ahrefs_v3_smoke_probe",
      endpoint,
      response_key: "limits_and_usage",
      row_count: result.rows.length,
      actual_cost_units: result.costUnits,
      quota,
    }));
  } catch (error) {
    if (!(error instanceof AhrefsHalt)) throw error;
    recordFailure(endpoint, error, failures);
  }
};

const runListProbe = async (probe: ListProbe, failures: SmokeFailure[]): Promise<void> => {
  try {
    const result = await probe.request();
    console.log(JSON.stringify({
      event: "ahrefs_v3_smoke_probe",
      endpoint: probe.endpoint,
      response_key: probe.responseKey,
      row_count: result.rows.length,
      actual_cost_units: result.costUnits,
    }));
  } catch (error) {
    if (!(error instanceof AhrefsHalt)) throw error;
    recordFailure(probe.endpoint, error, failures);
  }
};

const main = async (): Promise<void> => {
  const inputs = parseInputs(process.argv.slice(2));
  console.log(JSON.stringify({
    event: "ahrefs_v3_smoke_forecast",
    estimated_units: 200,
    billable_probes: 4,
    limits_probe_units: 0,
  }));
  const client = createAhrefsClient();
  const failures: SmokeFailure[] = [];
  await runLimitsProbe(client, failures);
  const probes: ListProbe[] = [
    {
      endpoint: "/keywords-explorer/matching-terms",
      responseKey: "keywords",
      request: () => client.keywordsExplorerMatchingTerms([inputs.keyword], inputs.country, 1),
    },
    {
      endpoint: "/keywords-explorer/overview",
      responseKey: "keywords",
      request: () => client.keywordsExplorerOverview([inputs.keyword], inputs.country),
    },
    {
      endpoint: "/serp-overview/serp-overview",
      responseKey: "positions",
      request: () => client.get("/serp-overview/serp-overview", new URLSearchParams({
        keyword: inputs.keyword,
        country: inputs.country,
        select: serpOverviewSelect.join(","),
        top_positions: "1",
      }), {
        code: "SERP_API_ERROR",
        extractRows: extractNamedRows("positions"),
      }),
    },
    {
      endpoint: "/site-explorer/organic-competitors",
      responseKey: "competitors",
      request: () => client.siteExplorerOrganicCompetitors(inputs.target, inputs.country, inputs.date, 1),
    },
  ];
  for (const probe of probes) await runListProbe(probe, failures);
  if (failures.length > 0) throw new AhrefsSmokeHalt(failures);
};

await main();
