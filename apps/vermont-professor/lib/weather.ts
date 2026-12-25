import { AppError, type Forecast, type ForecastPlace } from "./wardrobe.ts";

type PlaceResult = {
  id: number;
  name: string;
  admin1?: string;
  country_code: string;
  latitude: number;
  longitude: number;
  timezone: string;
};
function place(row: PlaceResult): ForecastPlace {
  if (
    !row?.id ||
    !row.name ||
    !Number.isFinite(row.latitude) ||
    !Number.isFinite(row.longitude) ||
    !row.timezone
  )
    throw new AppError(400, "Choose a location from the search results.");
  return {
    id: row.id,
    label: [row.name, row.admin1, row.country_code].filter(Boolean).join(", "),
    latitude: row.latitude,
    longitude: row.longitude,
    timezone: row.timezone,
  };
}
async function geocode(action: string, params: URLSearchParams) {
  const response = await fetch(
    "https://geocoding-api.open-meteo.com/v1/" + action + "?" + params,
    { signal: AbortSignal.timeout(5000) },
  ).catch(() => null);
  if (!response?.ok)
    throw new AppError(
      503,
      "Location search is unavailable. Try again shortly.",
    );
  return response.json();
}
export async function searchPlaces(query: string): Promise<ForecastPlace[]> {
  const params = new URLSearchParams({
    name: query,
    count: "6",
    language: "en",
  });
  if (/^\d{5}$/.test(query)) params.set("countryCode", "US");
  const data = await geocode("search", params);
  return (data.results ?? []).filter((r: PlaceResult) => r.timezone).map(place);
}
export async function placeById(id: unknown): Promise<ForecastPlace> {
  if (!Number.isSafeInteger(id) || Number(id) <= 0)
    throw new AppError(400, "Choose a forecast location.");
  return place(
    await geocode(
      "get",
      new URLSearchParams({ id: String(id), language: "en" }),
    ),
  );
}
function conditions(code: number): string {
  if (code === 0) return "Clear";
  if (code === 1 || code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if ([56, 57, 66, 67].includes(code)) return "Freezing rain or drizzle";
  if (code >= 51 && code <= 55) return "Drizzle";
  if (code >= 61 && code <= 65) return "Rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 95 && code <= 99) return "Thunderstorms";
  return "";
}
export async function getForecast(
  location: ForecastPlace | null,
  day: string,
): Promise<Forecast | null> {
  if (!location) return null;
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    timezone: location.timezone,
    start_date: day,
    end_date: day,
    temperature_unit: "fahrenheit",
    daily:
      "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code",
  });
  try {
    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?" + params,
      { signal: AbortSignal.timeout(4500), next: { revalidate: 1800 } },
    );
    if (!response.ok) return null;
    const { daily } = await response.json();
    const low = daily?.temperature_2m_min?.[0],
      high = daily?.temperature_2m_max?.[0],
      rain = daily?.precipitation_probability_max?.[0];
    if (
      daily?.time?.[0] !== day ||
      !Number.isFinite(low) ||
      !Number.isFinite(high)
    )
      return null;
    return {
      day,
      place: location.label,
      lowF: Math.round(low),
      highF: Math.round(high),
      rainChance: Number.isFinite(rain) ? Math.round(rain) : null,
      conditions: conditions(daily.weather_code?.[0]),
    };
  } catch {
    return null;
  }
}
