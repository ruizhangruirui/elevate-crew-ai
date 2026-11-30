import { it } from "node:test";
import { strictEqual, deepStrictEqual } from "node:assert/strict";
import * as XLSX from "xlsx";
import type { TalentRow } from "./talent-pool";
import { buildTalentWorkbook, talentExportRows, DEFAULT_EXPORT_FIELDS } from "./talent-export";

const talent: TalentRow = {
  id: "1", name: "示例人才", current_title: "Research Engineer", current_company: "NVIDIA", tech_area: "AI Inference",
  contracted: true, headline: null, email: null, phone: null, location: null, linkedin_url: null, cv_url: null,
  notes: null, category: null, tags: [], source: "Manual", teamtailor_candidate_id: null, teamtailor_applied_jobs: [],
  previous_companies: [], ai_score: null, ai_summary: null, ai_directions: [], ai_breakdown: {}, ai_role_matches: [],
  ai_analyzed_at: null, archived: false, created_at: "2026-11-30", has_cv_text: false,
};
it("exports the five requested fields and contact state in Chinese", () => {
  deepStrictEqual(talentExportRows([talent], DEFAULT_EXPORT_FIELDS, "zh"), [
    ["姓名", "当前职位", "当前公司", "主要研究方向", "联系状态"],
    ["示例人才", "Research Engineer", "NVIDIA", "AI Inference", "已联系"],
  ]);
});
it("exports only configured fields and only selected talents", () => {
  deepStrictEqual(talentExportRows([talent], ["company", "contacted"], "en"), [["Current company", "Contact status"], ["NVIDIA", "Contacted"]]);
  strictEqual(talentExportRows([{ ...talent, contracted: false }], ["contacted"], "en")[1]?.[0], "Not contacted");
});
it("downloads a valid workbook with blank missing values and formula-like names as plain text", async () => {
  const blob = await buildTalentWorkbook([{ ...talent, name: "=1+1" }], ["name", "linkedin"], "en");
  const wb = XLSX.read(await blob.arrayBuffer(), { type: "array" });
  const sheet = wb.Sheets["Talents"];
  strictEqual(sheet?.["A2"].v, "=1+1");
  strictEqual(sheet?.["A2"].f, undefined);
  strictEqual(sheet?.["B2"].v, "");
  strictEqual(blob.size > 0, true);
});