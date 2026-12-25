import { useState } from "react";
import { Link } from "react-router-dom";
import { Award, ChevronDown, GitCompareArrows, Link2, RefreshCw, Share2 } from "lucide-react";
import { toast } from "sonner";
import type { Report } from "@/lib/api";
import { badgeMarkdown, toMarkdown } from "@/lib/report";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const copy = async (text: string, done: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error("Your browser blocked copying.");
  }
};

const download = (text: string, name: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

interface Props {
  report: Report;
  refreshing: boolean;
  onRefresh: () => void;
}

export const ReportActions = ({ report, refreshing, onRefresh }: Props) => {
  const [badgeOpen, setBadgeOpen] = useState(false);
  const { fullName, owner, name } = report.repo;
  const origin = window.location.origin;
  const link = `${origin}/r/${fullName}`;
  const badge = badgeMarkdown(fullName, origin);
  const file = `${owner}-${name}-gitglance`;

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => copy(link, "Link copied")} className="btn-outline h-11 px-4"><Link2 aria-hidden className="h-4 w-4" />Copy link</button>
      <DropdownMenu>
        <DropdownMenuTrigger className="btn-outline h-11 px-4"><Share2 aria-hidden className="h-4 w-4" />Export<ChevronDown aria-hidden className="h-4 w-4" /></DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="rounded-xl">
          <DropdownMenuItem className="py-2.5" onSelect={() => copy(toMarkdown(report, link), "Report copied as Markdown")}>Copy as Markdown</DropdownMenuItem>
          <DropdownMenuItem className="py-2.5" onSelect={() => download(toMarkdown(report, link), `${file}.md`, "text/markdown")}>Download Markdown</DropdownMenuItem>
          <DropdownMenuItem className="py-2.5" onSelect={() => download(JSON.stringify(report, null, 2), `${file}.json`, "application/json")}>Download JSON</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Link to={`/compare?a=${fullName}`} className="btn-outline h-11 px-4"><GitCompareArrows aria-hidden className="h-4 w-4" />Compare</Link>
      <button type="button" onClick={() => setBadgeOpen(true)} className="btn-outline h-11 px-4"><Award aria-hidden className="h-4 w-4" />Badge</button>
      <button type="button" onClick={onRefresh} disabled={refreshing} className="btn-outline h-11 px-4">
        <RefreshCw aria-hidden className={cn("h-4 w-4", refreshing && "animate-spin")} />{refreshing ? "Checking" : "Check again"}
      </button>

      <Dialog open={badgeOpen} onOpenChange={setBadgeOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] rounded-2xl">
          <DialogHeader className="text-left">
            <DialogTitle className="text-xl">README badge</DialogTitle>
            <DialogDescription>Paste this into your README. The score updates by itself, about once an hour.</DialogDescription>
          </DialogHeader>
          <img src={`/api/badge/${fullName}.svg`} alt={`GitGlance: ${report.score}/100`} className="h-6 w-fit" />
          <code className="block break-all rounded-xl bg-secondary p-4 text-sm">{badge}</code>
          <button type="button" onClick={() => copy(badge, "Badge copied")} className="btn-primary h-11 px-5">Copy Markdown</button>
        </DialogContent>
      </Dialog>
    </div>
  );
};
