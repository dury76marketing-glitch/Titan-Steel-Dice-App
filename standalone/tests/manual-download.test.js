import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { RULEBOOK_VERSION } from "../../src/atom/rulebook.js";

test("Download ships the checked English PDF matching Atom's edition", () => {
  const name = `Titan_Steel_Player_Rulebook_v${RULEBOOK_VERSION}_EN.pdf`;
  const pdf = readFileSync(new URL("../../public/" + name, import.meta.url));
  assert.equal(createHash("sha256").update(pdf).digest("hex"), "2d24163feb79adb9d54d47d4206dad1beac17106973a0adadd77293a43aa9a26");
  const ui = readFileSync(new URL("../../src/components/titan/TitanApp.jsx", import.meta.url),"utf8");
  assert.ok(ui.includes(name));
  assert.equal(ui.match(/<ManualDownload /g)?.length, 2);
});
