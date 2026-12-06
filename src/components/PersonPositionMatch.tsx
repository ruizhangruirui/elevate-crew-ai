import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Sparkles, ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { db } from "@/lib/db-client";
import { analyzeRoleFit, type AiProvider } from "@/lib/ai.functions";
import { compareCapabilities } from "@/lib/person-position";
import type { Person, Role } from "@/lib/talent";
import { formatDateTime } from "@/lib/dates";
import { AiProviderSelect } from "./AiProviderSelect";
import { Button } from "./ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

export function PersonPositionMatch({ person, roles, selectedRoleId, onSelectRole, onOpenRole }: {
  person: Person;
  roles: Role[];
  selectedRoleId?: string | undefined;
  onSelectRole: (id: string) => void;
  onOpenRole?: ((id: string) => void) | undefined;
}) {
  const { lang } = useI18n();
  const { user } = useAuth();
  const text = (zh: string, en: string) => lang === "zh" ? zh : en;
  const visibleRoles = roles.filter((r) => !r.archived);
  const selected = visibleRoles.find((r) => r.id === (selectedRoleId || person.role_id));
  const rows = selected ? compareCapabilities(selected.skills ?? [], person.assessed_skills ?? []) : [];
  const qc = useQueryClient();
  const [provider, setProvider] = useState<AiProvider | undefined>();
  const runFit = useServerFn(analyzeRoleFit);
  const saved = useQuery({
    queryKey: ["person-position-fit", person.id, selected?.id],
    enabled: !!selected && user?.role !== "recruiter",
    queryFn: async () => {
      const { data, error } = await db.from("person_role_fit").select("*").eq("person_id", person.id).eq("role_id", selected!.id).maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const analysis = useMutation({
    mutationFn: async (roleId: string) => runFit({ data: { roleId, personId: person.id, lang, provider } }),
    onSuccess: (_result, roleId) => {
      qc.invalidateQueries({ queryKey: ["person-position-fit", person.id, roleId] });
      qc.invalidateQueries({ queryKey: ["role-fit", roleId] });
      toast.success(text("人岗匹配分析已保存", "Position match analysis saved"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const result = saved.data;
  return <div className="space-y-5 py-4">
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
      <div className="min-w-0 space-y-2">
        <label className="text-sm font-medium" htmlFor="person-match-position">{text("对比岗位", "Compare position")}</label>
        <Select value={selected?.id ?? ""} onValueChange={onSelectRole} disabled={analysis.isPending}>
          <SelectTrigger id="person-match-position" className="w-full"><SelectValue placeholder={text("选择岗位", "Select a position")} /></SelectTrigger>
          <SelectContent>{visibleRoles.map((r) => <SelectItem key={r.id} value={r.id}>{r.title}{r.id === person.role_id ? text(" · 当前岗位", " · Current position") : ""}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {selected && onOpenRole && <Button size="sm" variant="outline" onClick={() => onOpenRole(selected.id)}><ExternalLink className="mr-1.5 size-3.5" />{text("查看岗位", "View position")}</Button>}
    </div>
    {!selected ? <p className="text-sm text-muted-foreground">{text("选择岗位后，对照个人能力、经历与岗位要求。", "Choose a position to compare capabilities, experience and requirements.")}</p> : <>
      <section className="space-y-3">
        <h3 className="text-base font-semibold">{text("能力对照", "Capability comparison")}</h3>
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">{text("该岗位尚未填写能力要求。", "This position has no recorded capability requirements.")}</p> : <div className="space-y-2">
          {rows.map(({ requirement, personal, status }) => <div key={requirement.skill} className="rounded-xl border border-border/60 p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0"><p className="break-words text-sm font-semibold">{requirement.skill}</p>
                <p className="mt-1 text-sm text-muted-foreground">{text("要求", "Required")}: {requirement.level || "—"}{requirement.priority ? ` · ${text("优先级", "Priority")}: ${requirement.priority}` : ""}</p>
                <p className="mt-1 text-sm">{text("已评估等级", "Assessed level")}: {personal?.level || text("未评估", "Not assessed")}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs ${status === "met" ? "bg-ok/10 text-ok" : status === "development" ? "bg-warn/10 text-warn" : "bg-muted text-muted-foreground"}`}>{status === "met" ? text("已满足", "Meets level") : status === "development" ? text("待发展", "Development") : text("待确认", "Unknown")}</span>
            </div>
            {personal?.evidence && <p className="mt-2 whitespace-pre-line break-words border-t border-border/40 pt-2 text-sm text-foreground/85">{personal.evidence}</p>}
          </div>)}
        </div>}
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {[[text("预期成果 · 6 个月", "Expected Outcomes — 6 Months"), selected.expected_outcomes_6m], [text("预期成果 · 12 个月", "Expected Outcomes — 12 Months"), selected.expected_outcomes_12m], [text("评估维度", "Assessment Dimensions"), selected.assessment_dimensions], [text("个人相关经历", "Recorded experience"), person.prior_experience]].map(([title, items]) => <section key={String(title)} className="min-w-0 rounded-xl border border-border/60 p-3">
          <h4 className="text-sm font-semibold">{String(title)}</h4>
          {Array.isArray(items) && items.length ? <ul className="mt-2 space-y-2 text-sm text-foreground/85">{items.map((item, i) => <li key={i} className="whitespace-pre-line break-words">{item}</li>)}</ul> : <p className="mt-2 text-sm text-muted-foreground">{text("未记录", "Not recorded")}</p>}
        </section>)}
      </div>
      <section className="space-y-3 border-t border-border/60 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold">{text("AI 人岗匹配", "AI Position Match")}</h3>
          {user?.role !== "recruiter" && !person.archived && person.status === "onboard" && <div className="flex flex-wrap gap-2"><AiProviderSelect value={provider} onChange={setProvider} /><Button size="sm" className="gap-1.5" disabled={analysis.isPending} onClick={() => analysis.mutate(selected.id)}><Sparkles className="size-3.5" />{analysis.isPending ? text("正在分析…", "Analyzing…") : result ? text("重新分析", "Re-analyze") : text("分析匹配", "Analyze match")}</Button></div>}
        </div>
        {saved.isError ? <div className="flex items-center gap-3 text-sm text-muted-foreground"><span>{text("无法读取已保存的分析", "Unable to load saved analysis")}</span><Button variant="ghost" size="sm" onClick={() => saved.refetch()}>{text("重试", "Retry")}</Button></div> : saved.isLoading ? <p className="text-sm text-muted-foreground">{text("正在读取…", "Loading…")}</p> : result ? <div className="space-y-3">
          <div className="flex items-center gap-3"><span className="text-2xl font-semibold text-brand">{result.fit_score}<span className="text-sm font-normal text-muted-foreground"> / 100</span></span><span className="text-xs text-muted-foreground">{formatDateTime(result.updated_at ?? result.created_at)}</span></div>
          <p className="whitespace-pre-line text-sm">{result.summary}</p>
          <div className="grid gap-4 sm:grid-cols-2">{[[text("匹配优势", "Strengths"), result.strengths], [text("待发展 / 待确认", "Development / Unknowns"), result.gaps]].map(([title, items]) => <div key={String(title)}><h4 className="text-sm font-semibold">{String(title)}</h4><ul className="mt-2 space-y-1 text-sm text-foreground/85">{Array.isArray(items) && items.map((item, i) => <li key={i}>{item}</li>)}</ul></div>)}</div>
          {result.recommendation && <p className="whitespace-pre-line text-sm">{result.recommendation}</p>}
        </div> : <p className="text-sm text-muted-foreground">{text("尚无该人选与此岗位的分析结果。", "No saved analysis for this person and position.")}</p>}
        <p className="text-xs leading-relaxed text-muted-foreground">{text("基于已记录的能力、经历、成果与绩效；缺少证据表示待确认，不代表能力不足。资料更新后需重新分析，结果仅供辅助判断。", "Based on recorded capabilities, experience, achievements and performance. Missing evidence is unknown, not a deficit. Re-analyze after data changes; results are advisory.")}</p>
      </section>
    </>}
  </div>;
}
