"use client";
import { useState } from "react";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Paragraph,
  TextareaField,
  Link,
  OverflowMenu,
  Stack,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";
import type { Garment } from "../lib/wardrobe";
export function ItemActions({
  item,
  api,
  refresh,
  done,
  searchStores,
  list = "wishlist",
}: {
  item: Garment;
  done?: (action: string) => void;
  searchStores?: () => void;
  list?: "wishlist" | "shopping";
} & Actions) {
  const task = useAction(),
    [confirm, setConfirm] = useState(false);
  const [upgrade, setUpgrade] = useState(false),
    [upgradeId, setUpgradeId] = useState(""),
    [likes, setLikes] = useState(item.source_details?.upgrade_likes ?? ""),
    [improve, setImprove] = useState(
      item.source_details?.upgrade_improve ?? "",
    );
  function change(action: string) {
    void task.run(async () => {
      await api(
        "catalog-items",
        jsonPost({ id: item.id, action, updated_at: item.updated_at }),
      );
      await refresh();
      setConfirm(false);
      done?.(action);
    });
  }
  return (
    <Stack gap={8} align="start">
      {searchStores ? (
        <OverflowMenu
          label={"More actions for " + item.name}
          size="sm"
          disabled={task.pending}
          actions={[
            {
              id: "edit",
              label: "Edit item",
              href: "/" + list + "/" + item.id + "/edit",
            },
            { id: "search", label: "Search stores" },
            ...(item.catalog_state === "wishlist"
              ? [{ id: "wardrobe", label: "Add to wardrobe" }]
              : [
                  { id: "upgrade", label: "Shop for an upgrade" },
                  { id: "wishlist", label: "Move to wishlist" },
                ]),
            list === "shopping"
              ? { id: "unshop", label: "Remove from shopping list" }
              : {
                  id: "shop",
                  label: item.shopping_at
                    ? "On shopping list"
                    : "Add to shopping list",
                  disabled: Boolean(item.shopping_at),
                },
            { id: "delete", label: "Delete item", destructive: true },
          ]}
          onAction={({ id }) => {
            if (id === "search") searchStores();
            if (id === "delete") setConfirm(true);
            if (id === "upgrade") {
              setUpgrade(true);
              setUpgradeId("");
            }
            if (["wardrobe", "wishlist", "shop", "unshop"].includes(id))
              change(id);
          }}
        />
      ) : (
        <ButtonContainer>
          {item.catalog_state === "wishlist" ? (
            <>
              <Button
                size="sm"
                onClick={() => change("wardrobe")}
                disabled={task.pending}
              >
                Add to wardrobe
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={task.pending || !!item.shopping_at}
                onClick={() => change("shop")}
              >
                {item.shopping_at ? "On shopping list" : "Add to shopping list"}
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                variant="secondary"
                disabled={task.pending}
                onClick={() => {
                  setUpgrade(true);
                  setUpgradeId("");
                }}
              >
                Shop for an upgrade
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={task.pending}
                onClick={() => change("wishlist")}
              >
                Move to wishlist
              </Button>
            </>
          )}
          <Button size="sm" variant="tertiary" onClick={() => setConfirm(true)}>
            Delete item
          </Button>
        </ButtonContainer>
      )}
      {upgradeId && (
        <Paragraph role="status">
          Upgrade added to{" "}
          <Link href={"/wishlist?tab=shopping#item-" + upgradeId}>
            your shopping list
          </Link>
          .
        </Paragraph>
      )}
      {upgrade && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void task.run(async () => {
              const result = await api<{ id: string }>(
                "catalog-items",
                jsonPost({
                  action: "request-upgrade",
                  id: item.id,
                  likes,
                  improve,
                }),
              );
              setUpgradeId(result.id);
              setUpgrade(false);
              await refresh();
            });
          }}
        >
          <Stack gap={12}>
            <Paragraph>
              Keep {item.name} in your wardrobe and look for a better version.
            </Paragraph>
            <TextareaField
              label="What do you like about this garment?"
              value={likes}
              rows={2}
              maxLength={600}
              onChange={(e) => setLikes(e.target.value)}
            />
            <TextareaField
              label="What would you improve?"
              value={improve}
              rows={2}
              maxLength={600}
              onChange={(e) => setImprove(e.target.value)}
            />
            <ButtonContainer>
              <Button type="submit" size="sm" loading={task.pending}>
                Save upgrade request
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={task.pending}
                onClick={() => setUpgrade(false)}
              >
                Cancel upgrade
              </Button>
            </ButtonContainer>
          </Stack>
        </form>
      )}
      <ErrorNote message={task.error} />
      {confirm && (
        <Dialog
          open
          title="Delete this item?"
          aria-label="Delete this item?"
          onClose={task.pending ? undefined : () => setConfirm(false)}
          footer={
            <ButtonContainer align="end">
              <Button onClick={() => change("delete")} loading={task.pending}>
                Delete item
              </Button>
              <Button
                variant="secondary"
                disabled={task.pending}
                onClick={() => setConfirm(false)}
              >
                Keep item
              </Button>
            </ButtonContainer>
          }
        >
          <Stack gap={16}>
            <Paragraph>
              Remove {item.name} from your lists? Past outfit records will keep
              their piece names.
            </Paragraph>
          </Stack>
        </Dialog>
      )}
    </Stack>
  );
}
