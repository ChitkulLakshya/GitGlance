import { Link } from "react-router-dom";
import { RequestError } from "@/lib/api";

const TITLES: Record<string, string> = {
  repo_not_found: "No public repository here",
  user_not_found: "No such account",
  github_rate_limited: "GitHub request limit reached",
  too_many_requests: "Slow down a little",
  offline: "You seem to be offline",
};

export const ErrorPanel = ({ error, onRetry }: { error: unknown; onRetry: () => void }) => {
  const known = error instanceof RequestError ? error : null;
  const missing = known?.status === 404 || known?.status === 400;
  const time = known?.resetAt && new Date(known.resetAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <div role="alert" className="page max-w-2xl py-20 sm:py-28">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{TITLES[known?.code ?? ""] ?? "That didn't work"}</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        {known?.message ?? "Something unexpected happened."}
        {time && ` It resets at ${time}.`}
        {known?.code === "repo_not_found" && " Check the spelling. Private repositories can't be checked."}
        {known?.code === "user_not_found" && " To check a repository, include its owner, as in facebook/react."}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {!missing && <button type="button" onClick={onRetry} className="btn-primary h-11 px-5">Try again</button>}
        <Link to="/" className={missing ? "btn-primary h-11 px-5" : "btn-outline h-11 px-5"}>Search again</Link>
      </div>
    </div>
  );
};
