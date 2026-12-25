import { check, endpoint, usageClient } from "../../../lib/server";
import {
  inventoryRecords,
  readInventoryCsv,
} from "../../../lib/catalog-import";
import { AppError } from "../../../lib/wardrobe";
export function POST(request: Request) {
  return endpoint(request, async ({ owner }) => {
    const form = await request.formData(),
      file = form.get("inventory");
    if (!(file instanceof File) || !file.size || file.size > 2_000_000)
      throw new AppError(400, "Choose an inventory CSV smaller than 2 MB.");
    const { records, skipped } = inventoryRecords(
      readInventoryCsv(await file.text()),
    );
    const { data, error } = await usageClient().rpc("vp_import_catalog", {
      p_owner: owner,
      p_rows: records,
    });
    check(error);
    return { ...data, skipped };
  });
}
