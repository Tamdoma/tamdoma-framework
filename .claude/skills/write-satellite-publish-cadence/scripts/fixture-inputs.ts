#!/usr/bin/env bun

// Authors the approved authority and dilutor pool envelopes for cadence
// fixtures. Shared by regenerate-fixture.ts (the committed drip fixture) and
// test/run-real-inputs.ts (the pilot-trials real-inputs proof): the envelopes
// are the one labelled fixture input the engine still reads until
// cadence-ideation retires them.

import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";

export type AuthorityEntryFixture = {
  readonly url: string;
  readonly domain: string;
  readonly title: string;
  readonly source_url: string;
  readonly topic_category: string;
  readonly authority_rationale: string;
  readonly last_curated_at: string;
};

export type AuthorityPoolFixture = {
  readonly _schema_version: "1.0.0";
  readonly network_id: string;
  readonly last_curated_at: string;
  readonly banned_domains: readonly string[];
  readonly site_domains: readonly { readonly site_id: string; readonly domain: string }[];
  readonly entries: readonly AuthorityEntryFixture[];
};

export type DilutorCandidateFixture = {
  readonly url: string;
  readonly title: string;
  readonly topic_category: string;
};

export type DilutorPoolFixture = {
  readonly _schema_version: "1.0.0";
  readonly network_id: string;
  readonly last_curated_at: string;
  readonly candidates: readonly DilutorCandidateFixture[];
};

export const authorityPoolFixture = (networkId: string, siteIds: readonly string[], curatedAt: string): AuthorityPoolFixture => ({
  _schema_version: "1.0.0",
  network_id: networkId,
  last_curated_at: curatedAt,
  banned_domains: ["banned.example"],
  site_domains: siteIds.map((siteId) => ({ site_id: siteId, domain: `${siteId}.example` })),
  entries: [
    {
      url: "https://energy.gov/example",
      domain: "energy.gov",
      title: "Home energy guidance",
      source_url: "https://energy.gov/example",
      topic_category: "energy",
      authority_rationale: "Government energy efficiency reference",
      last_curated_at: curatedAt
    }
  ]
});

export const dilutorPoolFixture = (networkId: string, curatedAt: string): DilutorPoolFixture => ({
  _schema_version: "1.0.0",
  network_id: networkId,
  last_curated_at: curatedAt,
  candidates: [
    { url: "https://weather.gov/example", title: "Weather guidance", topic_category: "weather" },
    { url: "https://epa.gov/example", title: "Indoor air quality", topic_category: "air quality" },
    { url: "https://energy.gov/other", title: "Energy savings", topic_category: "energy" }
  ]
});

// Writes both envelopes under <root>/approved-authority-pool.json and
// <root>/approved-dilutor-pool.json and returns the bodies for callers that
// build canned outputs or variations from them.
export const writeApprovedPools = (
  root: string,
  networkId: string,
  siteIds: readonly string[],
  curatedAt = "2026-05-10T00:00:00Z"
): { readonly authority: AuthorityPoolFixture; readonly dilutor: DilutorPoolFixture } => {
  const authority = authorityPoolFixture(networkId, siteIds, curatedAt);
  const dilutor = dilutorPoolFixture(networkId, curatedAt);
  for (const [name, body] of [["approved-authority-pool.json", authority], ["approved-dilutor-pool.json", dilutor]] as const) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(body, null, 2)}\n`, "utf8");
  }
  return { authority, dilutor };
};
