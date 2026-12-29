import { useQuery } from "@tanstack/react-query";
import { RequestError, reviewQuery } from "@/lib/api";

const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length ? (
    <div>
      <h3 className="font-bold">{title}</h3>
      <ul className="mt-3 space-y-3">
        {items.map((item) => <li key={item} className="border-t border-primary/15 pt-3 leading-relaxed text-slate-700">{item}</li>)}
      </ul>
    </div>
  ) : null;

export const AiReview = ({ fullName, revision }: { fullName: string; revision: string }) => {
  const { data, error, isFetching, refetch } = useQuery({ ...reviewQuery(fullName, revision), retry: false, staleTime: Infinity });
  const notConfigured = error instanceof RequestError && error.code === "ai_not_configured";

  return (
    <section aria-labelledby="ai-review" aria-busy={isFetching} className="bg-secondary">
      <div className="page py-12 sm:py-16">
        <h2 id="ai-review" className="section-title">AI review</h2>
        {isFetching ? (
          <div role="status" className="mt-6 max-w-3xl space-y-3">
            <span className="sr-only">Writing the review</span>
            {["w-full", "w-11/12", "w-2/3"].map((w) => <div key={w} className={`h-5 animate-pulse rounded bg-primary/15 ${w}`} />)}
          </div>
        ) : data ? (
          <>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed sm:text-xl">{data.summary}</p>
            <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
              <List title="Strengths" items={data.strengths} />
              <List title="Risks" items={data.risks} />
              <List title="Next steps" items={data.nextSteps} />
            </div>
            <p className="mt-10 text-sm text-slate-600">
              Written by {data.model} from the check results, README and file list. It hasn't read the source code, and it doesn't affect the score.
            </p>
          </>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-4 text-slate-700">
            <p>{error?.message ?? "The AI review didn't load."}</p>
            {!notConfigured && <button type="button" onClick={() => refetch()} className="btn-outline h-11 px-4">Try again</button>}
          </div>
        )}
      </div>
    </section>
  );
};
