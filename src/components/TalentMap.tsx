import { useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Building2, ChevronDown, ChevronRight, Cpu, Sparkles, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { generateTechAreas, reclassifyTalentAreas, saveTechAreas } from "@/lib/talent-pool.functions";
import { AiProviderSelect } from "@/components/AiProviderSelect";
import type { AiProvider } from "@/lib/ai.functions";
import { researchAreasWithCoverage, manualMapTalents } from "@/lib/research-areas";
import { buildTechLandscape, companyMoves, DEFAULT_TECH_AREAS, normalizeCompany } from "@/lib/talent-map";
import type { TalentRow } from "@/lib/talent-pool";
import { TalentMapInsights } from "@/components/TalentMapInsights";
import { mapInsightSample } from "@/lib/talent-map-insights";
import { Checkbox } from "@/components/ui/checkbox";
import { TalentExport } from "@/components/TalentExport";
import { TalentMapReport } from "@/components/TalentMapReport";
import { MapCompanyName } from "@/components/MapCompanyName";
import { TalentProfileLinks } from "@/components/TalentProfileLinks";

export function TalentMap({ talents, areas, canEdit, canAnalyze = false, selected = new Set<string>(), onToggle, onSelectMany, onClearSelection, onChanged }: { talents: TalentRow[]; areas: string[]; canEdit: boolean; canAnalyze?: boolean; selected?: Set<string>; onToggle?: (id: string) => void; onSelectMany?: (ids: string[]) => void; onClearSelection?: () => void; onChanged: () => void }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const mapTalents = useMemo(() => manualMapTalents(talents), [talents]);
  const landscape = useMemo(() => buildTechLandscape(mapTalents, researchAreasWithCoverage(areas.length ? areas : [...DEFAULT_TECH_AREAS], mapTalents)), [mapTalents, areas]);
  const moves = useMemo(() => companyMoves(mapTalents), [mapTalents]);
  const [tech, setTech] = useState<string | null>(null);
  const [company, setCompany] = useState<string | null>(null);
  const [pick, setPick] = useState<{ area: string; company: string | null } | null>(null);
  const [person, setPerson] = useState<TalentRow | null>(null);
  const reclassify = useServerFn(reclassifyTalentAreas);
  const [reclass, setReclass] = useState<{ done: number; total: number } | null>(null);
  const stopReclass = useRef(false);
  /** After a catalog change, re-map only manually maintained people with readable CVs. */
  const runReclassify = async (provider?: AiProvider) => {
    const ids = mapTalents.filter((t) => !t.archived && t.has_cv_text).map((t) => t.id);
    if (!ids.length) { onChanged(); return; }
    stopReclass.current = false;
    setReclass({ done: 0, total: ids.length });
    let updated = 0;
    for (let i = 0; i < ids.length; i += 8) {
      if (stopReclass.current) break;
      try { updated += (await reclassify({ data: { ids: ids.slice(i, i + 8), ...(provider ? { provider } : {}) } })).updated; }
      catch (e) { toast.error((e as Error).message); break; }
      setReclass({ done: Math.min(i + 8, ids.length), total: ids.length });
      onChanged();
    }
    setReclass(null);
    onChanged();
    toast.success(l(`已按新方向重新归类 ${updated} 人`, `${updated} people re-mapped to the new areas`));
  };
  const [editAreas, setEditAreas] = useState(false);
  const [showMoves, setShowMoves] = useState(false);
  const companies = useMemo(() => {
    const groups = new Map<string, Set<string>>();
    for (const item of landscape) for (const t of item.people) {
      const co = normalizeCompany(t.current_company);
      if (!co) continue;
      const ids = groups.get(co) ?? new Set<string>();
      ids.add(t.id); groups.set(co, ids);
    }
    return [...groups].map(([co, ids]) => ({ co, count: ids.size })).sort((a, b) => b.count - a.count || a.co.localeCompare(b.co));
  }, [landscape]);
  const activeTech = tech === "__all" ? null : landscape.some((item) => item.area === tech) ? tech : landscape.find((item) => item.people.length > 0)?.area ?? landscape[0]?.area ?? null;
  const visible = landscape.filter((item) => (!activeTech || item.area === activeTech) && (!company || item.companies.some(([co]) => co === company)));
  const selectedArea = landscape.find((item) => item.area === pick?.area);
  const people = (selectedArea?.people ?? []).filter((t) => !pick?.company || normalizeCompany(t.current_company) === pick.company);
  const selectedMapTalents = mapTalents.filter((t) => selected.has(t.id));
  const insightSample = mapInsightSample(mapTalents, landscape.map((item) => item.area), activeTech, company);

  return (
    <div className="space-y-4">
      <div hidden={!!pick}>
      <div className="grid gap-3 sm:grid-cols-2 sm:max-w-2xl">
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="map-area" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"><Cpu className="h-3.5 w-3.5" />{l("研究方向", "Research area")}</label>
          <Select value={tech === "__all" ? "__all" : activeTech ?? "__all"} onValueChange={(value) => { setTech(value); setPick(null); }}>
            <SelectTrigger id="map-area" aria-label={l("研究方向", "Research area")} className="h-auto min-h-10 w-full whitespace-normal text-left [&>span]:min-w-0 [&>span]:break-words"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="__all">{l("全部方向", "All areas")}</SelectItem>{landscape.map((item) => <SelectItem key={item.area} value={item.area}>{item.area}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="map-company" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground"><Building2 className="h-3.5 w-3.5" />{l("公司", "Company")}</label>
          <Select value={company ?? "__all"} onValueChange={(value) => { setCompany(value === "__all" ? null : value); setPick(null); }}>
            <SelectTrigger id="map-company" aria-label={l("公司", "Company")} className="h-auto min-h-10 w-full text-left [&>span]:min-w-0 [&>span]:truncate"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="__all">{l("全部公司", "All companies")}</SelectItem>{companies.map(({co, count}) => <SelectItem key={co} value={co}>{co} · {count}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex max-w-2xl flex-wrap justify-end gap-2"><TalentMapReport landscape={landscape} companies={companies.map((c) => c.co)} initialArea={activeTech} initialCompany={company} />{canEdit && <Button size="sm" variant="ghost" onClick={() => setEditAreas(true)}><Sparkles className="mr-1 h-4 w-4" />{l("AI 研究方向", "AI research areas")}</Button>}</div>
      </div>
      <div>
        <div className="min-w-0">
          {pick && selectedArea ? <section className="space-y-3">
            <div className="space-y-3"><Button variant="ghost" size="sm" onClick={() => setPick(null)}><ArrowLeft className="mr-1 h-4 w-4" />{l("返回版图", "Back to map")}</Button><div className="flex items-start justify-between gap-4"><h3 className="min-w-0 break-words text-xl font-semibold leading-7">{pick.area}{pick.company ? ` · ${pick.company}` : ""}</h3><span className="shrink-0 pt-1 text-sm text-muted-foreground">{people.length} {l("位人才", "talents")}</span></div></div>
            {onSelectMany && <div className="flex flex-wrap items-center gap-2"><Button variant="ghost" size="sm" disabled={!people.length} onClick={() => onSelectMany(people.map((t) => t.id))}>{l("全选", "Select all")}</Button>{!!selectedMapTalents.length && <><Button variant="ghost" size="sm" onClick={onClearSelection}>{l("取消选择", "Clear selection")}</Button><TalentExport talents={selectedMapTalents} /></>}</div>}
            <ul className="divide-y divide-border/60">{people.map((t) => <li key={t.id} className="flex items-center gap-2">{onToggle && <Checkbox aria-label={l("选择人才", "Select talent") + `: ${t.name || l("待识别姓名", "Name pending")}`} checked={selected.has(t.id)} onCheckedChange={() => onToggle(t.id)} />}<Button variant="ghost" onClick={() => setPerson(t)} className="h-auto min-h-16 min-w-0 flex-1 justify-between gap-3 whitespace-normal px-2 py-3 text-left"><span className="min-w-0"><span className="block break-words text-base font-semibold leading-6">{t.name || l("待识别姓名", "Name pending")}</span>{(t.current_title || t.headline || (!pick.company && t.current_company)) && <span className="mt-1 block break-words text-sm font-normal leading-6 text-muted-foreground">{[!pick.company && normalizeCompany(t.current_company), t.current_title || t.headline].filter(Boolean).join(" · ")}</span>}</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /></Button></li>)}</ul>
            {!people.length && <p className="py-8 text-sm text-muted-foreground">{l("暂无人才样本", "No talent samples")}</p>}
          </section> : <div className={`grid gap-4 ${visible.length > 1 ? "xl:grid-cols-2" : "max-w-2xl"}`}>
            {visible.map((item) => {
              const bubbles = company ? [...item.companies].sort((a, b) => Number(b[0] === company) - Number(a[0] === company)) : item.companies;
              const top = bubbles.slice(0, 3);
              const centers = top.length === 1 ? [160] : top.length === 2 ? [115, 205] : [80, 160, 240];
              const positions = top.length === 1 ? ["left-1/2"] : top.length === 2 ? ["left-[35.9375%]", "left-[64.0625%]"] : ["left-1/4", "left-1/2", "left-3/4"];
              const tones = ["text-brand", "text-ok", "text-warn"];
              return <article key={item.area} className="card-glass min-w-0 p-4">
                <div className="flex items-start justify-between gap-3"><h3 className="min-w-0 break-words text-base font-semibold leading-6">{item.area}</h3><span className="shrink-0 text-sm text-muted-foreground">{item.people.length} {l("人", "talents")}</span></div>
                <div className="relative mx-auto mt-2 aspect-[2/1] w-full max-w-lg">
                  <svg viewBox="0 0 320 160" className="absolute inset-0 h-full w-full" aria-hidden="true">
                    {top.map(([co], i) => <g key={co} className={tones[i]}><circle cx={centers[i]} cy="80" r="60" fill="currentColor" fillOpacity="0.12" /><circle cx={centers[i]} cy="80" r="60" fill="none" stroke="currentColor" strokeOpacity={company === co ? "0.9" : "0.4"} strokeWidth={company === co ? "2" : "1"} /></g>)}
                  </svg>
                  {top.map(([co, count], i) => <Button key={co} variant="ghost" onClick={() => setPick({ area: item.area, company: co })} aria-label={`${item.area} · ${co}: ${count}`} className={`absolute top-1/2 ${positions[i]} z-10 h-[55%] w-[24%] -translate-x-1/2 -translate-y-1/2 flex-col justify-center gap-1 rounded-full p-0 whitespace-normal hover:bg-background/60`}><MapCompanyName name={co} /><span className={`text-xl font-semibold leading-7 ${tones[i]}`}>{count}</span></Button>)}
                  {!top.length && <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">{item.people.length ? l("公司待补充", "Company pending") : l("暂无样本", "No samples")}</div>}
                </div>
                <div className="flex justify-end border-t border-border/40 pt-2"><Button variant="ghost" size="sm" onClick={() => setPick({ area: item.area, company })}>{l("查看人才", "View talents")}</Button></div>
                {bubbles.length > 3 && <div className="mt-1 flex flex-wrap gap-1">{bubbles.slice(3).map(([co, count]) => <Button key={co} variant="ghost" size="sm" className="h-auto min-h-7 max-w-full whitespace-normal text-sm text-muted-foreground" onClick={() => setPick({ area: item.area, company: co })}>{co} · {count}</Button>)}</div>}
              </article>;
            })}
            {!visible.length && <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">{l("当前筛选没有研究方向样本", "No research samples for this selection")}<Button variant="ghost" size="icon" aria-label={l("清除筛选", "Clear filters")} onClick={() => { setCompany(null); setTech(null); }}><X className="h-4 w-4" /></Button></div>}
          </div>}
        </div>
      </div>
      <div hidden={!!pick}>
      {canAnalyze && <TalentMapInsights key={JSON.stringify([lang, activeTech, company, insightSample])} area={activeTech} company={company} hasSample={insightSample.companies.length > 0} />}
      {!canAnalyze && <p className="text-xs leading-5 text-muted-foreground">{l("基于简历样本；主次方向可能重叠，交集不代表公司合作或实际投入。", "Based on CV samples; primary/secondary areas may overlap. Shared areas do not imply company collaboration or actual investment.")}</p>}
      <div className="border-t border-border/60 pt-3">
        <Button variant="ghost" size="sm" aria-expanded={showMoves} onClick={() => setShowMoves(!showMoves)}><ChevronDown className={`mr-2 h-4 w-4 transition-transform ${showMoves ? "rotate-180" : ""}`} />{l("人才流动", "Talent moves")}</Button>
        {showMoves && <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{moves.length ? moves.map((mv) => <li key={mv.route} className="flex min-w-0 items-center gap-3"><span className="min-w-0 break-words">{mv.route}</span><span className="ml-auto text-xs text-muted-foreground">{mv.count}</span></li>) : <li className="text-xs text-muted-foreground">{l("暂无流动样本", "No movement samples")}</li>}</ul>}
      </div>
      </div>
      {person && <Dialog open onOpenChange={(o) => !o && setPerson(null)}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle className="text-xl font-semibold leading-7">{person.name || l("待识别姓名", "Name pending")}</DialogTitle></DialogHeader>
        <p className="break-words text-sm leading-6 text-muted-foreground">{[normalizeCompany(person.current_company), person.current_title || person.headline].filter(Boolean).join(" · ")}</p>
        <TalentProfileLinks key={`${person.id}-${person.cv_file_name}`} talent={person} />
        <div className="space-y-4">
          <div><h4 className="mb-1 text-sm font-semibold text-foreground">{l("技术方向", "Technical expertise")}</h4><p className="break-words text-sm leading-6">{[person.tech_area, ...(person.tech_areas_secondary ?? [])].filter(Boolean).join(" · ") || "—"}</p></div>
          {!!person.education?.length && <div><h4 className="mb-1 text-sm font-semibold text-foreground">{l("教育背景", "Education")}</h4><p className="break-words text-sm leading-6">{person.education.join(" · ")}</p></div>}
          {!!person.previous_roles?.length && <div><h4 className="mb-1 text-sm font-semibold text-foreground">{l("过往经历", "Previous experience")}</h4><p className="break-words text-sm leading-6">{person.previous_roles.join(" · ")}</p></div>}
          <div className="border-t border-border/60 pt-3"><h4 className="mb-2 text-sm font-semibold">{l("AI 分析", "AI analysis")}<span className="ml-2 text-brand">{person.ai_score ?? "—"}</span></h4><p className="break-words text-sm leading-6 text-muted-foreground">{person.ai_summary || l("尚无分析结果", "Not analyzed yet")}</p></div>
          {!!person.ai_role_matches.length && <div><h4 className="mb-2 text-sm font-semibold">{l("适配开放岗位", "Matching open positions")}</h4><ul className="divide-y divide-border/60">{person.ai_role_matches.map((r) => <li key={r.role_id} className="flex items-start justify-between gap-3 py-2 text-sm"><span className="min-w-0 break-words">{r.role_title}</span><span className="shrink-0 font-semibold text-ok">{r.fit_score}</span></li>)}</ul></div>}
        </div>
      </DialogContent></Dialog>}
      {reclass && (
        <div role="status" className="card-glass fixed bottom-4 right-4 z-50 flex items-center gap-3 p-3 text-sm">
          <Sparkles className="h-4 w-4 animate-pulse text-brand" />
          <span>{l(`重新归类中 ${reclass.done}/${reclass.total}`, `Re-mapping ${reclass.done}/${reclass.total}`)}</span>
          <Button size="sm" variant="outline" onClick={() => { stopReclass.current = true; }}>{l("停止", "Stop")}</Button>
        </div>
      )}
      {editAreas && <AreasDialog areas={areas} onClose={() => setEditAreas(false)} onSaved={(p) => { onChanged(); void runReclassify(p); }} />}
    </div>
  );
}

function AreasDialog({ areas, onClose, onSaved }: { areas: string[]; onClose: () => void; onSaved: (provider?: AiProvider) => void }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const save = useServerFn(saveTechAreas);
  const generate = useServerFn(generateTechAreas);
  const [text, setText] = useState(areas.join("\n"));
  const [busy, setBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [provider, setProvider] = useState<AiProvider | undefined>(undefined);
  const [sampleCount, setSampleCount] = useState<number | null>(null);
  const propose = async () => {
    setGenerating(true);
    try {
      const result = await generate({ data: provider ? { provider } : {} });
      setText(result.areas.join("\n")); setSampleCount(result.sampleCount);
      toast.success(l("AI 研究方向已生成，待复核保存", "AI research areas generated; ready for review"));
    } catch (e) { toast.error((e as Error).message); } finally { setGenerating(false); }
  };
  const list = text.split("\n").map((s) => s.trim()).filter(Boolean);
  const submit = async () => {
    setBusy(true);
    try { await save({ data: { areas: list } }); toast.success(l("方向已保存，正在重新归类人才", "Areas saved; re-mapping people")); onSaved(provider); onClose(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && !generating && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{l("AI 研究方向", "AI research areas")}</DialogTitle></DialogHeader>
        <div className="flex flex-wrap items-center gap-2"><AiProviderSelect value={provider} onChange={setProvider} /><Button disabled={busy || generating} onClick={propose}><Sparkles className={`mr-2 h-4 w-4 ${generating ? "animate-pulse" : ""}`} />{generating ? l("分析简历中…", "Analyzing CVs…") : l("从简历生成方向", "Generate from CVs")}</Button></div>
        <label htmlFor="research-area-review" className="text-sm font-medium">{l("复核与调整", "Review & adjust")}</label>
        <Textarea id="research-area-review" aria-label={l("研究方向", "Research areas")} disabled={busy || generating} rows={10} value={text} onChange={(e) => setText(e.target.value)} />
        {sampleCount !== null && <p className="text-xs leading-5 text-muted-foreground">{l(`基于 ${sampleCount} 份简历片段样本，不代表人才库全貌或公司实际投入。`, `Based on excerpts from ${sampleCount} CV samples, not the entire pool or actual company investment.`)}</p>}
        <DialogFooter className="gap-2">
          <Button variant="ghost" disabled={busy || generating} onClick={onClose}>{l("取消", "Cancel")}</Button>
          <Button disabled={busy || generating || list.length < 3 || list.length > 15} onClick={submit}>{l("保存方向", "Save areas")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

