import assert from "node:assert/strict";
import test from "node:test";
import { inventoryRecords, readInventoryCsv } from "../lib/catalog-import.ts";
import { garmentSelection, missingSlots } from "../lib/wardrobe.ts";
const headers = "Item ID,Original item description,Category,Status,Notes / fit";
test("inventory imports preserve quoted details, existing source IDs, hats and ownership", () => {
  const csv =
    "\uFEFF" +
    headers +
    '\r\nVP-1,"Flat cap, grey",Hats,Owned,"Soft ""wool"".\nFits well."\r\nVP-2,Old boots,Footwear,Returned,';
  const { records, skipped } = inventoryRecords(readInventoryCsv(csv));
  assert.equal(skipped, 1);
  assert.equal(records.length, 1);
  assert.equal(records[0].code, "VP-1");
  assert.equal(records[0].category, "hat");
  assert.equal(records[0].note, 'Soft "wool".\nFits well.');
  assert.throws(() =>
    inventoryRecords(readInventoryCsv(csv + "\nVP-1,Another hat,Hats,Owned,")),
  );
  assert.throws(() => readInventoryCsv('x,"unfinished'));
});
test("hats and accessories work as optional outfit pieces", () => {
  const garments = ["top", "bottom", "shoes", "hat", "accessory", "layer"].map(
    (category) => ({ category, id: category, available: true }),
  );
  assert.deepEqual(missingSlots(garments.slice(0, 3)), []);
  assert.equal(
    garmentSelection(
      garments.map((g) => g.id),
      garments,
    ).length,
    6,
  );
  assert.throws(() => garmentSelection(["top", "hat", "accessory"], garments));
});
test("an omitted preference column is distinct from an explicitly empty spreadsheet cell", () => {
  const row = "QA-1,Wool cap,Hats,Owned,Soft";
  const details = (header, line) =>
    inventoryRecords(readInventoryCsv(header + "\n" + line)).records[0].details;
  assert.ok(!("brand" in details(headers, row)));
  assert.ok(!("affinity" in details(headers, row)));
  const imported = details(
    headers + ",Brand,Garment affinity",
    row + ",Field House,4 Favorite",
  );
  assert.equal(imported.brand, "Field House");
  assert.equal(imported.affinity, "4 Favorite");
  assert.equal(details(headers + ",Garment affinity", row + ",").affinity, "");
});
