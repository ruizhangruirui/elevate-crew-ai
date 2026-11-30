import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowRight, Cpu, Settings2, X } from "lucide-react";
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
  const [pick, setPick] = useState<{ co: string; area: string } | null>(null);
  const [editAreas, setEditAreas] = useState(false);
  const max = Math.max(1, ...m.companies.flatMap((c) => m.cols.map((a) => m.cell(c, a).length)));
  const areaTotals = m.cols.map((a) => m.companies.reduce((n, c) => n + m.cell(c, a).length, 0));
  const companies = m.companies.slice(0, MAX_COMPANIES);
  const selectedTech = landscape.find((item) => item.area === tech);
  const people = pick ? m.cell(pick.co, pick.area) : selectedTech?.people ?? [];
  const techSample = new Set(landscape.flatMap((item) => item.people.map((t) => t.id))).size;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border/60 pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Cpu className="h-5 w-5 text-brand" />{l("技术人才版图", "Technical talent landscape")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{l(`${catalog.length} 个技术方向 · ${techSample} 位已归类人才 · 主方向与次方向`, `${catalog.length} technical areas · ${techSample} classified talents · Primary & secondary expertise`)}</p>
        </div>
        {canEdit && <Button size="sm" variant="outline" onClick={() => setEditAreas(true)}><Settings2 className="mr-1 h-4 w-4" />{l("编辑技术方向", "Edit tech areas")}</Button>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {landscape.map((item) => (
          <Button key={item.area} variant="ghost" aria-pressed={tech === item.area} onClick={() => { setTech(tech === item.area ? null : item.area); setPick(null); }}
            className={`card-glass h-auto min-h-32 w-full flex-col items-stretch justify-between gap-3 whitespace-normal p-3 text-left ${tech === item.area ? "ring-2 ring-brand" : ""}`}>
            <span className="flex items-start justify-between gap-2"><span className="min-w-0 break-words text-sm font-semibold leading-snug">{item.area}</span><span className="shrink-0 text-xl font-semibold text-brand">{item.people.length}</span></span>
            <span className="text-xs font-normal text-muted-foreground">{item.companies.slice(0, 2).map(([company, n]) => `${company} · ${n}`).join(" / ") || (item.people.length ? l("公司待补充", "Company pending") : l("暂无样本", "No samples"))}</span>
          </Button>
        ))}
      </div>
      {selectedTech && (
        <div className="space-y-2 border-l-2 border-brand pl-3">
          <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{selectedTech.area} <span className="font-normal text-muted-foreground">· {selectedTech.people.length}</span></h3><Button variant="ghost" size="icon" aria-label={l("清除方向筛选", "Clear tech filter")} onClick={() => setTech(null)}><X className="h-4 w-4" /></Button></div>
          <div className="flex flex-wrap gap-2">{selectedTech.companies.map(([co, count]) => <span key={co} className="text-sm"><span className="font-medium">{co}</span><span className="ml-1 text-brand">{count}</span></span>)}</div>
        </div>
      )}
      <div className="card-glass flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
        <p className="text-muted-foreground">
          {l(`基于 ${m.placed} 份已分析简历（另有 ${m.unplaced} 人尚无公司或方向，需重新运行 AI 分析）。只代表我们手上的样本，不代表公司实际投入。`,
             `Based on ${m.placed} analyzed CVs (${m.unplaced} more lack a company or area — rerun AI analysis). Reflects our sample only, not the companies' actual investment.`)}
        </p>
      </div>

      <h3 className="text-sm font-semibold">{l("公司 × 主技术方向", "Company × primary tech area")}</h3>

      {companies.length === 0 ? (
        <div className="card-glass p-8 text-center text-sm text-muted-foreground">{l("还没有可放上地图的人才。请对有简历的人才运行 AI 分析。", "Nobody on the map yet. Run AI analysis on talents with a CV.")}</div>
      ) : (
        <div className="card-glass overflow-x-auto p-3">
          <table className="w-full border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 bg-background/80 p-1 text-left font-medium text-muted-foreground">{l("公司", "Company")}</th>
                {m.cols.map((a, i) => (
                  <th key={a} className="min-w-20 p-1 text-center align-bottom font-medium leading-tight">
                    {a === "Other" ? l("其他", "Other") : a}
                    <div className="font-normal text-muted-foreground">{areaTotals[i]}</div>
                  </th>
                ))}
                <th className="p-1 text-right font-medium text-muted-foreground">{l("合计", "Total")}</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((co) => (
                <tr key={co}>
                  <td className="sticky left-0 max-w-40 truncate bg-background/80 p-1 font-semibold" title={co}>{co}</td>
                  {m.cols.map((a) => {
                    const n = m.cell(co, a).length;
                    const active = pick?.co === co && pick.area === a;
                    return (
                      <td key={a} className="p-0">
                        <Button
                          variant="ghost"
                          disabled={!n}
                          onClick={() => { setPick(active ? null : { co, area: a }); setTech(null); }}
                          className={`h-9 w-full rounded-md p-0 text-sm font-semibold transition ${active ? "ring-2 ring-brand" : ""} ${!n ? "bg-muted/40 text-transparent" : n / max > 0.66 ? "bg-primary text-primary-foreground hover:bg-primary/90" : n / max > 0.33 ? "bg-brand/30 text-foreground hover:bg-brand/40" : "bg-brand/15 text-brand hover:bg-brand/25"}`}
                          aria-label={`${co} · ${a}: ${n}`}
                        >{n || "·"}</Button>
                      </td>
                    );
                  })}
                  <td className="p-1 text-right font-semibold">{m.totals.get(co)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {m.companies.length > MAX_COMPANIES && <p className="mt-2 text-xs text-muted-foreground">{l(`仅显示人数最多的 ${MAX_COMPANIES} 家公司（共 ${m.companies.length} 家）。`, `Showing the top ${MAX_COMPANIES} of ${m.companies.length} companies.`)}</p>}
        </div>
      )}

      {(pick || selectedTech) && (
        <div className="card-glass p-3">
          <h3 className="mb-2 text-sm font-semibold">{pick ? `${pick.co} · ${pick.area}` : selectedTech?.area} <span className="font-normal text-muted-foreground">({people.length})</span></h3>
          <ul className="divide-y divide-border/60">
            {people.map((t) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 py-2 text-sm">
                <div className="min-w-0">
                  <div className="break-words font-medium">{t.name || l("待识别姓名", "Name pending")} {t.current_title && <span className="font-normal text-muted-foreground">· {t.current_title}</span>}</div>
                  <div className="text-xs text-muted-foreground">{normalizeCompany(t.current_company) || l("公司待补充", "Company pending")} · {t.tech_area || "—"}</div>
                  {!!t.tech_areas_secondary?.length && <div className="truncate text-xs text-muted-foreground">{l("次方向：", "Also: ")}{t.tech_areas_secondary.join(", ")}</div>}
                  {!!t.ai_role_matches.length && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {t.ai_role_matches.slice(0, 3).map((r) => <span key={r.role_id} className="rounded-full bg-ok/15 px-2 py-0.5 text-xs text-ok">{r.role_title} · {r.fit_score}</span>)}
                    </div>
                  )}
                </div>
                <span className="shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-brand">{t.ai_score ?? "—"}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {moves.length > 0 && (
        <div className="card-glass p-3">
          <h3 className="mb-2 text-sm font-semibold">{l("人才流动（上一家 → 现在）", "Talent moves (previous → current)")}</h3>
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {moves.map((mv) => {
              const [from, to] = mv.route.split(" → ");
              return <li key={mv.route} className="flex items-center gap-2"><span className="truncate">{from}</span><ArrowRight className="h-3.5 w-3.5 shrink-0 text-brand" /><span className="truncate font-medium">{to}</span><span className="ml-auto text-xs text-muted-foreground">{mv.count}</span></li>;
            })}
          </ul>
        </div>
      )}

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

