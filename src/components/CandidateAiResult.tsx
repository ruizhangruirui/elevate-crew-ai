import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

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
  if (c.ai_score == null) return null;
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
    <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">{zh ? "AI 分析" : "AI analysis"}</h3><span className="font-semibold tabular-nums text-brand">{zh ? "总分" : "Overall"} {c.ai_score}</span></div>
    {c.ai_summary && <p className="break-words leading-6 text-muted-foreground">{c.ai_summary}</p>}
    <ul className="space-y-3">{dimensions.map((d) => <li key={d.key}>
      <div className="flex items-center justify-between gap-3"><span className="font-medium">{d.label} <span className="text-xs text-muted-foreground">· {d.weight}</span></span><span className="font-semibold tabular-nums">{d.score ?? "—"}</span></div>
      {typeof reasons[d.key] === "string" && <p className="mt-1 break-words text-xs leading-5 text-muted-foreground">{String(reasons[d.key])}</p>}
    </li>)}</ul>
    {onRerun && <Button size="sm" variant="outline" onClick={onRerun}><Sparkles className="mr-1.5 size-4" />{zh ? "重新分析" : "Re-analyse"}</Button>}
  </div>;
  if (expanded) return details;
  return <Popover><PopoverTrigger asChild><Button variant="ghost" size="sm" className="h-8 min-w-12 px-2 font-semibold tabular-nums text-brand" aria-label={`${zh ? "查看 AI 分析" : "View AI analysis"}: ${c.name}`}><Sparkles className="mr-1 size-3.5" />{c.ai_score}</Button></PopoverTrigger><PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)]">{details}</PopoverContent></Popover>;
}