import { normalizeCompany } from "./talent-map";
import type { TalentRow } from "./talent-pool";

export type MapReportSection = { area: string; companies: { company: string; people: { name: string; title: string }[] }[] };

/** Area → company → people, limited to the chosen areas/companies (empty list = all). Archived and company-less talents are excluded. */
export function mapReportSections(landscape: { area: string; people: TalentRow[] }[], areas: string[], companies: string[], namePending: string): MapReportSection[] {
  return landscape.filter((item) => !areas.length || areas.includes(item.area)).map((item) => {
    const groups = new Map<string, { name: string; title: string }[]>();
    for (const t of item.people) {
      if (t.archived) continue;
      const co = normalizeCompany(t.current_company);
      if (!co || (companies.length && !companies.includes(co))) continue;
      groups.set(co, [...(groups.get(co) ?? []), { name: t.name || namePending, title: t.current_title || t.headline || "" }]);
    }
    return { area: item.area, companies: [...groups].map(([company, people]) => ({ company, people: people.sort((a, b) => a.name.localeCompare(b.name)) })).sort((a, b) => b.people.length - a.people.length || a.company.localeCompare(b.company)) };
  }).filter((s) => s.companies.length);
}

export async function buildMapReportDocx(sections: MapReportSection[], lang: "zh" | "en", disclaimer: string): Promise<Blob> {
  const { Document, Packer, Paragraph, HeadingLevel, TextRun } = await import("docx");
  const l = (zh: string, en: string) => (lang === "zh" ? zh : en);
  const children = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(l("人才地图", "Talent Map"))] }),
    new Paragraph({ children: [new TextRun({ text: new Date().toLocaleDateString(lang === "zh" ? "zh-CN" : "en-GB", { year: "numeric", month: "long", day: "numeric" }), color: "666666" })] }),
  ];
  for (const s of sections) {
    const total = s.companies.reduce((n, c) => n + c.people.length, 0);
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 320 }, children: [new TextRun(`${s.area} (${total})`)] }));
    for (const c of s.companies) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(`${c.company} (${c.people.length})`)] }));
      for (const p of c.people) children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: p.name, bold: true }), ...(p.title ? [new TextRun({ text: ` — ${p.title}`, color: "555555" })] : [])] }));
    }
  }
  children.push(new Paragraph({ spacing: { before: 400 }, children: [new TextRun({ text: disclaimer, size: 18, color: "777777", italics: true })] }));
  const doc = new Document({ styles: { default: { document: { run: { font: "Calibri", size: 22 } } } }, sections: [{ children }] });
  return Packer.toBlob(doc);
}
