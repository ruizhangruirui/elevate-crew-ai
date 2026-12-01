import { useMemo, useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { TalentRow } from "@/lib/talent-pool";
import { buildMapReportDocx, mapReportSections } from "@/lib/talent-map-report";

function deliver(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function TalentMapReport({ landscape, companies, initialArea, initialCompany }: { landscape: { area: string; people: TalentRow[] }[]; companies: string[]; initialArea: string | null; initialCompany: string | null }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const [open, setOpen] = useState(false);
  const [areas, setAreas] = useState<string[]>([]);
  const [cos, setCos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<Blob | null>(null);
  const populated = landscape.filter((i) => i.people.length).map((i) => i.area);
  const sections = useMemo(() => mapReportSections(landscape, areas, cos, l("待识别姓名", "Name pending")), [landscape, areas, cos, lang]);
  const total = new Set(sections.flatMap((s) => s.companies.flatMap((c) => c.people.map((p) => `${c.company}|${p.name}`)))).size;
  const start = () => { setAreas(initialArea ? [initialArea] : []); setCos(initialCompany ? [initialCompany] : []); setFile(null); setOpen(true); };
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => { set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]); setFile(null); };
  const prepare = async () => {
    setBusy(true);
    try { setFile(await buildMapReportDocx(sections, lang, l("基于现有 CV 样本，不代表公司真实投入或合作关系。", "Based on the current CV sample; does not represent actual company investment or collaboration."))); }
    catch { toast.error(l("生成失败", "Could not generate the report")); }
    finally { setBusy(false); }
  };
  const List = ({ title, items, value, set }: { title: string; items: string[]; value: string[]; set: (v: string[]) => void }) => (
    <div className="min-w-0 space-y-2">
      <div className="flex items-center justify-between"><span className="text-sm font-medium">{title}</span><Button variant="ghost" size="sm" onClick={() => { set([]); setFile(null); }}>{l("全部", "All")}</Button></div>
      <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border p-2">{items.map((v) => <label key={v} className="flex items-center gap-2 text-sm"><Checkbox checked={value.includes(v)} onCheckedChange={() => toggle(value, set, v)} /><span className="min-w-0 break-words">{v}</span></label>)}</div>
    </div>
  );
  return <>
    <Button size="sm" variant="ghost" onClick={start}><FileDown className="mr-1 h-4 w-4" />{l("下载地图", "Download map")}</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{l("下载人才地图（Word）", "Download talent map (Word)")}</DialogTitle></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2"><List title={l("研究方向", "Research areas")} items={populated} value={areas} set={setAreas} /><List title={l("公司", "Companies")} items={companies} value={cos} set={setCos} /></div>
        <p className="text-sm text-muted-foreground">{sections.length} {l("个方向", "areas")} · {total} {l("位人才", "talents")}</p>
        <DialogFooter>{file
          ? <Button onClick={() => deliver(file, "talent-map.docx")}><FileDown className="mr-1 h-4 w-4" />{l("下载", "Download")}</Button>
          : <Button disabled={busy || !sections.length} onClick={prepare}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{l("生成文档", "Generate document")}</Button>}</DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
