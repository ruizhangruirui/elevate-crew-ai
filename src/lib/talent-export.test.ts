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
it("exports all eleven requested fields by default with their known data", () => {
  const row = { ...talent, education: ["PhD · ETH Zurich"], location: "Zurich", linkedin_url: "https://www.linkedin.com/in/example", tech_areas_secondary: ["Infrastructure", "AI Inference"] };
  deepStrictEqual(talentExportRows([row], DEFAULT_EXPORT_FIELDS, "en"), [
    ["Name", "Current company", "Team", "Position", "Education", "Location", "Key skills/domains", "LinkedIn", "Google Scholar", "Other websites", "Openness to joining"],
    ["示例人才", "NVIDIA", "", "Research Engineer", "PhD · ETH Zurich", "Zurich", "AI Inference; Infrastructure", "https://www.linkedin.com/in/example", "", "", ""],
  ]);
});
it("never treats contacted as openness to joining or infers missing team and websites", () => {
  deepStrictEqual(talentExportRows([talent, { ...talent, contracted: false }], ["team", "scholar", "websites", "openness"], "en").slice(1), [["", "", "", ""], ["", "", "", ""]]);
});
it("exports stored personal website and Google Scholar links", () => {
  deepStrictEqual(talentExportRows([{ ...talent, google_scholar_url: "https://scholar.google.com/citations?user=example", personal_website_url: "https://research.example.org/" }], ["scholar", "websites"], "en")[1], ["https://scholar.google.com/citations?user=example", "https://research.example.org/"]);
});
it("includes the analyzed location in the downloadable Excel workbook", async () => {
  const blob = await buildTalentWorkbook([{ ...talent, location: "Zürich, Switzerland" }], ["name", "location"], "en");
  const wb = XLSX.read(await blob.arrayBuffer(), { type: "array" });
  strictEqual(wb.Sheets["Talents"]?.["B2"].v, "Zürich, Switzerland");
});
it("does not export a profile headline as a missing current position", () => {
  strictEqual(talentExportRows([{ ...talent, current_title: null, headline: "PhD, computer vision" }], ["title"], "en")[1]?.[0], "");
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