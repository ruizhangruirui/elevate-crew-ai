import { describe, it } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { contributionEvidence, validateBeyondJd } from "./beyond-jd";
import { serialize } from "./pg.server";

describe("Evidence-backed value beyond the JD", () => {
  const person = { id: "holder", assessed_skills: [{ skill: "Research", evidence: "Built a shared evaluation tool for three teams." }] };
  const evidence = contributionEvidence(person, [], []);
  const extra = { contribution: "Shared evaluation tooling beyond research duties", value: "Supports cross-team evaluation", evidence_id: "capability:0", evidence_quote: "Built a shared evaluation tool for three teams." };
  it("recognizes documented extra work with its source and quote", () => {
    const result = validateBeyondJd([extra], evidence);
    strictEqual(result[0]?.contribution, extra.contribution);
    strictEqual(result[0]?.value, extra.value);
    strictEqual(result[0]?.evidence_quote, extra.evidence_quote);
    strictEqual(result[0]?.source, "capability");
  });
  it("rejects invented contributions with missing or mismatched evidence", () => {
    deepStrictEqual(validateBeyondJd([extra], []), []);
    deepStrictEqual(validateBeyondJd([{ ...extra, evidence_quote: "Saved the company ten million dollars." }], evidence), []);
    deepStrictEqual(validateBeyondJd([{ ...extra, evidence_id: "other-person" }], evidence), []);
  });
  it("does not treat a skill label or promotion as delivered additional work", () => {
    deepStrictEqual(contributionEvidence({ id: "holder", assessed_skills: [{ skill: "Research", level: "Expert" }] }, [], [{ person_id: "holder", kind: "promotion", title: "Promoted to Senior" }]), []);
    deepStrictEqual(contributionEvidence({ id: "holder", assessed_skills: "legacy" }, [], []), []);
  });
  it("excludes other people's performance and achievement records", () => {
    deepStrictEqual(contributionEvidence({ id: "holder" }, [{ person_id: "other", summary: "Other person's delivery" }], [{ person_id: "other", title: "Other person's award" }]), []);
  });
  it("only includes team achievements linked to this person", () => {
    const teams = [{ id: "team", title: "Shared patent", note: "Recorded co-contribution", achieved_on: "2026-12-01" }];
    deepStrictEqual(contributionEvidence({ id: "holder" }, [], [], teams, [{ person_id: "other", achievement_id: "team" }]), []);
    const linked = contributionEvidence({ id: "holder" }, [], [], teams, [{ person_id: "holder", achievement_id: "team" }]);
    strictEqual(linked[0]?.source, "team_achievement");
    strictEqual(linked[0]?.date, "2026-12-01");
  });
  it("stores extra-value arrays as JSON in on-prem mode without changing text-array fields", () => {
    const values = validateBeyondJd([extra], evidence);
    const stored = serialize("person_role_fit", "beyond_jd_contributions", values);
    strictEqual(stored.text, "$::jsonb");
    deepStrictEqual(JSON.parse(String(stored.value)), values);
    deepStrictEqual(serialize("person_role_fit", "strengths", ["Delivery"]), { text: "$", value: ["Delivery"] });
  });
});