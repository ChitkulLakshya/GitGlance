import { PointerEvent, useState } from "react";
import type { Report } from "@/lib/api";
import { formatDay, plural } from "@/lib/format";

export const ActivityChart = ({ activity }: { activity: Report["activity"] }) => {
  const [active, setActive] = useState<number | null>(null);
  const { weeks, total, complete } = activity;
  const peak = Math.max(...weeks.map((w) => w.commits), 0);
  const busiest = weeks.find((w) => w.commits === peak);
  const shown = active === null ? null : weeks[active];

  const track = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * weeks.length);
    setActive(Math.min(weeks.length - 1, Math.max(0, index)));
  };

  return (
    <section aria-labelledby="activity">
      <h2 id="activity" className="section-title">
        {total ? `${complete ? "" : "At least "}${plural(total, "commit")} in the last year` : complete ? "No commits in the last year" : "Commit activity unavailable"}
      </h2>
      <p className="mt-2 min-h-12 text-muted-foreground sm:min-h-6" aria-hidden={shown ? true : undefined}>
        {shown
          ? `${plural(shown.commits, "commit")} in the week of ${formatDay(shown.start)}`
          : !complete
            ? total
              ? "GitHub is still counting older commits. Check again in a minute for the full year."
              : "GitHub didn't return the commit history. Check again in a minute."
            : total && busiest
              ? `Busiest week: ${plural(peak, "commit")}, starting ${formatDay(busiest.start)}.`
              : "The last commit is older than that."}
      </p>
      {total > 0 && <><div
        aria-hidden
        className="mt-4 flex h-40 touch-pan-y items-end border-b border-slate-300 sm:h-48"
        onPointerMove={track}
        onPointerDown={track}
        onPointerLeave={() => setActive(null)}
      >
        {weeks.map((week, i) => (
          <div key={week.start} className="flex h-full flex-1 items-end px-px">
            <div
              className={`w-full rounded-t-[3px] ${active === null || active === i ? "bg-primary" : "bg-primary/35"}`}
              style={{ height: week.commits ? `max(3px, ${(week.commits / peak) * 100}%)` : 0 }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-2 flex justify-between text-sm text-muted-foreground">
        <span>{formatDay(weeks[0].start)}</span>
        <span>This week</span>
      </div></>}
      <table className="sr-only">
        <caption>Commits per week</caption>
        <thead><tr><th>Week of</th><th>Commits</th></tr></thead>
        <tbody>
          {weeks.filter((w) => w.commits).map((w) => <tr key={w.start}><td>{formatDay(w.start)}</td><td>{w.commits}</td></tr>)}
        </tbody>
      </table>
    </section>
  );
};
