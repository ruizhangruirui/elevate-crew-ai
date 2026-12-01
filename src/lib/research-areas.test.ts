import { describe, it } from "node:test";
import { deepStrictEqual } from "node:assert/strict";
import { verifiedResearchAreas, researchAreasWithCoverage } from "./research-areas";

describe("AI-derived research areas", () => {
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
});