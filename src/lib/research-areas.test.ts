import { describe, it } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { verifiedResearchAreas, researchAreasWithCoverage, isManualMapTalent, manualMapTalents } from "./research-areas";
import { buildTechLandscape } from "./talent-map";

describe("AI-derived research areas", () => {
  it("includes manually maintained talents in map classification", () => {
    strictEqual(isManualMapTalent({ source: "Manual", teamtailor_candidate_id: null }), true);
  });
  it("excludes TeamTailor-synced candidates from map classification", () => {
    strictEqual(isManualMapTalent({ source: "TeamTailor", teamtailor_candidate_id: "tt-123" }), false);
    strictEqual(isManualMapTalent({ source: "TeamTailor", teamtailor_candidate_id: null }), false);
  });
  it("excludes manual records subsequently linked to TeamTailor", () => {
    strictEqual(isManualMapTalent({ source: "Manual", teamtailor_candidate_id: "tt-123" }), false);
  });
  it("does not treat unknown sources as manually maintained", () => {
    strictEqual(isManualMapTalent({ source: null, teamtailor_candidate_id: null }), false);
  });
  const samples = [{ id: "cv1", text: "Built distributed inference systems and evaluated vision models." }];
  it("accepts an area supported by the actual CV", () => {
    deepStrictEqual(verifiedResearchAreas([{ name: "AI Inference", evidence: [{ sample_id: "cv1", quote: "distributed inference systems" }] }], samples), ["AI Inference"]);
  });
  it("rejects invented CV evidence", () => {
    deepStrictEqual(verifiedResearchAreas([{ name: "Robotics", evidence: [{ sample_id: "cv1", quote: "Built robotic manipulation systems" }] }], samples), []);
  });
  it("rejects quotes attributed to a sample that was not supplied", () => {
    deepStrictEqual(verifiedResearchAreas([{ name: "Inference", evidence: [{ sample_id: "cv2", quote: "distributed inference systems" }] }], samples), []);
  });
  it("deduplicates AI labels ignoring case", () => {
    const evidence = [{ sample_id: "cv1", quote: "distributed inference systems" }];
    deepStrictEqual(verifiedResearchAreas([{ name: "Inference", evidence }, { name: "inference", evidence }], samples), ["Inference"]);
  });
  it("keeps classified people visible after humans adjust the catalog", () => {
    deepStrictEqual(researchAreasWithCoverage(["New AI area"], [{ archived: false, tech_area: "Previous area", tech_areas_secondary: ["New AI area"] }, { archived: true, tech_area: "Archived area" }]), ["New AI area", "Previous area"]);
  });
  it("removes TeamTailor people and their stale areas from map inputs", () => {
    const rows = [
      { id: "manual", source: "Manual", teamtailor_candidate_id: null, archived: false, current_company: "Google", tech_area: "Inference", tech_areas_secondary: [] },
      { id: "synced", source: "TeamTailor", teamtailor_candidate_id: "tt-1", archived: false, current_company: "NVIDIA", tech_area: "Legacy", tech_areas_secondary: ["Inference"] },
      { id: "linked", source: "Manual", teamtailor_candidate_id: "tt-2", archived: false, current_company: "Meta", tech_area: "Linked legacy", tech_areas_secondary: [] },
    ];
    const manual = manualMapTalents(rows);
    deepStrictEqual(manual.map((talent) => talent.id), ["manual"]);
    const catalog = researchAreasWithCoverage(["Inference"], manual);
    deepStrictEqual(catalog, ["Inference"]);
    const landscape = buildTechLandscape(manual, catalog);
    strictEqual(landscape.length, 1);
    strictEqual(landscape[0]?.people[0]?.id, "manual");
    deepStrictEqual(landscape[0]?.companies, [["Google", 1]]);
  });
});