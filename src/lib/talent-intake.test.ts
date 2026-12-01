import { it } from "node:test";
import { strictEqual } from "node:assert/strict";
import { talentNameInput, verifiedCvName, verifiedCvLocation } from "./talent-intake";

it("allows adding a talent without a manually entered name", () => {
  strictEqual(talentNameInput.parse(""), "");
  strictEqual(talentNameInput.parse(undefined), "");
});
it("extracts only a full name evidenced in the CV", () => {
  strictEqual(verifiedCvName("Rui Zhang", "Rui\nZhang\nResearch Engineer"), "Rui Zhang");
  strictEqual(verifiedCvName("Rui Smith", "Rui Zhang\nResearch Engineer"), "");
  strictEqual(verifiedCvName("张瑞", "张瑞\n工作经历"), "张瑞");
});
it("extracts location only with a complete CV-supported passage", () => {
  strictEqual(verifiedCvLocation("Zürich, Switzerland", "Based in Zürich, Switzerland", "Rui Zhang\nBased in Zürich, Switzerland\nResearch Engineer"), "Zürich, Switzerland");
  strictEqual(verifiedCvLocation("北京", "现居北京", "张瑞\n现居北京\n研究员"), "北京");
});
it("never fills a missing location from an invented country or invented evidence", () => {
  strictEqual(verifiedCvLocation("Zurich, Switzerland", "Based in Zurich", "Based in Zurich"), null);
  strictEqual(verifiedCvLocation("London", "Lives in London", "Research Engineer at Example Company"), null);
  strictEqual(verifiedCvLocation("", "", "No address listed"), null);
});