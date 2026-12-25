"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  sortWardrobe,
  wardrobeOrder,
  wardrobeOrders,
} from "../lib/wardrobe-sort";
import {
  slotLabels,
  slots,
  starRatings,
  type Garment,
  type Workspace,
} from "../lib/wardrobe";
import {
  Autocomplete,
  Button,
  ButtonContainer,
  Card,
  ChoiceGroup,
  Dialog,
  ErrorNote,
  FieldRow,
  Grid,
  Heading,
  MessageEmptyState,
  Paragraph,
  SearchField,
  SelectField,
  Slider,
  Stack,
  Swatch,
  Switch,
  TextareaField,
  TextField,
  useAction,
  type Actions,
} from "./ui";

import { GarmentWearNotes } from "./OutfitVerification";
import { resizePhoto } from "./resize-photo";
import { GarmentImageEditor, InventoryImport } from "./WardrobeImages";
const affinityLabels: Record<number, string> = {
  1: "Disposable",
  2: "Placeholder",
  3: "Content",
  4: "Favorite",
  5: "Signature",
};
const ratingDetents = [
  { value: 0, label: "–" },
  ...starRatings.map((stars) => ({ value: stars, label: String(stars) })),
];
const categoryOptions = slots.map((value) => ({
  value,
  label: slotLabels[value],
}));
function ratingLabel(stars: number) {
  if (!stars) return "Unrated";
  return [stars + (stars === 1 ? " star" : " stars"), affinityLabels[stars]]
    .filter(Boolean)
    .join(" · ");
}
function GarmentForm({
  garment,
  garments,
  live,
  aiEnabled,
  api,
  refresh,
  close,
}: Actions & {
  garment: Garment | null;
  garments: Garment[];
  live?: Garment;
  aiEnabled: boolean;
  close: () => void;
}) {
  const [imageOpen, setImageOpen] = useState(false);
  const [available, setAvailable] = useState(garment?.available ?? true);
  const [categoryError, setCategoryError] = useState(false);
  const [rating, setRating] = useState(garment?.rating ?? 0);
  const [brand, setBrand] = useState(garment?.brand ?? "");
  const brands = useMemo(() => {
    const names = new Map<string, string>();
    for (const garment of garments) {
      const name = garment.brand?.trim();
      if (name && !names.has(name.toLowerCase()))
        names.set(name.toLowerCase(), name);
    }
    return [...names.values()].sort((a, b) => a.localeCompare(b));
  }, [garments]);
  const [removePhoto, setRemovePhoto] = useState(false);
  const task = useAction();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (!form.has("category")) {
      setCategoryError(true);
      e.currentTarget
        .querySelector<HTMLInputElement>('input[name="category"]')
        ?.focus();
      return;
    }
    await task.run(async () => {
      form.set("available", String(available));
      form.set("rating", rating ? String(rating) : "");
      const entered = brand.trim();
      form.set(
        "brand",
        brands.find((b) => b.toLowerCase() === entered.toLowerCase()) ??
          entered,
      );
      if (garment) {
        form.set("id", garment.id);
        const editableFields = [
          "name",
          "brand",
          "rating",
          "category",
          "color",
          "note",
          "available",
          "photo_path",
        ] as const;
        const current =
          live && editableFields.every((key) => live[key] === garment[key])
            ? live
            : garment;
        form.set("updated_at", current.updated_at);
      }
      form.set("remove_photo", String(removePhoto));
      const file = form.get("photo");
      if (file instanceof File && file.size)
        form.set("photo", await resizePhoto(file));
      await api("garments", { method: "POST", body: form });
      await refresh();
      close();
    });
  }
  return (
    <Dialog
      open
      title={
        imageOpen ? "Garment image" : garment ? "Edit garment" : "Add garment"
      }
      onClose={task.pending ? undefined : close}
    >
      {imageOpen && live && (
        <GarmentImageEditor
          garment={live}
          api={api}
          refresh={refresh}
          back={() => setImageOpen(false)}
        />
      )}
      <form onSubmit={submit} hidden={imageOpen}>
        <Stack gap={16}>
          {live && (
            <Stack gap={8} align="start">
              {live.generated_url && (
                <figure className="catalog-figure">
                  <img src={live.generated_url} alt={live.name} />
                  <Paragraph as="figcaption" size="sm" color="muted">
                    AI illustration
                  </Paragraph>
                </figure>
              )}
              {aiEnabled && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setImageOpen(true)}
                >
                  {live.generated_url ? "Edit image" : "Create image"}
                </Button>
              )}
              {live.code && (
                <Paragraph size="sm" color="muted">
                  {[
                    live.code,
                    live.source_details?.material,
                    live.source_details?.size,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Paragraph>
              )}
            </Stack>
          )}
          <TextField
            name="name"
            label="Garment name"
            required
            defaultValue={garment?.name}
            maxLength={100}
          />
          <div
            onInputCapture={(event) => {
              // A custom brand remains valid when the wearer simply tabs away or saves.
              const input = event.target;
              if (input instanceof HTMLInputElement) {
                if (input.value.length > 120)
                  input.value = input.value.slice(0, 120);
                setBrand(input.value);
              }
            }}
          >
            <Autocomplete
              name="brand"
              label="Brand"
              hint="Choose a wardrobe brand or type a new one."
              options={brands}
              value={brand}
              allowCreate
              maxVisible={8}
              onChange={(value) => {
                if (typeof value === "string") setBrand(value);
              }}
            />
          </div>
          <Stack gap={4}>
            <Slider
              label="Star rating"
              detents={ratingDetents}
              value={rating}
              onChange={setRating}
              formatValue={ratingLabel}
              aria-describedby="rating-hint"
            />
            <Paragraph size="sm">{ratingLabel(rating)}</Paragraph>
            <Paragraph id="rating-hint" size="sm" color="muted">
              Higher-rated pieces appear more often in suitable outfits.
            </Paragraph>
          </Stack>
          <ChoiceGroup
            name="category"
            label="Category"
            required
            columns={{ xs: 2, sm: 3 }}
            size="compact"
            options={categoryOptions}
            defaultValue={garment?.category}
            error={categoryError ? "Choose a category." : undefined}
            onChange={() => setCategoryError(false)}
          />
          <TextField
            name="color"
            label="Color"
            defaultValue={garment?.color}
            maxLength={100}
          />
          <TextareaField
            name="note"
            label="Fit and style notes"
            defaultValue={garment?.note}
            rows={3}
            maxLength={1200}
            showCount={false}
          />
          {garment && <GarmentWearNotes id={garment.id} api={api} />}
          <Switch
            label="Available to wear"
            checked={available}
            onChange={setAvailable}
          />
          {garment?.photo_url && !removePhoto && (
            <Stack
              direction="row"
              align="center"
              gap={16}
              className="edit-photo"
            >
              <img src={garment.photo_url} alt={garment.name} />
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => setRemovePhoto(true)}
              >
                Remove photo
              </Button>
            </Stack>
          )}
          <TextField
            type="file"
            name="photo"
            accept="image/*"
            label={
              garment?.photo_url && !removePhoto
                ? "Replace photo (optional)"
                : "Add a photo (optional)"
            }
          />
          <ErrorNote message={task.error} />
          <ButtonContainer align="end">
            <Button type="submit" loading={task.pending}>
              Save garment
            </Button>
            <Button
              variant="secondary"
              type="button"
              disabled={task.pending}
              onClick={close}
            >
              Cancel
            </Button>
          </ButtonContainer>
        </Stack>
      </form>
    </Dialog>
  );
}
export function Wardrobe(props: Actions & { data: Workspace }) {
  const { data } = props;
  const sort = wardrobeOrder(useSearchParams().get("sort"));
  function changeSort(value: string) {
    const url = new URL(window.location.href);
    if (value === "name-asc") url.searchParams.delete("sort");
    else url.searchParams.set("sort", value);
    window.history.replaceState(null, "", url);
  }
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Garment | null | undefined>(undefined);
  const [importOpen, setImportOpen] = useState(false);
  const [importResult, setImportResult] = useState("");
  const garments = sortWardrobe(
    data.garments.filter(
      (g) =>
        (!category || g.category === category) &&
        [
          g.name,
          g.color,
          g.code,
          g.note,
          g.brand,
          g.source_details?.material,
          g.source_details?.description,
        ].some((v) => v?.toLowerCase().includes(query.trim().toLowerCase())),
    ),
    sort,
  );
  return (
    <Stack gap={24}>
      <Stack direction="row" justify="between" align="center" wrap gap={16}>
        <Stack gap={8}>
          <Heading as="h1" size={{ xs: "xl", lg: "xxl" }}>
            Wardrobe
          </Heading>
          <Paragraph color="muted">
            {data.garments.length}{" "}
            {data.garments.length === 1 ? "piece" : "pieces"} ·{" "}
            {data.garments.filter((g) => g.available).length} available to wear
          </Paragraph>
        </Stack>
        <Stack direction="row" align="center" wrap gap={8}>
          <Button variant="secondary" onClick={() => setImportOpen(true)}>
            Import wardrobe
          </Button>
          <Button icon="add" onClick={() => setEditing(null)}>
            Add garment
          </Button>
        </Stack>
      </Stack>
      {importResult && <Paragraph role="status">{importResult}</Paragraph>}
      <FieldRow className="catalog-filters">
        <SearchField
          label="Search wardrobe"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <SelectField
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          {slots.map((s) => (
            <option key={s} value={s}>
              {slotLabels[s]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Sort wardrobe"
          value={sort}
          onChange={(e) => changeSort(e.target.value)}
        >
          {Object.entries(wardrobeOrders).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </FieldRow>
      {garments.length ? (
        <Grid
          role="list"
          aria-label="Garments"
          columns={{ xs: 2, md: 3, lg: 4, xl: 6 }}
          gap={16}
        >
          {garments.map((g) => (
            <div role="listitem" key={g.id}>
              <Card variant="navigation" onClick={() => setEditing(g)}>
                <Stack gap={12}>
                  <span className="visually-hidden">Edit garment</span>
                  <span className="garment-visual">
                    {g.generated_url || g.photo_url ? (
                      <img
                        src={g.generated_url || g.photo_url}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <Swatch color={g.color} />
                    )}
                  </span>
                  <Stack as="span" gap={4} className="tile-content">
                    <Paragraph as="span" size="sm" color="muted">
                      {slotLabels[g.category]}
                      {g.generated_url ? " · AI illustration" : ""}
                      {!g.available ? " · Unavailable" : ""}
                    </Paragraph>
                    <Paragraph as="strong" weight="semibold">
                      {g.name}
                    </Paragraph>
                    {(g.brand || g.color) && (
                      <Paragraph as="span" size="sm" color="muted">
                        {[g.brand, g.color].filter(Boolean).join(" · ")}
                      </Paragraph>
                    )}
                    {g.rating != null && (
                      <Paragraph as="span" size="sm">
                        <span aria-hidden="true">★ </span>
                        {g.rating}
                        <span aria-hidden="true">/5</span>
                        <span className="visually-hidden"> out of 5 stars</span>
                      </Paragraph>
                    )}
                    {sort.startsWith("rating-") && g.rating == null && (
                      <Paragraph as="span" size="sm">
                        Unrated
                      </Paragraph>
                    )}
                    {sort.startsWith("worn-") && (
                      <Paragraph as="span" size="sm">
                        {g.last_worn ? (
                          <>
                            Last worn{" "}
                            <time dateTime={g.last_worn}>
                              {new Date(
                                g.last_worn + "T12:00:00",
                              ).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </time>
                          </>
                        ) : (
                          "Never worn"
                        )}
                      </Paragraph>
                    )}
                  </Stack>
                </Stack>
              </Card>
            </div>
          ))}
        </Grid>
      ) : (
        <MessageEmptyState
          icon="search"
          title={
            data.garments.length
              ? "No matching garments"
              : "Add your first garment"
          }
          description={
            data.garments.length
              ? "Try another search or category."
              : "Start with a top, a bottom and a pair of shoes."
          }
        />
      )}
      {editing !== undefined && (
        <GarmentForm
          {...props}
          garment={editing}
          garments={data.garments}
          live={
            editing ? data.garments.find((g) => g.id === editing.id) : undefined
          }
          aiEnabled={data.aiEnabled}
          close={() => setEditing(undefined)}
        />
      )}
      {importOpen && (
        <InventoryImport
          {...props}
          close={() => setImportOpen(false)}
          imported={setImportResult}
        />
      )}
    </Stack>
  );
}
