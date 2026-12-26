import { check, endpoint } from "../../../lib/server";
import { AppError, field, uuidField } from "../../../lib/wardrobe";
const fields =
  "id,kind,title,details,page,status,resolution,created_at,updated_at";
export function GET(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    const params = new URL(request.url).searchParams;
    const offset = Number(params.get("offset") || 0);
    if (!Number.isSafeInteger(offset) || offset < 0)
      throw new AppError(400, "Choose a valid report page.");
    const query = db.from("vp_reports").select(fields).eq("owner_id", owner);
    if (params.has("id")) query.eq("id", uuidField(params.get("id")));
    const result = await query
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + 25);
    check(result.error);
    const rows = result.data ?? [];
    return { reports: rows.slice(0, 25), more: rows.length > 25 };
  });
}
export function POST(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    const body = await request.json();
    const id = uuidField(body.id);
    if (!["bug", "feature"].includes(body.kind))
      throw new AppError(400, "Choose a bug or feature request.");
    const title = field(body.title, "the report title", 140, true),
      details = field(body.details, "the report details", 4000, true);
    const path =
      typeof body.page === "string" &&
      /^\/(?:[a-z0-9-]+\/?){0,3}$/.test(body.page) &&
      body.page.length <= 128
        ? body.page
        : "/";
    const result = await db.from("vp_reports").insert({
      id,
      owner_id: owner,
      kind: body.kind,
      title,
      details,
      page: path,
    });
    if (result.error?.code === "23505") {
      const prior = await db
        .from("vp_reports")
        .select("kind,title,details,page")
        .eq("owner_id", owner)
        .eq("id", id)
        .maybeSingle();
      check(prior.error);
      if (
        !prior.data ||
        prior.data.kind !== body.kind ||
        prior.data.title !== title ||
        prior.data.details !== details ||
        prior.data.page !== path
      )
        throw new AppError(
          409,
          "This submission has already changed. Open Reports to check it.",
        );
    } else check(result.error);
    return { id };
  });
}
