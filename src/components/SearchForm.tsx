import { FormEvent, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { parseTarget, targetPath } from "@/lib/parse-target";
import { cn } from "@/lib/utils";

export const SearchForm = ({ compact = false }: { compact?: boolean }) => {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const id = useId();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const target = parseTarget(value);
    if (target) return navigate(targetPath(target));
    setError(value.trim() ? "That isn't a GitHub link. Try owner/repo, such as facebook/react." : "Enter a repository, such as facebook/react.");
  };

  return (
    <form onSubmit={submit} noValidate role="search" className="relative w-full">
      <div
        className={cn(
          "flex items-center border bg-white transition-shadow focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15",
          compact ? "h-11 rounded-xl border-border" : "rounded-2xl border-white p-1.5 shadow-[0_24px_60px_-16px_rgba(76,29,149,0.35)]",
          error && "border-destructive",
        )}
      >
        <Search aria-hidden className={cn("shrink-0 text-muted-foreground", compact ? "ml-3 h-4 w-4" : "ml-3 h-5 w-5 sm:ml-4")} />
        <label htmlFor={id} className="sr-only">Repository or GitHub username</label>
        <input
          id={id}
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(""); }}
          placeholder={compact ? "owner/repo or username" : "owner/repo, GitHub link or username"}
          autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn("w-full min-w-0 bg-transparent px-3 text-base font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground", compact ? "h-full sm:text-sm" : "h-12 sm:h-14 sm:text-lg")}
        />
        <button type="submit" className={cn("shrink-0 font-bold", compact ? "mr-1 h-9 rounded-lg px-3 text-sm text-primary hover:bg-secondary" : "btn-primary h-12 px-5 sm:h-14 sm:px-8 sm:text-lg")}>
          {compact ? "Go" : "Check"}
        </button>
      </div>
      <p id={`${id}-error`} role="alert" className={cn("text-left text-sm font-semibold text-destructive", error && (compact ? "mt-1.5" : "mx-auto mt-3 w-fit rounded-lg bg-white px-3 py-1.5"))}>
        {error}
      </p>
    </form>
  );
};
