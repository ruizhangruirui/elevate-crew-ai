import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Building2, ChevronDown, Cpu, Settings2, Users, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveTechAreas } from "@/lib/talent-pool.functions";
import { buildTechLandscape, companyMoves, DEFAULT_TECH_AREAS, normalizeCompany } from "@/lib/talent-map";
import type { TalentRow } from "@/lib/talent-pool";
import { TalentMapInsights } from "@/components/TalentMapInsights";
import { mapInsightSample } from "@/lib/talent-map-insights";
import { Checkbox } from "@/components/ui/checkbox";
import { TalentExport } from "@/components/TalentExport";

export function TalentMap({ talents, areas, canEdit, canAnalyze = false, selected = new Set<string>(), onToggle, onSelectMany, onClearSelection, onChanged }: { talents: TalentRow[]; areas: string[]; canEdit: boolean; canAnalyze?: boolean; selected?: Set<string>; onToggle?: (id: string) => void; onSelectMany?: (ids: string[]) => void; onClearSelection?: () => void; onChanged: () => void }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const landscape = useMemo(() => buildTechLandscape(talents, areas.length ? areas : [...DEFAULT_TECH_AREAS]), [talents, areas]);
  const moves = useMemo(() => companyMoves(talents), [talents]);
  const [tech, setTech] = useState<string | null>(null);
  const [company, setCompany] = useState<string | null>(null);
  const [pick, setPick] = useState<{ area: string; company: string | null } | null>(null);
  const [person, setPerson] = useState<TalentRow | null>(null);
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
  const techSample = new Set(landscape.flatMap((item) => item.people.map((t) => t.id))).size;
  const selectedArea = landscape.find((item) => item.area === pick?.area);
  const people = (selectedArea?.people ?? []).filter((t) => !pick?.company || normalizeCompany(t.current_company) === pick.company);
  const insightSample = mapInsightSample(talents, landscape.map((item) => item.area), activeTech, company);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div><h2 className="flex items-center gap-2 text-lg font-semibold"><Cpu className="h-5 w-5 text-brand" />{l("技术人才版图", "Technical talent landscape")}</h2><p className="mt-1 text-xs text-muted-foreground">{l(`${companies.length} 家公司 · ${landscape.length} 个研究方向 · ${techSample} 位人才`, `${companies.length} companies · ${landscape.length} research areas · ${techSample} talents`)}</p></div>
        {canEdit && <Button size="sm" variant="ghost" onClick={() => setEditAreas(true)}><Settings2 className="mr-1 h-4 w-4" />{l("编辑技术方向", "Edit tech areas")}</Button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 sm:max-w-2xl">
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="map-area" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Cpu className="h-3.5 w-3.5" />{l("研究方向", "Research area")}</label>
          <Select value={tech === "__all" ? "__all" : activeTech ?? "__all"} onValueChange={(value) => { setTech(value); setPick(null); }}>
            <SelectTrigger id="map-area" aria-label={l("研究方向", "Research area")} className="h-auto min-h-10 w-full whitespace-normal text-left [&>span]:min-w-0 [&>span]:break-words"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="__all">{l("全部方向", "All areas")}</SelectItem>{landscape.map((item) => <SelectItem key={item.area} value={item.area}>{item.area}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="map-company" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Building2 className="h-3.5 w-3.5" />{l("公司", "Company")}</label>
          <Select value={company ?? "__all"} onValueChange={(value) => { setCompany(value === "__all" ? null : value); setPick(null); }}>
            <SelectTrigger id="map-company" aria-label={l("公司", "Company")} className="h-auto min-h-10 w-full whitespace-normal text-left [&>span]:min-w-0 [&>span]:break-words"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="__all">{l("全部公司", "All companies")}</SelectItem>{companies.map(({co, count}) => <SelectItem key={co} value={co}>{co} · {count}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <div className="min-w-0">
          {pick && selectedArea ? <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2"><Button variant="ghost" size="sm" onClick={() => setPick(null)}><ArrowLeft className="mr-1 h-4 w-4" />{l("返回版图", "Back to map")}</Button><h3 className="min-w-0 break-words text-sm font-semibold">{pick.area}{pick.company ? ` · ${pick.company}` : ""}</h3><span className="text-xs text-muted-foreground">{people.length} {l("位人才", "talents")}</span></div>
            {onSelectMany && <div className="flex flex-wrap items-center gap-2"><Button variant="ghost" size="sm" disabled={!people.length} onClick={() => onSelectMany(people.map((t) => t.id))}>{l("选择当前人才", "Select these talents")}</Button><span className="text-xs text-muted-foreground">{l(`已选 ${selected.size} 人`, `${selected.size} selected`)}</span>{!!selected.size && <Button variant="ghost" size="sm" onClick={onClearSelection}>{l("取消选择", "Clear selection")}</Button>}<TalentExport talents={talents.filter((t) => selected.has(t.id))} /></div>}
            <ul className="divide-y divide-border/60">{people.map((t) => <li key={t.id} className="flex items-center gap-2">{onToggle && <Checkbox aria-label={l("选择人才", "Select talent") + `: ${t.name || l("待识别姓名", "Name pending")}`} checked={selected.has(t.id)} onCheckedChange={() => onToggle(t.id)} />}<Button variant="ghost" onClick={() => setPerson(t)} className="h-auto min-h-16 min-w-0 flex-1 justify-between gap-3 whitespace-normal px-2 py-3 text-left"><span className="min-w-0"><span className="block break-words font-semibold">{t.name || l("待识别姓名", "Name pending")}</span><span className="mt-1 block break-words text-xs font-normal text-muted-foreground">{[normalizeCompany(t.current_company), t.current_title || t.headline].filter(Boolean).join(" · ")}</span></span><Users className="h-4 w-4 shrink-0 text-brand" /></Button></li>)}</ul>
            {!people.length && <p className="py-8 text-sm text-muted-foreground">{l("暂无人才样本", "No talent samples")}</p>}
          </section> : <div className={`grid gap-4 ${visible.length > 1 ? "xl:grid-cols-2" : "max-w-2xl"}`}>
            {visible.map((item) => {
              const bubbles = company ? [...item.companies].sort((a, b) => Number(b[0] === company) - Number(a[0] === company)) : item.companies;
              const top = bubbles.slice(0, 3);
              const centers = top.length === 1 ? [160] : top.length === 2 ? [115, 205] : [80, 160, 240];
              const positions = top.length === 1 ? ["left-1/2"] : top.length === 2 ? ["left-[35.9375%]", "left-[64.0625%]"] : ["left-1/4", "left-1/2", "left-3/4"];
              const tones = ["text-brand", "text-ok", "text-warn"];
              return <article key={item.area} className="card-glass min-w-0 p-4">
                <div className="flex items-start justify-between gap-3"><h3 className="min-w-0 break-words text-sm font-semibold">{item.area}</h3><span className="shrink-0 text-xs text-muted-foreground">{item.people.length} {l("人", "talents")}</span></div>
                <div className="relative mx-auto mt-2 aspect-[2/1] w-full max-w-80">
                  <svg viewBox="0 0 320 160" className="absolute inset-0 h-full w-full" aria-hidden="true">
                    {top.map(([co], i) => <g key={co} className={tones[i]}><circle cx={centers[i]} cy="80" r="60" fill="currentColor" fillOpacity="0.12" /><circle cx={centers[i]} cy="80" r="60" fill="none" stroke="currentColor" strokeOpacity={company === co ? "0.9" : "0.4"} strokeWidth={company === co ? "2" : "1"} /></g>)}
                  </svg>
                  {top.map(([co, count], i) => <Button key={co} variant="ghost" onClick={() => setPick({ area: item.area, company: co })} aria-label={`${item.area} · ${co}: ${count}`} className={`absolute top-1/2 ${positions[i]} z-10 h-[55%] w-[24%] -translate-x-1/2 -translate-y-1/2 flex-col justify-center gap-1 rounded-full p-0 whitespace-normal hover:bg-background/60`}><span className="max-w-full break-words px-1 text-xs font-semibold leading-tight">{co}</span><span className={`text-sm font-semibold ${tones[i]}`}>{count}</span></Button>)}
                  {!top.length && <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">{item.people.length ? l("公司待补充", "Company pending") : l("暂无样本", "No samples")}</div>}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-2"><span className="text-xs text-muted-foreground">{item.companies.length > 1 ? l(`${item.companies.length} 家公司涉及该方向`, `${item.companies.length} companies share this area`) : l(`${item.companies.length} 家公司`, `${item.companies.length} companies`)}</span><Button variant="ghost" size="sm" onClick={() => setPick({ area: item.area, company })}>{l("查看人才", "View talents")}</Button></div>
                {bubbles.length > 3 && <div className="mt-1 flex flex-wrap gap-1">{bubbles.slice(3).map(([co, count]) => <Button key={co} variant="ghost" size="sm" className="h-auto min-h-7 max-w-full whitespace-normal text-xs text-muted-foreground" onClick={() => setPick({ area: item.area, company: co })}>{co} · {count}</Button>)}</div>}
              </article>;
            })}
            {!visible.length && <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">{l("当前筛选没有研究方向样本", "No research samples for this selection")}<Button variant="ghost" size="icon" aria-label={l("清除筛选", "Clear filters")} onClick={() => { setCompany(null); setTech(null); }}><X className="h-4 w-4" /></Button></div>}
          </div>}
        </div>
      </div>
      {canAnalyze && <TalentMapInsights key={JSON.stringify([lang, activeTech, company, insightSample])} area={activeTech} company={company} hasSample={insightSample.companies.length > 0} />}
      <div className="border-t border-border/60 pt-3">
        <Button variant="ghost" size="sm" aria-expanded={showMoves} onClick={() => setShowMoves(!showMoves)}><ChevronDown className={`mr-2 h-4 w-4 transition-transform ${showMoves ? "rotate-180" : ""}`} />{l("人才流动", "Talent moves")}</Button>
        {showMoves && <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{moves.length ? moves.map((mv) => <li key={mv.route} className="flex min-w-0 items-center gap-3"><span className="min-w-0 break-words">{mv.route}</span><span className="ml-auto text-xs text-muted-foreground">{mv.count}</span></li>) : <li className="text-xs text-muted-foreground">{l("暂无流动样本", "No movement samples")}</li>}</ul>}
      </div>
      <p className="text-xs text-muted-foreground">{l("交集仅表示简历样本涉及相同研究方向，不代表公司合作或实际投入。", "Overlaps indicate shared research areas in CV samples, not company collaboration or actual investment.")}</p>
      {person && <Dialog open onOpenChange={(o) => !o && setPerson(null)}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{person.name || l("待识别姓名", "Name pending")}</DialogTitle></DialogHeader>
        <p className="break-words text-sm text-muted-foreground">{[normalizeCompany(person.current_company), person.current_title || person.headline].filter(Boolean).join(" · ")}</p>
        <div className="space-y-4">
          <div><h4 className="mb-1 text-xs font-semibold text-muted-foreground">{l("技术方向", "Technical expertise")}</h4><p className="break-words text-sm">{[person.tech_area, ...(person.tech_areas_secondary ?? [])].filter(Boolean).join(" · ") || "—"}</p></div>
          {!!person.education?.length && <div><h4 className="mb-1 text-xs font-semibold text-muted-foreground">{l("教育背景", "Education")}</h4><p className="break-words text-sm">{person.education.join(" · ")}</p></div>}
          {!!person.previous_roles?.length && <div><h4 className="mb-1 text-xs font-semibold text-muted-foreground">{l("过往经历", "Previous experience")}</h4><p className="break-words text-sm">{person.previous_roles.join(" · ")}</p></div>}
          <div className="border-t border-border/60 pt-3"><h4 className="mb-2 text-sm font-semibold">{l("AI 分析", "AI analysis")}<span className="ml-2 text-brand">{person.ai_score ?? "—"}</span></h4><p className="break-words text-sm text-muted-foreground">{person.ai_summary || l("尚无分析结果", "Not analyzed yet")}</p></div>
          {!!person.ai_role_matches.length && <div><h4 className="mb-2 text-sm font-semibold">{l("适配开放岗位", "Matching open positions")}</h4><ul className="divide-y divide-border/60">{person.ai_role_matches.map((r) => <li key={r.role_id} className="flex items-start justify-between gap-3 py-2 text-sm"><span className="min-w-0 break-words">{r.role_title}</span><span className="shrink-0 font-semibold text-ok">{r.fit_score}</span></li>)}</ul></div>}
        </div>
      </DialogContent></Dialog>}
      {editAreas && <AreasDialog areas={areas} onClose={() => setEditAreas(false)} onSaved={onChanged} />}
    </div>
  );
}

function AreasDialog({ areas, onClose, onSaved }: { areas: string[]; onClose: () => void; onSaved: () => void }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const save = useServerFn(saveTechAreas);
  const [text, setText] = useState(areas.join("\n"));
  const [busy, setBusy] = useState(false);
  const list = text.split("\n").map((s) => s.trim()).filter(Boolean);
  const submit = async () => {
    setBusy(true);
    try { await save({ data: { areas: list } }); toast.success(l("方向大类已保存，重新分析后生效", "Tech areas saved; rerun analysis to apply")); onSaved(); onClose(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{l("编辑方向大类", "Edit tech areas")}</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">{l("每行一个，3–15 个。AI 只能从这些里选。改名后旧结果需重新分析。", "One per line, 3–15. AI picks only from these. Rerun analysis after renaming.")}</p>
        <Textarea rows={12} value={text} onChange={(e) => setText(e.target.value)} />
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => setText(DEFAULT_TECH_AREAS.join("\n"))}>{l("恢复默认", "Reset")}</Button>
          <Button disabled={busy || list.length < 3 || list.length > 15} onClick={submit}>{l("保存", "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

