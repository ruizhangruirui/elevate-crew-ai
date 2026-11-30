import { it } from "node:test";
import { strictEqual } from "node:assert/strict";
import { talentNameInput, verifiedCvName } from "./talent-intake";

it("allows adding a talent without a manually entered name", () => {
  strictEqual(talentNameInput.parse(""), "");
  strictEqual(talentNameInput.parse(undefined), "");
});
it("extracts only a full name evidenced in the CV", () => {
  strictEqual(verifiedCvName("Rui Zhang", "Rui\nZhang\nResearch Engineer"), "Rui Zhang");
  strictEqual(verifiedCvName("Rui Smith", "Rui Zhang\nResearch Engineer"), "");
  strictEqual(verifiedCvName("张瑞", "张瑞\n工作经历"), "张瑞");
});