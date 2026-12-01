import { describe, it } from "node:test";
import { deepStrictEqual, ok } from "node:assert/strict";
import { mapReportSections } from "./talent-map-report";
import type { TalentRow } from "./talent-pool";

const t = (id: string, company: string, extra: Partial<TalentRow> = {}) => ({ id, name: id, current_company: company, current_title: "Eng", archived: false, ...extra }) as TalentRow;
const landscape = [
  { area: "Inference", people: [t("a", "NVIDIA"), t("b", "Google"), t("c", "NVIDIA", { archived: true })] },
  { area: "Infra", people: [t("d", "Google")] },
];

describe("mapReportSections", () => {
  it("filters by chosen companies and areas", () => {
    deepStrictEqual(mapReportSections(landscape, ["Inference"], ["NVIDIA"], "?"), [{ area: "Inference", companies: [{ company: "NVIDIA", people: [{ name: "a", title: "Eng" }] }] }]);
  });
  it("empty selections mean all, drops empty areas and archived talents", () => {
    const all = mapReportSections(landscape, [], ["Google"], "?");
    deepStrictEqual(all.map((s) => s.area), ["Inference", "Infra"]);
    ok(!mapReportSections(landscape, [], [], "?")[0]!.companies.flatMap((c) => c.people.map((p) => p.name)).includes("c"));
  });
});
