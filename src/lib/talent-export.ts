import type { TalentRow } from "./talent-pool";

export const TALENT_EXPORT_FIELDS = [
  { key: "name", zh: "姓名", en: "Name" },
  { key: "company", zh: "当前公司", en: "Current company" },
  { key: "team", zh: "团队", en: "Team" },
  { key: "title", zh: "当前职位", en: "Position" },
  { key: "education", zh: "教育经历", en: "Education" },
  { key: "location", zh: "地点", en: "Location" },
  { key: "skills", zh: "关键技能／领域", en: "Key skills/domains" },
  { key: "linkedin", zh: "LinkedIn", en: "LinkedIn" },
  { key: "scholar", zh: "Google Scholar", en: "Google Scholar" },
  { key: "websites", zh: "其他网站", en: "Other websites" },
  { key: "openness", zh: "加入意愿", en: "Openness to joining" },
  { key: "area", zh: "主要研究方向", en: "Primary research area" },
  { key: "contacted", zh: "联系状态", en: "Contact status" },
  { key: "secondary", zh: "其他研究方向", en: "Secondary research areas" },
  { key: "previous", zh: "曾任公司", en: "Previous companies" },
  { key: "category", zh: "分类", en: "Category" },
] as const;
export type TalentExportField = (typeof TALENT_EXPORT_FIELDS)[number]["key"];
export const DEFAULT_EXPORT_FIELDS: TalentExportField[] = ["name", "company", "team", "title", "education", "location", "skills", "linkedin", "scholar", "websites", "openness"];

export function talentExportRows(talents: TalentRow[], fields: TalentExportField[], lang: "zh" | "en") {
  const columns = TALENT_EXPORT_FIELDS.filter((field) => fields.includes(field.key));
  return [columns.map((field) => field[lang]), ...talents.map((talent) => {
    const values: Record<TalentExportField, string> = {
      name: talent.name || "", title: talent.current_title || "",
      company: talent.current_company || "", area: talent.tech_area || "",
      // These facts are not currently collected. Never infer team from employer,
      // websites from names, or willingness to join from the contact flag.
      team: "", scholar: "", websites: "", openness: "",
      skills: [...new Set([talent.tech_area, ...(talent.tech_areas_secondary ?? [])].filter((area): area is string => Boolean(area)))].join("; "),
      contacted: talent.contracted ? (lang === "zh" ? "已联系" : "Contacted") : (lang === "zh" ? "未联系" : "Not contacted"),
      secondary: (talent.tech_areas_secondary ?? []).join("; "), education: (talent.education ?? []).join("; "),
      previous: (talent.previous_companies ?? []).join("; "), location: talent.location || "",
      linkedin: talent.linkedin_url || "", category: talent.category || "",
    };
    return columns.map((field) => values[field.key]);
  })];
}

export async function buildTalentWorkbook(talents: TalentRow[], fields: TalentExportField[], lang: "zh" | "en"): Promise<Blob> {
  if (!talents.length || !fields.length) throw new Error(lang === "zh" ? "请选择人才和导出字段" : "Select talents and export fields");
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.aoa_to_sheet(talentExportRows(talents, fields, lang));
  sheet["!cols"] = TALENT_EXPORT_FIELDS.filter((field) => fields.includes(field.key)).map((field) => ({ wch: ["area", "secondary", "education", "skills", "linkedin", "scholar", "websites"].includes(field.key) ? 42 : 26 }));
  if (sheet["!ref"]) sheet["!autofilter"] = { ref: sheet["!ref"] };
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, lang === "zh" ? "人才名单" : "Talents");
  // Explicit text cells, never formulas or automatic external links from user data.
  const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array", compression: true }) as ArrayBuffer;
  return new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

export async function deliverTalentWorkbook(blob: Blob) {
  const filename = "talent-selection.xlsx";
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (e) { if (e instanceof DOMException && e.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}