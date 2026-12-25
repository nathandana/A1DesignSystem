"use client";
import type { WishlistPreviewItem } from "../lib/wardrobe";
import { useEffect, useState } from "react";
import {
  type Api,
  ErrorNote,
  Button,
  Card,
  CheckboxGroup,
  DefinitionList,
  Dialog,
  Grid,
  Heading,
  Paragraph,
  Stack,
  Swatch,
  TextField,
} from "./ui";

const wishlistExamples = [
  {
    name: "Wool cardigan",
    color: "olive",
    category: "Layer",
    price: "$40–$65",
    condition: "Used, in good condition",
  },
  {
    name: "Leather loafers",
    color: "brown",
    category: "Footwear",
    price: "Up to $80",
    condition: "New or lightly worn",
  },
];

export function Wishlist({ api }: { api: Api }) {
  const [preview, setPreview] = useState<{
    items: WishlistPreviewItem[];
    plate?: string;
  } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api<{ items: WishlistPreviewItem[]; plate?: string }>("wishlist-preview")
      .then((r) => {
        if (active) setPreview(r);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api]);
  const personal = Boolean(preview?.items.length);
  const items = personal
    ? preview!.items.map((item) => ({
        ...item,
        category: item.material,
        condition: "",
      }))
    : wishlistExamples;
  return (
    <Stack gap={24}>
      <Stack direction="row" justify="between" align="center" wrap gap={12}>
        <Heading as="h1" size={{ xs: "xl", lg: "xxl" }}>
          Wishlist
        </Heading>
        <Button disabled>Add item</Button>
      </Stack>
      <ErrorNote message={error} />
      {!preview && !error && (
        <Paragraph role="status">Opening wishlist…</Paragraph>
      )}
      <Stack as="section" aria-labelledby="wishlist-examples" gap={16}>
        <Heading as="h2" size="md" id="wishlist-examples">
          {personal ? "From your spreadsheet" : "Sample wishlist"}
        </Heading>
        <Grid
          role="list"
          aria-label={
            personal ? "Your wishlist items" : "Sample wishlist items"
          }
          className="wear-list"
          columns={{ xs: 1, md: 2 }}
          gap={16}
        >
          {preview &&
            items.map((item, i) => (
              <Card role="listitem" key={item.name}>
                <Stack gap={16} align="start">
                  <Stack
                    direction="row"
                    align="center"
                    gap={12}
                    className="outfit-piece"
                  >
                    {personal && preview?.plate && i < 16 ? (
                      <span
                        role="img"
                        aria-label={"AI illustration of " + item.name}
                        className="wishlist-plate"
                        style={{
                          backgroundImage:
                            "url(" + JSON.stringify(preview.plate) + ")",
                          backgroundPosition:
                            ((i % 4) * 100) / 3 +
                            "% " +
                            (Math.floor(i / 4) * 100) / 3 +
                            "%",
                        }}
                      />
                    ) : (
                      <Swatch color={item.color} />
                    )}
                    <Stack gap={0}>
                      <Paragraph size="sm" color="muted">
                        {item.category}
                      </Paragraph>
                      <Heading as="h3" size="md">
                        {item.name}
                      </Heading>
                    </Stack>
                  </Stack>
                  <DefinitionList
                    size="sm"
                    items={[
                      ...(item.price
                        ? [{ label: "Target price", value: item.price }]
                        : []),
                      ...(item.condition
                        ? [{ label: "Condition", value: item.condition }]
                        : []),
                      ...("size" in item && item.size
                        ? [{ label: "Size", value: String(item.size) }]
                        : []),
                      ...(personal && item.color
                        ? [{ label: "Color", value: item.color }]
                        : []),
                    ]}
                  />
                  <Button size="sm" variant="secondary" disabled>
                    Search stores
                  </Button>
                </Stack>
              </Card>
            ))}
        </Grid>
      </Stack>
    </Stack>
  );
}

function ShoppingEvaluator({ close }: { close: () => void }) {
  const [photo, setPhoto] = useState("");
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  return (
    <Dialog
      open
      title="Evaluate an item"
      aria-label="Evaluate an item"
      onClose={close}
      footer={
        <Button variant="secondary" onClick={close}>
          Done
        </Button>
      }
    >
      <Stack gap={20}>
        <TextField
          type="file"
          accept="image/*"
          capture="environment"
          label="Item photo"
          hint="Photograph the garment and its label."
          onChange={(event) => {
            const file = event.target.files?.[0];
            setPhoto(file ? URL.createObjectURL(file) : "");
          }}
        />
        {photo && (
          <img
            className="shopping-evaluator-photo"
            src={photo}
            alt="Item selected for evaluation"
          />
        )}
        <Heading as="h3" size="sm">
          Evaluation preview
        </Heading>
        <Paragraph size="sm" color="muted">
          Image analysis is planned. Photos stay in this preview.
        </Paragraph>
        <DefinitionList
          size="sm"
          items={["Brand", "Size", "Fit", "Condition"].map((label) => ({
            label,
            value: "—",
          }))}
        />
      </Stack>
    </Dialog>
  );
}

export function Shopping() {
  const [evaluating, setEvaluating] = useState(false);
  return (
    <Stack gap={24}>
      <Stack direction="row" justify="between" align="center" wrap gap={12}>
        <Heading as="h1" size={{ xs: "xl", lg: "xxl" }}>
          Shopping
        </Heading>
        <Button onClick={() => setEvaluating(true)} aria-haspopup="dialog">
          Evaluate an item
        </Button>
      </Stack>
      <Card as="section" aria-labelledby="shopping-list-heading">
        <Stack gap={16} align="start">
          <Heading as="h2" size="md" id="shopping-list-heading">
            Shopping list
          </Heading>
          <CheckboxGroup
            label="Mark as bought"
            hint="Sample items. Checkmarks last until you leave this page."
            options={[
              { value: "belt", label: "Brown leather belt" },
              { value: "scarf", label: "Wool scarf" },
              { value: "socks", label: "Cotton socks" },
            ]}
            defaultValue={["socks"]}
          />
          <Button variant="secondary" size="sm" disabled>
            Add item
          </Button>
        </Stack>
      </Card>
      {evaluating && <ShoppingEvaluator close={() => setEvaluating(false)} />}
    </Stack>
  );
}
