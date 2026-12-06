import { describe, it } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { normalizeCapabilities, positionCriticalityOf } from "./role-profile";

describe("role profile capabilities", () => {
  it("keeps existing skills without inventing a priority", () => {
    deepStrictEqual(normalizeCapabilities([{ skill: " CUDA ", level: "Expert" }]), [
      { skill: "CUDA", level: "Expert", priority: null },
    ]);
  });

  it("preserves the requested capability level and priority", () => {
    deepStrictEqual(normalizeCapabilities([{ skill: "AI Inference", level: "Advanced", priority: "High" }]), [
      { skill: "AI Inference", level: "Advanced", priority: "High" },
    ]);
  });

  it("omits unnamed capability rows", () => {
    deepStrictEqual(normalizeCapabilities([{ skill: " ", level: "Expert", priority: "High" }, null]), []);
  });
});

describe("strategic position criticality", () => {
  it("uses the independently saved High value", () => {
    strictEqual(positionCriticalityOf({ criticality: "important", position_criticality: "High" }), "High");
  });

  it("uses a legacy-only fallback without filling other sample profile values", () => {
    strictEqual(positionCriticalityOf({ criticality: "important", position_criticality: null }), "Medium");
  });
});
