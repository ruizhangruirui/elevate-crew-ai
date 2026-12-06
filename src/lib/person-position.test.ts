import { describe, it } from "node:test";
import { deepStrictEqual, strictEqual, throws } from "node:assert/strict";
import { compareCapabilities, assertFitPersonScope, updateAssessedCapability, fitEvidence, personFitInput, selectFitPeople } from "./person-position";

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
