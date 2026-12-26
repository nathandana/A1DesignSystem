"use client";
import { garmentDetailImage } from "../lib/garment-photos";
import { useId, useEffect, useMemo, useState } from "react";
import { ShoppingAssistant } from "./ShoppingAssistant";
import { useMobile } from "./useMobile";
import { useSearchParams } from "next/navigation";
import {
  sortWardrobe,
  wardrobeOrder,
  wardrobeOrders,
} from "../lib/wardrobe-sort";
import {
  localDay,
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
  garmentGridColumns,
  Heading,
  IconButton,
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

import {
  commonMaterials,
  commonTags,
  garmentDetails,
  subcategories,
  type GarmentDetails,
} from "../lib/garment-details";
import type { GarmentDraft } from "../lib/studio";
import { PromptGarment } from "./PromptGarment";
import { GarmentCare } from "./GarmentCare";
import { GarmentGallery } from "./GarmentGallery";
import type { CustomCategory } from "../lib/wardrobe";
import { jsonPost } from "./ui";
import { ItemActions } from "./ItemActions";
import { FitCheck } from "./FitCheck";
import { Link, DefinitionList } from "./ui";
import { GarmentWearNotes } from "./OutfitVerification";
import { resizePhoto } from "./resize-photo";
import { IllustrationEdits, InventoryImport } from "./WardrobeImages";
import { SizeSelect } from "./SizeSelect";
import {
  garmentSizeField,
  retailSizeOptions,
  standardSize,
} from "../lib/retail-sizes";
import { garmentConditions } from "../lib/garment-condition";
import { emptySizing, type Sizing } from "../lib/sizing";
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
export function GarmentForm({
  draft,
  draftPhoto,
  destination = "wardrobe",
  customCategories = [],
  garment: initialGarment,
  backHref,
  garments,
  live,
  api,
  refresh,
  close,
}: Actions & {
  garment: Garment | null;
  backHref?: string;
  draft?: Partial<GarmentDraft>;
  draftPhoto?: File;
  destination?: "wardrobe" | "wishlist" | "shopping";
  customCategories?: CustomCategory[];
  garments: Garment[];
  live?: Garment;
  close: () => void;
}) {
  const formId = useId();
  const [garment] = useState(initialGarment);
  const condition =
    garment?.source_details?.condition ?? draft?.condition ?? "";
  const legacy =
    condition && !garmentConditions.some((value) => value === condition);
  const initialDetails = garment
    ? garmentDetails(garment)
    : {
        materials: draft?.materials ?? [],
        tags: draft?.tags ?? [],
        subcategory: draft?.subcategory ?? "",
      };
  const [details, setDetails] = useState<GarmentDetails>(initialDetails);
  const [collection, setCollection] = useState(
    garment?.source_details?.collection?.id ?? "",
  );
  const [createCategory, setCreateCategory] = useState(false),
    [categoryName, setCategoryName] = useState("");
  const [category, setCategory] = useState(
    garment?.category ?? draft?.category,
  );
  const [sizing, setSizing] = useState<Sizing>(emptySizing);
  useEffect(() => {
    let active = true;
    api<Sizing>("sizing")
      .then((p) => {
        if (active) setSizing(p);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [api]);
  const sizeKey = garmentSizeField(category, details.subcategory);
  const system =
    category === "shoes" || category === "socks"
      ? sizing.shoeSystem
      : sizing.clothingSystem;
  const presets = retailSizeOptions(sizeKey, system);
  const usual = sizing.sizes[sizeKey];
  const sizeOptions =
    usual && !presets.includes(usual) ? [usual, ...presets] : presets;
  const [size, setSize] = useState(() =>
    standardSize(
      garment?.source_details?.size_override ??
        garment?.source_details?.size ??
        draft?.size ??
        "",
      sizeOptions,
    ),
  );
  const [available, setAvailable] = useState(garment?.available ?? true);
  const [categoryError, setCategoryError] = useState(false);
  const [rating, setRating] = useState(garment?.rating ?? 0);
  const [brand, setBrand] = useState(garment?.brand ?? draft?.brand ?? "");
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
    if (!category) {
      setCategoryError(true);
      e.currentTarget
        .querySelector<HTMLInputElement>('input[name="category"]')
        ?.focus();
      return;
    }
    await task.run(async () => {
      const custom = createCategory
        ? await api<CustomCategory>(
            "wardrobe-categories",
            jsonPost({ name: categoryName }),
          )
        : null;
      form.set("collection", custom?.id ?? collection);
      if (!garment) form.set("destination", destination);
      form.set("details", JSON.stringify(details));
      form.set("size_override", standardSize(size, sizeOptions));
      if (category) form.set("category", category);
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
          live &&
          JSON.stringify(live.source_details) ===
            JSON.stringify(garment.source_details) &&
          editableFields.every((key) => live[key] === garment[key])
            ? live
            : garment;
        form.set("updated_at", current.updated_at);
      }
      form.set("remove_photo", String(removePhoto));
      const file = form.get("photo");
      if (file instanceof File && file.size)
        form.set("photo", await resizePhoto(file));
      else if (draftPhoto) form.set("photo", await resizePhoto(draftPhoto));
      await api("garments", { method: "POST", body: form });
      await refresh();
      close();
    });
  }
  const itemLabel =
    destination === "wardrobe" ? "garment" : destination + " item";
  const title = (garment ? "Edit " : "Add ") + itemLabel;
  const actions = (
    <ButtonContainer align="end">
      <Button type="submit" form={formId} loading={task.pending}>
        {"Save " + itemLabel}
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
  );
  const formContent = (
    <form id={formId} onSubmit={submit}>
      <Stack gap={16}>
        {live?.code && (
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
        <TextField
          name="name"
          label="Garment name"
          required
          defaultValue={garment?.name ?? draft?.name}
          maxLength={100}
        />
        <TextField
          name="brand"
          label="Brand"
          hint="Choose a wardrobe brand or type a new one."
          list={formId + "-brands"}
          autoComplete="off"
          value={brand}
          maxLength={120}
          onChange={(event) => setBrand(event.target.value)}
        />
        <datalist id={formId + "-brands"}>
          {brands.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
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
          options={[
            ...categoryOptions,
            ...customCategories.map((c) => ({ value: c.id, label: c.name })),
          ]}
          value={collection || category}
          error={categoryError ? "Choose a category." : undefined}
          onChange={(v) => {
            setCategoryError(false);
            setCreateCategory(false);
            if (customCategories.some((c) => c.id === v)) {
              setCollection(v as string);
            } else {
              setCollection("");
              setCategory(v as Garment["category"]);
              setDetails({ ...details, subcategory: "" });
            }
          }}
        />
        <Button
          variant="tertiary"
          size="sm"
          type="button"
          onClick={() => {
            setCreateCategory(!createCategory);
            if (!category) setCategory("other");
          }}
        >
          {createCategory
            ? "Choose an existing category"
            : "Create a custom category"}
        </Button>
        {createCategory && (
          <TextField
            label="New category name"
            maxLength={80}
            required
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
          />
        )}
        {(collection || createCategory) && (
          <SelectField
            label="Outfit role"
            required
            value={category ?? ""}
            onChange={(e) => {
              setCategory(e.target.value as Garment["category"]);
              setCategoryError(false);
            }}
          >
            <option value="">Choose an outfit role</option>
            {categoryOptions.map((c) => (
              <option value={c.value} key={c.value}>
                {c.label}
              </option>
            ))}
          </SelectField>
        )}
        <TextField
          label="Subcategory"
          list="garment-subcategories"
          value={details.subcategory}
          onChange={(e) =>
            setDetails({ ...details, subcategory: e.target.value })
          }
          maxLength={100}
        />
        <datalist id="garment-subcategories">
          {(category ? subcategories[category] : []).map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        <Autocomplete
          multiple
          allowCreate
          label="Materials"
          hint="Select fibers or add a custom material."
          options={[...new Set([...commonMaterials, ...details.materials])]}
          value={details.materials}
          onChange={(v) => {
            if (Array.isArray(v)) setDetails({ ...details, materials: v });
          }}
        />
        <Autocomplete
          multiple
          allowCreate
          label="Style tags"
          options={[
            ...new Set([
              ...commonTags,
              ...garments.flatMap((g) => garmentDetails(g).tags),
              ...details.tags,
            ]),
          ]}
          value={details.tags}
          onChange={(v) => {
            if (Array.isArray(v)) setDetails({ ...details, tags: v });
          }}
        />
        <TextField
          type="date"
          name="date_added"
          label="Date added"
          required
          defaultValue={garment?.date_added || localDay()}
        />
        <SizeSelect
          label="Size"
          value={size}
          options={sizeOptions}
          onChange={setSize}
          maxLength={100}
        />
        <SelectField
          label="Condition"
          name="condition"
          defaultValue={condition}
        >
          <option value="">Not specified</option>
          {garmentConditions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
          {legacy && (
            <option value={condition}>Previously saved · {condition}</option>
          )}
        </SelectField>
        <TextField
          name="color"
          label="Color"
          defaultValue={garment?.color ?? draft?.color}
          maxLength={100}
        />
        <TextareaField
          name="note"
          label="Fit and style notes"
          defaultValue={garment?.note ?? draft?.note}
          rows={3}
          maxLength={1200}
          showCount={false}
        />
        {garment && <GarmentWearNotes id={garment.id} api={api} />}
        {destination === "wardrobe" && (
          <Switch
            label="Available to wear"
            checked={available}
            onChange={setAvailable}
          />
        )}
        {garment?.photo_url && !removePhoto && (
          <Stack direction="row" align="center" gap={16} className="edit-photo">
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
              ? "New cover photo (optional)"
              : "Add a photo (optional)"
          }
        />
        <ErrorNote message={task.error} />
        {garment && actions}
      </Stack>
    </form>
  );
  if (garment)
    return (
      <Stack className="garment-editor-page" gap={24}>
        <Stack align="start" gap={8}>
          {backHref && <Link href={backHref}>Back</Link>}
          <Heading as="h1">{title}</Heading>
          <Paragraph>{garment.name}</Paragraph>
        </Stack>
        {formContent}
      </Stack>
    );
  return (
    <Dialog
      open
      title={title}
      aria-label={title}
      onClose={task.pending ? undefined : close}
      footer={actions}
    >
      {formContent}
    </Dialog>
  );
}
export function Wardrobe(
  props: Actions & {
    data: Workspace;
    garmentId?: string;
    editGarment?: boolean;
  },
) {
  const categoryFormId = useId();
  const { data } = props;
  const mobile = useMobile();
  const search = useSearchParams();
  const sort = wardrobeOrder(search.get("sort"));
  function changeSort(value: string) {
    const url = new URL(window.location.href);
    if (value === "name-asc") url.searchParams.delete("sort");
    else url.searchParams.set("sort", value);
    window.history.replaceState(null, "", url);
  }
  const [query, setQuery] = useState(search.get("q") ?? "");
  const [category, setCategory] = useState(search.get("category") ?? "");
  const [analyzing, setAnalyzing] = useState(
    search.get("analyze") === "1" && data.aiEnabled && !!data.garments.length,
  );
  const [analysisNotice, setAnalysisNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [newCategory, setNewCategory] = useState(false),
    [categoryName, setCategoryName] = useState("");
  const categoryTask = useAction();
  const [preview, setPreview] = useState<string | null>(null);
  function addGarment() {
    setDraft(undefined);
    setPhoto(undefined);
    if (data.aiEnabled) setPromptOpen(true);
    else setAdding(true);
  }
  const [promptOpen, setPromptOpen] = useState(false);
  const [draft, setDraft] = useState<GarmentDraft>();
  const [photo, setPhoto] = useState<File>();
  const [importOpen, setImportOpen] = useState(false);
  const [importResult, setImportResult] = useState("");
  const garments = sortWardrobe(
    data.garments.filter(
      (g) =>
        (!category ||
          (g.source_details?.collection?.id ?? g.category) === category) &&
        [
          g.name,
          g.source_details?.collection?.name,
          g.color,
          g.code,
          g.note,
          g.brand,
          ...garmentDetails(g).materials,
          ...garmentDetails(g).tags,
          garmentDetails(g).subcategory,
          g.source_details?.material,
          g.source_details?.description,
        ].some((v) => v?.toLowerCase().includes(query.trim().toLowerCase())),
    ),
    sort,
  );
  const full = props.garmentId
    ? data.garments.find((g) => g.id === props.garmentId)
    : null;
  const quick = data.garments.find((g) => g.id === preview);
  const listParams = new URLSearchParams();
  if (query) listParams.set("q", query);
  if (category) listParams.set("category", category);
  if (sort !== "name-asc") listParams.set("sort", sort);
  const suffix = listParams.size ? "?" + listParams : "";
  const editForm = adding ? (
    <GarmentForm
      {...props}
      garment={null}
      customCategories={data.customCategories}
      draft={draft}
      draftPhoto={photo}
      garments={data.garments}
      close={() => setAdding(false)}
    />
  ) : null;
  if (props.editGarment && full) {
    const origin = search.get("from");
    const backHref =
      origin === "wardrobe"
        ? "/wardrobe" + suffix
        : origin === "today" || origin === "tomorrow"
          ? "/?tab=" + origin
          : "/wardrobe/" + full.id;
    return (
      <GarmentForm
        key={full.id}
        {...props}
        garment={full}
        live={full}
        backHref={backHref}
        garments={data.garments}
        customCategories={data.customCategories}
        close={() => window.location.replace(backHref)}
      />
    );
  }
  if (props.garmentId)
    return (
      <Stack gap={24}>
        <Stack gap={8} align="start">
          <Link href="/wardrobe">Wardrobe</Link>
          <Heading as="h1">{full?.name ?? "Garment unavailable"}</Heading>
        </Stack>
        {full && (
          <>
            <Grid columns={{ xs: 1, md: 2 }} gap={24} alignItems="start">
              <GarmentGallery
                garment={full}
                aiEnabled={data.aiEnabled}
                api={props.api}
                refresh={props.refresh}
              />
              <Stack gap={16}>
                <ButtonContainer>
                  <Button as="a" href={"/wardrobe/" + full.id + "/edit"}>
                    Edit garment
                  </Button>
                </ButtonContainer>
                <GarmentRecord garment={full} large />
                <ItemActions
                  item={full}
                  api={props.api}
                  refresh={props.refresh}
                  done={(a) =>
                    window.location.assign(
                      a === "wishlist" ? "/wishlist" : "/wardrobe",
                    )
                  }
                />
                <GarmentCare
                  key={full.id}
                  garment={full}
                  api={props.api}
                  refresh={props.refresh}
                  aiEnabled={data.aiEnabled}
                />
                <GarmentWearNotes id={full.id} api={props.api} />
                <FitCheck garment={full} data={data} api={props.api} />
              </Stack>
            </Grid>
          </>
        )}
      </Stack>
    );
  const summary = (
    <Paragraph color="muted">
      {data.garments.length} {data.garments.length === 1 ? "piece" : "pieces"} ·{" "}
      {data.garments.filter((g) => g.available).length} available to wear
    </Paragraph>
  );
  return (
    <Stack gap={24}>
      <Stack gap={8}>
        <Stack
          direction="row"
          justify="between"
          align="center"
          gap={8}
          wrap={!mobile}
        >
          <Stack gap={8}>
            <Heading as="h1" size={{ xs: "lg", sm: "xl", lg: "xxl" }}>
              Wardrobe
            </Heading>
            {!mobile && summary}
          </Stack>
          <Stack direction="row" align="center" gap={8} wrap={!mobile}>
            {mobile ? (
              <>
                <IconButton
                  label="Create category"
                  icon="create_new_folder"
                  variant="secondary"
                  aria-haspopup="dialog"
                  onClick={() => setNewCategory(true)}
                />
                <IconButton
                  label="Import wardrobe"
                  icon="upload"
                  variant="secondary"
                  aria-haspopup="dialog"
                  onClick={() => setImportOpen(true)}
                />
                <IconButton
                  label="Add garment"
                  icon="add"
                  variant="secondary"
                  aria-haspopup="dialog"
                  onClick={addGarment}
                />
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  onClick={() => setNewCategory(true)}
                >
                  Create category
                </Button>
                <Button variant="secondary" onClick={() => setImportOpen(true)}>
                  Import wardrobe
                </Button>
                <Button icon="add" onClick={addGarment}>
                  Add garment
                </Button>
              </>
            )}
          </Stack>
        </Stack>
        {mobile && summary}
        {!!data.garments.length && (
          <Stack align="start">
            <Button
              variant="secondary"
              icon="auto_awesome"
              aria-haspopup="dialog"
              disabled={!data.aiEnabled}
              onClick={() => {
                setAnalysisNotice("");
                setAnalyzing(true);
              }}
            >
              Analyze wardrobe
            </Button>
          </Stack>
        )}
        {analyzing && (
          <ShoppingAssistant
            api={props.api}
            mode="wardrobe_review"
            wishlist
            close={() => setAnalyzing(false)}
            saved={async (count, selected) => {
              await props.refresh();
              setAnalyzing(false);
              setAnalysisNotice(
                count === selected
                  ? count === 1
                    ? "One piece saved to Wishlist."
                    : count + " pieces saved to Wishlist."
                  : count +
                      " of " +
                      selected +
                      " pieces saved. Review your wishlist for changes.",
              );
            }}
          />
        )}
        {analysisNotice && (
          <Paragraph role="status">
            {analysisNotice} <Link href="/wishlist">View wishlist</Link>
          </Paragraph>
        )}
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
          {data.customCategories?.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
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
          columns={garmentGridColumns}
          gap={16}
        >
          {garments.map((g) => (
            <div role="listitem" key={g.id} className="wardrobe-card-slot">
              <Card variant="navigation" onClick={() => setPreview(g.id)}>
                <Stack gap={12}>
                  <span className="visually-hidden">Preview garment</span>
                  <span className="garment-visual catalog-card-media">
                    {garmentDetailImage(g) ? (
                      <img src={garmentDetailImage(g)} alt="" loading="lazy" />
                    ) : (
                      <Swatch color={g.color} />
                    )}
                  </span>
                  <Stack as="span" gap={4} className="tile-content">
                    {g.previewPending && !g.generated_url && (
                      <Paragraph
                        as="span"
                        size="sm"
                        color="muted"
                        role="status"
                      >
                        Creating preview…
                      </Paragraph>
                    )}
                    <Paragraph as="span" size="sm" color="muted">
                      {g.source_details?.collection?.name ||
                        slotLabels[g.category]}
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
      {editForm}
      {newCategory && (
        <Dialog
          open
          title="Create category"
          aria-label="Create category"
          onClose={
            categoryTask.pending ? undefined : () => setNewCategory(false)
          }
          footer={
            <ButtonContainer align="end">
              <Button
                loading={categoryTask.pending}
                type="submit"
                form={categoryFormId}
              >
                Save category
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={categoryTask.pending}
                onClick={() => setNewCategory(false)}
              >
                Cancel
              </Button>
            </ButtonContainer>
          }
        >
          <form
            id={categoryFormId}
            onSubmit={(e) => {
              e.preventDefault();
              void categoryTask.run(async () => {
                const c = await props.api<CustomCategory>(
                  "wardrobe-categories",
                  jsonPost({ name: categoryName }),
                );
                await props.refresh();
                setCategoryName("");
                setNewCategory(false);
                setImportResult(
                  c.name +
                    " is ready. Edit a garment to move it into this category.",
                );
              });
            }}
          >
            <Stack gap={12}>
              <TextField
                label="Category name"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                maxLength={80}
                required
              />
              <ErrorNote message={categoryTask.error} />
            </Stack>
          </form>
        </Dialog>
      )}
      {promptOpen && (
        <PromptGarment
          api={props.api}
          close={() => setPromptOpen(false)}
          manual={() => {
            setPromptOpen(false);
            setAdding(true);
          }}
          review={(d, f) => {
            setDraft(d);
            setPhoto(f);
            setPromptOpen(false);
            setAdding(true);
          }}
        />
      )}
      {quick && (
        <Dialog
          open
          title={quick.name}
          aria-label={quick.name}
          onClose={() => setPreview(null)}
          footer={
            <ButtonContainer align="end">
              <Button as="a" href={"/wardrobe/" + quick.id}>
                Open full details
              </Button>
              <Button
                as="a"
                variant="secondary"
                href={
                  "/wardrobe/" +
                  quick.id +
                  "/edit?" +
                  new URLSearchParams([...listParams, ["from", "wardrobe"]])
                }
              >
                Edit garment
              </Button>
            </ButtonContainer>
          }
        >
          <Stack gap={16}>
            <GarmentRecord
              garment={quick}
              editIllustration={data.aiEnabled ? props : undefined}
            />
            <ItemActions
              item={quick}
              api={props.api}
              refresh={props.refresh}
              done={(a) => {
                setPreview(null);
                setImportResult(
                  a === "wishlist" ? "Moved to Wishlist." : "Item deleted.",
                );
              }}
            />
          </Stack>
        </Dialog>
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
export function GarmentRecord({
  garment: g,
  large = false,
  editIllustration,
}: {
  garment: Garment;
  large?: boolean;
  editIllustration?: Actions;
}) {
  const d = garmentDetails(g),
    url = garmentDetailImage(g);
  const fields = [
    [
      "Category",
      [
        g.source_details?.collection?.name || slotLabels[g.category],
        d.subcategory,
      ]
        .filter(Boolean)
        .join(" · "),
    ],
    ["Brand", g.brand],
    ["Color", g.color],
    ["Materials", d.materials.join(", ")],
    ["Style tags", d.tags.join(", ")],
    ["Size", g.source_details?.size_override ?? g.source_details?.size],
    ["Condition", g.source_details?.condition],
    ["Date added", g.date_added],
    ["Rating", g.rating != null ? g.rating + " / 5" : ""],
    ["Availability", g.available ? "Available" : "Unavailable"],
    ...(large
      ? [
          ["Inventory ID", g.code],
          ["Original description", g.source_details?.description],
          ["Fabric label", g.source_details?.material],
          ["Care", g.source_details?.care],
          ["Fit and style notes", g.note],
          ["Last worn", g.last_worn],
        ]
      : []),
  ];
  return (
    <Stack gap={12}>
      {!large && (
        <div className="garment-quick-image">
          {url ? <img src={url} alt={g.name} /> : <Swatch color={g.color} />}
        </div>
      )}
      {editIllustration && (
        <IllustrationEdits
          garment={g}
          showSource={Boolean(g.generated_url && url !== g.generated_url)}
          api={editIllustration.api}
          refresh={editIllustration.refresh}
        />
      )}
      <DefinitionList
        labelWidth="fixed"
        items={fields
          .filter(([, v]) => v)
          .map(([label, value]) => ({ label: label!, value: value! }))}
      />
    </Stack>
  );
}
