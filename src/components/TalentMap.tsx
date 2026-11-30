import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Building2, ChevronDown, ChevronRight, Cpu, Settings2, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveTechAreas } from "@/lib/talent-pool.functions";
import { buildMatrix, buildTechLandscape, companyMoves, DEFAULT_TECH_AREAS, normalizeCompany } from "@/lib/talent-map";
import type { TalentRow } from "@/lib/talent-pool";

const MAX_COMPANIES = 20;

export function TalentMap({ talents, areas, canEdit, onChanged }: { talents: TalentRow[]; areas: string[]; canEdit: boolean; onChanged: () => void }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const m = useMemo(() => buildMatrix(talents, areas), [talents, areas]);
  const moves = useMemo(() => companyMoves(talents), [talents]);
  const catalog = areas.length ? areas : [...DEFAULT_TECH_AREAS];
  const landscape = useMemo(() => buildTechLandscape(talents, areas.length ? areas : [...DEFAULT_TECH_AREAS]), [talents, areas]);
  const [tech, setTech] = useState<string | null>(null);
  const [company, setCompany] = useState<string | null>(null);
  const [matrixPick, setMatrixPick] = useState<{ co: string; area: string } | null>(null);
  const [person, setPerson] = useState<TalentRow | null>(null);
  const [editAreas, setEditAreas] = useState(false);
  const [comparison, setComparison] = useState(false);
  const selectedTech = matrixPick ? { area: matrixPick.area, people: m.cell(matrixPick.co, matrixPick.area), companies: [[matrixPick.co, m.cell(matrixPick.co, matrixPick.area).length] as [string, number]] } : landscape.find((item) => item.area === tech);
  const people = (selectedTech?.people ?? []).filter((t) => !company || (normalizeCompany(t.current_company) || l("公司待补充", "Company pending")) === company);
  const techSample = new Set(landscape.flatMap((item) => item.people.map((t) => t.id))).size;
  const max = Math.max(1, ...m.companies.flatMap((c) => m.cols.map((a) => m.cell(c, a).length)));
  const pendingCompany = selectedTech?.people.filter((t) => !normalizeCompany(t.current_company)).length ?? 0;
  const selectTech = (area: string) => { setTech(area); setCompany(null); setMatrixPick(null); setComparison(false); };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Cpu className="h-5 w-5 text-brand" />{l("技术人才版图", "Technical talent landscape")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{l(`${catalog.length} 个技术方向 · ${techSample} 位已归类人才`, `${catalog.length} technical areas · ${techSample} classified talents`)}</p>
        </div>
        {canEdit && <Button size="sm" variant="ghost" onClick={() => setEditAreas(true)}><Settings2 className="mr-1 h-4 w-4" />{l("编辑技术方向", "Edit tech areas")}</Button>}
      </div>

      {!selectedTech ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {landscape.map((item) => (
            <Button key={item.area} variant="ghost" onClick={() => selectTech(item.area)} className="card-glass h-auto min-h-32 w-full flex-col items-stretch justify-between gap-4 whitespace-normal p-5 text-left">
              <span className="flex items-start justify-between gap-3"><span className="min-w-0 break-words text-base font-semibold leading-snug">{item.area}</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /></span>
              <span className="flex items-end gap-2"><span className="text-2xl font-semibold text-brand">{item.people.length}</span><span className="pb-0.5 text-xs font-normal text-muted-foreground">{l("位人才", "talents")}</span></span>
            </Button>
          ))}
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => { setTech(null); setCompany(null); setMatrixPick(null); }}><ArrowLeft className="mr-1 h-4 w-4" />{l("全部技术方向", "All technical areas")}</Button>
            <span className="text-muted-foreground">/</span>
            <h3 className="min-w-0 break-words text-base font-semibold">{selectedTech.area}</h3>
            <span className="text-sm text-muted-foreground">{selectedTech.people.length} {l("位人才", "talents")}</span>
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
            <aside className="space-y-1">
              <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Building2 className="h-4 w-4" />{l("当前公司", "Current company")}</h4>
              <Button variant={company === null ? "secondary" : "ghost"} className="h-auto min-h-9 w-full justify-between gap-2 whitespace-normal text-left" onClick={() => setCompany(null)}><span>{l("全部公司", "All companies")}</span><span>{selectedTech.people.length}</span></Button>
              {[...selectedTech.companies, ...(pendingCompany ? [[l("公司待补充", "Company pending"), pendingCompany] as [string, number]] : [])].map(([co, count]) => (
                <Button key={co} variant={company === co ? "secondary" : "ghost"} className="h-auto min-h-9 w-full justify-between gap-2 whitespace-normal text-left" onClick={() => setCompany(co)}><span className="min-w-0 break-words">{co}</span><span className="shrink-0 text-muted-foreground">{count}</span></Button>
              ))}
            </aside>
            <div className="min-w-0">
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4 text-brand" />{company || l("方向人才", "Talents in this area")}<span className="font-normal text-muted-foreground">· {people.length}</span></h4>
              <ul className="divide-y divide-border/60">
                {people.map((t) => (
                  <li key={t.id}>
                    <Button variant="ghost" className="h-auto min-h-16 w-full justify-between gap-3 whitespace-normal px-2 py-3 text-left" onClick={() => setPerson(t)}>
                      <span className="min-w-0"><span className="block break-words font-semibold">{t.name || l("待识别姓名", "Name pending")}</span><span className="mt-1 block break-words text-xs font-normal text-muted-foreground">{[normalizeCompany(t.current_company), t.current_title || t.headline].filter(Boolean).join(" · ") || l("职业信息待补充", "Career information pending")}</span></span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Button>
                  </li>
                ))}
              </ul>
              {!people.length && <p className="py-8 text-sm text-muted-foreground">{l("该方向暂无人才样本", "No talent samples in this area")}</p>}
            </div>
          </div>
        </section>
      )}

      <div className="border-t border-border/60 pt-3">
        <Button variant="ghost" size="sm" aria-expanded={comparison} onClick={() => setComparison(!comparison)}><ChevronDown className={`mr-2 h-4 w-4 transition-transform ${comparison ? "rotate-180" : ""}`} />{l("公司对比与人才流动", "Company comparison & talent moves")}</Button>
        {comparison && <div className="mt-4 space-y-5">
          <div>
            <h3 className="mb-3 text-sm font-semibold">{l("公司 × 主技术方向", "Company × primary tech area")}</h3>
            {!m.companies.length ? <p className="text-sm text-muted-foreground">{l("暂无已归类的公司样本", "No classified company samples yet")}</p> : <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-1 text-xs">
                <thead><tr><th className="sticky left-0 bg-background p-2 text-left">{l("公司", "Company")}</th>{m.cols.map((a) => <th key={a} className="min-w-24 p-2 font-medium">{a === "Other" ? l("其他", "Other") : a}</th>)}</tr></thead>
                <tbody>{m.companies.slice(0, MAX_COMPANIES).map((co) => <tr key={co}><td className="sticky left-0 max-w-40 truncate bg-background p-2 font-semibold" title={co}>{co}</td>{m.cols.map((a) => {
                  const n = m.cell(co, a).length;
                  return <td key={a}><Button variant="ghost" disabled={!n} onClick={() => { setMatrixPick({ co, area: a }); setCompany(co); setComparison(false); }} className={`h-9 w-full rounded-md p-0 font-semibold ${!n ? "bg-muted/40 text-muted-foreground" : n / max > 0.66 ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-brand/15 text-brand hover:bg-brand/25"}`} aria-label={`${co} · ${a}: ${n}`}>{n || "—"}</Button></td>;
                })}</tr>)}</tbody>
              </table>
              {m.companies.length > MAX_COMPANIES && <p className="mt-2 text-xs text-muted-foreground">{l(`显示前 ${MAX_COMPANIES} 家公司，共 ${m.companies.length} 家`, `Top ${MAX_COMPANIES} of ${m.companies.length} companies`)}</p>}
            </div>}
          </div>
          {!!moves.length && <div><h3 className="mb-2 text-sm font-semibold">{l("人才流动（上一家 → 现在）", "Talent moves (previous → current)")}</h3><ul className="grid gap-2 text-sm sm:grid-cols-2">{moves.map((mv) => <li key={mv.route} className="flex min-w-0 items-center gap-2"><span className="min-w-0 break-words">{mv.route}</span><ArrowRight className="h-3.5 w-3.5 shrink-0 text-brand" /><span className="ml-auto text-xs text-muted-foreground">{mv.count}</span></li>)}</ul></div>}
        </div>}
      </div>
      <p className="text-xs text-muted-foreground">{l("仅基于已有简历样本，不代表公司实际投入。", "Based on available CV samples only; not actual company investment.")}</p>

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

