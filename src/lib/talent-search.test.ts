import { it } from "node:test";
import { strictEqual, deepStrictEqual } from "node:assert/strict";
import { matchesTalentSearch, talentSearchTerms } from "./talent-search";
import type { TalentRow } from "./talent-pool";

const talent: TalentRow = {
  id: "1", name: "Rui Zhang", email: null, phone: null, location: "Zürich, Switzerland",
  linkedin_url: null, cv_url: null, headline: null, notes: null, category: null,
  tags: ["CUDA"], source: "Manual", teamtailor_candidate_id: null,
  teamtailor_applied_jobs: ["Research Engineer"], current_company: "NVIDIA",
  previous_companies: ["Microsoft"], current_title: "Research Scientist",
  education: ["PhD · ETH Zurich"], previous_roles: ["Software Engineer"],
  contracted: null, tech_area: "AI Inference", tech_areas_secondary: ["Infrastructure"],
  ai_score: null, ai_summary: null, ai_directions: [{ direction: "Machine Learning", reason: "" }],
  ai_breakdown: {}, ai_role_matches: [], ai_analyzed_at: null, archived: false,
  created_at: "2026-12-01", has_cv_text: false,
};
const matches = (query: string) => matchesTalentSearch(talent, talentSearchTerms(query));

it("combines keywords across company, education, location and domains", () => {
  strictEqual(matches("NVIDIA PhD Switzerland inference"), true);
});
it("requires every keyword rather than any single match", () => {
  strictEqual(matches("NVIDIA Oxford"), false);
});
it("accepts English and Chinese commas, semicolons and whitespace", () => {
  deepStrictEqual(talentSearchTerms(" NVIDIA, PhD，CUDA；inference; Switzerland\nRui "),
    ["nvidia", "phd", "cuda", "inference", "switzerland", "rui"]);
});
it("preserves quoted phrases and requires their word order within a field", () => {
  strictEqual(matches('NVIDIA "Research Scientist"'), true);
  strictEqual(matches('NVIDIA "Scientist Research"'), false);
  strictEqual(matches('NVIDIA “ETH Zurich”'), true);
});
it("normalizes case and full-width text while retaining Chinese keywords", () => {
  strictEqual(matches("ｎｖｉｄｉａ pHd"), true);
  strictEqual(matchesTalentSearch({ ...talent, location: "北京", tech_area: "机器学习" }, talentSearchTerms("北京 机器学习")), true);
});
it("retains existing searchable previous employment, applied roles, tags and AI directions", () => {
  strictEqual(matches('Microsoft "Software Engineer" "Research Engineer" CUDA "Machine Learning"'), true);
});
it("empty queries include profiles even when optional fields are absent", () => {
  strictEqual(matches(' ,，;； "" '), true);
  strictEqual(matchesTalentSearch({ ...talent, current_title: null, education: [], location: null }, ["oxford"]), false);
});