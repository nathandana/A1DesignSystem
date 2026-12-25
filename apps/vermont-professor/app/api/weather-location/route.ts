import { check, endpoint } from "../../../lib/server";
import { AppError, field } from "../../../lib/wardrobe";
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
    const { id, coordinates, timezone } = await request.json();
    let location;
    if (coordinates) {
      const { latitude, longitude } = coordinates;
      if (
        typeof latitude !== "number" ||
        !Number.isFinite(latitude) ||
        Math.abs(latitude) > 90 ||
        typeof longitude !== "number" ||
        !Number.isFinite(longitude) ||
        Math.abs(longitude) > 180
      )
        throw new AppError(400, "Choose a valid device location.");
      try {
        new Intl.DateTimeFormat("en", { timeZone: timezone }).format(
          new Date(),
        );
      } catch {
        throw new AppError(400, "Choose a valid local time zone.");
      }
      location = {
        id: 0,
        label: "Device location",
        latitude: Math.round(latitude * 10) / 10,
        longitude: Math.round(longitude * 10) / 10,
        timezone: timezone || "UTC",
      };
    } else location = id === null ? null : await placeById(id);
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
