import { it } from "node:test";
import { strictEqual, deepStrictEqual } from "node:assert/strict";
import { mapInsightSample, validateMapInsights } from "./talent-map-insights";

const rows = [
  { id: "1", current_company: "NVIDIA Corporation", tech_area: "Inference", tech_areas_secondary: ["Infrastructure", "Infrastructure"], archived: false, source: "Manual", teamtailor_candidate_id: null },
  { id: "2", current_company: "NVIDIA", tech_area: "Infrastructure", archived: false, source: "Manual", teamtailor_candidate_id: null },
  { id: "3", current_company: "Meta", tech_area: "Inference", archived: false, source: "Manual", teamtailor_candidate_id: null },
  { id: "4", current_company: "NVIDIA", tech_area: "Inference", archived: true, source: "Manual", teamtailor_candidate_id: null },
  { id: "5", current_company: "NVIDIA", tech_area: "Legacy", tech_areas_secondary: ["Inference"], archived: false, source: "TeamTailor", teamtailor_candidate_id: "tt-5" },
  { id: "6", current_company: "NVIDIA", tech_area: "Inference", archived: false, source: "Manual", teamtailor_candidate_id: "tt-6" },
];
it("counts NVIDIA samples once while retaining overlapping research directions", () => {
  const sample = mapInsightSample(rows, ["Inference", "Infrastructure"], null, "NVIDIA");
  strictEqual(sample.sample, 2);
  deepStrictEqual(sample.companies, [{ company: "NVIDIA", total: 2, areas: [{ area: "Inference", count: 1 }, { area: "Infrastructure", count: 2 }] }]);
  strictEqual(JSON.stringify(sample).includes('"id"'), false);
});
it("applies both direction and company filters to insight evidence", () => {
  const sample = mapInsightSample(rows, ["Inference", "Infrastructure"], "Inference", "NVIDIA");
  strictEqual(sample.sample, 1);
  deepStrictEqual(sample.companies[0]?.areas, [{ area: "Inference", count: 1 }]);
});
it("drops invented companies and directions from AI insight references", () => {
  const sample = mapInsightSample(rows, ["Inference", "Infrastructure"], null, "NVIDIA");
  const valid = { company: "NVIDIA", text: "Sample covers inference and infrastructure.", areas: ["Inference", "Infrastructure"] };
  deepStrictEqual(validateMapInsights([valid, { ...valid, company: "Google" }, { ...valid, areas: ["Robotics"] }], sample), [valid]);
});
it("excludes TeamTailor and TeamTailor-linked manual records from insight samples", () => {
  const sample = mapInsightSample(rows, ["Inference", "Infrastructure", "Legacy"], "Legacy", null);
  strictEqual(sample.sample, 0);
  deepStrictEqual(sample.companies, []);
});