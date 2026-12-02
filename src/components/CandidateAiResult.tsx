import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type Analysis = {
  name: string;
  ai_score?: number | null;
  ai_jd_fit?: number | null;
  ai_education?: number | null;
  ai_experience?: number | null;
  ai_skills?: number | null;
  ai_publications?: number | null;
  ai_summary?: string | null;
  ai_reasons?: string | null;
};

export function CandidateAiResult({ candidate: c, lang, expanded = false, onRerun }: { candidate: Analysis; lang: string; expanded?: boolean; onRerun?: () => void }) {
  const zh = lang === "zh";
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  if (c.ai_score == null) return null;
  const scoreTone = c.ai_score >= 75 ? "bg-ok/15 text-ok hover:bg-ok/20 hover:text-ok" : c.ai_score >= 55 ? "bg-brand/12 text-brand hover:bg-brand/20 hover:text-brand" : "bg-muted text-muted-foreground hover:bg-muted hover:text-muted-foreground";
  let reasons: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(c.ai_reasons ?? "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) reasons = parsed as Record<string, unknown>;
  } catch { /* Older scores remain viewable without reasons. */ }
  const dimensions = [
    { key: "jd_fit", label: zh ? "JD 匹配度" : "JD fit", score: c.ai_jd_fit, weight: "40%" },
    { key: "education", label: zh ? "教育背景" : "Education", score: c.ai_education, weight: "15%" },
    { key: "experience", label: zh ? "工作经历" : "Experience", score: c.ai_experience, weight: "15%" },
    { key: "skills", label: zh ? "技能" : "Skills", score: c.ai_skills, weight: "15%" },
    { key: "publications", label: zh ? "论文 / 成果" : "Publications", score: c.ai_publications, weight: "15%" },
  ];
  const details = <div className="space-y-3 text-sm">
    <div className="flex items-start justify-between gap-3"><h3 className="min-w-0 break-words font-semibold">{c.name}</h3><span className={`shrink-0 rounded px-1.5 py-0.5 font-semibold tabular-nums ${scoreTone}`}>{zh ? "总分" : "Overall"} {c.ai_score}</span></div>
    {c.ai_summary && <p className="break-words leading-6 text-muted-foreground">{c.ai_summary}</p>}
    <ul className="space-y-3">{dimensions.map((d) => <li key={d.key}>
      <div className="flex items-center justify-between gap-3"><span className="font-medium">{d.label} <span className="text-xs text-muted-foreground">· {d.weight}</span></span><span className="font-semibold tabular-nums">{d.score ?? "—"}</span></div>
      {typeof reasons[d.key] === "string" && <p className="mt-1 break-words text-xs leading-5 text-muted-foreground">{String(reasons[d.key])}</p>}
    </li>)}</ul>
    {onRerun && <Button size="sm" variant="outline" onClick={onRerun}><Sparkles className="mr-1.5 size-4" />{zh ? "重新分析" : "Re-analyse"}</Button>}
  </div>;
  if (expanded) return details;
  return <TooltipProvider delayDuration={200}>
    <Popover open={detailsOpen} onOpenChange={(open) => { setDetailsOpen(open); setPreviewOpen(false); }}>
      <Tooltip open={previewOpen && !detailsOpen} onOpenChange={setPreviewOpen}>
        <TooltipTrigger asChild><PopoverTrigger asChild>
          <Button variant="ghost" size="sm" className={`h-8 min-w-12 px-2 font-semibold tabular-nums ${scoreTone}`} aria-label={`${zh ? "查看 AI 分析" : "View AI analysis"}: ${c.name}`}><Sparkles className="mr-1 size-3.5" />{c.ai_score}</Button>
        </PopoverTrigger></TooltipTrigger>
        <TooltipContent side="top" align="start" className="w-80 max-w-[calc(100vw-2rem)] space-y-2 border border-border bg-popover p-3 text-sm text-popover-foreground shadow-md">
          <p className="break-words font-semibold">{c.name}</p>
          {c.ai_summary && <p className="break-words leading-5 text-muted-foreground">{c.ai_summary}</p>}
        </TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto">{details}</PopoverContent>
    </Popover>
  </TooltipProvider>;
}