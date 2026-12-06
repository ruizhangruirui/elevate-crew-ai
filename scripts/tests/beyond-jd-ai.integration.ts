// Manual, billable AI check using fictional work records only; never changes app data.
import { strictEqual, ok } from "node:assert/strict";
import { generateStructured } from "../../src/lib/ai-gateway.server";
import { roleFitSystem } from "../../src/lib/role-ai";
import { contributionEvidence, validateBeyondJd } from "../../src/lib/beyond-jd";

const person = { id: "fictional-holder", name: "Fictional Researcher", assessed_skills: [{ skill: "Evaluation", evidence: "Delivered the required research benchmark. Also built a shared evaluation tool used by three teams." }] };
const evidence = contributionEvidence(person, [], []);
const extraProperties = { contribution: { type: "string" }, value: { type: "string" }, evidence_id: { type: "string" }, evidence_quote: { type: "string" } };
const schema = {
  type: "object", additionalProperties: false, required: ["results"], properties: {
    results: { type: "array", items: {
      type: "object", additionalProperties: false,
      required: ["person_id", "person_name", "fit_score", "summary", "strengths", "gaps", "recommendation", "beyond_jd_contributions"],
      properties: {
        person_id: { type: "string" }, person_name: { type: "string" }, fit_score: { type: "integer" }, summary: { type: "string" }, recommendation: { type: "string" },
        strengths: { type: "array", items: { type: "string" } }, gaps: { type: "array", items: { type: "string" } },
        beyond_jd_contributions: { type: "array", maxItems: 4, items: { type: "object", additionalProperties: false, required: Object.keys(extraProperties), properties: extraProperties } },
      },
    } },
  },
};
const output = await generateStructured<{ results: { person_id: string; fit_score: number; beyond_jd_contributions: unknown }[] }>({
  system: roleFitSystem,
  input: JSON.stringify({ role: { title: "Researcher", description: "Deliver an individual research benchmark. Shared tooling for other teams is outside this role's responsibilities.", skills: [{ skill: "Evaluation", level: "Advanced", priority: "High" }] }, candidates: [{ ...person, contribution_evidence: evidence }] }),
  schemaName: "fictional_role_fit_check", schema,
});
const result = output.results.find((row) => row.person_id === person.id);
ok(result, "The fictional holder must be returned");
const valid = validateBeyondJd(result.beyond_jd_contributions, evidence);
ok(valid.length > 0, "Documented cross-team tooling must be recognized outside the JD");
strictEqual(valid.length, Array.isArray(result.beyond_jd_contributions) ? result.beyond_jd_contributions.length : 0, "Every extra contribution must have valid personal evidence");
ok(result.fit_score >= 0 && result.fit_score <= 100, "Role fit remains a separate bounded score");
console.log("Real AI check passed: fictional beyond-JD contribution recognized with valid evidence and separate role-fit score. No employee data sent or saved.");