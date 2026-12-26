"use client";
import { useRef, useState } from "react";
import {
  maxOutfitBrief,
  slotLabels,
  type Garment,
  type Outfit,
  type Slot,
  type Workspace,
} from "../lib/wardrobe";
import { wornCategory } from "../lib/outfit-overlaps";
import {
  garmentAlternates,
  replacementChoices,
} from "../lib/outfit-alternates";
import { AlternateChoices } from "./AlternateChoices";
import { ItemActions } from "./ItemActions";
import { GarmentRecord } from "./Wardrobe";
import {
  Button,
  ButtonContainer,
  Dialog,
  ErrorNote,
  Link,
  SelectField,
  Stack,
  TextareaField,
  Paragraph,
  type Api,
  jsonPost,
  useAction,
  type Actions,
} from "./ui";
export function changeOutfitPiece(
  api: Api,
  outfit: Outfit,
  pieceId: string,
  requestId: string,
  replacement?: string,
  instructions = "",
  chooseReplacement = false,
) {
  return api<{ id: string }>(
    "outfits",
    jsonPost({
      action: "manual",
      outfit: outfit.id,
      version: outfit.adjustment_version ?? null,
      request_id: requestId,
      day: outfit.day,
      exclude_piece: pieceId,
      choose_replacement: chooseReplacement,
      instructions,
      ids: outfit.vp_outfit_pieces.flatMap((p) =>
        p.garment_id === pieceId
          ? replacement
            ? [replacement]
            : []
          : [p.garment_id],
      ),
    }),
  );
}
export function OutfitPiece({
  outfit,
  garment,
  piece,
  replaceOnly = false,
  data,
  api,
  refresh,
  close,
}: {
  outfit: Outfit;
  garment?: Garment;
  piece: { id: string; name: string; category: Slot };
  replaceOnly?: boolean;
  data: Workspace;
  close: () => void;
} & Actions) {
  const [replacement, setReplacement] = useState("");
  const [instructions, setInstructions] = useState("");
  const [base] = useState(outfit),
    requestId = useRef(crypto.randomUUID()),
    task = useAction();
  const selected = base.vp_outfit_pieces.map((p) => p.garment_id);
  const category = wornCategory(garment ?? piece);
  const ranked = replacementChoices(garment ?? piece, data.garments, selected);
  const options = [...ranked].sort((a, b) => a.name.localeCompare(b.name));
  const alternates = garmentAlternates(garment ?? piece, ranked);
  const proposed = alternates.find(
    (c) => c.value === replacement && !c.garment,
  );
  function selectReplacement(value: string) {
    setReplacement(value);
    requestId.current = crypto.randomUUID();
  }
  function replace() {
    void task.run(async () => {
      const chooseForMe = replacement === "stylist";
      if (proposed) {
        await api(
          "outfits",
          jsonPost({
            action: "swap_alternates",
            outfit: base.id,
            version: base.adjustment_version ?? null,
            day: base.day,
            request_id: requestId.current,
            swaps: [{ from: piece.id, to: proposed.value }],
            instructions: instructions.trim(),
          }),
        );
      } else
        await changeOutfitPiece(
          api,
          base,
          piece.id,
          requestId.current,
          chooseForMe ? undefined : replacement,
          instructions.trim(),
          chooseForMe,
        );
      await refresh();
      close();
    });
  }
  return (
    <Dialog
      open
      title={replaceOnly ? "Replace " + piece.name : piece.name}
      aria-label={replaceOnly ? "Replace " + piece.name : piece.name}
      onClose={task.pending ? undefined : close}
      footer={
        <ButtonContainer align="end">
          <Button
            disabled={!replacement}
            loading={task.pending}
            onClick={replace}
          >
            Replace this piece
          </Button>
          {!replaceOnly && (
            <Button
              size="sm"
              variant="tertiary"
              disabled={task.pending}
              onClick={() =>
                void task.run(async () => {
                  await changeOutfitPiece(
                    api,
                    base,
                    piece.id,
                    crypto.randomUUID(),
                  );
                  await refresh();
                  close();
                })
              }
            >
              Remove from this outfit
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            disabled={task.pending}
            onClick={close}
          >
            Cancel
          </Button>
        </ButtonContainer>
      }
    >
      <Stack gap={16}>
        {!replaceOnly && garment && (
          <>
            <GarmentRecord
              garment={garment}
              editIllustration={
                data.aiEnabled && garment.catalog_state !== "wishlist"
                  ? { api, refresh }
                  : undefined
              }
            />
            {garment.catalog_state === "wishlist" ? (
              <>
                <Link href="/wishlist">View wishlist</Link>
                <ItemActions
                  item={garment}
                  api={api}
                  refresh={refresh}
                  done={close}
                />
              </>
            ) : (
              <Link href={"/wardrobe/" + garment.id}>Open full details</Link>
            )}
            <Button
              as="a"
              variant="secondary"
              href={
                (garment.catalog_state === "wishlist"
                  ? "/wishlist/"
                  : "/wardrobe/") +
                garment.id +
                (data.day === data.today
                  ? "/edit?from=today"
                  : "/edit?from=tomorrow")
              }
            >
              {garment.catalog_state === "wishlist"
                ? "Edit proposed item"
                : "Edit wardrobe record"}
            </Button>
          </>
        )}
        {!replaceOnly && !garment && (
          <Paragraph>This piece is no longer in your wardrobe.</Paragraph>
        )}
        <AlternateChoices
          label="Suggested replacements"
          choices={alternates}
          value={replacement}
          choose={selectReplacement}
          disabled={task.pending}
        />
        <SelectField
          label="Choose a specific replacement"
          hint={
            options.length
              ? "Available pieces in " + slotLabels[category] + "."
              : "No other available pieces in " + slotLabels[category] + "."
          }
          value={replacement}
          disabled={task.pending}
          onChange={(e) => selectReplacement(e.target.value)}
        >
          <option value="">Choose a replacement</option>
          {data.aiEnabled && (
            <option value="stylist">Let the stylist choose</option>
          )}
          {proposed && (
            <option value={proposed.value}>{proposed.name} (proposed)</option>
          )}
          {options.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </SelectField>
        <TextareaField
          label="Instructions for the stylist (optional)"
          rows={2}
          maxLength={maxOutfitBrief}
          value={instructions}
          onChange={(e) => {
            setInstructions(e.target.value);
            requestId.current = crypto.randomUUID();
          }}
        />
        <ErrorNote message={task.error} />
      </Stack>
    </Dialog>
  );
}
