import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { PersonPicker } from "@/components/PersonPicker";
import { VisibleToPicker } from "@/components/VisibleToPicker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { UserPlus, UserMinus, Pencil, Sparkles, Loader2, Search, BriefcaseBusiness, ChevronDown, Plus, Trash2 } from "lucide-react";
import { db as supabase } from "@/lib/db-client";
import { coverageOf, type Person, type Role, type Skill } from "@/lib/talent";
import { CAPABILITY_LEVELS, PRIORITY_LEVELS, normalizeCapabilities, positionCriticalityOf } from "@/lib/role-profile";
import { analyzeRoleFit, generateRoleProfile, type AiProvider, type RoleProfileDraft } from "@/lib/ai.functions";
import { AiProviderSelect } from "@/components/AiProviderSelect";
import { savedHolderFits, selectFitPeople, type SavedRoleFit } from "@/lib/person-position";
import { useAuth } from "@/hooks/useAuth";
import { ConfirmAction } from "@/components/ConfirmAction";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="min-w-0 py-2">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1.5 break-words font-display text-base font-semibold leading-snug tracking-normal tabular-nums">{value}</p>
    </div>
  );
}

function TagList({ items, empty }: { items: string[]; empty?: string }) {
  const { t } = useI18n();
  empty = empty ?? t("sheet.pendingFill");
  if (!items.length) return <p className="text-xs text-muted-foreground">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((t) => (
        <span
          key={t}
          className="max-w-full break-words rounded-md border border-brand/15 bg-background/70 px-2 py-1 text-xs leading-snug text-foreground"
        >
          {t}
        </span>
      ))}
    </div>
  );
}

type ProfileSection = "overview" | "jd" | "capability" | "success" | "strategic";

function ProfileSectionTabs({ value, onChange }: { value: ProfileSection | null; onChange: (value: ProfileSection) => void }) {
  const { t } = useI18n();
  const sections: { id: ProfileSection; label: string }[] = [
    { id: "overview", label: t("sheet.role.overviewTab") },
    { id: "jd", label: "JD" },
    { id: "capability", label: t("sheet.role.capability") },
    { id: "success", label: t("sheet.role.successProfile") },
    { id: "strategic", label: t("sheet.role.strategicTab") },
  ];
  return (
    <div className="flex flex-wrap gap-x-2 gap-y-2 border-b border-border/60 pb-5" role="group" aria-label={t("sheet.role.profile")}>
      {sections.map((section) => {
        const selected = value === section.id;
        return (
          <button
            key={section.id}
            type="button"
            aria-expanded={selected}
            aria-controls={`role-profile-${section.id}`}
            onClick={() => onChange(section.id)}
            className={`inline-flex min-h-10 items-center justify-center rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              selected
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <span className="leading-snug">{section.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  const { t } = useI18n();
  if (!items.length) return <p className="text-sm text-muted-foreground">{t("sheet.pendingFill")}</p>;
  return (
    <ul className="space-y-2 text-sm leading-relaxed text-foreground">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand/60" aria-hidden="true" />
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Module({ title, actions, children }: { title?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="border-b border-border/60 pb-5 last:border-b-0">
      {(title || actions) && <div className="flex flex-wrap items-center justify-between gap-2">
        {title && <h3 className="font-display text-base font-semibold tracking-normal">{title}</h3>}
        {actions}
      </div>}
      <div className={title || actions ? "mt-3" : undefined}>{children}</div>
    </section>
  );
}

export function RoleDetailSheet(props: Parameters<typeof RoleDetailContent>[0]) {
  return <RoleDetailContent key={props.role?.id ?? "empty"} {...props} />;
}

function RoleDetailContent({
  role,
  people,
  directionTitle,
  open,
  onOpenChange,
  onDone,
}: {
  role: Role | null;
  people: Person[];
  directionTitle: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const { t, lang } = useI18n();
  const [editing, setEditing] = useState(false);
  const [profileSection, setProfileSection] = useState<ProfileSection | null>("overview");
  const [assignSeat, setAssignSeat] = useState<number | null>(null);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const savedFits = useQuery({
    queryKey: ["role-fit", role?.id],
    enabled: open && !!role && !!user && user.role !== "recruiter",
    queryFn: async (): Promise<SavedRoleFit[]> => {
      const { data, error } = await supabase.from("person_role_fit")
        .select("person_id,role_id,fit_score,summary,strengths,gaps,recommendation,beyond_jd_contributions")
        .eq("role_id", role!.id);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
  const fits = role ? savedHolderFits(savedFits.data ?? [], people, role.id) : [];
  const [profileDraft, setProfileDraft] = useState<RoleProfileDraft | null>(null);
  const [aiProvider, setAiProvider] = useState<AiProvider | undefined>(undefined);
  const runProfile = useServerFn(generateRoleProfile);
  const runFit = useServerFn(analyzeRoleFit);
  const navigate = useNavigate();
  const [sourcingOpen, setSourcingOpen] = useState(false);
  const [recruiter, setRecruiter] = useState<string | null>(null);
  const [supervisor, setSupervisor] = useState<string | null>(null);
  const [visibleTo, setVisibleTo] = useState<string[]>([]);
  const inRecruiting = !!role && !role.recruiting_archived;
  const pendingApproval = role?.approval_status === "pending";
  const openSourcing = () => {
    if (!role) return;
    if (inRecruiting) { void navigate({ to: "/recruiting", search: { role: role.id } }); return; }
    setRecruiter(role.recruiter_person_id ?? null);
    setSupervisor(role.supervisor_person_id ?? null);
    setVisibleTo(((role as unknown as { visible_to_person_ids?: string[] | null }).visible_to_person_ids) ?? []);
    setAssignSeat(null);
    setSourcingOpen((v) => !v);
  };
  const startSourcing = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("roles")
        .update({ recruiting_archived: false, recruiter_person_id: recruiter, supervisor_person_id: supervisor, visible_to_person_ids: visibleTo })
        .eq("id", role!.id);
      if (error) throw error;
      return role!.id;
    },
    onSuccess: (id) => {
      toast.success(t("rec.roleAdded"));
      setSourcingOpen(false);
      onDone();
      void navigate({ to: "/recruiting", search: { role: id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const aiProfile = useMutation({
    mutationFn: async () => {
      if (!role) throw new Error(t("sheet.role.noDescription"));
      return runProfile({ data: { roleId: role.id, lang, provider: aiProvider } });
    },
    onSuccess: (draft) => {
      setProfileDraft(draft);
      setEditing(true);
      toast.success(t("sheet.role.aiProfileGenerated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const aiFit = useMutation({
    mutationFn: () => {
      if (!role) throw new Error(t("sheet.role.noDescription"));
      return runFit({ data: { roleId: role.id, lang, provider: aiProvider } });
    },
    onSuccess: (rows) => {
      if (!role) return;
      queryClient.setQueryData(["role-fit", role.id], rows.map((row) => ({ ...row, role_id: role.id })));
      void queryClient.invalidateQueries({ queryKey: ["role-fit", role.id] });
      void queryClient.invalidateQueries({ queryKey: ["person-position-fit"] });
      toast.success(t("sheet.role.fitAnalysisDone").replace("{n}", String(rows.length)));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const owners = role ? selectFitPeople(people, role.id) : [];
  const unassigned = role ? people.filter((p) => p.role_id !== role.id && p.status === "onboard" && !p.archived) : [];
  const cov = role ? coverageOf(role, people) : null;

  const assign = useMutation({
    mutationFn: async (personId: string) => {
      const { error } = await supabase
        .from("people")
        .update({ role_id: role!.id, status: "onboard", ...(role!.job_title && !people.find((p) => p.id === personId)?.offer_title ? { offer_title: role!.job_title } : {}) })
        .eq("id", personId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(t("sheet.role.ownerAssigned"));
      setAssignSeat(null);
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const unassign = useMutation({
    mutationFn: async (personId: string) => {
      const { error } = await supabase.from("people").update({ role_id: null }).eq("id", personId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(t("sheet.role.ownerRemoved"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!role || !cov) return null;

  const risk = cov.state === "empty" ? "High" : cov.state === "partial" ? "Medium" : "Low";
  const coverageLabel =
    cov.state === "full" ? "Fully Covered" : cov.state === "partial" ? "Partially Covered" : "Not Covered";
  const seats = Array.from({ length: role.target_count }, (_, i) => owners[i] ?? null);

  return (
    <Sheet open={open} onOpenChange={(value) => {
      if (!value) { setProfileDraft(null); setEditing(false); setProfileSection("overview"); }
      onOpenChange(value);
    }}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <SheetHeader className="shrink-0 border-b border-border/60 px-5 py-6 pr-12 text-left sm:px-8 sm:py-8">
          <div className="flex items-center gap-4">
            <div className="hidden size-14 shrink-0 items-center justify-center rounded-xl bg-muted sm:flex">
              <BriefcaseBusiness className="size-7" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <SheetTitle className="break-words font-display text-xl leading-snug tracking-normal sm:text-2xl">{role.title}</SheetTitle>
              <SheetDescription className="mt-2 text-sm leading-relaxed sm:text-base">
                {[role.department || directionTitle, role.location].filter(Boolean).join(" · ")}
              </SheetDescription>
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium sm:text-sm ${role.position_status === "Inactive" ? "bg-muted text-muted-foreground" : "bg-ok/12 text-ok"}`}>
              {role.position_status || "Active"}
            </span>
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
          <Module
            title={t("sheet.role.profile")}
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <ConfirmAction
                  title={t("sheet.role.confirmRegenTitle")}
                  description={
                    <>
                      <p>{t("sheet.role.confirmRegenDesc1")}</p>
                      <p>{t("sheet.role.confirmRegenDesc2")}</p>
                    </>
                  }
                  confirmLabel={t("sheet.role.confirmRegenLabel")}
                  onConfirm={() => aiProfile.mutate()}
                >
                  <Button variant="outline" size="sm" className="h-7 gap-1.5 px-2 text-xs" disabled={aiProfile.isPending || editing || !role.description?.trim()}>
                    {aiProfile.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                    {t("sheet.role.aiGenerateProfile")}
                  </Button>
                </ConfirmAction>
                <AiProviderSelect value={aiProvider} onChange={setAiProvider} className="h-7 w-auto gap-1 px-2 text-xs" />
                <Button variant="outline" size="sm" className="h-7 gap-1.5 px-2 text-xs" onClick={() => { setProfileDraft(null); setEditing((v) => !v); }}>
                  <Pencil className="size-3.5" /> {editing ? t("sheet.cancel") : t("sheet.role.editProfile")}
                </Button>
              </div>
            }
          >
            {editing ? (
              <EditRoleForm
                key={role.id}
                role={role}
                initialDraft={profileDraft}
                section={profileSection ?? "overview"}
                onSectionChange={setProfileSection}
                onDone={() => {
                  setProfileDraft(null);
                  setEditing(false);
                  onDone();
                }}
              />
            ) : (
              <>
                <ProfileSectionTabs
                  value={profileSection}
                  onChange={setProfileSection}
                />

                {profileSection === "overview" && (
                  <section id="role-profile-overview" className="mt-6">
                    <h3 className="mb-4 font-display text-lg font-semibold">{t("sheet.role.positionOverview")}</h3>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:gap-x-12">
                      <Fact label={t("sheet.role.jobFamily")} value={role.job_family || "—"} />
                      <Fact label={t("sheet.role.seniority")} value={role.seniority || "—"} />
                      <Fact label={t("sheet.role.department")} value={role.department || "—"} />
                      <Fact label={t("loc.location")} value={role.location || "—"} />
                      <Fact label={t("sheet.role.positionType")} value={role.position_type || "—"} />
                      <Fact label={t("sheet.role.positionStatus")} value={role.position_status || "Active"} />
                      <Fact label={t("pp.f.offerTitle")} value={role.job_title || "—"} />
                      <Fact label={t("sheet.role.targetLevel")} value={`${role.level_min}–${role.level_max}`} />
                      <Fact label={t("sheet.role.targetCount")} value={role.target_count} />
                    </div>

                  </section>
                )}

                {profileSection === "jd" && (
                  <section id="role-profile-jd" className="mt-6">
                    <h3 className="mb-4 font-display text-lg font-semibold">{t("sheet.role.jdTitle")}</h3>
                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
                      {role.description || t("sheet.role.noDescription")}
                    </p>
                  </section>
                )}

                {profileSection === "capability" && (
                  <section id="role-profile-capability" className="card-glass mt-6 overflow-hidden">
                    <div className="grid grid-cols-[minmax(0,1fr)_92px_72px] gap-2 border-b border-border/60 bg-brand/5 px-4 py-3 text-xs font-semibold text-muted-foreground">
                      <span>{t("sheet.role.requiredCapabilities")}</span>
                      <span>{t("sheet.role.capabilityLevel")}</span>
                      <span>{t("sheet.role.priority")}</span>
                    </div>
                    {normalizeCapabilities(role.skills).length ? normalizeCapabilities(role.skills).map((capability, index) => (
                      <div key={`${capability.skill}-${index}`} className="grid grid-cols-[minmax(0,1fr)_92px_72px] items-center gap-2 border-b border-border/50 px-4 py-3 text-sm last:border-b-0">
                        <span className="min-w-0 break-words font-medium">{capability.skill}</span>
                        <span className="text-muted-foreground">{capability.level}</span>
                        <span className={capability.priority === "High" ? "font-medium text-danger" : "text-muted-foreground"}>{capability.priority || "—"}</span>
                      </div>
                    )) : <p className="p-4 text-sm text-muted-foreground">{t("sheet.pendingFill")}</p>}
                  </section>
                )}

                {profileSection === "success" && (
                  <section id="role-profile-success" className="mt-6 grid gap-6 sm:grid-cols-2">
                    <div>
                      <h4 className="mb-3 text-sm font-semibold">{t("sheet.role.outcomes6m")}</h4>
                      <BulletList items={role.expected_outcomes_6m ?? []} />
                    </div>
                    <div>
                      <h4 className="mb-3 text-sm font-semibold">{t("sheet.role.outcomes12m")}</h4>
                      <BulletList items={role.expected_outcomes_12m ?? []} />
                    </div>
                    <div>
                      <h4 className="mb-3 text-sm font-semibold">{t("sheet.role.assessmentDimensions")}</h4>
                      <BulletList items={role.assessment_dimensions ?? []} />
                    </div>
                  </section>
                )}

                {profileSection === "strategic" && (
                  <section id="role-profile-strategic" className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:gap-x-12">
                    <Fact label={t("sheet.role.positionCriticality")} value={positionCriticalityOf(role)} />
                    <Fact label={t("sheet.role.talentScarcity")} value={role.talent_scarcity || "—"} />
                    <Fact label={t("sheet.role.replacementDifficulty")} value={role.replacement_difficulty || "—"} />
                    <Fact label={t("sheet.role.timeToCompetence")} value={role.time_to_competence || "—"} />
                    <Fact label={t("sheet.role.successionRequired")} value={role.succession_required == null ? "—" : role.succession_required ? t("sheet.role.yes") : t("sheet.role.no")} />
                  </section>
                )}
              </>
            )}
          </Module>

          <details className="group/coverage border-b border-border/60 pb-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold">
              {t("sheet.role.currentCoverageTitle")}
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/coverage:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mt-4 space-y-5">
          <Module
            actions={
              <span
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  cov.state === "full"
                    ? "bg-ok/12 text-ok"
                    : cov.state === "partial"
                      ? "bg-warn/12 text-warn"
                      : "bg-danger/12 text-danger"
                }`}
              >
                {coverageLabel}
              </span>
            }
          >
            <div className="space-y-2">
              {seats.map((owner, i) => (
                <div
                  key={i}
                  className="card-glass p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                        owner ? "bg-ok/12 text-ok" : "bg-danger/12 text-danger"
                      }`}
                    >
                      {owner ? "Filled" : "Vacant"}
                    </span>
                  </div>
                  {owner ? (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-muted-foreground">
                        {owner.name} · Level {owner.level ?? "-"}
                      </p>
                      <ConfirmAction
                        title={t("sheet.role.confirmRemoveOwnerTitle").replace("{name}", owner.name)}
                        description={
                          <>
                            <p>{t("sheet.role.confirmRemoveOwnerDesc1")}</p>
                            <p>{t("sheet.role.confirmRemoveOwnerDesc2")}</p>
                          </>
                        }
                        confirmLabel={t("sheet.role.confirmRemoveLabel")}
                        onConfirm={() => unassign.mutate(owner.id)}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-1.5 text-muted-foreground hover:text-danger"
                        >
                          <UserMinus className="size-3.5" /> {t("sheet.role.removeOwner")}
                        </Button>
                      </ConfirmAction>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="outline" size="sm" className="h-9 min-w-0 gap-1.5 px-2 whitespace-normal" onClick={() => setAssignSeat(assignSeat === i ? null : i)} aria-expanded={assignSeat === i}>
                          <UserPlus className="size-3.5" /> {t("sheet.role.assignOwner")}
                        </Button>
                        <Button variant="outline" size="sm" className="h-9 min-w-0 gap-1.5 px-2 whitespace-normal" onClick={openSourcing} disabled={pendingApproval} aria-expanded={sourcingOpen}>
                          <Search className="size-3.5" /> {t("sheet.role.sourcing")}
                        </Button>
                      </div>
                      {sourcingOpen && !inRecruiting && i === seats.findIndex((s) => !s) && (
                        <div className="space-y-3 rounded-md border border-border/60 p-3">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <PersonPicker label={t("idx.roleRecruiter")} value={recruiter} onChange={setRecruiter} clearLabel={t("ui.clear")} scope="hr" />
                            <PersonPicker label={t("idx.roleSupervisor")} value={supervisor} onChange={setSupervisor} clearLabel={t("ui.clear")} />
                          </div>
                          <VisibleToPicker value={visibleTo} onChange={setVisibleTo} orgNodeId={role.org_node_id ?? null} />
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => setSourcingOpen(false)}>{t("ui.cancel")}</Button>
                            <Button size="sm" disabled={!recruiter || !supervisor || startSourcing.isPending} onClick={() => startSourcing.mutate()}>{t("idx.nextSourcing")}</Button>
                          </div>
                        </div>
                      )}
                      {assignSeat === i && <div className="flex gap-2">
                      <Select onValueChange={(v) => assign.mutate(v)}>
                        <SelectTrigger className="min-w-0 flex-1" disabled={assign.isPending}>
                          <SelectValue placeholder={t("sheet.role.selectPerson")} />
                        </SelectTrigger>
                        <SelectContent>
                          {unassigned.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name} · Level {p.level ?? "-"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="sm" onClick={() => setAssignSeat(null)}>
                        {t("sheet.cancel")}
                      </Button>
                      </div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Module>

          {cov.state === "full" && <div className="flex justify-end">
            <Link to="/recruiting" search={{ role: role.id }} className="inline-flex items-center gap-1.5 rounded-md border border-brand/40 bg-brand/5 px-3 py-1.5 text-xs font-medium text-brand hover:bg-brand/10">
              {t("rec.recruitingLink")} →
            </Link>
          </div>}
          {cov.state !== "empty" && <Module title={t("sheet.role.gapRiskKpaAction")}>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Fact
                label="Gap"
                value={cov.gap ? t("sheet.role.gapCount").replace("{n}", String(cov.gap)) : t("sheet.role.noCriticalGap")}
              />
              <Fact label="Risk" value={risk} />
              <Fact label="KPA" value={role.kpa || t("sheet.pendingFill")} />
              <Fact
                label="Action"
                value={role.recommended_action.length ? role.recommended_action.join(" / ") : t("sheet.pendingFill")}
              />
            </div>
          </Module>}

            </div>
          </details>

          <details className="group/assessment pb-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold">
              {t("sheet.role.aiAssist")}
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/assessment:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mt-4">
          <Module>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-l-2 border-brand/40 bg-brand/5 px-3 py-2.5">
              <p className="text-xs text-muted-foreground">
                {lang === "zh" ? `只匹配该岗位的 ${owners.length} 位在职承担者。` : `Match only this position's ${owners.length} active holders.`}
              </p>
              <div className="flex items-center gap-2">
                <AiProviderSelect value={aiProvider} onChange={setAiProvider} />
                <Button size="sm" className="gap-1.5" disabled={aiFit.isPending || editing || owners.length === 0} onClick={() => aiFit.mutate()}>
                  {aiFit.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                  {aiFit.isPending ? t("sheet.role.analyzing") : t("sheet.role.aiFitAnalysis")}
                </Button>
              </div>
            </div>

            {savedFits.isLoading && <p className="mb-3 text-sm text-muted-foreground">{lang === "zh" ? "正在读取已保存的分析…" : "Loading saved analysis…"}</p>}
            {savedFits.isError && <div className="mb-3 flex items-center gap-3 text-sm text-danger" role="alert">
              <span>{lang === "zh" ? "无法读取已保存的分析，请重试。" : "Unable to load saved analysis. Please retry."}</span>
              <Button variant="outline" size="sm" onClick={() => void savedFits.refetch()}>{lang === "zh" ? "重试" : "Retry"}</Button>
            </div>}
            {fits.length > 0 && (
              <div className="mb-4 space-y-3">
                {fits.map((f) => (
                  <div key={f.person_id} className="card-glass p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-sm">{f.person_name}</strong>
                      <span
                        className={`rounded-md px-2 py-1 text-[11px] font-medium tabular-nums ${
                          f.fit_score >= 75
                            ? "bg-ok/12 text-ok"
                            : f.fit_score >= 50
                              ? "bg-warn/12 text-warn"
                              : "bg-danger/12 text-danger"
                        }`}
                      >
                        {t("sheet.role.fitScore").replace("{n}", String(f.fit_score))}
                      </span>
                    </div>
                    <Progress value={f.fit_score} className="mt-3 h-1.5" />
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{f.summary}</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.12em] text-ok">{t("sheet.role.strengths")}</p>
                        <div className="mt-1.5">
                          <TagList items={f.strengths} empty="—" />
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.12em] text-danger">{t("sheet.role.gaps")}</p>
                        <div className="mt-1.5">
                          <TagList items={f.gaps} empty="—" />
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                      {t("sheet.role.developmentSuggestion").replace("{text}", f.recommendation)}
                    </p>
                    {!!f.beyond_jd_contributions?.length && <section className="mt-4 border-t border-border/60 pt-3">
                      <h4 className="text-sm font-semibold">{lang === "zh" ? "超出 JD 的贡献" : "Beyond-JD Contributions"}</h4>
                      <ul className="mt-3 space-y-3">
                        {f.beyond_jd_contributions.map((item, index) => <li key={index} className="min-w-0 border-l-2 border-brand/30 pl-3">
                          <p className="break-words text-sm font-medium">{item.contribution}</p>
                          <p className="mt-1 break-words text-sm leading-relaxed text-foreground/80">{item.value}</p>
                          <details className="mt-2 text-xs text-muted-foreground">
                            <summary className="cursor-pointer">{lang === "zh" ? "查看依据" : "View evidence"}</summary>
                            <p className="mt-2">{{ capability: lang === "zh" ? "能力证据" : "Capability evidence", performance: lang === "zh" ? "绩效记录" : "Performance record", achievement: lang === "zh" ? "个人成果" : "Personal achievement", team_achievement: lang === "zh" ? "团队成果 · 参与记录" : "Team achievement · recorded participation" }[item.source]}{item.date ? ` · ${item.date}` : ""}</p>
                            <blockquote className="mt-1 whitespace-pre-line break-words leading-relaxed">{item.evidence_quote}</blockquote>
                          </details>
                        </li>)}
                      </ul>
                      <p className="mt-3 text-xs text-muted-foreground">{lang === "zh" ? "额外贡献单独体现，不计入岗位匹配分数。" : "Additional contribution is recognized separately, not added to the role-fit score."}</p>
                    </section>}
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  title: t("sheet.role.currentJudgment"),
                  s: fits.length ? t("sheet.role.fitAnalysisDone").replace("{n}", String(fits.length)) : t("sheet.role.notAnalyzed"),
                  d: fits.find((fit) => owners.some((owner) => owner.id === fit.person_id))?.summary ?? fits[0]?.summary ?? "—",
                },
                {
                  title: t("sheet.role.coreEvidence"),
                  s: t("sheet.role.seatsCovered").replace("{filled}", String(cov.filled)).replace("{target}", String(role.target_count)),
                  d: owners.length
                    ? t("sheet.role.onboardList").replace("{names}", owners.map((o) => o.name).join("、"))
                    : t("sheet.role.noOwnerRecord"),
                },
                {
                  title: t("sheet.role.recommendedAction"),
                  s: fits[0]?.person_name ?? "—",
                  d: fits[0]?.recommendation ?? "—",
                },
              ].map((c) => (
                <article key={c.title} className="card-glass p-3">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{c.title}</p>
                  <p className="mt-1 font-display text-sm font-semibold">{c.s}</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{c.d}</p>
                </article>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">{t("sheet.role.aiFootnote")}</p>
          </Module>
            </div>
          </details>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const toLines = (items: string[]) => items.join("\n");
const fromLines = (v: string) =>
  v
    .split(/[\n,、]/)
    .map((s) => s.trim())
    .filter(Boolean);

function EditRoleForm({ role, initialDraft, section, onSectionChange, onDone }: { role: Role; initialDraft: RoleProfileDraft | null; section: ProfileSection; onSectionChange: (section: ProfileSection) => void; onDone: () => void }) {
  const { t, lang } = useI18n();
  const runProfile = useServerFn(generateRoleProfile);
  const [aiProvider, setAiProvider] = useState<AiProvider | undefined>(undefined);
  const [form, setForm] = useState({
    title: role.title,
    job_title: role.job_title ?? "",
    description: role.description ?? "",
    level_min: String(role.level_min),
    level_max: String(role.level_max),
    target_count: String(role.target_count),
    criticality: role.criticality,
    job_family: role.job_family ?? "",
    seniority: role.seniority ?? "",
    department: role.department ?? "",
    position_type: role.position_type ?? "",
    position_status: role.position_status ?? "Active",
    position_criticality: positionCriticalityOf(role),
    talent_scarcity: role.talent_scarcity ?? "",
    replacement_difficulty: role.replacement_difficulty ?? "",
    time_to_competence: role.time_to_competence ?? "",
    succession_required: role.succession_required == null ? "" : role.succession_required ? "yes" : "no",
    capabilities: normalizeCapabilities(initialDraft?.skills ?? role.skills),
    expected_outcomes_6m: toLines(initialDraft?.expected_outcomes_6m ?? role.expected_outcomes_6m ?? []),
    expected_outcomes_12m: toLines(initialDraft?.expected_outcomes_12m ?? role.expected_outcomes_12m ?? []),
    assessment_dimensions: toLines(initialDraft?.assessment_dimensions ?? role.assessment_dimensions ?? []),
    domains: toLines(initialDraft?.domains ?? role.domains),
    knowledge: toLines(initialDraft?.knowledge ?? role.knowledge),
    leadership: toLines(initialDraft?.leadership ?? role.leadership),
    experience: toLines(initialDraft?.experience ?? role.experience),
    kpa: initialDraft?.kpa ?? role.kpa ?? "",
    recommended_action: toLines(initialDraft?.recommended_action ?? role.recommended_action),
  });

  const generate = useMutation({
    mutationFn: () => runProfile({ data: {
      roleId: role.id, lang, provider: aiProvider,
      draft: { title: form.title, description: form.description, level_min: Number(form.level_min), level_max: Number(form.level_max) },
    } }),
    onSuccess: (draft) => {
      setForm((current) => ({ ...current,
        domains: toLines(draft.domains), knowledge: toLines(draft.knowledge),
        leadership: toLines(draft.leadership), experience: toLines(draft.experience),
        capabilities: normalizeCapabilities(draft.skills),
        expected_outcomes_6m: toLines(draft.expected_outcomes_6m),
        expected_outcomes_12m: toLines(draft.expected_outcomes_12m),
        assessment_dimensions: toLines(draft.assessment_dimensions),
        kpa: draft.kpa, recommended_action: toLines(draft.recommended_action),
      }));
      onSectionChange("capability");
      toast.success(t("sheet.role.aiProfileGenerated"));
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const save = useMutation({
    mutationFn: async () => {
      const capabilities = normalizeCapabilities(form.capabilities);
      const { error } = await supabase
        .from("roles")
        .update({
          title: form.title,
          job_title: form.job_title.trim() || null,
          description: form.description,
          level_min: Number(form.level_min),
          level_max: Number(form.level_max),
          target_count: Number(form.target_count),
          criticality: form.criticality,
          job_family: form.job_family.trim() || null,
          seniority: form.seniority.trim() || null,
          department: form.department.trim() || null,
          position_type: form.position_type.trim() || null,
          position_status: form.position_status,
          position_criticality: form.position_criticality || null,
          talent_scarcity: form.talent_scarcity || null,
          replacement_difficulty: form.replacement_difficulty || null,
          time_to_competence: form.time_to_competence.trim() || null,
          succession_required: form.succession_required ? form.succession_required === "yes" : null,
          expected_outcomes_6m: fromLines(form.expected_outcomes_6m),
          expected_outcomes_12m: fromLines(form.expected_outcomes_12m),
          assessment_dimensions: fromLines(form.assessment_dimensions),
          domains: fromLines(form.domains),
          knowledge: fromLines(form.knowledge),
          leadership: fromLines(form.leadership),
          experience: fromLines(form.experience),
          skills: capabilities as unknown as never,
          kpa: form.kpa || null,
          recommended_action: fromLines(form.recommended_action),
        })
        .eq("id", role.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(t("sheet.role.profileUpdated"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateCapability = (index: number, patch: Partial<Skill>) => {
    setForm((current) => ({
      ...current,
      capabilities: current.capabilities.map((capability, i) => i === index ? { ...capability, ...patch } : capability),
    }));
  };

  const prioritySelect = (value: string, onChange: (value: string) => void, label: string, allowEmpty = true) => (
    <Select value={value || "unset"} onValueChange={(next) => onChange(next === "unset" ? "" : next)}>
      <SelectTrigger aria-label={label}><SelectValue placeholder={t("sheet.role.notSet")} /></SelectTrigger>
      <SelectContent>
        {allowEmpty && <SelectItem value="unset">{t("sheet.role.notSet")}</SelectItem>}
        {PRIORITY_LEVELS.map((level) => <SelectItem key={level} value={level}>{level}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  return (
    <div className="space-y-4">
      <fieldset disabled={generate.isPending || save.isPending} className="space-y-4">
        <ProfileSectionTabs value={section} onChange={onSectionChange} />

        {section === "overview" && (
          <div id="role-profile-overview" className="card-glass space-y-4 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("sheet.role.editRoleName")}</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("pp.f.offerTitle")}</Label>
                <Input value={form.job_title} placeholder={t("pp.f.offerTitlePh")} onChange={(e) => setForm({ ...form, job_title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("sheet.role.jobFamily")}</Label>
                <Input value={form.job_family} onChange={(e) => setForm({ ...form, job_family: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("sheet.role.seniority")}</Label>
                <Input value={form.seniority} placeholder="Senior" onChange={(e) => setForm({ ...form, seniority: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("sheet.role.department")}</Label>
                <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("sheet.role.positionType")}</Label>
                <Input value={form.position_type} placeholder="Individual Contributor" onChange={(e) => setForm({ ...form, position_type: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("sheet.role.positionStatus")}</Label>
                <Select value={form.position_status} onValueChange={(value) => setForm({ ...form, position_status: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>{t("sheet.role.editMinLevel")}</Label>
                <Input type="number" value={form.level_min} onChange={(e) => setForm({ ...form, level_min: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("sheet.role.editMaxLevel")}</Label>
                <Input type="number" value={form.level_max} onChange={(e) => setForm({ ...form, level_max: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t("sheet.role.editTargetCount")}</Label>
                <Input type="number" value={form.target_count} onChange={(e) => setForm({ ...form, target_count: e.target.value })} />
              </div>
            </div>
          </div>
        )}

        {section === "jd" && (
          <div id="role-profile-jd" className="card-glass p-4">
            <div className="space-y-2">
              <Label htmlFor="role-jd-description">{t("sheet.role.jdTitle")}</Label>
              <Textarea id="role-jd-description" rows={10} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <div className="flex flex-wrap items-center gap-2">
                <ConfirmAction title={t("sheet.role.confirmRegenTitle")} description={t("sheet.role.confirmRegenDesc1")} confirmLabel={t("sheet.role.aiGenerateProfile")} onConfirm={() => generate.mutate()}>
                  <Button variant="outline" size="sm" disabled={!form.description.trim() || !form.title.trim() || generate.isPending} className="gap-1.5">
                    {generate.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                    {generate.isPending ? t("sheet.role.analyzing") : t("sheet.role.generateFromDescription")}
                  </Button>
                </ConfirmAction>
                <AiProviderSelect value={aiProvider} onChange={setAiProvider} />
              </div>
            </div>
          </div>
        )}

        {section === "capability" && (
          <div id="role-profile-capability" className="card-glass space-y-3 p-4">
            <div className="hidden grid-cols-[minmax(0,1fr)_120px_105px_36px] gap-2 text-xs font-semibold text-muted-foreground sm:grid">
              <span>{t("sheet.role.requiredCapabilities")}</span>
              <span>{t("sheet.role.capabilityLevel")}</span>
              <span>{t("sheet.role.priority")}</span>
              <span />
            </div>
            {form.capabilities.map((capability, index) => (
              <div key={index} className="grid grid-cols-2 items-center gap-2 border-b border-border/60 pb-3 last:border-b-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_120px_105px_36px]">
                <Input
                  aria-label={t("sheet.role.requiredCapabilities")}
                  className="col-span-2 sm:col-span-1"
                  placeholder={t("sheet.role.capabilityName")}
                  value={capability.skill}
                  onChange={(e) => updateCapability(index, { skill: e.target.value })}
                />
                <Select value={capability.level} onValueChange={(value) => updateCapability(index, { level: value })}>
                  <SelectTrigger aria-label={t("sheet.role.capabilityLevel")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CAPABILITY_LEVELS.map((level) => <SelectItem key={level} value={level}>{level}</SelectItem>)}
                  </SelectContent>
                </Select>
                {prioritySelect(capability.priority ?? "", (value) => updateCapability(index, { priority: value || null }), t("sheet.role.priority"))}
                <Button type="button" variant="ghost" size="icon" aria-label={t("sheet.role.removeCapability")} onClick={() => setForm((current) => ({ ...current, capabilities: current.capabilities.filter((_, i) => i !== index) }))}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setForm((current) => ({ ...current, capabilities: [...current.capabilities, { skill: "", level: "Advanced", priority: null }] }))}>
              <Plus className="size-4" /> {t("sheet.role.addCapability")}
            </Button>
          </div>
        )}

        {section === "success" && (
          <div id="role-profile-success" className="card-glass grid gap-4 p-4 sm:grid-cols-3">
            {([
              ["expected_outcomes_6m", t("sheet.role.outcomes6m")],
              ["expected_outcomes_12m", t("sheet.role.outcomes12m")],
              ["assessment_dimensions", t("sheet.role.assessmentDimensions")],
            ] as const).map(([key, label]) => (
              <div key={key} className="space-y-2">
                <Label>{label}</Label>
                <Textarea aria-label={label} rows={6} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              </div>
            ))}
          </div>
        )}

        {section === "strategic" && (
          <div id="role-profile-strategic" className="card-glass grid gap-4 p-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t("sheet.role.positionCriticality")}</Label>
              {prioritySelect(form.position_criticality, (value) => setForm({ ...form, position_criticality: value }), t("sheet.role.positionCriticality"))}
            </div>
            <div className="space-y-2">
              <Label>{t("sheet.role.talentScarcity")}</Label>
              {prioritySelect(form.talent_scarcity, (value) => setForm({ ...form, talent_scarcity: value }), t("sheet.role.talentScarcity"))}
            </div>
            <div className="space-y-2">
              <Label>{t("sheet.role.replacementDifficulty")}</Label>
              {prioritySelect(form.replacement_difficulty, (value) => setForm({ ...form, replacement_difficulty: value }), t("sheet.role.replacementDifficulty"))}
            </div>
            <div className="space-y-2">
              <Label>{t("sheet.role.timeToCompetence")}</Label>
              <Input aria-label={t("sheet.role.timeToCompetence")} value={form.time_to_competence} placeholder="12 months" onChange={(e) => setForm({ ...form, time_to_competence: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>{t("sheet.role.successionRequired")}</Label>
              <Select value={form.succession_required || "unset"} onValueChange={(value) => setForm({ ...form, succession_required: value === "unset" ? "" : value })}>
                <SelectTrigger aria-label={t("sheet.role.successionRequired")}><SelectValue placeholder={t("sheet.role.notSet")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unset">{t("sheet.role.notSet")}</SelectItem>
                  <SelectItem value="yes">{t("sheet.role.yes")}</SelectItem>
                  <SelectItem value="no">{t("sheet.role.no")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("sheet.role.editCriticality")}</Label>
              <Select value={form.criticality} onValueChange={(value) => setForm({ ...form, criticality: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="strategic_critical">Strategic Critical</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="important">Important</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {section === "capability" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>KPA</Label>
              <Input value={form.kpa} onChange={(e) => setForm({ ...form, kpa: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>{t("sheet.role.recommendedAction")}</Label>
              <Textarea rows={2} value={form.recommended_action} onChange={(e) => setForm({ ...form, recommended_action: e.target.value })} />
            </div>
          </div>
        )}

        <Button onClick={() => save.mutate()} disabled={!form.title.trim() || save.isPending}>
          {save.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
          {t("sheet.save")}
        </Button>
      </fieldset>
    </div>
  );
}