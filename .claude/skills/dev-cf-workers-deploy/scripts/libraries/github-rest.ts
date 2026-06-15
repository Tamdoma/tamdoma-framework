import { halt } from "./halt-codes";
import { redact, registerSecret } from "../../../_shared/libraries/secret-env";

export type GithubRepo = {
  id: number;
  full_name: string;
};

type GithubOwner = {
  type: string;
};

export type GithubRestClient = {
  getRepo(owner: string, name: string): Promise<GithubRepo | null>;
  resolveRepoId(owner: string, name: string): Promise<string>;
  createRepo(owner: string, name: string, visibility: RepoVisibility): Promise<string>;
};

export type RepoVisibility = "private" | "public";

type GithubFailureCode = "GITHUB_REPO_RESOLVE_FAILED" | "GITHUB_REPO_CREATE_FAILED";

type GithubRequestResult<T> =
  | {
    found: true;
    value: T;
  }
  | {
    found: false;
  };

type GithubRequestInput<T> = {
  path: string;
  init: RequestInit;
  operation: string;
  failureCode: GithubFailureCode;
  dryRunResult: T;
  allowNotFound?: boolean;
};

const apiBase = "https://api.github.com";
const githubApiVersion = "2022-11-28";

const defaultSleep = async (milliseconds: number): Promise<void> => {
  await Bun.sleep(milliseconds);
};

const retryAfterSeconds = (response: Response, fallback: number): number =>
  Number(response.headers.get("Retry-After") ?? fallback);

const parseGithubJson = <T>(body: string, operation: string, failureCode: GithubFailureCode, status: number): T => {
  try {
    return JSON.parse(body) as T;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    halt(failureCode, redact(body), operation, { status });
  }
};

export const createGithubRestClient = (
  token: string,
  dryRun: boolean,
  sleep: (milliseconds: number) => Promise<void> = defaultSleep,
): GithubRestClient => {
  registerSecret(token);

  const request = async <T>({
    path,
    init,
    operation,
    failureCode,
    dryRunResult,
    allowNotFound = false,
  }: GithubRequestInput<T>): Promise<GithubRequestResult<T>> => {
    if (dryRun) return { found: true, value: dryRunResult };

    let lastBody = "";
    for (let attempt = 0; attempt <= 5; attempt += 1) {
      const response = await fetch(`${apiBase}${path}`, {
        ...init,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "X-GitHub-Api-Version": githubApiVersion,
        },
      });
      const body = await response.text();
      lastBody = redact(body);

      if (response.status === 404 && allowNotFound) return { found: false };

      if (response.ok) return { found: true, value: parseGithubJson<T>(body, operation, failureCode, response.status) };

      if (response.status === 429) {
        if (attempt === 5) halt(failureCode, lastBody, operation, { status: response.status, path });
        await sleep(Math.min(retryAfterSeconds(response, 2), 60) * 1000);
      } else if (response.status >= 500 && attempt < 5) {
        await sleep(Math.min(2 * 2 ** attempt, 60) * 1000);
      } else {
        halt(failureCode, lastBody, operation, { status: response.status, path });
      }
    }

    halt(failureCode, lastBody, operation, { path });
  };

  return {
    async getRepo(owner: string, name: string): Promise<GithubRepo | null> {
      const response = await request<GithubRepo>({
        path: `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
        init: { method: "GET" },
        operation: "provision/repo-provision",
        failureCode: "GITHUB_REPO_RESOLVE_FAILED",
        dryRunResult: { id: 987654, full_name: `${owner}/${name}` },
        allowNotFound: true,
      });
      return response.found ? response.value : null;
    },

    async resolveRepoId(owner: string, name: string): Promise<string> {
      const repo = await this.getRepo(owner, name);
      return repo === null
        ? halt("GITHUB_REPO_RESOLVE_FAILED", "GitHub repository was not found", "provision/repo-provision", { owner, name })
        : String(repo.id);
    },

    async createRepo(owner: string, name: string, visibility: RepoVisibility): Promise<string> {
      const ownerResponse = await request<GithubOwner>({
        path: `/users/${encodeURIComponent(owner)}`,
        init: { method: "GET" },
        operation: "provision/repo-provision",
        failureCode: "GITHUB_REPO_CREATE_FAILED",
        dryRunResult: { type: "Organization" },
      });
      if (!ownerResponse.found) halt("GITHUB_REPO_CREATE_FAILED", "GitHub owner was not found", "provision/repo-provision", { owner });
      const createPath = ownerResponse.value.type === "Organization"
        ? `/orgs/${encodeURIComponent(owner)}/repos`
        : "/user/repos";
      const createResponse = await request<GithubRepo>({
        path: createPath,
        init: {
          method: "POST",
          body: JSON.stringify({
            name,
            private: visibility === "private",
          }),
        },
        operation: "provision/repo-provision",
        failureCode: "GITHUB_REPO_CREATE_FAILED",
        dryRunResult: { id: 987654, full_name: `${owner}/${name}` },
      });
      if (!createResponse.found) halt("GITHUB_REPO_CREATE_FAILED", "GitHub repository was not created", "provision/repo-provision", { owner, name });
      return String(createResponse.value.id);
    },
  };
};
