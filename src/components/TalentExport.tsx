import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { TalentRow } from "@/lib/talent-pool";
import { buildTalentWorkbook, DEFAULT_EXPORT_FIELDS, deliverTalentWorkbook, TALENT_EXPORT_FIELDS, type TalentExportField } from "@/lib/talent-export";

export function TalentExport({ talents }: { talents: TalentRow[] }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => lang === "zh" ? zh : en;
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState<TalentExportField[]>(DEFAULT_EXPORT_FIELDS);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<Blob | null>(null);
  const prepare = async () => {
    setBusy(true);
    try { setFile(await buildTalentWorkbook(talents, fields, lang)); }
    catch (e) { toast.error(e instanceof Error ? e.message : l("生成失败", "Generation failed")); }
    finally { setBusy(false); }
  };
  return <>
    <Button variant="outline" size="sm" disabled={!talents.length} onClick={() => { setFile(null); setOpen(true); }}><Download className="mr-1 h-4 w-4" />{l("导出 Excel", "Export Excel")}{talents.length ? ` (${talents.length})` : ""}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>{l("导出人才名单", "Export selected talents")}</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">{l(`已选择 ${talents.length} 位人才`, `${talents.length} talents selected`)}</p>
      <div className="grid gap-3 sm:grid-cols-2">{TALENT_EXPORT_FIELDS.map((field) => <label key={field.key} className="flex items-center gap-2 text-sm"><Checkbox checked={fields.includes(field.key)} disabled={busy} onCheckedChange={(checked) => { setFields((prev) => checked === true ? [...prev, field.key] : prev.filter((key) => key !== field.key)); setFile(null); }} />{field[lang]}</label>)}</div>
      <DialogFooter className="gap-2 border-t border-border/60 pt-4">
        <Button variant="ghost" onClick={() => setOpen(false)}>{l("关闭", "Close")}</Button>
        {file ? <Button onClick={() => { void deliverTalentWorkbook(file).catch(() => toast.error(l("下载失败，请重试", "Download failed; try again"))); }}><Download className="mr-1 h-4 w-4" />{l("下载 Excel", "Download Excel")}</Button> : <Button disabled={busy || !fields.length || !talents.length} onClick={prepare}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{busy ? l("正在生成…", "Preparing…") : l("生成 Excel", "Prepare Excel")}</Button>}
      </DialogFooter>
    </DialogContent></Dialog>
  </>;
}