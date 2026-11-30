import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { AiProviderSelect } from "@/components/AiProviderSelect";
import type { AiProvider } from "@/lib/ai.functions";
import { generateMapInsights } from "@/lib/talent-map-insights.functions";

type Result = Awaited<ReturnType<typeof generateMapInsights>>;

export function TalentMapInsights({ area, company, hasSample }: { area: string | null; company: string | null; hasSample: boolean }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => lang === "zh" ? zh : en;
  const generate = useServerFn(generateMapInsights);
  const [provider, setProvider] = useState<AiProvider | undefined>();
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setBusy(true); setError(null);
    try { setResult(await generate({ data: { area, company, lang, ...(provider ? { provider } : {}) } })); }
    catch (e) { setError(e instanceof Error ? e.message : l("无法生成洞察", "Could not generate insights")); }
    finally { setBusy(false); }
  };
  return <section className="space-y-3 border-t border-border/60 pt-4" aria-label={l("AI 洞察", "AI insights")}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-brand" />{l("AI 洞察", "AI insights")}</h3>
      <div className="flex flex-wrap items-center gap-2"><AiProviderSelect value={provider} onChange={setProvider} /><Button variant="outline" size="sm" disabled={busy || !hasSample} onClick={run}>{busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}{busy ? l("正在分析样本…", "Analyzing sample…") : result ? l("重新生成", "Regenerate") : l("生成洞察", "Generate insights")}</Button></div>
    </div>
    <p className="break-words text-xs text-muted-foreground">{company || l("全部公司", "All companies")} · {area || l("全部研究方向", "All research areas")}</p>
    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    {result && <div className="space-y-3" aria-live="polite">
      {result.insights.map((item, i) => {
        const evidence = result.sample.companies.find((co) => co.company === item.company);
        return <div key={`${item.company}-${i}`} className="border-l-2 border-brand/40 pl-3">
          <p className="break-words text-sm leading-relaxed">{item.text}</p>
          <p className="mt-1 break-words text-xs text-muted-foreground">{item.company} · {evidence?.total ?? 0} {l("位独立人才", "unique talents")}{item.areas.map((name) => ` · ${name}: ${evidence?.areas.find((entry) => entry.area === name)?.count ?? 0}`).join("")}</p>
        </div>;
      })}
      <p className="text-xs text-muted-foreground">{l(`基于当前筛选的 ${result.sample.sample} 位人才样本；主次方向可能重叠，不代表公司实际投入。`, `Based on ${result.sample.sample} talent samples in these filters; primary/secondary areas may overlap, not actual company investment.`)}</p>
    </div>}
  </section>;
}