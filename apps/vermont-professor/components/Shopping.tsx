"use client";
import { LoadingState } from "./LoadingState";
import { useCallback, useEffect, useState } from "react";
import { garmentDetails } from "../lib/garment-details";
import { slotLabels, type Garment, type Workspace } from "../lib/wardrobe";
import { useSearchParams } from "next/navigation";
import { emptySizing, relevantSizing, type Sizing } from "../lib/sizing";
import type { ShoppingMode } from "../lib/shopping";
import {
  Button,
  ButtonContainer,
  Card,
  CheckboxGroup,
  DefinitionList,
  ErrorNote,
  Grid,
  garmentGridColumns,
  Heading,
  Link,
  MessageEmptyState,
  Paragraph,
  Stack,
  Swatch,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";
import { GarmentForm } from "./Wardrobe";
import { ItemActions } from "./ItemActions";
import { ShoppingAssistant } from "./ShoppingAssistant";
import { WishlistSearch } from "./WishlistSearch";
type Props = Actions & { data: Workspace; editId?: string };
type ListPage = { items: Garment[]; plate?: string };
function Lists({
  list,
  editId,
  api,
  refresh,
  data,
}: Props & { list: "wishlist" | "shopping" }) {
  const wish = list === "wishlist",
    [page, setPage] = useState<ListPage | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [adding, setAdding] = useState(false),
    [assistant, setAssistant] = useState<ShoppingMode | null>(null),
    [searching, setSearching] = useState<Garment | "general" | null>(null);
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
  const task = useAction();
  const reload = useCallback(async () => {
    setPage(await api<ListPage>("catalog-items?list=" + list));
    setError("");
  }, [api, list]);
  useEffect(() => {
    let active = true;
    api<ListPage>("catalog-items?list=" + list)
      .then((p) => {
        if (active) {
          setPage(p);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api, list]);
  const refreshAll = async () => {
    await Promise.all([refresh(), reload()]);
  };
  const rows = page?.items ?? [];
  const origin = useSearchParams().get("from");
  if (editId) {
    const item = rows.find((g) => g.id === editId),
      backHref =
        origin === "today" || origin === "tomorrow"
          ? "/?tab=" + origin
          : "/" + list;
    if (!item)
      return (
        <Stack gap={12}>
          <Link href={backHref}>Back</Link>
          <Heading as="h1">{page ? "Item unavailable" : "Edit item"}</Heading>
          <ErrorNote message={error} />
          {!page && !error && <LoadingState title="Loading item details" />}
        </Stack>
      );
    return (
      <GarmentForm
        key={item.id}
        api={api}
        refresh={refreshAll}
        garment={item}
        live={item}
        backHref={backHref}
        destination={list}
        garments={[...data.garments, ...rows]}
        customCategories={data.customCategories}
        close={() => window.location.replace(backHref)}
      />
    );
  }
  return (
    <Stack gap={24}>
      <Stack direction="row" justify="between" align="center" wrap gap={12}>
        <Heading as="h1">{wish ? "Wishlist" : "Shopping"}</Heading>
        <ButtonContainer>
          <Button
            variant="secondary"
            aria-haspopup="dialog"
            onClick={() => setSearching("general")}
          >
            Search all stores
          </Button>
          {!wish && data.aiEnabled && (
            <Button
              aria-haspopup="dialog"
              onClick={() => setAssistant("shopping_chat")}
            >
              Add with chat
            </Button>
          )}
          <Button
            aria-haspopup="dialog"
            onClick={() => setAdding(true)}
            variant={wish || !data.aiEnabled ? "primary" : "secondary"}
          >
            Add item
          </Button>
          {!wish && (
            <>
              <Button
                variant="secondary"
                aria-haspopup="dialog"
                disabled={!data.aiEnabled}
                onClick={() => setAssistant("wardrobe_review")}
              >
                Evaluate wardrobe
              </Button>
              <Button as="a" variant="secondary" href="/shopping/evaluate">
                Evaluate an item
              </Button>
            </>
          )}
        </ButtonContainer>
      </Stack>
      <ErrorNote message={error || task.error} />
      {notice && <Paragraph role="status">{notice}</Paragraph>}
      {!page && !error && (
        <LoadingState
          title={wish ? "Loading your wishlist" : "Loading your shopping list"}
        />
      )}
      {!!page && !rows.length && (
        <MessageEmptyState
          icon={wish ? "favorite" : "shopping_bag"}
          title={
            wish ? "Your wishlist is empty" : "Your shopping list is empty"
          }
          description={
            wish
              ? "Save a piece you are considering or add one from an outfit."
              : "Add a piece you want to buy or choose one from Wishlist."
          }
        />
      )}
      {!wish && <Link href="/wishlist">Open wishlist</Link>}
      {rows.length > 0 && (
        <Heading as="h2" size="md">
          {wish ? "Wishlist items" : "Shopping list"}
        </Heading>
      )}
      <Grid
        role="list"
        aria-label={wish ? "Your wishlist items" : "Shopping items"}
        columns={wish ? garmentGridColumns : { xs: 1, md: 2 }}
        gap={16}
      >
        {rows.map((g) => {
          const idx = g.source_details?.sheet_index,
            tags = garmentDetails(g).tags,
            itemSize =
              g.source_details?.size_override || g.source_details?.size;
          const visual = g.photo_url ? (
            <img className="piece-photo" src={g.photo_url} alt="" />
          ) : typeof idx === "number" && idx >= 0 && idx < 16 && page?.plate ? (
            <span
              role="img"
              aria-label={"Wishlist illustration of " + g.name}
              className="wishlist-plate"
              style={{
                backgroundImage: "url(" + JSON.stringify(page.plate) + ")",
                backgroundPosition:
                  ((idx % 4) * 100) / 3 +
                  "% " +
                  (Math.floor(idx / 4) * 100) / 3 +
                  "%",
              }}
            />
          ) : (
            <Swatch color={g.color} />
          );
          const title = (
            <Stack gap={0}>
              <Paragraph size="sm" color="muted">
                {g.source_details?.collection?.name || slotLabels[g.category]}
                {g.source_details?.origin === "stylist"
                  ? " · Proposed by stylist"
                  : g.source_details?.origin === "spreadsheet"
                    ? " · From your spreadsheet"
                    : ""}
              </Paragraph>
              <Heading as="h3" size="md">
                {g.name}
              </Heading>
            </Stack>
          );
          const itemActions = (
            <ItemActions
              item={g}
              searchStores={wish ? () => setSearching(g) : undefined}
              api={api}
              refresh={refreshAll}
              done={(a) =>
                setNotice(
                  a === "wardrobe"
                    ? "Added to Wardrobe."
                    : a === "shop"
                      ? "Added to Shopping."
                      : "Item removed.",
                )
              }
            />
          );
          return (
            <Card
              id={"item-" + g.id}
              key={g.id}
              role="listitem"
              className={wish ? "wishlist-card" : undefined}
            >
              <Stack gap={12} className="tile-content">
                {wish ? (
                  <>
                    <div className="wishlist-media">
                      <div className="wishlist-visual catalog-card-media">
                        {visual}
                      </div>
                      <div className="wishlist-item-menu">{itemActions}</div>
                    </div>
                    {title}
                  </>
                ) : (
                  <Stack
                    direction="row"
                    align="center"
                    gap={12}
                    className="outfit-piece"
                  >
                    {visual}
                    {title}
                  </Stack>
                )}
                {g.source_details?.upgrade_for && (
                  <Paragraph size="sm">
                    Upgrade for{" "}
                    {data.garments.some(
                      (v) => v.id === g.source_details?.upgrade_for,
                    ) ? (
                      <Link href={"/wardrobe/" + g.source_details.upgrade_for}>
                        {g.source_details.original_name || g.name}
                      </Link>
                    ) : (
                      g.source_details.original_name || g.name
                    )}
                  </Paragraph>
                )}
                <DefinitionList
                  size="sm"
                  items={[
                    ["Date added", g.date_added],
                    ["Target price", g.source_details?.target_price],
                    itemSize
                      ? ["Size", itemSize]
                      : [
                          "Your saved size",
                          relevantSizing(sizing, g.category, g.name).join(
                            " · ",
                          ),
                        ],
                    ["Color", g.color],
                    ["Tags", tags.join(", ")],
                    ["What you like", g.source_details?.upgrade_likes],
                    ["What to improve", g.source_details?.upgrade_improve],
                  ]
                    .filter(([, v]) => v)
                    .map(([label, value]) => ({
                      label: label!,
                      value: value!,
                    }))}
                />
                {!wish && (
                  <CheckboxGroup
                    label="Purchase status"
                    options={[{ value: "bought", label: "Bought" }]}
                    value={g.bought ? ["bought"] : []}
                    onChange={(v) =>
                      void task.run(async () => {
                        await api(
                          "catalog-items",
                          jsonPost({
                            action: "bought",
                            id: g.id,
                            value: v.includes("bought"),
                            updated_at: g.updated_at,
                          }),
                        );
                        await reload();
                      })
                    }
                  />
                )}
                {!wish && (
                  <Button
                    size="sm"
                    variant="tertiary"
                    as="a"
                    href={"/" + list + "/" + g.id + "/edit"}
                  >
                    Edit item
                  </Button>
                )}
                {!wish && g.source_details?.upgrade_for && (
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-haspopup="dialog"
                    onClick={() => setSearching(g)}
                  >
                    Search stores
                  </Button>
                )}
                {!wish && itemActions}
                {!wish && (
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={() =>
                      void task.run(async () => {
                        await api(
                          "catalog-items",
                          jsonPost({
                            action: "unshop",
                            id: g.id,
                            updated_at: g.updated_at,
                          }),
                        );
                        await reload();
                        setNotice("Removed from Shopping.");
                      })
                    }
                  >
                    Remove from shopping list
                  </Button>
                )}
              </Stack>
            </Card>
          );
        })}
      </Grid>
      {searching && (
        <WishlistSearch
          key={searching === "general" ? "general" : searching.id}
          item={searching === "general" ? undefined : searching}
          api={api}
          aiEnabled={data.aiEnabled}
          close={() => setSearching(null)}
        />
      )}
      {assistant && (
        <ShoppingAssistant
          api={api}
          mode={assistant}
          close={() => setAssistant(null)}
          saved={async (count, selected) => {
            await refreshAll();
            setAssistant(null);
            setNotice(
              count < selected
                ? `${count} of ${selected} selected items are on your shopping list. The other items changed since your review.`
                : count === 1
                  ? "1 item is on your shopping list."
                  : `${count} items are on your shopping list.`,
            );
          }}
        />
      )}
      {adding && (
        <GarmentForm
          api={api}
          refresh={refreshAll}
          garment={null}
          destination={list}
          garments={[...data.garments, ...rows]}
          customCategories={data.customCategories}
          close={() => setAdding(false)}
        />
      )}
    </Stack>
  );
}
export function Wishlist(props: Props) {
  return <Lists {...props} list="wishlist" />;
}
export function Shopping(props: Props) {
  return <Lists {...props} list="shopping" />;
}
