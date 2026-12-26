"use client";
import type { ItemAlternate } from "../lib/outfit-alternates";
import { ChoiceGroup, Stack } from "./ui";

export function AlternateChoices({
  label,
  choices,
  value,
  choose,
  disabled,
  taken = [],
  proposalHint = "Proposed · added to Wishlist on save",
}: {
  label: string;
  choices: ItemAlternate[];
  value: string;
  choose: (value: string) => void;
  disabled: boolean;
  taken?: string[];
  proposalHint?: string;
}) {
  const selected = choices.find((c) => c.value === value);
  const photo =
    selected?.garment?.photo_url || selected?.garment?.generated_url;
  return (
    <Stack gap={8}>
      <ChoiceGroup
        label={label}
        columns={1}
        size="compact"
        value={selected?.value ?? null}
        options={choices.map((c) => ({
          value: c.value,
          label: c.name,
          subtext: c.garment
            ? [
                c.garment.brand,
                c.color,
                c.garment.rating && c.garment.rating + " / 5",
              ]
                .filter(Boolean)
                .join(" · ")
            : proposalHint,
          disabled: disabled || taken.includes(c.value),
        }))}
        onChange={(next) => {
          if (typeof next === "string") choose(next);
        }}
      />
      {selected && photo && (
        <img className="piece-photo" src={photo} alt={selected.name} />
      )}
    </Stack>
  );
}
