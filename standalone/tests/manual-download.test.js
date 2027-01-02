import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { RULEBOOK_VERSION } from "../../src/atom/rulebook.js";

test("Download ships the checked English PDF matching Atom's edition", () => {
  const name = `Titan_Steel_Player_Rulebook_v${RULEBOOK_VERSION}_EN.pdf`;
  const pdf = readFileSync(new URL("../../public/" + name, import.meta.url));
  assert.equal(createHash("sha256").update(pdf).digest("hex"), "0c57c6f48746f2c84c8f5fedd6a063ca0693712e9b467fc66b29c8ceaaa26310");
  const ui = readFileSync(new URL("../../src/components/titan/TitanApp.jsx", import.meta.url),"utf8");
  assert.ok(ui.includes(name));
  assert.equal(ui.match(/<ManualDownload /g)?.length, 2);
});
