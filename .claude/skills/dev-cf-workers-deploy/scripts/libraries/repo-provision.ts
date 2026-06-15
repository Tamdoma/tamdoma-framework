import { createGithubRestClient, GithubRestClient, RepoVisibility } from "./github-rest";
import { DeployAccount } from "./contracts";
import { halt } from "./halt-codes";
import { readSecret, redact, registerSecret } from "../../../_shared/libraries/secret-env";

export type RepoProvisionPolicy =
  | {
    mode: "resolve-only";
  }
  | {
    mode: "create-then-read-id";
    visibility: RepoVisibility;
  };

export type RepoProvisionResult = {
  repo_id: string;
  created: boolean;
  pushed: boolean;
};

export type GitCommandResult = {
  exit_code: number;
  stdout: string;
  stderr: string;
};

export type GitCommandRunner = (args: string[], cwd: string) => Promise<GitCommandResult>;

export type ProvisionRepositoryInput = {
  owner: string;
  name: string;
  project_root: string;
  production_branch: string;
  github_token: string;
  dry_run: boolean;
  policy?: RepoProvisionPolicy;
  client?: GithubRestClient;
  git?: GitCommandRunner;
};

type PushProductionBranchInput = {
  owner: string;
  name: string;
  project_root: string;
  production_branch: string;
  github_token: string;
  dry_run: boolean;
  git?: GitCommandRunner;
};

const provisionPhase = "provision/repo-provision";

export const resolveGithubToken = (account: Pick<DeployAccount, "github_token_env">): string | null => {
  if (account.github_token_env === undefined) return null;
  const secret = readSecret(account.github_token_env);
  return secret.ok
    ? secret.value
    : halt("MISSING_ENV", account.github_token_env, "validation/preflight", { env_var: account.github_token_env });
};

const defaultGit: GitCommandRunner = async (args: string[], cwd: string): Promise<GitCommandResult> => {
  const process = Bun.spawn(["git", ...args], { cwd, stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    process.exited,
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
  ]);
  return {
    exit_code: exitCode,
    stdout: redact(stdout),
    stderr: redact(stderr),
  };
};

const requireGit = async (git: GitCommandRunner, args: string[], cwd: string): Promise<GitCommandResult> => {
  const result = await git(args, cwd);
  const redacted = {
    ...result,
    stdout: redact(result.stdout),
    stderr: redact(result.stderr),
  };
  if (result.exit_code !== 0) {
    halt("GITHUB_PUSH_FAILED", redacted.stderr.length > 0 ? redacted.stderr : redacted.stdout, provisionPhase, { exit_code: result.exit_code });
  }
  return redacted;
};

const authenticatedRemote = (owner: string, name: string, token: string): string =>
  `https://x-access-token:${encodeURIComponent(token)}@github.com/${owner}/${name}.git`;

const firstRemoteTip = (stdout: string): string | null => {
  const trimmed = stdout.trim();
  if (trimmed.length === 0) return null;
  const [tip] = trimmed.split(/\s+/);
  return tip;
};

export const pushProductionBranch = async ({
  owner,
  name,
  project_root,
  production_branch,
  github_token,
  dry_run,
  git = defaultGit,
}: PushProductionBranchInput): Promise<boolean> => {
  registerSecret(github_token);
  if (dry_run) return false;
  const remote = authenticatedRemote(owner, name, github_token);
  const localHead = (await requireGit(git, ["rev-parse", "HEAD"], project_root)).stdout.trim();
  const remoteTip = firstRemoteTip((await requireGit(git, ["ls-remote", "--heads", remote, production_branch], project_root)).stdout);
  if (remoteTip === null || remoteTip !== localHead && (await git(["merge-base", "--is-ancestor", remoteTip, "HEAD"], project_root)).exit_code === 0) {
    await requireGit(git, ["push", remote, `HEAD:${production_branch}`], project_root);
    return true;
  }
  if (remoteTip === localHead) return false;
  halt("GITHUB_PUSH_FAILED", "remote production branch diverged from local HEAD; refusing non-fast-forward push", provisionPhase, {
    branch: production_branch,
  });
};

export const provisionRepository = async ({
  owner,
  name,
  project_root,
  production_branch,
  github_token,
  dry_run,
  policy = { mode: "resolve-only" },
  client = createGithubRestClient(github_token, dry_run),
  git = defaultGit,
}: ProvisionRepositoryInput): Promise<RepoProvisionResult> => {
  const repo = await client.getRepo(owner, name);
  if (repo !== null) {
    const pushed = await pushProductionBranch({ owner, name, project_root, production_branch, github_token, dry_run, git });
    return { repo_id: String(repo.id), created: false, pushed };
  }
  if (policy.mode === "resolve-only") {
    halt("GITHUB_REPO_RESOLVE_FAILED", "GitHub repository was not found", provisionPhase, { owner, name });
  }
  const repoId = await client.createRepo(owner, name, policy.visibility);
  const pushed = await pushProductionBranch({ owner, name, project_root, production_branch, github_token, dry_run, git });
  return { repo_id: repoId, created: true, pushed };
};
