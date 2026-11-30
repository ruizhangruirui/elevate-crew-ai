import { describe, it } from "node:test";
import { strictEqual, deepStrictEqual } from "node:assert/strict";
import { buildMatrix, buildTechLandscape, companyMoves, normalizeCompany, parseAreas, pickArea, DEFAULT_TECH_AREAS } from "./talent-map";

describe("talent map", () => {
  it("includes secondary technical expertise once and keeps talent with no company", () => {
    const areas = ["AI Infrastructure & Systems", "Computer Vision & Multimodal"];
    const landscape = buildTechLandscape([
      { id: "1", current_company: "Google LLC", tech_area: areas[0] ?? "", tech_areas_secondary: [areas[1] ?? "", areas[1] ?? ""], archived: false },
      { id: "2", current_company: null, tech_area: areas[1] ?? "", archived: false },
      { id: "3", current_company: "Meta", tech_area: areas[1] ?? "", archived: true },
    ], areas);
    strictEqual(landscape[1]?.people.length, 2);
    deepStrictEqual(landscape[1]?.companies, [["Google", 1]]);
  });
  it("merges company spellings", () => {
    strictEqual(normalizeCompany("Google LLC"), "Google");
    strictEqual(normalizeCompany("NVIDIA Corporation"), "NVIDIA");
    strictEqual(normalizeCompany("Facebook"), "Meta");
  });
  it("only accepts catalog areas", () => {
    strictEqual(pickArea("ai inference & serving", [...DEFAULT_TECH_AREAS]), "AI Inference & Serving");
    strictEqual(pickArea("Quantum Biology", [...DEFAULT_TECH_AREAS]), null);
  });
  it("falls back to default areas when catalog empty", () => {
    strictEqual((parseAreas("[]")).length, 10);
  });
  it("counts people per company × area, skipping archived and unanalyzed", () => {
    const m = buildMatrix([
      { id: "1", current_company: "Google", tech_area: "AI Inference & Serving", archived: false },
      { id: "2", current_company: "Google LLC", tech_area: "AI Inference & Serving", archived: false },
      { id: "3", current_company: "Meta", tech_area: null, archived: false },
      { id: "4", current_company: "Meta", tech_area: "Speech & Audio", archived: true },
    ], [...DEFAULT_TECH_AREAS]);
    strictEqual((m.cell("Google", "AI Inference & Serving")).length, 2);
    strictEqual(m.placed, 2);
    strictEqual(m.unplaced, 1);
  });
  it("lists employer moves", () => {
    deepStrictEqual(companyMoves([
      { id: "1", current_company: "NVIDIA", previous_companies: ["Meta"], archived: false },
      { id: "2", current_company: "NVIDIA", previous_companies: ["Facebook"], archived: false },
    ]), [{ route: "Meta → NVIDIA", count: 2 }]);
  });
});
