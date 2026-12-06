import { describe, it } from "node:test";
import { deepStrictEqual, strictEqual, throws } from "node:assert/strict";
import { compareCapabilities, assertFitPersonScope, updateAssessedCapability, fitEvidence, personFitInput, selectFitPeople, savedHolderFits, type SavedRoleFit } from "./person-position";

describe("Person-position matching", () => {
  const personnel = [
    { id: "holder", role_id: "position", status: "onboard", archived: false },
    { id: "other-holder", role_id: "other", status: "onboard", archived: false },
    { id: "unassigned", role_id: null, status: "onboard", archived: false },
    { id: "former", role_id: "position", status: "left", archived: false },
    { id: "archived", role_id: "position", status: "onboard", archived: true },
  ];
  it("defaults to only active holders of the selected position", () => {
    deepStrictEqual(selectFitPeople(personnel, "position").map((p) => p.id), ["holder"]);
  });
  it("does not match everyone when the position is unfilled", () => {
    deepStrictEqual(selectFitPeople(personnel, "unfilled"), []);
  });
  const saved: SavedRoleFit = { role_id: "position", person_id: "holder", fit_score: 80, summary: "Saved evidence", strengths: ["Delivery"], gaps: ["More evidence"], recommendation: "Review evidence" };
  const namedPeople = personnel.map((person) => ({ ...person, name: `Current ${person.id}` }));
  it("restores saved matching content with the holder's current name", () => {
    const restored = savedHolderFits([saved], namedPeople, "position");
    strictEqual(restored[0]?.person_name, "Current holder");
    strictEqual(restored[0]?.fit_score, 80);
    strictEqual(restored[0]?.summary, "Saved evidence");
    deepStrictEqual(restored[0]?.strengths, ["Delivery"]);
    deepStrictEqual(restored[0]?.gaps, ["More evidence"]);
    strictEqual(restored[0]?.recommendation, "Review evidence");
  });
  it("restores beyond-JD value separately without changing the saved role-fit score", () => {
    const contribution = { contribution: "Built shared tooling", value: "Cross-team reuse", evidence_id: "capability:0", evidence_quote: "Built shared tooling for three teams", source: "capability" as const, date: null };
    const result = savedHolderFits([{ ...saved, beyond_jd_contributions: [contribution] }], namedPeople, "position");
    strictEqual(result[0]?.fit_score, saved.fit_score);
    deepStrictEqual(result[0]?.beyond_jd_contributions, [contribution]);
  });
  it("does not restore former, archived, unassigned or other-position matches", () => {
    const rows = namedPeople.map((person) => ({ ...saved, person_id: person.id }));
    deepStrictEqual(savedHolderFits(rows, namedPeople, "position").map((row) => row.person_id), ["holder"]);
    deepStrictEqual(savedHolderFits([{ ...saved, role_id: "other" }], namedPeople, "position"), []);
    deepStrictEqual(savedHolderFits([saved], [], "position"), []);
  });
  it("sorts restored holders by saved score and tolerates empty legacy text", () => {
    const second = { id: "second", name: "Second holder", role_id: "position", status: "onboard" };
    const rows = [saved, { ...saved, person_id: "second", fit_score: 90, summary: null, recommendation: null }];
    const restored = savedHolderFits(rows, [...namedPeople, second], "position");
    deepStrictEqual(restored.map((row) => row.person_id), ["second", "holder"]);
    strictEqual(restored[0]?.summary, "");
    strictEqual(restored[0]?.recommendation, "");
  });
  it("explicitly compares one person with another position without including its holders", () => {
    deepStrictEqual(selectFitPeople(personnel, "position", "other-holder").map((p) => p.id), ["other-holder"]);
  });
  it("does not broaden a missing or inactive selected person to other people", () => {
    deepStrictEqual(selectFitPeople(personnel, "position", "missing"), []);
    deepStrictEqual(selectFitPeople(personnel, "position", "former"), []);
  });
  it("compares a named assessed capability with the position's required level", () => {
    strictEqual(compareCapabilities([{ skill: " Research ", level: "Advanced" }], [{ skill: "research", level: "Expert" }])[0]?.status, "met");
  });
  it("marks a recorded lower level as a development item", () => {
    strictEqual(compareCapabilities([{ skill: "Research", level: "Expert" }], [{ skill: "Research", level: "Proficient" }])[0]?.status, "development");
  });
  it("treats absent assessment as unknown, not a deficit", () => {
    strictEqual(compareCapabilities([{ skill: "Research", level: "Expert" }], [])[0]?.status, "unknown");
  });
  it("treats unsupported or ambiguous assessments as unknown", () => {
    strictEqual(compareCapabilities([{ skill: "Research", level: "Advanced" }], [{ skill: "Research", level: "Senior" }])[0]?.status, "unknown");
    strictEqual(compareCapabilities([{ skill: "Research", level: "Advanced" }], [{ skill: "Research", level: "Expert" }, { skill: "research", level: "Working" }])[0]?.status, "unknown");
  });
  it("blocks a selected person outside the existing organization scope", () => {
    throws(() => assertFitPersonScope("outside", { personIds: new Set(["inside"]) }));
    assertFitPersonScope("inside", { personIds: new Set(["inside"]) });
    assertFitPersonScope("any", null);
  });
  it("preserves evidence and metadata when changing a capability level", () => {
    deepStrictEqual(updateAssessedCapability([{ skill: "Research", level: "Advanced", evidence: "Delivered prototype", priority: "High" }], "research", "Expert"), [{ skill: "Research", level: "Expert", evidence: "Delivered prototype", priority: "High" }]);
  });
  it("saves evidence and removes only the selected capability", () => {
    const rows = updateAssessedCapability([], "Research", "Expert", "  Prototype  ");
    strictEqual(rows[0]?.evidence, "Prototype");
    deepStrictEqual(updateAssessedCapability(rows, "research", null), []);
  });
  it("only attaches that person's work evidence and excludes unrelated private fields", () => {
    deepStrictEqual(fitEvidence("a", [{ person_id: "b", summary: "Other person" }], [{ person_id: "a", kind: "award", title: "Prototype", detail: "Validated", effective_on: "2026-12-01", personal_email: "private" }]), { performance_records: [], achievements: [{ kind: "award", title: "Prototype", detail: "Validated", effective_on: "2026-12-01" }] });
  });
  it("supports a selected person without breaking whole-position analyses", () => {
    const roleId = "00000000-0000-4000-8000-000000000001";
    strictEqual(personFitInput.parse({ roleId }).personId, undefined);
    strictEqual(personFitInput.safeParse({ roleId, personId: "invalid" }).success, false);
  });
});
