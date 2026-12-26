"use client";
import { OutfitPiecesForm } from "./OutfitPicker";
import { useEffect, useId, useRef, useState } from "react";
import {
  maxOutfitBrief,
  slotLabels,
  type ForecastPlace,
  type Outfit,
  type Workspace,
} from "../lib/wardrobe";
import {
  Button,
  ButtonContainer,
  Chip,
  ChipGroup,
  CheckboxGroup,
  Tab,
  TabList,
  TabPanel,
  Tabs,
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

const adjustmentIdeas = [
  { label: "Warmer", prompt: "Make it warmer." },
  { label: "Cooler", prompt: "Make it cooler." },
  { label: "More casual", prompt: "Make it more casual." },
  { label: "Dressier", prompt: "Dress it up." },
  { label: "More color", prompt: "Add a little more color." },
];

export function AdjustOutfit({
  outfit,
  api,
  refresh,
  close,
  data,
}: Actions & { outfit: Outfit; close: () => void; data: Workspace }) {
  const formId = useId();
  const piecesFormId = useId();
  const [mode, setMode] = useState("prompt");
  const [canSavePieces, setCanSavePieces] = useState(false);
  const [draft, setDraft] = useState("");
  const [swapIds, setSwapIds] = useState<string[]>([]);
  const [turns, setTurns] = useState<
    { id: string; request: string; answer: string }[]
  >([]);
  const [base, setBase] = useState({
    id: outfit.id,
    version: outfit.adjustment_version ?? null,
  });
  const requestId = useRef<string | null>(null);
  const promptField = useRef<HTMLTextAreaElement>(null);
  const task = useAction();
  const manualTask = useAction();
  const busy = task.pending || manualTask.pending;
  const catalog = new Map(
    [...data.garments, ...(data.proposedItems ?? [])].map((g) => [g.id, g]),
  );
  const options = outfit.vp_outfit_pieces.map((piece) => {
    const item = catalog.get(piece.garment_id);
    return {
      value: piece.garment_id,
      label:
        item?.name ??
        outfit.saved_pieces?.find((p) => p.id === piece.garment_id)?.name ??
        slotLabels[piece.category],
      hint:
        item?.catalog_state === "wishlist"
          ? slotLabels[piece.category] + " · Proposed"
          : slotLabels[piece.category],
      disabled: !item || (!item.available && item.catalog_state !== "wishlist"),
    };
  });
  const stale =
    base.id !== outfit.id ||
    base.version !== (outfit.adjustment_version ?? null);
  const canSend = Boolean(draft.trim() || swapIds.length) && !stale;
  const title =
    data.day === data.today
      ? "Adjust today’s outfit"
      : "Adjust tomorrow’s outfit";

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSend || busy) return;
    void task.run(async () => {
      requestId.current ??= crypto.randomUUID();
      const version = requestId.current;
      const names = options
        .filter((o) => swapIds.includes(o.value))
        .map((o) => o.label);
      const request = [
        names.length
          ? "Swap " + new Intl.ListFormat("en").format(names) + "."
          : "",
        draft.trim(),
      ]
        .filter(Boolean)
        .join(" ");
      let saved;
      try {
        saved = await api<{ id: string; explanation: string }>(
          "outfits",
          jsonPost({
            action: "adjust",
            day: outfit.day,
            outfit: base.id,
            version: base.version,
            request_id: version,
            prompt: draft.trim(),
            swap_ids: swapIds,
          }),
        );
      } catch (error) {
        await refresh();
        throw error;
      }
      await refresh();
      setBase({ id: saved.id, version });
      setTurns((previous) => [
        ...previous,
        {
          id: version,
          request,
          answer: saved.explanation || "Your outfit has been updated.",
        },
      ]);
      setSwapIds([]);
      setDraft("");
      requestId.current = null;
      requestAnimationFrame(() => promptField.current?.focus());
    });
  }

  return (
    <Dialog
      open
      title={title}
      aria-label={title}
      onClose={busy ? undefined : close}
      footer={
        <ButtonContainer align="end">
          {mode === "prompt" ? (
            <Button
              type="submit"
              form={formId}
              loading={task.pending}
              disabled={!canSend}
            >
              Update outfit
            </Button>
          ) : (
            <Button
              type="submit"
              form={piecesFormId}
              loading={manualTask.pending}
              disabled={!canSavePieces}
            >
              Save outfit
            </Button>
          )}
          <Button variant="secondary" onClick={close} disabled={busy}>
            {turns.length ? "Done" : "Cancel"}
          </Button>
        </ButtonContainer>
      }
    >
      <Tabs
        value={mode}
        onChange={(next) => {
          if (!busy) setMode(next);
        }}
        equalHeight
      >
        <TabList>
          <Tab value="prompt">Describe a change</Tab>
          <Tab value="pieces">Choose pieces</Tab>
        </TabList>
        <TabPanel value="prompt">
          <form id={formId} onSubmit={submit}>
            <Stack gap={16}>
              {turns.length > 0 && (
                <Stack role="log" aria-label="Outfit conversation" gap={12}>
                  {turns.map((turn) => (
                    <Stack key={turn.id} gap={4}>
                      <Paragraph>
                        <strong>You</strong> · {turn.request}
                      </Paragraph>
                      <Paragraph>
                        <strong>Stylist</strong> · {turn.answer}
                      </Paragraph>
                    </Stack>
                  ))}
                </Stack>
              )}
              <TextareaField
                ref={promptField}
                label="What would you like to change?"
                hint={
                  turns.length
                    ? "What else would you like to try?"
                    : "For example, “Keep the sweater, but dress this up for dinner.”"
                }
                rows={3}
                maxLength={maxOutfitBrief}
                value={draft}
                disabled={busy}
                onChange={(event) => {
                  setDraft(event.target.value);
                  requestId.current = null;
                }}
              />
              <ChipGroup label="Quick changes" size="sm">
                {adjustmentIdeas.map(({ label, prompt }) => (
                  <Chip
                    key={label}
                    title={label}
                    disabled={
                      busy ||
                      draft.includes(prompt) ||
                      (draft.trim() + " " + prompt).trim().length >
                        maxOutfitBrief
                    }
                    onClick={() => {
                      setDraft((current) =>
                        [current.trim(), prompt].filter(Boolean).join(" "),
                      );
                      requestId.current = null;
                      promptField.current?.focus();
                    }}
                  />
                ))}
              </ChipGroup>
              {!!options.length && (
                <CheckboxGroup
                  label="Pieces to swap (optional)"
                  size="compact"
                  disabled={busy}
                  hint="Check the pieces you want replaced. The stylist will keep the rest of your outfit."
                  options={options}
                  value={swapIds}
                  onChange={(ids) => {
                    setSwapIds(ids);
                    requestId.current = null;
                  }}
                />
              )}
              {stale && (
                <Stack gap={8} align="start">
                  <Paragraph role="status">
                    A newer version of your outfit is ready.
                  </Paragraph>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSwapIds((ids) =>
                        ids.filter((id) =>
                          options.some((o) => o.value === id && !o.disabled),
                        ),
                      );
                      setBase({
                        id: outfit.id,
                        version: outfit.adjustment_version ?? null,
                      });
                      requestId.current = null;
                    }}
                  >
                    Use latest outfit
                  </Button>
                </Stack>
              )}
              <ErrorNote message={task.error} />
              {task.error && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setMode("pieces")}
                >
                  Choose pieces
                </Button>
              )}
            </Stack>
          </form>
        </TabPanel>
        <TabPanel value="pieces">
          <OutfitPiecesForm
            key={outfit.id + (outfit.adjustment_version ?? "")}
            initial={outfit}
            occasion={outfit.occasion}
            data={data}
            api={api}
            refresh={refresh}
            close={close}
            task={manualTask}
            formId={piecesFormId}
            onCanSave={setCanSavePieces}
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
      footer={
        <ButtonContainer align="end">
          <Button disabled={!id || task.pending} onClick={save}>
            Save location
          </Button>
          <Button variant="secondary" disabled={task.pending} onClick={close}>
            Cancel
          </Button>
        </ButtonContainer>
      }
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
