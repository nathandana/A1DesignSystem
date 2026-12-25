"use client";
import { useState } from "react";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Paragraph,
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
}: { item: Garment; done?: (action: string) => void } & Actions) {
  const task = useAction(),
    [confirm, setConfirm] = useState(false);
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
          <Button
            size="sm"
            variant="secondary"
            disabled={task.pending}
            onClick={() => change("wishlist")}
          >
            Move to wishlist
          </Button>
        )}
        <Button size="sm" variant="tertiary" onClick={() => setConfirm(true)}>
          Delete item
        </Button>
      </ButtonContainer>
      <ErrorNote message={task.error} />
      {confirm && (
        <Dialog
          open
          title="Delete this item?"
          aria-label="Delete this item?"
          onClose={task.pending ? undefined : () => setConfirm(false)}
        >
          <Stack gap={16}>
            <Paragraph>
              Remove {item.name} from your lists? Past outfit records will keep
              their piece names.
            </Paragraph>
            <ButtonContainer>
              <Button onClick={() => change("delete")} loading={task.pending}>
                Delete item
              </Button>
              <Button variant="secondary" onClick={() => setConfirm(false)}>
                Keep item
              </Button>
            </ButtonContainer>
          </Stack>
        </Dialog>
      )}
    </Stack>
  );
}
