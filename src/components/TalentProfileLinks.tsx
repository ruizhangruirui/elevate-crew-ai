import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { getTalentOriginalCv } from "@/lib/talent-pool.functions";
import { safeProfileUrl } from "@/lib/talent-links";
import type { TalentRow } from "@/lib/talent-pool";

export function TalentProfileLinks({ talent, onUpload }: { talent: TalentRow; onUpload?: () => void }) {
  const { lang } = useI18n();
  const l = (zh: string, en: string) => lang === "zh" ? zh : en;
  const getCv = useServerFn(getTalentOriginalCv);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  const prepare = async () => {
    setBusy(true);
    try {
      const result = await getCv({ data: { id: talent.id } });
      const bytes = Uint8Array.from(atob(result.base64), (c) => c.charCodeAt(0));
      setFile({ url: URL.createObjectURL(new Blob([bytes], { type: result.contentType })), name: result.filename });
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  const links = [
    { label: l("原始简历", "Original CV"), url: safeProfileUrl(talent.cv_url) },
    { label: l("个人网站", "Personal website"), url: safeProfileUrl(talent.personal_website_url) },
    { label: "Google Scholar", url: safeProfileUrl(talent.google_scholar_url) },
  ].filter((link) => link.url);
  const missingOriginal = talent.source === "Manual" && !talent.cv_file_name && !safeProfileUrl(talent.cv_url);
  if (!links.length && !talent.cv_file_name && !missingOriginal) return null;
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
    {missingOriginal && (onUpload
      ? <Button size="sm" variant="ghost" className="px-0 text-brand" onClick={onUpload}><FileText className="mr-1.5 h-4 w-4" />{l("补传原始简历", "Upload original CV")}</Button>
      : <span className="text-muted-foreground">{l("原始简历未保存", "Original CV not saved")}</span>)}
    {talent.cv_file_name && (file
      ? <a href={file.url} download={file.name} className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline"><FileText className="h-4 w-4" />{l("下载原始简历", "Download original CV")}</a>
      : <Button size="sm" variant="ghost" className="px-0 text-brand" disabled={busy} onClick={prepare}><FileText className="mr-1.5 h-4 w-4" />{busy ? l("加载中…", "Loading…") : l("原始简历", "Original CV")}</Button>)}
    {file && <a href={file.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline"><ExternalLink className="h-4 w-4" />{l("打开原始简历", "Open original CV")}</a>}
    {links.map((link) => <a key={link.label} href={link.url ?? undefined} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-brand hover:underline"><ExternalLink className="h-4 w-4 shrink-0" />{link.label}</a>)}
  </div>;
}