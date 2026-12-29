export type Target = { kind: "repo"; fullName: string } | { kind: "user"; login: string };

const LOGIN = /^[a-z\d][a-z\d-]{0,38}$/i;
const REPO = /^[\w.-]{1,100}$/;

/** Turns whatever was pasted (URL, deep link, SSH remote, owner/repo, @user) into a target. */
export const parseTarget = (input: string): Target | null => {
  const path = input
    .trim()
    .replace(/^git@github\.com:/i, "")
    .replace(/^(ssh:\/\/|git\+)?(https?:\/\/)?(git@)?(www\.)?github\.com[/:]/i, "");
  if (/^[a-z]+:\/\//i.test(path)) return null;

  const [first = "", second = ""] = path.split(/[?#]/)[0].split("/");
  const owner = first.replace(/^@/, "");
  const repo = second.replace(/\.git$/i, "");
  if (!LOGIN.test(owner)) return null;
  if (!repo) return { kind: "user", login: owner };
  if (!REPO.test(repo) || /^\.+$/.test(repo)) return null;
  return { kind: "repo", fullName: `${owner}/${repo}` };
};

export const targetPath = (target: Target) =>
  target.kind === "repo" ? `/r/${target.fullName}` : `/u/${target.login}`;
