"use client";
import { OutfitPiecesForm } from "./OutfitPicker";
import { Tabs, TabList, Tab, TabPanel } from "./ui";
import { useEffect, useRef, useState } from "react";
import {
  maxOutfitBrief,
  type ForecastPlace,
  type Outfit,
  type Workspace,
} from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Link,
  Paragraph,
  SelectField,
  Stack,
  TextareaField,
  TextField,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";

export function DailySuggestion({
  day,
  api,
  refresh,
  choose,
}: Actions & { day: string; choose: () => void }) {
  const [attempt, setAttempt] = useState(0),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true,
      timer: ReturnType<typeof setTimeout>;
    async function poll(retry: boolean) {
      try {
        const result = await api<{ status: string; message?: string }>(
          "daily-outfit",
          jsonPost({ day, retry }),
        );
        if (!live) return;
        if (result.status === "ready" || result.status === "incomplete") {
          await refresh();
          return;
        }
        if (result.status === "failed") {
          setError(
            result.message || "The stylist could not finish this outfit.",
          );
          return;
        }
        timer = setTimeout(() => void poll(false), 2500);
      } catch (e) {
        if (live)
          setError(
            e instanceof Error
              ? e.message
              : "The daily stylist is unavailable.",
          );
      }
    }
    setError("");
    void poll(attempt > 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [api, refresh, day, attempt]);
  return error ? (
    <Stack gap={12}>
      <ErrorNote message={error} />
      <ButtonContainer>
        <Button onClick={() => setAttempt((n) => n + 1)}>
          Retry daily outfit
        </Button>
        <Button variant="secondary" onClick={choose}>
          Choose pieces
        </Button>
      </ButtonContainer>
    </Stack>
  ) : (
    <Stack gap={8} align="start">
      <Paragraph role="status">Choosing your outfit…</Paragraph>
      <Button variant="secondary" onClick={choose}>
        Choose pieces
      </Button>
    </Stack>
  );
}

export function AdjustOutfit({
  outfit,
  api,
  refresh,
  close,
  data,
}: Actions & { outfit: Outfit; close: () => void; data: Workspace }) {
  const [mode, setMode] = useState("prompt"),
    manualTask = useAction();
  const [draft, setDraft] = useState(""),
    task = useAction(),
    requestId = useRef<string | null>(null);
  const [base] = useState(outfit.id);
  const [version] = useState(outfit.adjustment_version ?? null);
  const title =
    data.day === data.today
      ? "Adjust today’s outfit"
      : "Adjust tomorrow’s outfit";
  function submit(e: React.FormEvent) {
    e.preventDefault();
    void task.run(async () => {
      requestId.current ??= crypto.randomUUID();
      try {
        await api(
          "outfits",
          jsonPost({
            action: "adjust",
            day: outfit.day,
            outfit: base,
            version,
            request_id: requestId.current,
            prompt: draft,
          }),
        );
      } catch (e) {
        await refresh();
        throw e;
      }
      await refresh();
      close();
      requestAnimationFrame(() =>
        document.getElementById("outfit-heading")?.focus(),
      );
    });
  }
  return (
    <Dialog
      open
      title={title}
      aria-label={title}
      onClose={task.pending || manualTask.pending ? undefined : close}
    >
      <Tabs
        value={mode}
        onChange={(next) => {
          if (!task.pending && !manualTask.pending) setMode(next);
        }}
        equalHeight
      >
        <TabList>
          <Tab value="prompt">Describe a change</Tab>
          <Tab value="pieces">Choose pieces</Tab>
        </TabList>
        <TabPanel value="prompt">
          <form onSubmit={submit}>
            <Stack gap={16}>
              <Paragraph size="sm">
                Current outfit ·{" "}
                {outfit.vp_outfit_pieces
                  .map(
                    (p) =>
                      data.garments.find((g) => g.id === p.garment_id)?.name,
                  )
                  .filter(Boolean)
                  .join(", ")}
              </Paragraph>
              <TextareaField
                label="What would you like to change?"
                required
                rows={4}
                maxLength={maxOutfitBrief}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  requestId.current = null;
                }}
                hint="Try “Keep the trousers, but swap the shoes for a long walk.” Say “I usually prefer…” to teach the stylist a lasting preference."
              />
              <ErrorNote message={task.error} />
              <ButtonContainer>
                <Button
                  type="submit"
                  loading={task.pending}
                  disabled={!draft.trim()}
                >
                  Update outfit
                </Button>
                {task.error && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setMode("pieces")}
                  >
                    Choose pieces
                  </Button>
                )}
                <Button
                  variant="tertiary"
                  disabled={task.pending}
                  onClick={close}
                >
                  Cancel
                </Button>
              </ButtonContainer>
            </Stack>
          </form>
        </TabPanel>
        <TabPanel value="pieces">
          <OutfitPiecesForm
            initial={outfit}
            occasion={outfit.occasion}
            data={data}
            api={api}
            refresh={refresh}
            close={close}
            task={manualTask}
          />
        </TabPanel>
      </Tabs>
    </Dialog>
  );
}
function LocationEditor({
  api,
  refresh,
  close,
}: Actions & { close: () => void }) {
  const [query, setQuery] = useState(""),
    [places, setPlaces] = useState<ForecastPlace[]>([]),
    [id, setId] = useState(""),
    [searched, setSearched] = useState(false);
  const task = useAction();
  function search(e: React.FormEvent) {
    e.preventDefault();
    void task.run(async () => {
      const found = await api<{ places: ForecastPlace[] }>(
        "weather-location?q=" + encodeURIComponent(query.trim()),
      );
      setPlaces(found.places);
      setId(String(found.places[0]?.id ?? ""));
      setSearched(true);
    });
  }
  function save() {
    void task.run(async () => {
      await api("weather-location", {
        ...jsonPost({ id: Number(id) }),
        method: "PUT",
      });
      await refresh();
      close();
    });
  }
  return (
    <Dialog
      open
      title="Weather location"
      aria-label="Weather location"
      onClose={task.pending ? undefined : close}
    >
      <Stack gap={16}>
        <form onSubmit={search}>
          <Stack gap={12}>
            <TextField
              label="City or ZIP code"
              required
              maxLength={100}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPlaces([]);
                setId("");
                setSearched(false);
              }}
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={task.pending || !query.trim()}
            >
              Search locations
            </Button>
          </Stack>
        </form>
        {places.length > 0 && (
          <SelectField
            label="Forecast location"
            value={id}
            onChange={(e) => setId(e.target.value)}
          >
            {places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </SelectField>
        )}
        {searched && !places.length && (
          <Paragraph role="status">
            No locations found. Try a nearby city.
          </Paragraph>
        )}
        <ErrorNote message={task.error} />
        <ButtonContainer>
          <Button disabled={!id || task.pending} onClick={save}>
            Save location
          </Button>
          <Button variant="tertiary" disabled={task.pending} onClick={close}>
            Cancel
          </Button>
        </ButtonContainer>
      </Stack>
    </Dialog>
  );
}
export function ForecastSummary({ data }: { data: Workspace }) {
  const location = data.forecastLocation;
  const saved = data.outfit?.forecast;
  const forecast =
    data.forecast ??
    (location &&
    saved?.place === location.label &&
    saved.day === data.outfit?.day
      ? saved
      : null);
  const text = forecast
    ? [
        forecast.place.split(",")[0],
        forecast.conditions,
        "Low " + forecast.lowF + "°F, high " + forecast.highF + "°F",
        forecast.rainChance === null
          ? ""
          : forecast.rainChance + "% chance of precipitation",
      ]
        .filter(Boolean)
        .join(" · ")
    : location
      ? location.label.split(",")[0] + " · Forecast unavailable"
      : "Set a forecast location in Settings.";
  return (
    <Paragraph id="outfit-forecast" color="muted">
      {text}
    </Paragraph>
  );
}

export function WeatherLocation({
  data,
  ...actions
}: Actions & { data: Workspace }) {
  const [open, setOpen] = useState(false);
  return (
    <Stack gap={4} align="start">
      <Paragraph>
        {data.forecastLocation?.label ??
          "Set a city or ZIP code to use its forecast for your outfits."}
      </Paragraph>
      <Button
        size="sm"
        variant="tertiary"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {data.forecastLocation
          ? "Change weather location"
          : "Set weather location"}
      </Button>
      <DeviceLocation {...actions} />
      <Link href="https://open-meteo.com/" size="sm">
        Weather by Open-Meteo
      </Link>
      {open && <LocationEditor {...actions} close={() => setOpen(false)} />}
    </Stack>
  );
}
function DeviceLocation({ api, refresh }: Actions) {
  const task = useAction();
  return (
    <>
      <Button
        variant="tertiary"
        size="sm"
        loading={task.pending}
        onClick={() =>
          void task.run(async () => {
            if (!navigator.geolocation)
              throw Error(
                "Device location is unavailable in this browser. Choose a city or ZIP code.",
              );
            const pos = await new Promise<GeolocationPosition>(
              (resolve, reject) =>
                navigator.geolocation.getCurrentPosition(
                  resolve,
                  () =>
                    reject(
                      Error(
                        "Device location was unavailable. Allow location in the browser or choose a city or ZIP code.",
                      ),
                    ),
                  { timeout: 10000, maximumAge: 300000 },
                ),
            );
            const { latitude, longitude } = pos.coords;
            await api("weather-location", {
              ...jsonPost({
                coordinates: {
                  latitude: Math.round(latitude * 10) / 10,
                  longitude: Math.round(longitude * 10) / 10,
                },
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              }),
              method: "PUT",
            });
            await refresh();
          })
        }
      >
        Use device location
      </Button>
      <ErrorNote message={task.error} />
    </>
  );
}
