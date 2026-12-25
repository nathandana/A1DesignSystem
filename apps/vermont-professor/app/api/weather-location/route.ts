import { check, endpoint } from "../../../lib/server";
import { field } from "../../../lib/wardrobe";
import { placeById, searchPlaces } from "../../../lib/weather";

export function GET(request: Request) {
  return endpoint(request, async () => ({
    places: await searchPlaces(
      field(
        new URL(request.url).searchParams.get("q"),
        "the city or ZIP code",
        100,
        true,
      ),
    ),
  }));
}
export function PUT(request: Request) {
  return endpoint(request, async ({ db, owner }) => {
    const { id } = await request.json();
    const location = id === null ? null : await placeById(id);
    check(
      (
        await db
          .from("vp_members")
          .update({ forecast_location: location })
          .eq("user_id", owner)
      ).error,
    );
    return { location };
  });
}
