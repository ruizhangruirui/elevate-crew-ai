import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowRight, Settings2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveTechAreas } from "@/lib/talent-pool.functions";
import { buildMatrix, companyMoves, DEFAULT_TECH_AREAS } from "@/lib/talent-map";
import type { TalentRow } from "@/lib/talent-pool";

const MAX_COMPANIES = 20;

export function TalentMap({ talents, areas, canEdit, onChanged }: { talents: TalentRow[]; areas: string[]; canEdit: boolean; onChanged: () => void }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const m = useMemo(() => buildMatrix(talents, areas), [talents, areas]);
  const moves = useMemo(() => companyMoves(talents), [talents]);
  const [pick, setPick] = useState<{ co: string; area: string } | null>(null);
  const [editAreas, setEditAreas] = useState(false);
  const max = Math.max(1, ...m.companies.flatMap((c) => m.cols.map((a) => m.cell(c, a).length)));
  const areaTotals = m.cols.map((a) => m.companies.reduce((n, c) => n + m.cell(c, a).length, 0));
  const companies = m.companies.slice(0, MAX_COMPANIES);
  const people = pick ? m.cell(pick.co, pick.area) : [];

  return (
    <div className="space-y-3">
      <div className="card-glass flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
        <p className="text-muted-foreground">
          {l(`基于 ${m.placed} 份已分析简历（另有 ${m.unplaced} 人尚无公司或方向，需重新运行 AI 分析）。只代表我们手上的样本，不代表公司实际投入。`,
             `Based on ${m.placed} analyzed CVs (${m.unplaced} more lack a company or area — rerun AI analysis). Reflects our sample only, not the companies' actual investment.`)}
        </p>
        {canEdit && <Button size="sm" variant="outline" onClick={() => setEditAreas(true)}><Settings2 className="mr-1 h-4 w-4" />{l("编辑方向大类", "Edit tech areas")}</Button>}
      </div>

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
                        <button
                          type="button"
                          disabled={!n}
                          onClick={() => setPick(active ? null : { co, area: a })}
                          className={`h-9 w-full rounded-md text-sm font-semibold transition ${active ? "ring-2 ring-brand" : ""} ${n ? "text-white hover:opacity-80" : "bg-muted/40 text-transparent"}`}
                          style={n ? { backgroundColor: `color-mix(in oklab, var(--brand) ${25 + Math.round((n / max) * 75)}%, white)` } : undefined}
                          aria-label={`${co} · ${a}: ${n}`}
                        >{n || "·"}</button>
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

      {pick && (
        <div className="card-glass p-3">
          <h3 className="mb-2 text-sm font-semibold">{pick.co} · {pick.area} <span className="font-normal text-muted-foreground">({people.length})</span></h3>
          <ul className="divide-y divide-border/60">
            {people.map((t) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 py-2 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium">{t.name} {t.current_title && <span className="font-normal text-muted-foreground">· {t.current_title}</span>}</div>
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

