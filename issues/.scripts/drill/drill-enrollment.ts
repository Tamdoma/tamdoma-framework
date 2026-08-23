#!/usr/bin/env bun

import * as path from 'path';
import { artifactTargetKey, listActivePairTargets, readConfig } from '../lifecycle';
import { runEnrollmentProcess } from './drill-effects';

export interface DrillEnrollmentRequest {
  controlRoot: string;
  slug: string;
  targetKey: string;
}

export type DrillEnrollment = (request: DrillEnrollmentRequest) => Promise<void>;

type EnrollmentJsonValue =
  string | number | boolean | null | EnrollmentJsonValue[] | { readonly [key: string]: EnrollmentJsonValue };

function enrollmentObject(value: EnrollmentJsonValue, field: string): { readonly [key: string]: EnrollmentJsonValue } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`Expected ${field} object`);
  return value;
}

function enrollmentString(value: EnrollmentJsonValue | undefined, field: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`Expected ${field} non-empty string`);
  return value;
}

export function requiredEnrollmentEnvironment(name: 'HERDR_WORKSPACE_ID' | 'HERDR_SOCKET_PATH'): string {
  const value = process.env[name];
  if (value === undefined || value.trim().length === 0)
    throw new Error(`drill run requires ${name} for canonical Herdr pair enrollment`);
  return value;
}

function childFailure(
  command: string,
  args: readonly string[],
  result: ReturnType<typeof runEnrollmentProcess>
): Error {
  return new Error(
    `Drill enrollment command failed ${JSON.stringify({ command, args, status: result.status, signal: result.signal, stdout: result.stdout ?? '', stderr: result.stderr ?? '' })}`
  );
}

function createdPaneId(raw: string, slug: string): string {
  const parsed = enrollmentObject(JSON.parse(raw) as EnrollmentJsonValue, 'create-pairs output');
  const results = parsed.results;
  if (!Array.isArray(results)) throw new Error('Expected create-pairs output results array');
  const result = results.find((entry) => {
    const record = enrollmentObject(entry, 'create-pairs result');
    return record.slug === slug;
  });
  if (result === undefined) throw new Error(`create-pairs output omitted drill target ${slug}`);
  const record = enrollmentObject(result, 'create-pairs result');
  if (record.outcome !== 'created')
    throw new Error(`create-pairs did not create drill target ${JSON.stringify({ slug, result: record })}`);
  const pair = enrollmentObject(record.pair ?? null, 'create-pairs result.pair');
  return enrollmentString(pair.leftPaneId, 'create-pairs result.pair.leftPaneId');
}

export function productionDrillEnrollment(request: DrillEnrollmentRequest): Promise<void> {
  return Promise.resolve().then(() => {
    const workspaceId = requiredEnrollmentEnvironment('HERDR_WORKSPACE_ID');
    const socketPath = requiredEnrollmentEnvironment('HERDR_SOCKET_PATH');
    const config = readConfig(request.controlRoot);
    const createPairsPath = path.join(request.controlRoot, config.scripts_dir, 'create-pairs.ts');
    const createArgs = [createPairsPath, request.slug];
    const environment = { ...process.env, HERDR_WORKSPACE_ID: workspaceId, HERDR_SOCKET_PATH: socketPath };
    const created = runEnrollmentProcess(process.execPath, createArgs, request.controlRoot, environment);
    if (created.status !== 0) throw childFailure(process.execPath, createArgs, created);
    const paneId = createdPaneId(created.stdout, request.slug);
    const driverPath = path.join(request.controlRoot, config.scripts_dir, 'pair-orchestrator.ts');
    const bindArgs = [driverPath, 'pair-bind', '--pane', paneId, request.slug];
    const bound = runEnrollmentProcess(process.execPath, bindArgs, request.controlRoot, {
      ...environment,
      HERDR_PANE_ID: paneId
    });
    if (bound.status !== 0) throw childFailure(process.execPath, bindArgs, bound);
    const enrolled = listActivePairTargets(request.controlRoot).some(
      (target) => artifactTargetKey(target) === request.targetKey
    );
    if (!enrolled)
      throw new Error(`Canonical Herdr enrollment completed without an active pair target ${request.targetKey}`);
  });
}
